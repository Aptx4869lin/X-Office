/**
 * A stand-in for Notion's MCP server and its sign-in, for the tests and for trying
 * the app by hand:  node packages/notion/tests/fake-notion.mjs 38500
 */
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { pathToFileURL } from 'node:url'

const tool = (name, properties = {}) => ({
  name,
  description: name,
  inputSchema: { type: 'object', properties },
})
const TOOLS = [
  tool('notion-search', { query: { type: 'string' } }),
  tool('notion-fetch', { id: { type: 'string' } }),
  tool('notion-update-page', { page_id: { type: 'string' }, command: { type: 'string' } }),
  tool('notion-create-pages', { pages: { type: 'array' } }),
  tool('notion-create-database', { schema: { type: 'string' } }),
  tool('notion-delete-pages', { page_ids: { type: 'array' } }),
  tool('notion-restore-pages', { page_ids: { type: 'array' } }),
  tool('notion-restore-version', { page: { type: 'string' }, time: { type: 'string' } }),
  tool('notion-calendar-create-events'),
  tool('notion-get-self'),
]
const text = (value, isError = false) => ({
  content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) }],
  isError,
})

export async function startFakeNotion(port = 0) {
  const state = {
    /** @type {{ name: string, arguments: any }[]} tools/call requests, as they came in */
    calls: [],
    refreshes: 0,
    registrations: 0,
    /** @type {(string | null)[]} */
    revoked: [],
    expiresIn: 28800,
    deny: false,
    refuseRefresh: false,
    access: '',
    refresh: '',
    /** @type {object[]} answers the next call in place of the built-in reply */
    next: [],
    session: '',
    /** versions of the page, oldest first */
    pages: [{ at: 0, text: 'Buy tea.' }],
    write(text) {
      state.pages.push({ at: Date.now(), text })
    },
  }
  const reply = ({ name, arguments: args }) => {
    if (state.next.length > 0) return state.next.shift()
    if (name === 'notion-get-self')
      return text({ user: { name: 'Ada', email: 'ada@example.com' }, workspace: { name: 'Lab' } })
    if (name === 'notion-fetch')
      return args.id.includes('dead')
        ? text('object_not_found', true)
        : text({
            title: 'Plan',
            url: `https://www.notion.so/${args.id}`,
            text: state.pages.at(-1).text,
          })
    if (name === 'notion-update-page') state.write(`${state.pages.at(-1).text} Buy milk.`)
    if (name === 'notion-restore-version') {
      const time = Date.parse(args.time)
      state.write(state.pages.findLast(({ at }) => at <= time).text)
    }
    if (name === 'notion-create-pages') return text({ pages: [{ id: 'new1' }] })
    return text({ ok: true })
  }
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, `http://${request.headers.host}`)
    let body = ''
    for await (const chunk of request) body += chunk
    const json = (value, status = 200, headers = {}) =>
      response
        .writeHead(status, { 'content-type': 'application/json', ...headers })
        .end(JSON.stringify(value))
    const origin = url.origin
    if (url.pathname.startsWith('/.well-known/oauth-protected-resource'))
      return json({ resource: `${origin}/mcp`, authorization_servers: [origin] })
    if (url.pathname.startsWith('/.well-known/oauth-authorization-server'))
      return json({
        issuer: origin,
        authorization_endpoint: `${origin}/authorize`,
        token_endpoint: `${origin}/token`,
        registration_endpoint: `${origin}/register`,
        response_types_supported: ['code'],
        code_challenge_methods_supported: ['S256'],
        token_endpoint_auth_methods_supported: ['none'],
      })
    if (url.pathname === '/register') {
      state.registrations++
      return json({ ...JSON.parse(body), client_id: 'client-1' }, 201)
    }
    if (url.pathname === '/authorize') {
      const back = new URL(url.searchParams.get('redirect_uri'))
      back.searchParams.set('state', url.searchParams.get('state'))
      back.searchParams.set('iss', origin)
      if (state.deny) back.searchParams.set('error', 'access_denied')
      else back.searchParams.set('code', 'code-1')
      return response.writeHead(302, { location: back.href }).end()
    }
    if (url.pathname === '/token') {
      const form = new URLSearchParams(body)
      if (form.has('token')) {
        state.revoked.push(form.get('token'))
        return json({})
      }
      if (form.get('grant_type') === 'refresh_token') {
        state.refreshes++
        if (state.refuseRefresh || form.get('refresh_token') !== state.refresh)
          return json({ error: 'invalid_grant' }, 400)
      }
      state.access = `access-${randomUUID()}`
      state.refresh = `refresh-${randomUUID()}`
      return json({
        access_token: state.access,
        refresh_token: state.refresh,
        token_type: 'bearer',
        expires_in: state.expiresIn,
      })
    }
    if (url.pathname !== '/mcp') return json({}, 404)
    if (request.headers.authorization !== `Bearer ${state.access}`)
      return json({ error: 'invalid_token' }, 401)
    if (request.method !== 'POST') return json({}, 405)
    const message = JSON.parse(body)
    if (message.id === undefined) return response.writeHead(202).end()
    const result = (value, headers) =>
      json({ jsonrpc: '2.0', id: message.id, result: value }, 200, headers)
    if (message.method === 'initialize') {
      state.session = randomUUID()
      return result(
        {
          protocolVersion: message.params.protocolVersion,
          capabilities: { tools: {} },
          serverInfo: { name: 'fake', version: '1' },
        },
        { 'mcp-session-id': state.session },
      )
    }
    if (request.headers['mcp-session-id'] !== state.session) return json({}, 404)
    if (message.method === 'tools/list') {
      // two pages, as the real server may send
      return message.params?.cursor
        ? result({ tools: TOOLS.slice(4) })
        : result({ tools: TOOLS.slice(0, 4), nextCursor: 'more' })
    }
    state.calls.push(message.params)
    return result(reply(message.params))
  })
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve))
  return {
    state,
    url: `http://127.0.0.1:${server.address().port}/mcp`,
    stop: () => {
      server.closeAllConnections()
      return new Promise((resolve) => server.close(resolve))
    },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await startFakeNotion(Number(process.argv[2]) || 38500)
  console.log(url)
}
