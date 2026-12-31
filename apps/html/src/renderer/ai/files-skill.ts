import { createAttachmentsSkill, type AgentSkill } from '@genoffice/agent-core'
import type { AttachmentMeta } from '../../shared/ipc'
import { t } from '../i18n/locale'

const IMAGE_USE =
  'To place an attached image INTO the page, reference it as attachment://<file name> in apply_ops (set_attr src, an <img> in insert_html, or a CSS url()); the app swaps in the real file. Never type base64 or data: URLs into tool arguments and never ask the user to paste base64 — ask for the image file as an attachment instead.'

/** the shared attachments skill over this app's bridge (parsing happens in the main process) */
export function createFilesSkill(getAttachments: () => AttachmentMeta[]): AgentSkill {
  return createAttachmentsSkill({
    list: getAttachments,
    read: async (path, offset, maxChars) => {
      const result = await window.htmlApi.readAttachment(path, offset, maxChars)
      if (!result.ok) throw new Error(result.error ?? 'read failed')
      return {
        text: result.text ?? '',
        totalChars: result.totalChars ?? 0,
        offset: result.offset ?? 0,
      }
    },
    imageUse: IMAGE_USE,
    labels: {
      read: (name) => t('aiSumReadAttachmentName', { name }),
      image: (name) => t('aiSumImageAttachment', { name }),
      invalid: t('aiSumReadAttachment'),
    },
  })
}
