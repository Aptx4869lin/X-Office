import type { zh } from './zh'

export const cs = {
  windowTitle: 'Hlasové ovládání',
  micTurnOn: 'Zapnout mikrofon',
  micTurnOff: 'Vypnout mikrofon',
  listening: 'Poslouchám',
  noDocument: 'Není otevřený žádný dokument',
  micDenied: 'Přístup k mikrofonu byl zamítnut.',
  micMissing: 'Nebyl nalezen žádný mikrofon. Připojte jej a zkuste to znovu.',
  micBusy: 'Mikrofon se nepodařilo otevřít. Možná jej používá jiná aplikace.',
  micSilent:
    'Z mikrofonu nepřichází žádný zvuk. Zkontrolujte, zda není ztlumený, nebo vyberte jiný.',
  micBlockedWindows:
    'Systém Windows blokuje mikrofon. Povolte desktopovým aplikacím přístup v části Nastavení > Soukromí a zabezpečení > Mikrofon.',
  microphone: 'Mikrofon',
  placeholder: 'Nebo napište příkaz',
  send: 'Odeslat',
  stop: 'Zastavit aktuální úlohu',
  clear: 'Vymazat konverzaci',
  openSettings: 'Nastavení hlasového ovládání',
  stopped: 'Zastaveno.',
  prefsTitle: 'Předvolby hlasového ovládání',
  shortcut: 'Zkratka',
  shortcutHint:
    'Vyvolá hlasové okno z libovolné aplikace. Klikněte a stiskněte požadované klávesy.',
  shortcutPress: 'Stiskněte klávesy…',
  shortcutTaken: 'Tuto zkratku používá jiná aplikace.',
  shortcutReset: 'Obnovit',
} satisfies Record<keyof typeof zh, string>
