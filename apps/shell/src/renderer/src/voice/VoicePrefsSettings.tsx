import { useEffect, useState, type KeyboardEvent } from 'react'
import { shortcutFromKey, shortcutLabel } from '../../../shared/voice-prefs'
import {
  VOICE_SUMMON_SHORTCUT,
  type VoicePrefs,
  type VoicePrefsState,
  type VoiceShellApi,
} from '../../../shared/voice-shell-api'
import { useI18n } from '../locale'
import { voiceUiStrings } from './i18n/strings-voice-ui'
import { Row } from './Row'

// Under the voice model: the shortcut that calls up the voice window.

const mac = navigator.platform.startsWith('Mac')

export function VoicePrefsSettings({ api }: { api: VoiceShellApi }) {
  const s = voiceUiStrings(useI18n().lang)
  const [state, setState] = useState<VoicePrefsState | null>(null)
  const [recording, setRecording] = useState(false)

  useEffect(() => {
    let alive = true
    void api.getPrefs().then((loaded) => {
      if (alive) setState(loaded)
    })
    const off = api.onPrefsChanged(setState)
    return () => {
      alive = false
      off()
    }
  }, [api])

  if (!state) return null
  const save = (change: Partial<VoicePrefs>) => void api.setPrefs(change).then(setState)

  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Tab') return
    event.preventDefault()
    if (event.key === 'Escape') return event.currentTarget.blur()
    const shortcut = shortcutFromKey(event.nativeEvent, mac)
    if (!shortcut) return
    save({ shortcut })
    event.currentTarget.blur()
  }

  return (
    <div className="set-voice-prefs">
      <div className="set-pane-subhead set-voice-head">
        <h4 className="set-pane-subtitle">{s.prefsTitle}</h4>
      </div>
      <Row label={s.shortcut} desc={state.shortcutBound ? s.shortcutHint : undefined}>
        <span className="set-voice-shortcut">
          <input
            className="set-input"
            readOnly
            aria-label={s.shortcut}
            aria-invalid={!state.shortcutBound}
            value={recording ? '' : shortcutLabel(state.shortcut, mac)}
            placeholder={s.shortcutPress}
            onFocus={() => setRecording(true)}
            onBlur={() => setRecording(false)}
            onKeyDown={onKey}
          />
          {state.shortcut !== VOICE_SUMMON_SHORTCUT && (
            <button className="set-btn" onClick={() => save({ shortcut: VOICE_SUMMON_SHORTCUT })}>
              {s.shortcutReset}
            </button>
          )}
        </span>
      </Row>
      {!state.shortcutBound && (
        <div className="set-field-desc set-ai-note set-voice-warn" role="alert">
          {s.shortcutTaken}
        </div>
      )}
    </div>
  )
}
