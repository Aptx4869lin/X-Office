import { useCallback, useRef } from 'react'
import type { NotionPage } from '@genoffice/notion'
import { NotionTab } from '@genoffice/notion/react'
import { KbAskPanel } from './KbAskPanel'
import { useI18n } from './locale'

/** The Notion tab (?mode=notion): Notion's web app with Ask AI beside it. */
export function NotionScreen(): React.JSX.Element {
  const { lang } = useI18n()
  const page = useRef<NotionPage | null>(null)
  const onPage = useCallback((next: NotionPage | null) => {
    page.current = next
  }, [])
  return (
    <NotionTab lang={lang} api={window.notionApi!} onPage={onPage}>
      <KbAskPanel
        notionPage={() => page.current}
        onOpenPath={(path, at) =>
          void window.aiOffice.openPath(path, at !== undefined ? { page: at } : undefined)
        }
        onGoToRecents={() => {}}
        onOpenModelSettings={openModelSettings}
      />
    </NotionTab>
  )
}

const openModelSettings = (): void => void window.aiOffice.openModelSettings()
