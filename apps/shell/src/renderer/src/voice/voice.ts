import '@genoffice/ui/tokens.css'
import { byokStrings, isLang, type Lang } from '@genoffice/i18n'
import { VOICE_SAMPLE_RATE, type VoiceEvent, type VoiceWindowApi } from '../../../shared/voice-api'
import { applyDocumentLang, voiceUiStrings, windowLang } from './i18n/strings-voice-ui'
import { createVoiceBar } from './voice-bar'

const api = (window as unknown as { genofficeVoice: VoiceWindowApi }).genofficeVoice

const el = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T
const mic = el<HTMLButtonElement>('mic')
const docLine = el('doc')
const log = el('log')
const textInput = el<HTMLInputElement>('text')
const deviceSelect = el<HTMLSelectElement>('device')
const bar = createVoiceBar(
  (height) => api.layout(height),
  (key, reply) => api.reply(key, reply),
)
const DEVICE_KEY = 'voice.micDeviceId'

let listening = false
let starting = false
let audio: { context: AudioContext; stream: MediaStream } | null = null
/** there is a key for the model that listens */
let ready = true

let uiLang = windowLang()
let strings = voiceUiStrings(uiLang)

function applyLanguage(lang: Lang): void {
  uiLang = lang
  strings = voiceUiStrings(lang)
  applyDocumentLang(lang)
  document.title = strings.windowTitle
  textInput.placeholder = strings.placeholder
  bar.language(lang)
  el('send').title = el('send').ariaLabel = strings.send
  el('stop').title = el('stop').ariaLabel = strings.stop
  el('clear').title = el('clear').ariaLabel = strings.clear
  el('settings').title = el('settings').ariaLabel = strings.openSettings
}

function renderState(): void {
  mic.dataset.on = String(listening)
  mic.ariaPressed = String(listening)
  mic.title = mic.ariaLabel = listening ? strings.micTurnOff : strings.micTurnOn
  bar.state(listening, strings.listening)
}

function addLine(
  kind: 'heard' | 'reply' | 'error' | 'note',
  text: string,
  { back = false, says = false } = {},
): void {
  if (kind === 'heard') bar.hearing()
  else if (kind !== 'note' && !back) bar.outcome(text, kind === 'error', says)
  const line = document.createElement('div')
  line.className = `line ${kind}`
  line.textContent = text
  log.append(line)
  while (log.childElementCount > 60) log.firstElementChild?.remove()
  log.scrollTop = log.scrollHeight
}

async function refreshStatus(): Promise<void> {
  const status = await api.status()
  docLine.textContent = status.document ?? strings.noDocument
  ready = status.ready
  bar.missing(ready ? '' : byokStrings(uiLang).voiceGap)
}

let partial: HTMLElement | null = null

function showPartial(text: string): void {
  if (!text) {
    partial?.remove()
    partial = null
    return
  }
  if (!partial) {
    partial = document.createElement('div')
    partial.className = 'line heard partial'
  }
  partial.textContent = text
  bar.hearing()
  log.append(partial)
  log.scrollTop = log.scrollHeight
}

function onEvent(event: VoiceEvent): void {
  switch (event.type) {
    case 'partial':
      showPartial(event.text)
      break
    case 'heard':
      showPartial('')
      addLine('heard', event.text)
      break
    case 'ignored':
      showPartial('')
      addLine('note', strings.stopped)
      break
    case 'reply':
      addLine('reply', event.text, event)
      break
    case 'front':
      bar.front(event.ready)
      break
    case 'back':
      bar.back(event)
      break
    case 'answered':
      bar.answered(event.key, event.yes, event.choices)
      break
    case 'open':
      bar.open()
      break
    case 'error':
      showPartial('')
      addLine('error', event.message, event)
      break
  }
}

function openMic(deviceId: string | null): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      // the model gets the raw signal: every stage of the call-style processing costs it accuracy
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      ...(deviceId ? { deviceId: { ideal: deviceId } } : {}),
    },
  })
}

const openProcessedMic = (deviceId: string | null): Promise<MediaStream> =>
  navigator.mediaDevices.getUserMedia({
    audio: deviceId ? { deviceId: { ideal: deviceId } } : true,
  })

// some Windows drivers open the raw capture and then deliver nothing but zeros
let rawIsSilent = false
let captureIsRaw = false

/** The raw capture, or the processed one where a driver refuses the raw one or gives no sound through it. */
async function openBestMic(deviceId: string | null): Promise<MediaStream> {
  captureIsRaw = !rawIsSilent
  if (rawIsSilent) return openProcessedMic(deviceId)
  try {
    return await openMic(deviceId)
  } catch (error) {
    captureIsRaw = false
    const name = error instanceof DOMException ? error.name : ''
    if (name === 'NotAllowedError' || name === 'NotFoundError') throw error
    console.warn('voice: raw microphone capture failed, opening the processed one', error)
    return openProcessedMic(deviceId)
  }
}

const SOUND_CHECK_MS = 3000
// below one step of a 16-bit sample: no microphone that is on is this quiet
const SILENCE = 1e-5
let soundCheck = 0

