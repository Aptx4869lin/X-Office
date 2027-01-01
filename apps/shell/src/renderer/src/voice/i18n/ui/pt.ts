import type { zh } from './zh'

export const pt = {
  windowTitle: 'Controle por voz',
  micTurnOn: 'Ligar o microfone',
  micTurnOff: 'Desligar o microfone',
  listening: 'Ouvindo',
  noDocument: 'Nenhum documento aberto',
  micDenied: 'O acesso ao microfone foi negado.',
  micMissing: 'Nenhum microfone foi encontrado. Conecte um e tente novamente.',
  micBusy: 'Não foi possível abrir o microfone. Outro aplicativo pode estar usando-o.',
  micSilent: 'Não chega som do microfone. Verifique se não está silenciado ou escolha outro.',
  micBlockedWindows:
    'O Windows está bloqueando o microfone. Permita que aplicativos da área de trabalho o usem em Configurações > Privacidade e segurança > Microfone.',
  microphone: 'Microfone',
  placeholder: 'Ou digite um comando',
  send: 'Enviar',
  stop: 'Parar a tarefa atual',
  clear: 'Limpar a conversa',
  openSettings: 'Configurações do controle por voz',
  stopped: 'Interrompido.',
  prefsTitle: 'Preferências do controle por voz',
  shortcut: 'Atalho',
  shortcutHint:
    'Traz a janela de voz para a frente a partir de qualquer aplicativo. Clique e pressione as teclas desejadas.',
  shortcutPress: 'Pressione as teclas…',
  shortcutTaken: 'Outro aplicativo está usando este atalho.',
  shortcutReset: 'Redefinir',
} satisfies Record<keyof typeof zh, string>
