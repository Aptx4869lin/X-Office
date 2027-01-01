import type { zh } from './zh'

export const he = {
  windowTitle: 'שליטה קולית',
  micTurnOn: 'הפעלת המיקרופון',
  micTurnOff: 'כיבוי המיקרופון',
  listening: 'מקשיב',
  noDocument: 'אין מסמך פתוח',
  micDenied: 'הגישה למיקרופון נדחתה.',
  micMissing: 'לא נמצא מיקרופון. חברו מיקרופון ונסו שוב.',
  micBusy: 'לא ניתן לפתוח את המיקרופון. ייתכן שאפליקציה אחרת משתמשת בו.',
  micSilent: 'לא מגיע קול מהמיקרופון. בדקו שהוא אינו מושתק או בחרו מיקרופון אחר.',
  micBlockedWindows:
    'Windows חוסם את המיקרופון. אפשרו לאפליקציות שולחן עבודה להשתמש בו תחת הגדרות > פרטיות ואבטחה > מיקרופון.',
  microphone: 'מיקרופון',
  placeholder: 'או הקלידו פקודה',
  send: 'שליחה',
  stop: 'עצירת המשימה הנוכחית',
  clear: 'ניקוי השיחה',
  openSettings: 'הגדרות השליטה הקולית',
  stopped: 'נעצר.',
  prefsTitle: 'העדפות שליטה קולית',
  shortcut: 'קיצור מקשים',
  shortcutHint: 'מביא את חלון הקול לחזית מכל יישום. לחצו כאן ואז הקישו על המקשים הרצויים.',
  shortcutPress: 'הקישו על המקשים…',
  shortcutTaken: 'יישום אחר משתמש בקיצור הזה.',
  shortcutReset: 'איפוס',
} satisfies Record<keyof typeof zh, string>
