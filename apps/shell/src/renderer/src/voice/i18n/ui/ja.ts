import type { zh } from './zh'

export const ja = {
  windowTitle: '音声コントロール',
  micTurnOn: 'マイクをオンにする',
  micTurnOff: 'マイクをオフにする',
  listening: '聞き取り中',
  noDocument: '開いているドキュメントがありません',
  micDenied: 'マイクへのアクセスが拒否されました。',
  micMissing: 'マイクが見つかりません。接続してからもう一度お試しください。',
  micBusy: 'マイクを開けませんでした。ほかのアプリが使用している可能性があります。',
  micSilent:
    'マイクから音が入ってきません。ミュートになっていないか確認するか、別のマイクを選んでください。',
  micBlockedWindows:
    'Windows がマイクをブロックしています。「設定 > プライバシーとセキュリティ > マイク」でデスクトップ アプリによるアクセスを許可してください。',
  microphone: 'マイク',
  placeholder: 'コマンドを入力することもできます',
  send: '送信',
  stop: '現在のタスクを停止',
  clear: '会話を消去',
  openSettings: '音声コントロールの設定',
  stopped: '停止しました。',
  prefsTitle: '音声コントロールの設定',
  shortcut: 'ショートカット',
  shortcutHint:
    'どのアプリからでも音声ウインドウを呼び出します。クリックしてから、使いたいキーを押してください。',
  shortcutPress: 'キーを押してください…',
  shortcutTaken: 'このショートカットは別のアプリが使用しています。',
  shortcutReset: 'リセット',
} satisfies Record<keyof typeof zh, string>
