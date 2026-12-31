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
import type { AttachedFile, AttachmentAddResult } from '../../shared/attachments'
import { attachedFileStrings } from './attached-file-strings'
import './attached-files.css'

const translate = createI18n(attachedFileStrings)

/** What a message carries besides its text. */
export interface MessageAttachments {
  pictures: readonly AttachedPicture[]
  files: readonly AttachedFile[]
}

export const NO_ATTACHMENTS: MessageAttachments = { pictures: [], files: [] }

const joined = (a: readonly AttachedFile[], b: readonly AttachedFile[]): AttachedFile[] => {
  const seen = new Set(a.map((file) => file.path))
  return [...a, ...b.filter((file) => !seen.has(file.path))]
}

/** The attachments of a stored message that can still be named by their path. */
export const storedFiles = (stored: ChatMessage['attachments'] = []): AttachedFile[] =>
  stored.flatMap(({ path, name, ext, sizeBytes }) =>
    path ? [{ path, name, ext: ext ?? '', sizeBytes: sizeBytes ?? 0 }] : [],
  )

/** The files of the message being written, and those already sent in this chat. */
export function useAttachedFiles(pictures: AttachedPicturesState) {
  const [files, setFiles] = useState<readonly AttachedFile[]>([])
  const [notice, setNotice] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const now = useRef(files)
  /** the assistant can read these for the rest of the chat, by their place in the list */
  const sent = useRef<readonly AttachedFile[]>([])
  // bumped by New chat: files still being checked then belong to no message
  const round = useRef(0)
  const set = (next: readonly AttachedFile[]) => {
    now.current = next
    setFiles(next)
  }

  const add = async (request: Promise<AttachmentAddResult | null>) => {
    const started = round.current
    setNotice('')
    try {
      const result = await request
      if (!result || started !== round.current) return
      set(joined(now.current, result.files))
      setNotice(result.rejected.join(' '))
      if (result.pictures.length > 0) {
        pictures.paste(
          result.pictures.map(
            ({ name, mime, bytes }) =>
              new File([bytes as Uint8Array<ArrayBuffer>], name, { type: mime }),
          ),
        )
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err))
    }
  }

  /** pictures join the pasted ones, everything else is attached by its path */
  const addFiles = (given: File[]) => {
    const paths: string[] = []
    const others: File[] = []
    for (const file of given) {
      const path = file.type.startsWith('image/') ? '' : window.markdownApi.getPathForFile(file)
      if (path) paths.push(path)
      else others.push(file)
    }
    if (others.length > 0) pictures.paste(others)
    if (paths.length > 0) void add(window.markdownApi.addAttachments(paths))
  }

  return {
    files,
    notice,
    dragOver,
    pick: () => void add(window.markdownApi.pickAttachments()),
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
    /** a message with these files is in the chat: from here on they can be read */
    markSent: (gone: readonly AttachedFile[]) => {
      sent.current = joined(sent.current, gone)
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
  list: () => readonly AttachedFile[],
  lang: () => Lang,
): AgentSkill {
  return createAttachmentsSkill({
    list,
    read: async (path, offset, maxChars) => {
      const result = await window.markdownApi.readAttachment(path, offset, maxChars)
      if (!result.ok) throw new Error(result.error)
      return result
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
  files: readonly AttachedFile[]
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
