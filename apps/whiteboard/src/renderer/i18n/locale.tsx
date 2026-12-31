import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { builtInAiEnabled } from '@genoffice/ai-provider/browser'
import { AI_MODEL_PICKER_STRINGS } from '@genoffice/ui'
import { byokStrings, createI18n, htmlDir, htmlLang, type Lang, type Params } from '@genoffice/i18n'
import { appStrings, type StringKey } from './strings-app'

const translate = createI18n(appStrings)

export type { StringKey }
export type TFunc = (key: StringKey, params?: Params) => string

export function translateFor(lang: Lang): TFunc {
  return (key, params) => {
    if (builtInAiEnabled()) return translate(lang, key, params)
    if (key === 'aiSignedOut') return byokStrings(lang).needsProvider
    if (key === 'aiSignIn') return AI_MODEL_PICKER_STRINGS[lang].manage
    // the assistant is whichever model the user connected
    return translate(lang, key, params).replaceAll('Genspark', 'AI')
  }
}

export function applyDocumentLang(lang: Lang): void {
  document.documentElement.lang = htmlLang(lang)
  document.documentElement.dir = htmlDir(lang)
}

const LocaleContext = createContext<Lang>('en')

export function LocaleProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initial)
  useEffect(
    () =>
      window.whiteboard.onLanguage((next) => {
        applyDocumentLang(next)
        setLang(next)
      }),
    [],
  )
  return <LocaleContext.Provider value={lang}>{children}</LocaleContext.Provider>
}

export function useI18n(): { lang: Lang; t: TFunc } {
  const lang = useContext(LocaleContext)
  return { lang, t: translateFor(lang) }
}
