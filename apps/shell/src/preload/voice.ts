import { contextBridge, ipcRenderer } from 'electron'
import type { IpcRendererEvent } from 'electron'
import { VOICE_CHANNELS, type VoiceEvent, type VoiceWindowApi } from '../shared/voice-api'

const api: VoiceWindowApi = {
  status: () => ipcRenderer.invoke(VOICE_CHANNELS.status),
  micAccess: () => ipcRenderer.invoke(VOICE_CHANNELS.micAccess),
  liveStart: () => ipcRenderer.send(VOICE_CHANNELS.liveStart),
  liveFrame: (pcm) => ipcRenderer.send(VOICE_CHANNELS.liveFrame, pcm),
  liveStop: () => ipcRenderer.send(VOICE_CHANNELS.liveStop),
  layout: (height) => ipcRenderer.invoke(VOICE_CHANNELS.layout, height),
  reply: (key, reply) => ipcRenderer.send(VOICE_CHANNELS.reply, key, reply),
  listening: (on) => ipcRenderer.send(VOICE_CHANNELS.listening, on),
  text: (command) => ipcRenderer.send(VOICE_CHANNELS.text, command),
  stop: () => ipcRenderer.send(VOICE_CHANNELS.stop),
  reset: () => ipcRenderer.send(VOICE_CHANNELS.reset),
  openSettings: () => ipcRenderer.send(VOICE_CHANNELS.openSettings),
  onEvent(handler) {
    const listener = (_event: IpcRendererEvent, event: VoiceEvent) => handler(event)
    ipcRenderer.on(VOICE_CHANNELS.event, listener)
    return () => ipcRenderer.removeListener(VOICE_CHANNELS.event, listener)
  },
  onLanguageChanged(handler) {
    const listener = (_event: IpcRendererEvent, lang: string) => handler(lang)
    ipcRenderer.on('app:language-changed', listener)
    return () => ipcRenderer.removeListener('app:language-changed', listener)
  },
}

contextBridge.exposeInMainWorld('genofficeVoice', api)
