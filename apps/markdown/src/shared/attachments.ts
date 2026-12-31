/** Files the user gives the AI panel: documents are read as text on request, pictures go to the model as pictures. */

export const ATTACHMENT_CHANNELS = {
  pick: 'markdown:attachments-pick',
  add: 'markdown:attachments-add',
  read: 'markdown:attachments-read',
} as const

export interface AttachedFile {
  path: string
  name: string
  /** lowercased, without the dot */
  ext: string
  sizeBytes: number
}

export interface PickedPicture {
  name: string
  mime: string
  bytes: Uint8Array
}

export interface AttachmentAddResult {
  files: AttachedFile[]
  /** pictures chosen in the file dialog: they join the ones pasted into the box */
  pictures: PickedPicture[]
  /** why a file was left out, one localized line each */
  rejected: string[]
}

export type AttachmentReadResult =
  { ok: true; text: string; totalChars: number; offset: number } | { ok: false; error: string }

export interface AttachmentsApi {
  /** the file dialog; null when it was cancelled */
  pickAttachments(): Promise<AttachmentAddResult | null>
  /** files dropped on the panel or pasted into it, by path */
  addAttachments(paths: string[]): Promise<AttachmentAddResult>
  /** one slice of a file's text */
  readAttachment(path: string, offset: number, maxChars: number): Promise<AttachmentReadResult>
  /** local path of a dropped or pasted File, '' when it has none */
  getPathForFile(file: File): string
}
