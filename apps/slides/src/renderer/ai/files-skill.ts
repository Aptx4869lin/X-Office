import { createAttachmentsSkill, type AgentSkill } from '@genoffice/agent-core'
import type { AttachmentMeta } from '../../shared/ipc'
import { t } from '../i18n/locale'

const IMAGE_USE =
  'To PLACE an attached image on a slide, call insert_web_image (or replace_image) with url=attachment://<file name> so the original file is embedded as-is — never recreate it with generate_image.'

/** the shared attachments skill over this app's bridge (parsing happens in the main process) */
export function createFilesSkill(
  getAttachments: () => AttachmentMeta[],
  /** Called on each successful text read — lets the deck generator gate on unread attachments */
  onTextRead?: (path: string) => void,
): AgentSkill {
  return createAttachmentsSkill({
    list: getAttachments,
    read: async (path, offset, maxChars) => {
      const result = await window.desktop.readAttachment(path, offset, maxChars)
      if (!result.ok) throw new Error(result.error ?? 'read failed')
      return {
        text: result.text ?? '',
        totalChars: result.totalChars ?? 0,
        offset: result.offset ?? 0,
      }
    },
    imageUse: IMAGE_USE,
    ...(onTextRead ? { onRead: onTextRead } : {}),
    labels: {
      read: (name) => t('aiSumReadAttachmentName', { name }),
      image: (name) => t('aiSumImageAttachment', { name }),
      invalid: t('aiSumReadAttachment'),
    },
  })
}
