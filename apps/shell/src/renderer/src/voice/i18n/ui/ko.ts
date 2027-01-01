import type { zh } from './zh'

export const ko = {
  windowTitle: '음성 제어',
  micTurnOn: '마이크 켜기',
  micTurnOff: '마이크 끄기',
  listening: '듣는 중',
  noDocument: '열려 있는 문서 없음',
  micDenied: '마이크 접근이 거부되었습니다.',
  micMissing: '마이크를 찾을 수 없습니다. 마이크를 연결한 후 다시 시도하세요.',
  micBusy: '마이크를 열 수 없습니다. 다른 앱에서 사용 중일 수 있습니다.',
  micSilent:
    '마이크에서 소리가 들어오지 않습니다. 음소거 상태인지 확인하거나 다른 마이크를 선택하세요.',
  micBlockedWindows:
    'Windows에서 마이크를 차단하고 있습니다. 설정 > 개인 정보 및 보안 > 마이크에서 데스크톱 앱의 마이크 액세스를 허용하세요.',
  microphone: '마이크',
  placeholder: '또는 명령 입력',
  send: '보내기',
  stop: '현재 작업 중지',
  clear: '대화 지우기',
  openSettings: '음성 제어 설정',
  stopped: '중지했습니다.',
  prefsTitle: '음성 제어 환경설정',
  shortcut: '단축키',
  shortcutHint: '어느 앱에서든 음성 창을 불러옵니다. 클릭한 다음 원하는 키를 누르세요.',
  shortcutPress: '키를 누르세요…',
  shortcutTaken: '다른 앱에서 이 단축키를 사용하고 있습니다.',
  shortcutReset: '재설정',
} satisfies Record<keyof typeof zh, string>
