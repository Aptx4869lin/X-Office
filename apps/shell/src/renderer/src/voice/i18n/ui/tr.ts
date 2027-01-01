import type { zh } from './zh'

export const tr = {
  windowTitle: 'Sesle kontrol',
  micTurnOn: 'Mikrofonu aç',
  micTurnOff: 'Mikrofonu kapat',
  listening: 'Dinliyor',
  noDocument: 'Açık belge yok',
  micDenied: 'Mikrofon erişimi reddedildi.',
  micMissing: 'Mikrofon bulunamadı. Bir mikrofon bağlayıp yeniden deneyin.',
  micBusy: 'Mikrofon açılamadı. Başka bir uygulama kullanıyor olabilir.',
  micSilent:
    'Mikrofondan ses gelmiyor. Sessize alınmadığını kontrol edin veya başka bir mikrofon seçin.',
  micBlockedWindows:
    'Windows mikrofonu engelliyor. Ayarlar > Gizlilik ve güvenlik > Mikrofon bölümünden masaüstü uygulamalarının erişimine izin verin.',
  microphone: 'Mikrofon',
  placeholder: 'Veya bir komut yazın',
  send: 'Gönder',
  stop: 'Geçerli görevi durdur',
  clear: 'Konuşmayı temizle',
  openSettings: 'Sesle kontrol ayarları',
  stopped: 'Durduruldu.',
  prefsTitle: 'Sesle denetim tercihleri',
  shortcut: 'Kısayol',
  shortcutHint:
    'Ses penceresini herhangi bir uygulamadan öne getirir. Tıklayın, ardından istediğiniz tuşlara basın.',
  shortcutPress: 'Tuşlara basın…',
  shortcutTaken: 'Bu kısayolu başka bir uygulama kullanıyor.',
  shortcutReset: 'Sıfırla',
} satisfies Record<keyof typeof zh, string>
