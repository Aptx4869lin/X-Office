import type { zh } from './zh'

export const id = {
  windowTitle: 'Kontrol suara',
  micTurnOn: 'Nyalakan mikrofon',
  micTurnOff: 'Matikan mikrofon',
  listening: 'Mendengarkan',
  noDocument: 'Tidak ada dokumen yang terbuka',
  micDenied: 'Akses mikrofon ditolak.',
  micMissing: 'Mikrofon tidak ditemukan. Sambungkan mikrofon, lalu coba lagi.',
  micBusy: 'Mikrofon tidak dapat dibuka. Mungkin sedang digunakan aplikasi lain.',
  micSilent:
    'Tidak ada suara dari mikrofon. Periksa apakah mikrofon dibisukan, atau pilih yang lain.',
  micBlockedWindows:
    'Windows memblokir mikrofon. Izinkan aplikasi desktop menggunakannya di Pengaturan > Privasi & keamanan > Mikrofon.',
  microphone: 'Mikrofon',
  placeholder: 'Atau ketik perintah',
  send: 'Kirim',
  stop: 'Hentikan tugas saat ini',
  clear: 'Hapus percakapan',
  openSettings: 'Pengaturan kontrol suara',
  stopped: 'Dihentikan.',
  prefsTitle: 'Preferensi kontrol suara',
  shortcut: 'Pintasan',
  shortcutHint:
    'Memunculkan jendela suara dari aplikasi mana pun. Klik, lalu tekan tombol yang diinginkan.',
  shortcutPress: 'Tekan tombol…',
  shortcutTaken: 'Aplikasi lain sedang memakai pintasan ini.',
  shortcutReset: 'Atur ulang',
} satisfies Record<keyof typeof zh, string>
