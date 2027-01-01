import type { zh } from './zh'

export const ar = {
  windowTitle: 'التحكم الصوتي',
  micTurnOn: 'تشغيل الميكروفون',
  micTurnOff: 'إيقاف الميكروفون',
  listening: 'جارٍ الاستماع',
  noDocument: 'لا يوجد مستند مفتوح',
  micDenied: 'تم رفض الوصول إلى الميكروفون.',
  micMissing: 'لم يُعثر على ميكروفون. وصِّل ميكروفونًا ثم حاول مرة أخرى.',
  micBusy: 'تعذّر فتح الميكروفون. ربما يستخدمه تطبيق آخر.',
  micSilent: 'لا يصل أي صوت من الميكروفون. تحقق من أنه غير مكتوم أو اختر ميكروفونًا آخر.',
  micBlockedWindows:
    'يحظر Windows الميكروفون. اسمح لتطبيقات سطح المكتب باستخدامه من الإعدادات > الخصوصية والأمان > الميكروفون.',
  microphone: 'الميكروفون',
  placeholder: 'أو اكتب أمرًا',
  send: 'إرسال',
  stop: 'إيقاف المهمة الحالية',
  clear: 'مسح المحادثة',
  openSettings: 'إعدادات التحكم الصوتي',
  stopped: 'تم الإيقاف.',
  prefsTitle: 'تفضيلات التحكم الصوتي',
  shortcut: 'الاختصار',
  shortcutHint: 'يُظهر نافذة الصوت من أي تطبيق. انقر ثم اضغط المفاتيح التي تريدها.',
  shortcutPress: 'اضغط المفاتيح…',
  shortcutTaken: 'تطبيق آخر يستخدم هذا الاختصار.',
  shortcutReset: 'إعادة تعيين',
} satisfies Record<keyof typeof zh, string>
