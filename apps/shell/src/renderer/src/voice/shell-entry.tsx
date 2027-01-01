import { builtInAiEnabled } from '@genoffice/ai-provider/browser'
import { byokStrings } from '@genoffice/i18n'
import { useEffect, useState } from 'react'
import { VOICE_SUMMON_SHORTCUT, type VoiceShellApi } from '../../../shared/voice-shell-api'
import { useI18n, type TFunc } from '../locale'
import { voiceUiStrings } from './i18n/strings-voice-ui'
import { shortcutLabel } from '../../../shared/voice-prefs'
import { VoiceModelsSettings } from './VoiceModelsSettings'
import { VoiceOwnVoiceSettings } from './VoiceOwnVoiceSettings'
import { VoicePrefsSettings } from './VoicePrefsSettings'
import './shell-entry.css'

// Voice, as the shell window sees it: the Settings page (the user's own voice, then voice
// control) and, while voice control is on, a microphone button in the tab bar.

const api = (): VoiceShellApi | undefined =>
  (window as unknown as { genofficeVoiceShell?: VoiceShellApi }).genofficeVoiceShell

function useVoiceEnabled(): [boolean, (on: boolean) => void] {
  const [enabled, setEnabled] = useState(false)
  useEffect(() => {
    let alive = true
    void api()
      ?.getEnabled()
      .then((on) => {
        if (alive) setEnabled(on)
      })
    const off = api()?.onEnabledChanged(setEnabled)
    return () => {
      alive = false
      off?.()
    }
  }, [])
  return [enabled, (on) => void api()?.setEnabled(on).then(setEnabled)]
}

export function VoiceSettingsSection({
  t,
  languages,
}: {
  t: TFunc
  /** the app's languages by their own names: the passage for the user's own voice is read in one */
  languages: ReadonlyArray<{ value: string; label: string }>
}) {
  const [enabled, setEnabled] = useVoiceEnabled()
  const { lang } = useI18n()
  if (!api()) return null
  return (
    <>
      {builtInAiEnabled() && <VoiceOwnVoiceSettings api={api()!} languages={languages} />}
      <div className="set-pane-subhead set-voice-models-head">
        <h4 className="set-pane-subtitle">{t('setVoiceControl')}</h4>
      </div>
      <div className="set-field">
        <div className="set-field-text">
          <div className="set-field-desc">
            {builtInAiEnabled() ? t('setVoiceControlDesc') : byokStrings(lang).voiceDesc}
          </div>
        </div>
        <button
          className="set-switch"
          role="switch"
          aria-checked={enabled}
          aria-label={t('setVoiceControl')}
          onClick={() => setEnabled(!enabled)}
        />
      </div>
      {enabled && <VoiceModelsSettings api={api()!} />}
      {enabled && <VoicePrefsSettings api={api()!} />}
    </>
  )
}

export function VoiceTabButton() {
  const [enabled] = useVoiceEnabled()
  const [shortcut, setShortcut] = useState(VOICE_SUMMON_SHORTCUT)
  useEffect(() => {
    let alive = true
    const show = (state: { shortcut: string; shortcutBound: boolean }): void => {
      if (alive) setShortcut(state.shortcutBound ? state.shortcut : '')
    }
    // read again when it is turned on: that is when the shortcut is bound
    if (enabled) void api()?.getPrefs().then(show)
    const off = api()?.onPrefsChanged(show)
    return () => {
      alive = false
      off?.()
    }
  }, [enabled])
  const [open, setOpen] = useState(false)
  useEffect(() => {
    let alive = true
    void api()
      ?.getWindowOpen()
      .then((now) => {
        if (alive) setOpen(now)
      })
    const off = api()?.onWindowOpenChanged(setOpen)
    return () => {
      alive = false
      off?.()
    }
  }, [])
  const [listening, setListening] = useState(false)
  useEffect(() => api()?.onListeningChanged(setListening), [])
  const title = voiceUiStrings(useI18n().lang).windowTitle
  const mac = navigator.platform.startsWith('Mac')
  const label = shortcut ? `${title} (${shortcutLabel(shortcut, mac)})` : title
  if (!enabled) return null
  return (
    <button
      className={`tab-voice-btn${open ? ' tab-voice-btn-on' : ''}${listening ? ' tab-voice-btn-live' : ''}`}
      title={label}
      aria-label={label}
      onClick={() => api()?.showWindow()}
    >
      <svg
        className="tab-voice-wave"
        width="18"
        height="18"
        viewBox="0 0 18 18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M2.5 7.5v3" />
        <path d="M6.8 3.5v11" />
        <path d="M11.2 5.8v6.4" />
        <path d="M15.5 7.5v3" />
      </svg>
    </button>
  )
}
