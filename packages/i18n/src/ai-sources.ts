import type { Lang } from './index'

/** Texts of the AI source list in Settings › AI Model. */
export interface AiSourceStrings {
  title: string
  hint: string
  add: string
  inUse: string
}

export const AI_SOURCE_STRINGS: Record<Lang, AiSourceStrings> = {
  zh: {
    title: 'AI 源',
    hint: '可以添加多个，同一家也能加多个 Key。点一下即可使用，AI 面板里也能随时切换。',
    add: '添加 AI 源',
    inUse: '使用中',
  },
  en: {
    title: 'AI sources',
    hint: 'Add as many as you like, even several keys for one provider. Click one to use it, or switch anytime in the AI panel.',
    add: 'Add AI source',
    inUse: 'In use',
  },
  ja: {
    title: 'AI ソース',
    hint: 'いくつでも追加でき、同じプロバイダーのキーを複数登録することもできます。クリックすると使用でき、AI パネルでもいつでも切り替えられます。',
    add: 'AI ソースを追加',
    inUse: '使用中',
  },
  ko: {
    title: 'AI 소스',
    hint: '원하는 만큼 추가할 수 있고 같은 제공업체의 키도 여러 개 넣을 수 있습니다. 클릭하면 사용되며 AI 패널에서도 언제든 전환할 수 있습니다.',
    add: 'AI 소스 추가',
    inUse: '사용 중',
  },
  fr: {
    title: 'Sources d’IA',
    hint: 'Ajoutez-en autant que vous voulez, même plusieurs clés pour un même fournisseur. Cliquez sur une source pour l’utiliser, ou changez à tout moment dans le panneau IA.',
    add: 'Ajouter une source d’IA',
    inUse: 'Utilisée',
  },
  de: {
    title: 'KI-Quellen',
    hint: 'Füge beliebig viele hinzu, auch mehrere Schlüssel für einen Anbieter. Klicke auf eine Quelle, um sie zu verwenden, oder wechsle jederzeit im KI-Bereich.',
    add: 'KI-Quelle hinzufügen',
    inUse: 'In Verwendung',
  },
  es: {
    title: 'Fuentes de IA',
    hint: 'Añade todas las que quieras, incluso varias claves del mismo proveedor. Haz clic en una para usarla o cambia cuando quieras en el panel de IA.',
    add: 'Añadir fuente de IA',
    inUse: 'En uso',
  },
  th: {
    title: 'แหล่ง AI',
    hint: 'เพิ่มได้หลายแหล่ง รวมถึงหลายคีย์ของผู้ให้บริการเดียวกัน คลิกเพื่อใช้งาน หรือสลับได้ทุกเมื่อในแผง AI',
    add: 'เพิ่มแหล่ง AI',
    inUse: 'ใช้งานอยู่',
  },
  id: {
    title: 'Sumber AI',
    hint: 'Tambahkan sebanyak yang Anda mau, termasuk beberapa kunci untuk satu penyedia. Klik salah satu untuk memakainya, atau beralih kapan saja di panel AI.',
    add: 'Tambah sumber AI',
    inUse: 'Digunakan',
  },
  ru: {
    title: 'Источники ИИ',
    hint: 'Добавляйте сколько угодно, даже несколько ключей одного провайдера. Нажмите на источник, чтобы использовать его, или переключайтесь в панели ИИ.',
    add: 'Добавить источник ИИ',
    inUse: 'Используется',
  },
  ar: {
    title: 'مصادر الذكاء الاصطناعي',
    hint: 'أضف ما تشاء منها، حتى عدة مفاتيح للمزوّد نفسه. انقر على أحدها لاستخدامه، أو بدّل بينها في أي وقت من لوحة الذكاء الاصطناعي.',
    add: 'إضافة مصدر ذكاء اصطناعي',
    inUse: 'قيد الاستخدام',
  },
  pt: {
    title: 'Fontes de IA',
    hint: 'Adicione quantas quiser, até várias chaves do mesmo provedor. Clique em uma para usá-la ou troque quando quiser no painel de IA.',
    add: 'Adicionar fonte de IA',
    inUse: 'Em uso',
  },
  it: {
    title: 'Fonti IA',
    hint: 'Aggiungine quante vuoi, anche più chiavi dello stesso fornitore. Fai clic su una fonte per usarla o cambia quando vuoi nel pannello IA.',
    add: 'Aggiungi fonte IA',
    inUse: 'In uso',
  },
  pl: {
    title: 'Źródła AI',
    hint: 'Dodaj dowolną liczbę, także kilka kluczy jednego dostawcy. Kliknij źródło, aby go używać, lub przełączaj w dowolnej chwili w panelu AI.',
    add: 'Dodaj źródło AI',
    inUse: 'W użyciu',
  },
  cs: {
    title: 'Zdroje AI',
    hint: 'Přidejte jich kolik chcete, i více klíčů jednoho poskytovatele. Kliknutím zdroj použijete, přepínat můžete kdykoli i v panelu AI.',
    add: 'Přidat zdroj AI',
    inUse: 'Používá se',
  },
  nl: {
    title: 'AI-bronnen',
    hint: 'Voeg er zoveel toe als je wilt, ook meerdere sleutels van één aanbieder. Klik op een bron om die te gebruiken of wissel op elk moment in het AI-paneel.',
    add: 'AI-bron toevoegen',
    inUse: 'In gebruik',
  },
  ms: {
    title: 'Sumber AI',
    hint: 'Tambah seberapa banyak yang anda mahu, termasuk beberapa kunci bagi satu penyedia. Klik untuk menggunakannya, atau tukar bila-bila masa dalam panel AI.',
    add: 'Tambah sumber AI',
    inUse: 'Sedang digunakan',
  },
  he: {
    title: 'מקורות AI',
    hint: 'אפשר להוסיף כמה שרוצים, גם כמה מפתחות לאותו ספק. לחצו על מקור כדי להשתמש בו, או החליפו בכל עת בחלונית ה-AI.',
    add: 'הוספת מקור AI',
    inUse: 'בשימוש',
  },
  hi: {
    title: 'AI स्रोत',
    hint: 'जितने चाहें उतने जोड़ें, एक ही प्रदाता की कई कुंजियाँ भी। उपयोग के लिए किसी एक पर क्लिक करें, या AI पैनल में कभी भी बदलें।',
    add: 'AI स्रोत जोड़ें',
    inUse: 'उपयोग में',
  },
  'zh-TW': {
    title: 'AI 來源',
    hint: '可以新增多個，同一家也能加入多個 Key。點一下即可使用，在 AI 面板裡也能隨時切換。',
    add: '新增 AI 來源',
    inUse: '使用中',
  },
  vi: {
    title: 'Nguồn AI',
    hint: 'Thêm bao nhiêu tùy ý, kể cả nhiều khóa của cùng một nhà cung cấp. Nhấp vào một nguồn để dùng, hoặc chuyển bất cứ lúc nào trong bảng AI.',
    add: 'Thêm nguồn AI',
    inUse: 'Đang dùng',
  },
  tr: {
    title: 'AI kaynakları',
    hint: 'İstediğiniz kadar ekleyin; aynı sağlayıcı için birden çok anahtar da olabilir. Kullanmak için birine tıklayın veya AI panelinden istediğiniz zaman geçiş yapın.',
    add: 'AI kaynağı ekle',
    inUse: 'Kullanımda',
  },
  hu: {
    title: 'AI-források',
    hint: 'Bármennyit hozzáadhatsz, akár több kulcsot is ugyanahhoz a szolgáltatóhoz. Kattints egyre a használatához, vagy válts bármikor az AI panelen.',
    add: 'AI-forrás hozzáadása',
    inUse: 'Használatban',
  },
}

export function aiSourceStrings(lang: string): AiSourceStrings {
  return (AI_SOURCE_STRINGS as Record<string, AiSourceStrings>)[lang] ?? AI_SOURCE_STRINGS.en
}
