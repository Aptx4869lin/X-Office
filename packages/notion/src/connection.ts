import { randomBytes } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import { auth, type OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import {
  StreamableHTTPClientTransport,
  StreamableHTTPError,
} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import type {
  OAuthClientInformationMixed,
  OAuthTokens,
} from '@modelcontextprotocol/sdk/shared/auth.js'
import type { Transport } from '@modelcontextprotocol/sdk/shared/transport.js'
import { CallToolResultSchema, type CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import type { AgentToolDef } from '@genoffice/agent-core'
import type { NotionAccount, NotionStatus } from './index'
import { isOffered } from './policy'

const SERVER = 'https://mcp.notion.com/mcp'
/** Registered with Notion, which accepts only the exact address: it cannot be picked at random. */
const CALLBACK_PORT = 38463
const CONSENT_MS = 5 * 60_000
const CALL_MS = 120_000
const REFRESH_EARLY_MS = 5 * 60_000
const MAX_RATE_WAIT_S = 30
const CLOCK_MS = 10 * 60_000

/** What is kept between launches, always encrypted. */
export interface SavedConnection {
  client?: OAuthClientInformationMixed | undefined
  tokens?: OAuthTokens | undefined
  expiresAt?: number | undefined
  account?: NotionAccount | undefined
}

export interface ConnectionDeps {
  load(): SavedConnection | null
  /** false when it could only be kept in memory */
  save(saved: SavedConnection | null): boolean
  openBrowser(url: string): Promise<void>
  /** shown by Notion when it asks for consent */
  clientName: string
  version: string
  onChange(status: NotionStatus): void
  /** the page the browser ends on */
  donePage(ok: boolean): string
  server?: string
  port?: number
}

type Failure = NonNullable<NotionStatus['error']>
class ConnectError extends Error {
  constructor(readonly reason: Failure) {
    super(reason)
  }
}
class SignInNeeded extends Error {}

/** The one connection of the app to Notion's hosted MCP server. */
export class NotionConnection {
  private saved: SavedConnection
  private phase: NotionStatus['phase']
  private error: Failure | undefined
  private remembered = true
  private tools: AgentToolDef[] = []
  /** every tool of the server, those the AI is not offered too */
  private names = new Set<string>()
  /** how far Notion's clock is ahead of this computer's, by each of its latest answers */
  private ahead: { at: number; ms: number }[] = []
  private client: Promise<Client> | null = null
  private refreshing: Promise<void> | null = null
  private attempt: AbortController | null = null
  private verifier = ''
  private state = ''
  private readonly server: string
  private readonly port: number

  constructor(private readonly deps: ConnectionDeps) {
    this.server = deps.server ?? SERVER
    this.port = deps.port ?? CALLBACK_PORT
    this.saved = deps.load() ?? {}
    this.phase = this.saved.tokens ? 'connected' : 'disconnected'
  }

  status(): NotionStatus {
    return {
      phase: this.phase,
      tools: this.phase === 'connected' ? this.tools : [],
      remembered: this.remembered,
      ...(this.saved.account && this.saved.tokens ? { account: this.saved.account } : {}),
      ...(this.error ? { error: this.error } : {}),
    }
  }

  has(tool: string): boolean {
    return this.names.has(tool)
  }

  /**
   * The time at Notion, never ahead of it. An answer names a whole second and takes a
   * moment to arrive, so each puts it too early: the one that does so least is used.
   */
  now(): number {
    return Date.now() + (this.ahead.length > 0 ? Math.max(...this.ahead.map(({ ms }) => ms)) : 0)
  }

  /** After a launch: the sign-in is kept, the tools are asked for again. */
  async resume(): Promise<void> {
    if (this.phase !== 'connected' || this.tools.length > 0) return
    await this.open().catch(() => undefined)
  }

  async connect(): Promise<void> {
    if (this.attempt) return
    const attempt = new AbortController()
    this.attempt = attempt
    await this.close()
    this.saved = { client: this.saved.client }
    this.set('connecting')
    try {
      await this.signIn(attempt.signal)
      await this.open()
      this.set('connected')
    } catch (error) {
      this.saved = { client: this.saved.client }
      this.store()
      const reason = error instanceof ConnectError ? error.reason : 'network'
      this.set('disconnected', attempt.signal.aborted ? undefined : reason)
    } finally {
      this.attempt = null
    }
  }

  cancelConnect(): void {
    this.attempt?.abort()
  }

  async disconnect(): Promise<void> {
    this.cancelConnect()
    await this.close()
    const { client, tokens } = this.saved
    this.saved = {}
    this.tools = []
    this.deps.save(null)
    this.set('disconnected')
    if (client && tokens) await this.revoke(client, tokens).catch(() => undefined)
  }

  /** Best effort: the tokens are already gone from this computer. */
  private async revoke(client: OAuthClientInformationMixed, tokens: OAuthTokens): Promise<void> {
    await fetch(new URL('/token', this.server), {
      method: 'POST',
      body: new URLSearchParams({
        token: tokens.refresh_token ?? tokens.access_token,
        client_id: client.client_id,
      }),
      signal: AbortSignal.timeout(10_000),
    })
  }

  async call(
    name: string,
    args: Record<string, unknown>,
    signal?: AbortSignal,
  ): Promise<CallToolResult> {
    const send = async (): Promise<CallToolResult> => {
      const client = await this.open()
      // not callTool(): it rejects a finished change when the reply is not shaped as announced
      return client.request(
        { method: 'tools/call', params: { name, arguments: args } },
        CallToolResultSchema,
        { timeout: CALL_MS, ...(signal ? { signal } : {}) },
      )
    }
    let result: CallToolResult
    try {
      result = await send()
    } catch (error) {
      // the server forgot this session and ran nothing: a new one can take the same call
      if (!(error instanceof StreamableHTTPError) || error.code !== 404) throw error
      await this.close()
      result = await send()
    }
    const wait = rateLimitSeconds(result)
    if (wait === null || wait > MAX_RATE_WAIT_S) return result
    await pause(wait * 1000, signal)
    return send()
  }

  private set(phase: NotionStatus['phase'], error?: Failure): void {
    this.phase = phase
    this.error = error
    this.deps.onChange(this.status())
  }

  private store(): void {
    this.remembered = this.deps.save(this.saved)
  }

  private async close(): Promise<void> {
    const client = this.client
    this.client = null
    await client?.then((c) => c.close()).catch(() => undefined)
  }

  private open(): Promise<Client> {
    this.client ??= this.start().catch((error: unknown) => {
      this.client = null
      throw error
    })
    return this.client
  }

  private async start(): Promise<Client> {
    const client = new Client({ name: 'x-office', version: this.deps.version })
    const transport = new StreamableHTTPClientTransport(new URL(this.server), {
      fetch: this.authorizedFetch,
    })
    await client.connect(transport as Transport)
    const tools: AgentToolDef[] = []
    const names = new Set<string>()
    let cursor: string | undefined
    do {
      const page = await client.listTools(cursor ? { cursor } : {})
      for (const tool of page.tools) {
        names.add(tool.name)
        if (!isOffered(tool.name)) continue
        tools.push({
          name: tool.name,
          description: tool.description ?? '',
          inputSchema: tool.inputSchema,
        })
      }
      cursor = page.nextCursor
    } while (cursor)
    this.tools = tools
    this.names = names
    if (!this.saved.account) {
      const self = await client
        .request(
          { method: 'tools/call', params: { name: 'notion-get-self', arguments: {} } },
          CallToolResultSchema,
        )
        .catch(() => null)
      this.saved.account = self ? accountFrom(self) : {}
      this.store()
    }
    if (this.phase === 'connected') this.deps.onChange(this.status())
    return client
  }

  private readonly authorizedFetch = async (
    input: string | URL | Request,
    init?: RequestInit,
  ): Promise<Response> => {
    const { expiresAt } = this.saved
    if (expiresAt && expiresAt - Date.now() < REFRESH_EARLY_MS) await this.refresh()
    const send = async (): Promise<Response> => {
      const token = this.saved.tokens?.access_token
      if (!token) throw new SignInNeeded()
      const headers = new Headers(init?.headers)
      headers.set('authorization', `Bearer ${token}`)
      const response = await fetch(input, { ...init, headers, redirect: 'error' })
      const date = Date.parse(response.headers.get('date') ?? '')
      if (date) {
        const at = Date.now()
        this.ahead = [
          ...this.ahead.filter((known) => at - known.at < CLOCK_MS && known.at <= at),
          { at, ms: date - at },
        ]
      }
      return response
    }
    const used = this.saved.tokens?.access_token
    const response = await send()
    if (response.status !== 401) return response
    if (this.saved.tokens?.access_token === used) await this.refresh()
    return send()
  }

  /** One at a time: Notion ends the whole sign-in when an old refresh token is used twice. */
  private refresh(): Promise<void> {
    this.refreshing ??= auth(this.provider(false), { serverUrl: this.server })
      .then(() => undefined)
      .catch((error: unknown) => {
        if (error instanceof SignInNeeded && !this.saved.tokens) this.set('expired')
        throw error
      })
      .finally(() => {
        this.refreshing = null
      })
    return this.refreshing
  }

  private get redirectUrl(): string {
    return `http://127.0.0.1:${this.port}/callback`
  }

  private provider(interactive: boolean): OAuthClientProvider {
    const redirectUrl = this.redirectUrl
    return {
      redirectUrl,
      clientMetadata: {
        client_name: this.deps.clientName,
        redirect_uris: [redirectUrl],
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
      },
      state: () => (this.state = randomBytes(24).toString('hex')),
      clientInformation: () => this.saved.client,
      saveClientInformation: (client) => {
        this.saved.client = client
        this.store()
      },
      tokens: () => this.saved.tokens,
      saveTokens: (tokens) => {
        this.saved.tokens = tokens
        this.saved.expiresAt = tokens.expires_in ? Date.now() + tokens.expires_in * 1000 : undefined
        this.store()
      },
      saveCodeVerifier: (verifier) => {
        this.verifier = verifier
      },
      codeVerifier: () => this.verifier,
      invalidateCredentials: (scope) => {
        if (scope === 'all' || scope === 'client') this.saved.client = undefined
        if (scope === 'all' || scope === 'tokens') {
          this.saved.tokens = undefined
          this.saved.expiresAt = undefined
        }
        this.store()
      },
      redirectToAuthorization: async (url) => {
        // a sign-in page never opens on its own, only after a click on Connect
        if (!interactive || this.attempt?.signal.aborted) throw new SignInNeeded()
        // without it Notion reuses the last account and the user cannot pick another
        url.searchParams.set('prompt', 'consent')
        await this.deps.openBrowser(url.href)
      },
    }
  }

  private async signIn(signal: AbortSignal): Promise<void> {
    const provider = this.provider(true)
    const callback = await this.listen(signal)
    try {
      await auth(provider, { serverUrl: this.server })
      const authorizationCode = await callback.code
      await auth(provider, { serverUrl: this.server, authorizationCode })
    } finally {
      callback.stop()
    }
  }

  /** The address on this computer the browser comes back to; only this one sign-in can use it. */
  private async listen(signal: AbortSignal): Promise<{ code: Promise<string>; stop: () => void }> {
    let settle: { resolve: (code: string) => void; reject: (error: Error) => void }
    const code = new Promise<string>((resolve, reject) => {
      settle = { resolve, reject }
    })
    code.catch(() => undefined)
    const server: Server = createServer((request, response) => {
      const url = new URL(request.url ?? '/', this.redirectUrl)
      const issuer = url.searchParams.get('iss')
      if (url.pathname !== '/callback' || url.searchParams.get('state') !== this.state) {
        response.writeHead(404).end()
        return
      }
      const value = url.searchParams.get('code')
      const ok = !!value && (!issuer || issuer === new URL(this.server).origin)
      response
        .writeHead(ok ? 200 : 400, {
          'content-type': 'text/html; charset=utf-8',
          'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
          connection: 'close',
        })
        .end(this.deps.donePage(ok))
      if (ok) settle.resolve(value)
      else settle.reject(new ConnectError('refused'))
    })
    await new Promise<void>((resolve, reject) => {
      server.once('error', () => reject(new ConnectError('port')))
      server.listen(this.port, '127.0.0.1', resolve)
    })
    const timer = setTimeout(() => settle.reject(new ConnectError('timeout')), CONSENT_MS)
    const abort = (): void => settle.reject(new ConnectError('refused'))
    signal.addEventListener('abort', abort, { once: true })
    if (signal.aborted) abort()
    return {
      code,
      stop: () => {
        clearTimeout(timer)
        signal.removeEventListener('abort', abort)
        server.close()
      },
    }
  }
}

function pause(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(new Error('cancelled'))
      },
      { once: true },
    )
  })
}

