import { aboutOrigin } from '@genoffice/i18n'
import { genoffice } from '../../../../../fork/brand/version.json'
import { useI18n } from './locale'

/** Settings › About: our version and the project the app is built on. */
export function AboutRows({ version }: { version: string }) {
  const { lang, t } = useI18n()
  const origin = aboutOrigin(lang, genoffice)
  return (
    <>
      {[
        { label: t('versionLabel'), value: version || '—' },
        { label: origin.label, value: origin.text },
      ].map(({ label, value }) => (
        <div className="set-field" key={label}>
          <div className="set-field-text">
            <div className="set-field-label">{label}</div>
            <div className="set-field-value">{value}</div>
          </div>
        </div>
      ))}
    </>
  )
}
