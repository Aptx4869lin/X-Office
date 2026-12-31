import {
  activeProvider,
  addAiSource,
  listAiSources,
  removeAiSource,
  selectAiSource,
} from '@genoffice/ai-provider/browser'
import type { AiSettings } from '@genoffice/ai-provider/browser'
import { aiSourceStrings } from '@genoffice/i18n'
import { Dropdown } from '@genoffice/ui'
import type { AiCatalogEntry } from '../../shared/home-api'
import { useI18n } from './locale'
import { ProviderLogo } from './provider-logos'
import './ai-sources.css'

/**
 * Head of the AI Model pane: every AI source the user set up, one of them in
 * use. Clicking a source uses it and opens it in the form below; like the rest
 * of the pane, nothing is stored before Save.
 */
export function AiSourcesSection({
  settings,
  catalog,
  onChange,
}: {
  settings: AiSettings
  catalog: AiCatalogEntry[]
  onChange: (settings: AiSettings) => void
}) {
  const { lang, t } = useI18n()
  const strings = aiSourceStrings(lang)
  /** false while the selected source still lacks its key or model */
  const ready = activeProvider(settings) === settings.provider
  return (
    <>
      <div className="set-field">
        <div className="set-field-text">
          <div className="set-field-stack">
            <div className="set-field-label">{strings.title}</div>
            <div className="set-field-desc">{strings.hint}</div>
          </div>
        </div>
        <Dropdown
          className="set-dd"
          // no option has this value, so the button reads as the action it is
          value={strings.add as string}
          ariaLabel={strings.add}
          options={catalog.map((c) => ({
            value: c.id as string,
            label: c.label,
            render: (
              <>
                <ProviderLogo id={c.id} />
                {c.label}
              </>
            ),
          }))}
          onPick={(id) => {
            const meta = catalog.find((c) => c.id === id)
            if (meta) onChange(addAiSource(settings, meta))
          }}
        />
      </div>
      <div className="set-ai-sources" role="radiogroup" aria-label={strings.title}>
        {listAiSources(settings, catalog).map((source) => (
          <div
            key={source.key}
            className={`set-ai-source${source.active ? ' active' : ''}`}
            data-source={source.key}
          >
            <button
              type="button"
              role="radio"
              aria-checked={source.active}
              className="set-ai-source-pick"
              onClick={() => {
                if (!source.active) onChange(selectAiSource(settings, source))
              }}
            >
              <ProviderLogo id={source.logo} />
              <span className="set-ai-source-name">{source.label}</span>
              <span className="set-ai-source-model">{source.model}</span>
              {source.active && ready && (
                <span className="set-ai-source-state">{strings.inUse}</span>
              )}
            </button>
            {source.removable && (
              <button
                type="button"
                className="set-btn"
                aria-label={`${t('setAiEndpointRemove')} ${source.label}`}
                onClick={() => onChange(removeAiSource(settings, source, catalog))}
              >
                {t('setAiEndpointRemove')}
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
