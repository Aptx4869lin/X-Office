import type { zh } from './zh'

export const es = {
  windowTitle: 'Control por voz',
  micTurnOn: 'Activar el micrófono',
  micTurnOff: 'Desactivar el micrófono',
  listening: 'Escuchando',
  noDocument: 'Ningún documento abierto',
  micDenied: 'Se denegó el acceso al micrófono.',
  micMissing: 'No se encontró ningún micrófono. Conecta uno y vuelve a intentarlo.',
  micBusy: 'No se pudo abrir el micrófono. Puede que otra aplicación lo esté usando.',
  micSilent: 'No llega sonido del micrófono. Compruebe que no esté silenciado o elija otro.',
  micBlockedWindows:
    'Windows está bloqueando el micrófono. Permite que las aplicaciones de escritorio lo usen en Configuración > Privacidad y seguridad > Micrófono.',
  microphone: 'Micrófono',
  placeholder: 'O escriba un comando',
  send: 'Enviar',
  stop: 'Detener la tarea actual',
  clear: 'Borrar la conversación',
  openSettings: 'Ajustes del control por voz',
  stopped: 'Detenido.',
  prefsTitle: 'Preferencias del control por voz',
  shortcut: 'Atajo',
  shortcutHint:
    'Trae la ventana de voz al frente desde cualquier aplicación. Haz clic y pulsa las teclas que quieras.',
  shortcutPress: 'Pulsa las teclas…',
  shortcutTaken: 'Otra aplicación está usando este atajo.',
  shortcutReset: 'Restablecer',
} satisfies Record<keyof typeof zh, string>
