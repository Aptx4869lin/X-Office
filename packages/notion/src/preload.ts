import { ipcRenderer } from 'electron'
import { NOTION_CHANNELS as CHANNELS, type NotionApi } from './index'

const listen =
  <T>(channel: string) =>
  (handler: (value: T) => void): (() => void) => {
    const listener = (_event: unknown, value: T): void => handler(value)
    ipcRenderer.on(channel, listener)
    return () => ipcRenderer.removeListener(channel, listener)
  }

/** exposed as `window.notionApi` */
export const notionApi: NotionApi = {
  status: () => ipcRenderer.invoke(CHANNELS.status),
  ready: () => ipcRenderer.invoke(CHANNELS.ready),
  onStatus: listen(CHANNELS.statusChanged),
  connect: () => ipcRenderer.invoke(CHANNELS.connect),
  cancelConnect: () => ipcRenderer.invoke(CHANNELS.cancelConnect),
  disconnect: () => ipcRenderer.invoke(CHANNELS.disconnect),
  call: (request) => ipcRenderer.invoke(CHANNELS.call, request),
  cancelCall: (callId) => ipcRenderer.send(CHANNELS.cancelCall, callId),
  undo: (changes, force) => ipcRenderer.invoke(CHANNELS.undo, changes, force),
  onApproval: listen(CHANNELS.approval),
  onApprovalGone: listen(CHANNELS.approvalGone),
  answer: (id, allow, remember) => ipcRenderer.send(CHANNELS.answer, id, allow, remember),
  canRead: (pageId) => ipcRenderer.invoke(CHANNELS.canRead, pageId),
  openTab: () => ipcRenderer.invoke(CHANNELS.openTab),
  siteState: () => ipcRenderer.invoke(CHANNELS.siteState),
  onSiteState: listen(CHANNELS.siteStateChanged),
  setSiteBounds: (bounds) => ipcRenderer.send(CHANNELS.siteBounds, bounds),
  siteCommand: (command) => ipcRenderer.send(CHANNELS.siteCommand, command),
}
