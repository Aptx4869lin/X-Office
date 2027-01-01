import { useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { useDismissablePopover } from '@genoffice/ui'

export interface ThreadTexts {
  list: string
  create: string
  /** where conversations are kept */
  kept: string
  exportAll: string
  exportOne(label: string): string
  remove(label: string): string
}

const Glyph = ({ d, size = 16 }: { d: string; size?: number }): ReactElement => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
)
const DOWNLOAD = 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14'

/**
 * The conversations of a narrow panel in one line: the open one, which drops the
 * list of all down, and a button for a new one.
 */
export function NotionThreads({
  threads,
  active,
  title,
  texts,
  onOpen,
  onCreate,
  onExport,
  onRemove,
}: {
  threads: readonly { chatId: string; label: string }[]
  active: string
  /** the open conversation's name; empty while it has no question */
  title: string
  texts: ThreadTexts
  onOpen: (chatId: string) => void
  onCreate: () => void
  /** without an id: all of them */
  onExport: (chatId?: string) => void
  onRemove: (chatId: string, label: string) => void
}): ReactElement {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const close = (): void => setOpen(false)
  useDismissablePopover(open, close, {
    inside: () => [button.current, menu.current],
    escape: true,
  })
  return (
    <div className="ntn-threads">
      <button
        ref={button}
        type="button"
        className="ntn-threads-open"
        aria-expanded={open}
        aria-label={`${texts.list}: ${title || texts.create}`}
        disabled={threads.length === 0}
        onClick={() => setOpen(!open)}
      >
        <span>{title || texts.create}</span>
        {threads.length > 0 && <Glyph d="M7 10l5 5 5-5" size={14} />}
      </button>
      <button
        type="button"
        className="ntn-threads-new"
        aria-label={texts.create}
        data-tip={texts.create}
        disabled={!title}
        onClick={onCreate}
      >
        <Glyph d="M12 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19h11a1.5 1.5 0 0 0 1.5-1.5V12M18.4 4.2a1.6 1.6 0 0 1 2.3 2.3L13 14.2l-3 .8.8-3z" />
      </button>
      {open && threads.length > 0 && (
        <div ref={menu} className="ntn-threads-menu" role="group" aria-label={texts.list}>
          <div className="ntn-threads-list">
            {threads.map(({ chatId, label }) => (
              <div key={chatId} className="ntn-thread">
                <button
                  type="button"
                  className="ntn-thread-name"
                  aria-current={chatId === active}
                  title={label}
                  onClick={() => {
                    close()
                    if (chatId !== active) onOpen(chatId)
                  }}
                >
                  {label}
                </button>
                <button
                  type="button"
                  className="ntn-thread-act"
                  aria-label={texts.exportOne(label)}
                  data-tip={texts.exportOne(label)}
                  onClick={() => onExport(chatId)}
                >
                  <Glyph d={DOWNLOAD} size={14} />
                </button>
                <button
                  type="button"
                  className="ntn-thread-act ntn-thread-remove"
                  aria-label={texts.remove(label)}
                  data-tip={texts.remove(label)}
                  onClick={() => onRemove(chatId, label)}
                >
                  <Glyph
                    d="M5 7h14M10 7V5h4v2M7 7l.8 12h8.4L17 7M10.3 10.5v5M13.7 10.5v5"
                    size={14}
                  />
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="ntn-threads-all" onClick={() => onExport()}>
            <Glyph d={DOWNLOAD} size={14} />
            {texts.exportAll}
          </button>
          <p>{texts.kept}</p>
        </div>
      )}
    </div>
  )
}