/** Fills the picker; resolves the device to switch to when `stream` is not on the preferred one. */
async function listMics(stream: MediaStream): Promise<string | null> {
  const mics = (await navigator.mediaDevices.enumerateDevices()).filter(
    (device) =>
      device.kind === 'audioinput' &&
      device.deviceId !== 'default' &&
      device.deviceId !== 'communications',
  )
  const current = stream.getAudioTracks()[0]?.getSettings().deviceId ?? ''
  const saved = localStorage.getItem(DEVICE_KEY)
  // a headset microphone runs over the narrow-band call link, which the model mishears
  const builtIn = mics.find((device) => /built-in|macbook|internal/i.test(device.label))
  const preferred =
    mics.find((device) => device.deviceId === saved)?.deviceId ?? builtIn?.deviceId ?? current
  deviceSelect.replaceChildren(
    ...mics.map((device) => new Option(device.label || strings.microphone, device.deviceId)),
  )
  deviceSelect.value = preferred
  deviceSelect.hidden = mics.length < 2
  return preferred && preferred !== current ? preferred : null
}

const ON_WINDOWS = navigator.userAgent.includes('Windows')

function micFailure(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return strings.micMissing
  if (name === 'NotReadableError' || name === 'AbortError') return strings.micBusy
  return ON_WINDOWS ? strings.micBlockedWindows : strings.micDenied
}

function toPcm16(samples: Float32Array): ArrayBuffer {
  const out = new Int16Array(samples.length)
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]!))
    out[i] = v < 0 ? v * 0x8000 : v * 0x7fff
  }
  return out.buffer
}

async function startListening(): Promise<void> {
  if (!(await api.micAccess())) {
    addLine('error', ON_WINDOWS ? strings.micBlockedWindows : strings.micDenied)
    return
  }
  let stream: MediaStream
  try {
    stream = await openBestMic(localStorage.getItem(DEVICE_KEY))
    const wanted = await listMics(stream)
    if (wanted) {
      stream.getTracks().forEach((track) => track.stop())
      stream = await openBestMic(wanted)
    }
  } catch (error) {
    const detail = error instanceof Error ? ` (${error.name}: ${error.message})` : ''
    addLine('error', micFailure(error) + detail)
    return
  }
  const track = stream.getAudioTracks()[0]
  addLine('note', track?.label ?? '')
  const context = new AudioContext({ sampleRate: VOICE_SAMPLE_RATE })
  void context.resume()
  let frames = 0
  let peak = 0
  window.clearTimeout(soundCheck)
  soundCheck = window.setTimeout(() => {
    if (audio?.context !== context || peak >= SILENCE) return
    if (frames > 0 && captureIsRaw) {
      rawIsSilent = true
      stopListening()
      begin()
      return
    }
    const detail = `${frames} frames, audio ${context.state}, track ${track?.readyState ?? 'none'}${track?.muted ? ' muted' : ''}${captureIsRaw ? '' : ', processed'}`
    addLine('error', `${strings.micSilent} (${detail})`)
  }, SOUND_CHECK_MS)
  // 1024 frames at 16 kHz = 64 ms
  const node = context.createScriptProcessor(1024, 1, 1)
  api.liveStart()
  node.onaudioprocess = (event) => {
    const input = event.inputBuffer.getChannelData(0)
    frames++
    let sum = 0
    for (const sample of input) {
      sum += sample * sample
      peak = Math.max(peak, Math.abs(sample))
    }
    api.liveFrame(toPcm16(input))
    bar.level(Math.min(1, Math.sqrt(Math.sqrt(sum / input.length)) * 5))
  }
  context.createMediaStreamSource(stream).connect(node)
  node.connect(context.destination)
  audio = { context, stream }
  listening = true
  api.listening(true)
  renderState()
}

function stopListening(): void {
  window.clearTimeout(soundCheck)
  audio?.stream.getTracks().forEach((track) => track.stop())
  void audio?.context.close()
  audio = null
  listening = false
  api.liveStop()
  bar.level(0)
  api.listening(false)
  renderState()
}

// the consent prompt can keep startListening pending: nothing else may start a second capture meanwhile
let pickedWhileStarting = false

function begin(): void {
  if (starting) return
  starting = true
  pickedWhileStarting = false
  void startListening().finally(() => {
    starting = false
    // a microphone was picked while this one was opening: which one it opened is not known
    if (listening && pickedWhileStarting) {
      stopListening()
      begin()
    }
  })
}

mic.addEventListener('click', () => {
  if (listening) stopListening()
  else if (ready) begin()
  else api.openSettings()
})
deviceSelect.addEventListener('change', () => {
  localStorage.setItem(DEVICE_KEY, deviceSelect.value)
  pickedWhileStarting = starting
  if (!listening || starting) return
  stopListening()
  begin()
})
el('form').addEventListener('submit', (event) => {
  event.preventDefault()
  const command = textInput.value.trim()
  if (!command) return
  if (!ready) return api.openSettings()
  textInput.value = ''
  api.text(command)
})
// the shortcut that brings the window forward is for typing or talking at once
window.addEventListener('focus', () => textInput.focus())
el('stop').addEventListener('click', () => api.stop())
el('settings').addEventListener('click', () => api.openSettings())
el('clear').addEventListener('click', () => {
  api.reset()
  partial = null
  log.replaceChildren()
})

api.onEvent(onEvent)
api.onLanguageChanged((lang) => {
  if (!isLang(lang)) return
  applyLanguage(lang)
  renderState()
  void refreshStatus()
})
applyLanguage(windowLang())
renderState()
void refreshStatus()
setInterval(() => void refreshStatus(), 5000)
