import { byokStrings } from '@genoffice/i18n'
import { useEffect, useState } from 'react'
import type { VoiceModel, VoicePrefsState, VoiceShellApi } from '../../../shared/voice-shell-api'
import { useI18n } from '../locale'
import { Row } from './Row'

// Under the Voice control switch: the model that listens, and its key.

type Status = { kind: 'ok' | 'err' | 'testing'; text: string }

export function VoiceModelSettings({ api }: { api: VoiceShellApi }) {
  const { lang, t } = useI18n()
  const s = byokStrings(lang)
  const [state, setState] = useState<VoicePrefsState | null>(null)
  const [draft, setDraft] = useState<VoiceModel>({ apiKey: '', model: '' })
  const [status, setStatus] = useState<Status | null>(null)

  useEffect(() => {
    let alive = true
    void api.getPrefs().then((loaded) => {
      if (!alive) return
      setState(loaded)
      setDraft({ apiKey: loaded.apiKey, model: loaded.model })
    })
    return () => {
      alive = false
    }
  }, [api])

  if (!state) return null
  const dirty = draft.apiKey !== state.apiKey || draft.model !== state.model
  const usable = Boolean(draft.apiKey) || state.keyElsewhere
  const shown: Status | null = status ?? (usable ? null : { kind: 'err', text: s.notSet })

  const change = (next: Partial<VoiceModel>) => {
    setDraft({ ...draft, ...next })
    setStatus(null)
  }
  const test = async () => {
    setStatus({ kind: 'testing', text: t('setAiTesting') })
    const fault = await api
      .testModel(draft)
      .catch((error: unknown) => String(error) || t('setAiTestFail'))
    setStatus(fault ? { kind: 'err', text: fault } : { kind: 'ok', text: t('setAiTestOk') })
  }
  const save = async () => {
    setState(await api.setPrefs(draft))
    setStatus({ kind: 'ok', text: t('setAiSaved') })
  }

  return (
    <div className="set-voice-model">
      <div className="set-pane-subhead set-voice-head">
        <h4 className="set-pane-subtitle">{s.voiceModel}</h4>
        {shown && (
          <span
            className={`set-ai-status ${shown.kind}`}
            role="status"
            title={shown.kind === 'err' ? shown.text : undefined}
          >
            {shown.kind === 'testing' && <span className="set-ai-spin" aria-hidden="true" />}
            <span className="set-ai-status-text">{shown.text}</span>
          </span>
        )}
        <span className="set-voice-gap" />
        <button
          className="set-btn"
          disabled={!usable || status?.kind === 'testing'}
          onClick={() => void test()}
        >
          {t('setAiTest')}
        </button>
        <button className="set-btn primary" disabled={!dirty} onClick={() => void save()}>
          {t('setAiSave')}
        </button>
      </div>
      <div className="set-field-desc set-ai-note">{s.voiceNote}</div>
      <Row
        label={`Gemini ${t('setAiApiKey')}`}
        desc={state.keyElsewhere ? s.voiceElsewhere : t('setAiKeyHint')}
      >
        <input
          id="set-voice-key"
          className="set-input"
          type="password"
          value={draft.apiKey}
          placeholder="AIza…"
          spellCheck={false}
          autoComplete="off"
          aria-label={`Gemini ${t('setAiApiKey')}`}
          onChange={(event) => change({ apiKey: event.target.value.trim() })}
        />
      </Row>
      <Row label={t('setAiModelId')}>
        <input
          id="set-voice-model"
          className="set-input"
          value={draft.model}
          placeholder="gemini-4-live"
          spellCheck={false}
          autoComplete="off"
          aria-label={t('setAiModelId')}
          onChange={(event) => change({ model: event.target.value.trim() })}
        />
      </Row>
    </div>
  )
}
