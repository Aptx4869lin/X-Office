import type { zh } from './zh'

export const ms = {
  windowTitle: 'Kawalan suara',
  micTurnOn: 'Hidupkan mikrofon',
  micTurnOff: 'Matikan mikrofon',
  listening: 'Mendengar',
  noDocument: 'Tiada dokumen dibuka',
  micDenied: 'Akses mikrofon ditolak.',
  micMissing: 'Tiada mikrofon ditemui. Sambungkan mikrofon, kemudian cuba lagi.',
  micBusy: 'Mikrofon tidak dapat dibuka. Aplikasi lain mungkin sedang menggunakannya.',
  micSilent: 'Tiada bunyi daripada mikrofon. Semak sama ada ia diredam, atau pilih yang lain.',
  micBlockedWindows:
    'Windows menyekat mikrofon. Benarkan aplikasi desktop menggunakannya di Tetapan > Privasi & keselamatan > Mikrofon.',
  microphone: 'Mikrofon',
  placeholder: 'Atau taip arahan',
  send: 'Hantar',
  stop: 'Hentikan tugas semasa',
  clear: 'Kosongkan perbualan',
  openSettings: 'Tetapan kawalan suara',
  stopped: 'Dihentikan.',
  prefsTitle: 'Keutamaan kawalan suara',
  shortcut: 'Pintasan',
  shortcutHint:
    'Membawa tetingkap suara ke hadapan daripada mana-mana aplikasi. Klik, kemudian tekan kekunci yang dikehendaki.',
  shortcutPress: 'Tekan kekunci…',
  shortcutTaken: 'Aplikasi lain sedang menggunakan pintasan ini.',
  shortcutReset: 'Tetapkan semula',
} satisfies Record<keyof typeof zh, string>
