import type { zh } from './zh'

export const pl = {
  windowTitle: 'Sterowanie głosem',
  micTurnOn: 'Włącz mikrofon',
  micTurnOff: 'Wyłącz mikrofon',
  listening: 'Słucham',
  noDocument: 'Brak otwartego dokumentu',
  micDenied: 'Odmówiono dostępu do mikrofonu.',
  micMissing: 'Nie znaleziono mikrofonu. Podłącz mikrofon i spróbuj ponownie.',
  micBusy: 'Nie można otworzyć mikrofonu. Być może używa go inna aplikacja.',
  micSilent:
    'Z mikrofonu nie dochodzi żaden dźwięk. Sprawdź, czy nie jest wyciszony, lub wybierz inny.',
  micBlockedWindows:
    'System Windows blokuje mikrofon. Zezwól aplikacjom klasycznym na dostęp w obszarze Ustawienia > Prywatność i zabezpieczenia > Mikrofon.',
  microphone: 'Mikrofon',
  placeholder: 'Albo wpisz polecenie',
  send: 'Wyślij',
  stop: 'Zatrzymaj bieżące zadanie',
  clear: 'Wyczyść rozmowę',
  openSettings: 'Ustawienia sterowania głosem',
  stopped: 'Zatrzymano.',
  prefsTitle: 'Preferencje sterowania głosem',
  shortcut: 'Skrót',
  shortcutHint:
    'Przywołuje okno głosowe z dowolnej aplikacji. Kliknij, a potem naciśnij wybrane klawisze.',
  shortcutPress: 'Naciśnij klawisze…',
  shortcutTaken: 'Tego skrótu używa inna aplikacja.',
  shortcutReset: 'Resetuj',
} satisfies Record<keyof typeof zh, string>
