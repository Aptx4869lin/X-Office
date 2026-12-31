import { useRef, useState } from 'react'
import type { DragEvent, ReactElement } from 'react'
import { createAttachmentsSkill, type AgentSkill } from '@genoffice/agent-core'
import { createI18n, type Lang } from '@genoffice/i18n'
import type { ChatMessage } from '@genoffice/project-store'
import {
  AttachmentCardIcon,
  formatAttachmentSize,
  truncateCardName,
  type AttachedPicture,
  type AttachedPicturesState,
} from '@genoffice/ui'
import {
  addGivenFiles,
  ATTACHMENT_IMAGE_EXTS,
  joinAttachments,
  type AttachmentAddResult,
  type AttachmentMeta,
  type AttachmentsApi,
} from './index'
import { attachmentStrings } from './strings'
import './attachments.css'

const translate = createI18n(attachmentStrings)

const PICTURES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp'])

const fileOf = (base64: string, name: string, type: string) =>
  new File([Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))], name, { type })

/** What a message carries besides its text. */
export interface MessageAttachments {
  pictures: readonly AttachedPicture[]
  files: readonly AttachmentMeta[]
}

export const NO_ATTACHMENTS: MessageAttachments = { pictures: [], files: [] }

/** The attachments of a stored message that can still be named by their path. */
export const storedFiles = (stored: ChatMessage['attachments'] = []): AttachmentMeta[] =>
  stored.flatMap(({ path, name, ext, sizeBytes }) =>
    path ? [{ path, name, ext: ext ?? '', sizeBytes: sizeBytes ?? 0 }] : [],
  )

/** The files of the message being written, and those already sent in this chat. */
export function useAttachedFiles(api: AttachmentsApi, pictures: AttachedPicturesState) {
  const [files, setFiles] = useState<readonly AttachmentMeta[]>([])
  const [notice, setNotice] = useState('')
  const [adding, setAdding] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const now = useRef(files)
  /** the assistant can read these for the rest of the chat, by their place in the list */
  const sent = useRef<readonly AttachmentMeta[]>([])
  // bumped by New chat: files still being checked then belong to no message
  const round = useRef(0)
  const set = (next: readonly AttachmentMeta[]) => {
    now.current = next
    setFiles(next)
  }

  const add = async (request: Promise<AttachmentAddResult | null>) => {
    const started = round.current
    setNotice('')
    setAdding((count) => count + 1)
    try {
      const result = await request
      if (!result || started !== round.current) return
      const isPicture = (file: AttachmentMeta) => ATTACHMENT_IMAGE_EXTS.has(file.ext)
      set(
        joinAttachments(
          now.current,
          result.accepted.filter((file) => !isPicture(file)),
        ),
      )
      const problems = [...result.rejected]
      const drawn: File[] = []
      for (const { path, name } of result.accepted.filter(isPicture)) {
        const image = await api.readAttachmentImage(path)
        if (image.ok && image.base64) drawn.push(fileOf(image.base64, name, image.mime ?? ''))
        else problems.push(image.error ?? name)
      }
      if (started !== round.current) return
      setNotice(problems.join(' '))
      if (drawn.length > 0) pictures.paste(drawn)
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err))
    } finally {
      setAdding((count) => count - 1)
    }
  }

  /** a picture goes straight into the message, everything else through the main process */
  const addFiles = (given: File[]) => {
    const drawn = given.filter((file) => PICTURES.has(file.type))
    const others = given.filter((file) => !PICTURES.has(file.type))
    if (drawn.length > 0) pictures.paste(drawn)
    if (others.length > 0) void add(addGivenFiles(api, others))
  }

  return {
    files,
    notice,
    /** files are still being looked at: the message waits for them */
    adding: adding > 0,
    dragOver,
    pick: () => void add(api.pickAttachments()),
    paste: addFiles,
    remove: (path: string) => {
      set(now.current.filter((file) => file.path !== path))
      setNotice('')
    },
    /** what the box holds, for the message that leaves with it */
    take: (): MessageAttachments => {
      const taken = now.current
      set([])
      setNotice('')
      return { pictures: pictures.take(), files: taken }
    },
    /** back into an empty box, for a message that was stopped before its reply */
    putBack: (back: readonly AttachmentMeta[]) => {
      if (now.current.length === 0) set(back)
    },
    /** a message with these files is in the chat: from here on they can be read */
    markSent: (gone: readonly AttachmentMeta[]) => {
      sent.current = joinAttachments(sent.current, gone)
    },
    readable: () => sent.current,
    reset: () => {
      round.current += 1
      sent.current = []
      set([])
      setNotice('')
    },
    dropTarget: {
      onDragOver: (e: DragEvent) => {
        if (!e.dataTransfer.types.includes('Files')) return
        e.preventDefault()
        e.stopPropagation()
        setDragOver(true)
      },
      onDragLeave: (e: DragEvent) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false)
      },
      onDrop: (e: DragEvent) => {
        setDragOver(false)
        if (!e.dataTransfer.types.includes('Files')) return
        e.preventDefault()
        e.stopPropagation()
        addFiles(Array.from(e.dataTransfer.files))
      },
    },
  }
}

export function createAttachedFilesSkill(
  api: AttachmentsApi,
  list: () => readonly AttachmentMeta[],
  lang: () => Lang,
): AgentSkill {
  return createAttachmentsSkill({
    list,
    read: async (path, offset, maxChars) => {
      const result = await api.readAttachment(path, offset, maxChars)
      if (!result.ok) throw new Error(result.error ?? 'read failed')
      return {
        text: result.text ?? '',
        totalChars: result.totalChars ?? 0,
        offset: result.offset ?? 0,
      }
    },
    labels: {
      read: (name) => translate(lang(), 'readName', { name }),
      get invalid() {
        return translate(lang(), 'read')
      },
    },
  })
}

/** The files over the message being written, each with a button that takes it out. */
export function AttachedFiles({
  files,
  onRemove,
  lang,
}: {
  files: readonly AttachmentMeta[]
  onRemove: (path: string) => void
  lang: Lang
}): ReactElement | null {
  if (files.length === 0) return null
  const label = translate(lang, 'remove')
  return (
    <div className="ai-attachments">
      {files.map((file) => (
        <span key={file.path} className="ai-attachment-card" title={file.path}>
          <span className="ai-attachment-card-icon">
            <AttachmentCardIcon ext={file.ext} />
          </span>
          <span className="ai-attachment-card-meta">
            <span className="ai-attachment-card-name">{truncateCardName(file.name)}</span>
            <span className="ai-attachment-card-size">{formatAttachmentSize(file.sizeBytes)}</span>
          </span>
          <button
            type="button"
            className="ai-picture-remove"
            data-tip={label}
            aria-label={label}
            onClick={() => onRemove(file.path)}
          >
            <svg width="16" height="16" viewBox="0 0 32 32" aria-hidden>
              <path
                d="M24 9.4L22.6 8L16 14.6L9.4 8L8 9.4l6.6 6.6L8 22.6L9.4 24l6.6-6.6l6.6 6.6l1.4-1.4l-6.6-6.6L24 9.4z"
                fill="currentColor"
              />
            </svg>
          </button>
        </span>
      ))}
    </div>
  )
}