/** seconds to wait before the same call may be sent again; null when it was not held back */
export function rateLimitSeconds(result: CallToolResult): number | null {
  if (!result.isError) return null
  const error = (result.structuredContent as { error?: Record<string, unknown> } | undefined)?.error
  if (error?.code !== 'rate_limited') return null
  return typeof error.retry_after_seconds === 'number' ? error.retry_after_seconds : Infinity
}

export function resultText(result: CallToolResult): string {
  return result.content.map((part) => (part.type === 'text' ? part.text : '')).join('\n')
}

/** Notion describes its reply only in words, so both nested and flat names are looked for. */
export function accountFrom(result: CallToolResult): NotionAccount {
  let data: Record<string, unknown>
  try {
    data = (result.structuredContent ?? JSON.parse(resultText(result))) as Record<string, unknown>
  } catch {
    return {}
  }
  const pick = (key: string, ...fields: string[]): string | undefined => {
    const nested = data[key]
    for (const field of fields) {
      const value =
        nested && typeof nested === 'object'
          ? (nested as Record<string, unknown>)[field]
          : data[`${key}_${field}`]
      if (typeof value === 'string' && value) return value
    }
    return undefined
  }
  const user = pick('user', 'email', 'name')
  const workspace = pick('workspace', 'name')
  return { ...(user ? { user } : {}), ...(workspace ? { workspace } : {}) }
}
