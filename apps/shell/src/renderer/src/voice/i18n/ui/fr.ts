import type { zh } from './zh'

export const fr = {
  windowTitle: 'Commande vocale',
  micTurnOn: 'Activer le microphone',
  micTurnOff: 'Désactiver le microphone',
  listening: 'À l\u2019écoute',
  noDocument: 'Aucun document ouvert',
  micDenied: 'L\u2019accès au microphone a été refusé.',
  micMissing: 'Aucun microphone trouvé. Branchez-en un, puis réessayez.',
  micBusy: 'Impossible d’ouvrir le microphone. Une autre application l’utilise peut-être.',
  micSilent:
    "Aucun son ne vient du microphone. Vérifiez qu'il n'est pas coupé ou choisissez-en un autre.",
  micBlockedWindows:
    'Windows bloque le microphone. Autorisez les applications de bureau à y accéder dans Paramètres > Confidentialité et sécurité > Microphone.',
  microphone: 'Microphone',
  placeholder: 'Ou saisissez une commande',
  send: 'Envoyer',
  stop: 'Arrêter la tâche en cours',
  clear: 'Effacer la conversation',
  openSettings: 'Réglages de la commande vocale',
  stopped: 'Arrêté.',
  prefsTitle: 'Préférences du contrôle vocal',
  shortcut: 'Raccourci',
  shortcutHint:
    'Fait apparaître la fenêtre vocale depuis n’importe quelle application. Cliquez, puis appuyez sur les touches voulues.',
  shortcutPress: 'Appuyez sur les touches…',
  shortcutTaken: 'Une autre application utilise ce raccourci.',
  shortcutReset: 'Réinitialiser',
} satisfies Record<keyof typeof zh, string>
