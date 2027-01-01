import type { ReactNode } from 'react'

/** One setting: what it is, and its control. */
export function Row({
  label,
  desc,
  children,
}: {
  label: string
  desc?: string
  children: ReactNode
}) {
  return (
    <div className="set-field">
      <div className="set-field-text">
        <div className="set-field-stack">
          <div className="set-field-label">{label}</div>
          {desc && <div className="set-field-desc">{desc}</div>}
        </div>
      </div>
      {children}
    </div>
  )
}
