import { createAttachmentsSkill, type AgentSkill } from '@genoffice/agent-core'
import type { AttachmentMeta } from '../../shared/desktop-api'
import { t } from '../i18n/locale'

/** the shared attachments skill over this app's bridge (parsing happens in the main process) */
export function createFilesSkill(getAttachments: () => readonly AttachmentMeta[]): AgentSkill {
  return createAttachmentsSkill({
    list: getAttachments,
    read: async (path, offset, maxChars) => {
      const result = await window.desktopApi.readAttachment(path, offset, maxChars)
      if (!result.ok) throw new Error(result.error ?? 'read failed')
      return {
        text: result.text ?? '',
        totalChars: result.totalChars ?? 0,
        offset: result.offset ?? 0,
      }
    },
    labels: {
      read: (name) => t('aiToolReadFile', { name }),
      image: (name) => t('aiToolImageAttachment', { name }),
      invalid: t('aiToolReadAttachment'),
    },
  })
}
