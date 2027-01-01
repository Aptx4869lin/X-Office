import type { zh } from './zh'

export const hu = {
  windowTitle: 'Hangvezérlés',
  micTurnOn: 'Mikrofon bekapcsolása',
  micTurnOff: 'Mikrofon kikapcsolása',
  listening: 'Figyel',
  noDocument: 'Nincs megnyitott dokumentum',
  micDenied: 'A mikrofonhoz való hozzáférés megtagadva.',
  micMissing: 'Nem található mikrofon. Csatlakoztasson egyet, majd próbálja újra.',
  micBusy: 'A mikrofont nem sikerült megnyitni. Lehet, hogy egy másik alkalmazás használja.',
  micSilent:
    'A mikrofonból nem érkezik hang. Ellenőrizze, hogy nincs-e némítva, vagy válasszon másikat.',
  micBlockedWindows:
    'A Windows blokkolja a mikrofont. Engedélyezze az asztali alkalmazások számára a Gépház > Adatvédelem és biztonság > Mikrofon menüben.',
  microphone: 'Mikrofon',
  placeholder: 'Vagy írj be egy parancsot',
  send: 'Küldés',
  stop: 'Aktuális feladat leállítása',
  clear: 'Beszélgetés törlése',
  openSettings: 'A hangvezérlés beállításai',
  stopped: 'Leállítva.',
  prefsTitle: 'Hangvezérlés beállításai',
  shortcut: 'Billentyűparancs',
  shortcutHint:
    'Bármely alkalmazásból előhozza a hangablakot. Kattintson, majd nyomja le a kívánt billentyűket.',
  shortcutPress: 'Nyomja le a billentyűket…',
  shortcutTaken: 'Ezt a billentyűparancsot egy másik alkalmazás használja.',
  shortcutReset: 'Visszaállítás',
} satisfies Record<keyof typeof zh, string>
