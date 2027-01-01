import type { zh } from './zh'

export const it = {
  windowTitle: 'Controllo vocale',
  micTurnOn: 'Attiva il microfono',
  micTurnOff: 'Disattiva il microfono',
  listening: 'In ascolto',
  noDocument: 'Nessun documento aperto',
  micDenied: 'L\u2019accesso al microfono è stato negato.',
  micMissing: 'Nessun microfono trovato. Collegane uno e riprova.',
  micBusy: 'Impossibile aprire il microfono. Potrebbe essere in uso da un’altra app.',
  micSilent:
    'Dal microfono non arriva alcun suono. Controlla che non sia disattivato o scegline un altro.',
  micBlockedWindows:
    'Windows sta bloccando il microfono. Consenti alle app desktop di usarlo in Impostazioni > Privacy e sicurezza > Microfono.',
  microphone: 'Microfono',
  placeholder: 'Oppure digita un comando',
  send: 'Invia',
  stop: 'Interrompi l\u2019attività in corso',
  clear: 'Cancella la conversazione',
  openSettings: 'Impostazioni del controllo vocale',
  stopped: 'Interrotto.',
  prefsTitle: 'Preferenze del controllo vocale',
  shortcut: 'Scorciatoia',
  shortcutHint:
    'Porta in primo piano la finestra vocale da qualsiasi applicazione. Fai clic, poi premi i tasti desiderati.',
  shortcutPress: 'Premi i tasti…',
  shortcutTaken: 'Un’altra applicazione usa questa scorciatoia.',
  shortcutReset: 'Ripristina',
} satisfies Record<keyof typeof zh, string>
