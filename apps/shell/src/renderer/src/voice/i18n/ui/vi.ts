import type { zh } from './zh'

export const vi = {
  windowTitle: 'Điều khiển bằng giọng nói',
  micTurnOn: 'Bật micrô',
  micTurnOff: 'Tắt micrô',
  listening: 'Đang nghe',
  noDocument: 'Không có tài liệu nào đang mở',
  micDenied: 'Quyền truy cập micrô đã bị từ chối.',
  micMissing: 'Không tìm thấy micrô. Hãy kết nối micrô rồi thử lại.',
  micBusy: 'Không mở được micrô. Có thể ứng dụng khác đang dùng micrô.',
  micSilent:
    'Không có âm thanh từ micrô. Hãy kiểm tra xem micrô có bị tắt tiếng không hoặc chọn micrô khác.',
  micBlockedWindows:
    'Windows đang chặn micrô. Hãy cho phép ứng dụng trên máy tính dùng micrô trong Cài đặt > Quyền riêng tư & bảo mật > Micrô.',
  microphone: 'Micrô',
  placeholder: 'Hoặc nhập lệnh',
  send: 'Gửi',
  stop: 'Dừng tác vụ hiện tại',
  clear: 'Xóa cuộc trò chuyện',
  openSettings: 'Cài đặt điều khiển bằng giọng nói',
  stopped: 'Đã dừng.',
  prefsTitle: 'Tùy chọn điều khiển bằng giọng nói',
  shortcut: 'Phím tắt',
  shortcutHint:
    'Đưa cửa sổ giọng nói ra phía trước từ bất kỳ ứng dụng nào. Nhấp vào rồi nhấn tổ hợp phím bạn muốn.',
  shortcutPress: 'Nhấn tổ hợp phím…',
  shortcutTaken: 'Một ứng dụng khác đang dùng phím tắt này.',
  shortcutReset: 'Đặt lại',
} satisfies Record<keyof typeof zh, string>
