import type { zh } from './zh'

export const zhTW = {
  windowTitle: '語音控制',
  micTurnOn: '開啟麥克風',
  micTurnOff: '關閉麥克風',
  listening: '聆聽中',
  noDocument: '沒有開啟的文件',
  micDenied: '麥克風存取權限遭拒。',
  micMissing: '找不到麥克風。請接上麥克風後再試一次。',
  micBusy: '無法開啟麥克風，可能正由其他應用程式使用。',
  micSilent: '麥克風沒有聲音。請檢查是否靜音，或換一個麥克風。',
  micBlockedWindows:
    'Windows 封鎖了麥克風。請在「設定 > 隱私權與安全性 > 麥克風」中允許傳統型應用程式存取麥克風。',
  microphone: '麥克風',
  placeholder: '也可以輸入指令',
  send: '傳送',
  stop: '停止目前的工作',
  clear: '清除對話',
  openSettings: '語音控制設定',
  stopped: '已停止。',
  prefsTitle: '語音控制偏好',
  shortcut: '快速鍵',
  shortcutHint: '在任何應用程式裡按下都能叫出語音視窗。點一下，再按想用的組合鍵。',
  shortcutPress: '請按組合鍵…',
  shortcutTaken: '這個快速鍵已被其他應用程式佔用。',
  shortcutReset: '還原預設值',
} satisfies Record<keyof typeof zh, string>
