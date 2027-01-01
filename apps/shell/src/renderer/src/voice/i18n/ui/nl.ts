import type { zh } from './zh'

export const nl = {
  windowTitle: 'Spraakbesturing',
  micTurnOn: 'Microfoon aanzetten',
  micTurnOff: 'Microfoon uitzetten',
  listening: 'Luistert',
  noDocument: 'Geen document geopend',
  micDenied: 'Toegang tot de microfoon is geweigerd.',
  micMissing: 'Er is geen microfoon gevonden. Sluit er een aan en probeer het opnieuw.',
  micBusy: 'De microfoon kon niet worden geopend. Mogelijk gebruikt een andere app hem.',
  micSilent:
    'Er komt geen geluid van de microfoon. Controleer of hij niet gedempt is of kies een andere.',
  micBlockedWindows:
    'Windows blokkeert de microfoon. Sta bureaublad-apps toe hem te gebruiken via Instellingen > Privacy en beveiliging > Microfoon.',
  microphone: 'Microfoon',
  placeholder: 'Of typ een opdracht',
  send: 'Verzenden',
  stop: 'Huidige taak stoppen',
  clear: 'Gesprek wissen',
  openSettings: 'Instellingen voor spraakbesturing',
  stopped: 'Gestopt.',
  prefsTitle: 'Voorkeuren voor spraakbesturing',
  shortcut: 'Sneltoets',
  shortcutHint:
    'Haalt het spraakvenster naar voren vanuit elke app. Klik en druk daarna op de gewenste toetsen.',
  shortcutPress: 'Druk op de toetsen…',
  shortcutTaken: 'Een andere app gebruikt deze sneltoets.',
  shortcutReset: 'Herstellen',
} satisfies Record<keyof typeof zh, string>
