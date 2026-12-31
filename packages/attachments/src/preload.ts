import { ipcRenderer, webUtils } from 'electron'
import { ATTACHMENT_CHANNELS, type AttachmentsApi } from './index'

/** spread into the api an app's preload exposes */
export const attachmentsApi: AttachmentsApi = {
  pickAttachments: () => ipcRenderer.invoke(ATTACHMENT_CHANNELS.pick),
  addAttachmentPaths: (paths) => ipcRenderer.invoke(ATTACHMENT_CHANNELS.add, paths),
  addPastedFile: (data, ext, name) =>
    ipcRenderer.invoke(ATTACHMENT_CHANNELS.addPasted, data, ext, name),
  readAttachment: (path, offset, maxChars) =>
    ipcRenderer.invoke(ATTACHMENT_CHANNELS.read, path, offset, maxChars),
  readAttachmentImage: (path) => ipcRenderer.invoke(ATTACHMENT_CHANNELS.readImage, path),
  getPathForFile: (file) => webUtils.getPathForFile(file),
}
