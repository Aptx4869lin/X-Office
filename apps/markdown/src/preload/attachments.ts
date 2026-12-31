import { ipcRenderer, webUtils } from 'electron'
import { ATTACHMENT_CHANNELS, type AttachmentsApi } from '../shared/attachments'

export const attachmentsApi: AttachmentsApi = {
  pickAttachments: () => ipcRenderer.invoke(ATTACHMENT_CHANNELS.pick),
  addAttachments: (paths) => ipcRenderer.invoke(ATTACHMENT_CHANNELS.add, paths),
  readAttachment: (path, offset, maxChars) =>
    ipcRenderer.invoke(ATTACHMENT_CHANNELS.read, path, offset, maxChars),
  getPathForFile: (file) => webUtils.getPathForFile(file),
}
