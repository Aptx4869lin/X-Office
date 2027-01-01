import type { Lang } from './index'

/** Texts of this fork, where only user-supplied AI providers exist. */
export interface ByokStrings {
  /** nothing usable is configured */
  needsProvider: string
  /** a media capability with no provider chosen */
  notSet: string
  mediaHint: string
  searchFree: string
  searchHint: string
  chatNote: string
  /** what the voice switch does */
  voiceDesc: string
  /** the model that listens, and where its key comes from */
  voiceModel: string
  voiceNote: string
  voiceElsewhere: string
  /** no key for it yet */
  voiceGap: string
  noVoice: string
}

export const BYOK_STRINGS: Record<Lang, ByokStrings> = {
  zh: {
    needsProvider: '还没有可用的 AI 模型。请在 设置 › AI 模型 里填入你的 API Key。',
    notSet: '未设置',
    mediaHint: '选择服务商并填入 API Key 后即可使用。',
    searchFree: '免费搜索',
    searchHint: '使用免费的公开来源，无需 API Key。',
    chatNote: '对话使用你自己的 API Key；生图、媒体解析和搜索在「生图、媒体与搜索」里设置。',
    voiceDesc:
      '开口说话，GenOffice 就会编辑当前打开的文件。小改动由前台语音模型直接完成，其余交给聊天框里选中的模型。你的声音和打开文件的内容会发送给 Google。开启后，标签栏会出现一个声波按钮。',
    voiceModel: '前台语音模型',
    voiceNote: '使用 Gemini Live。在 Google AI Studio 可以申请 API Key。',
    voiceElsewhere: '留空时，使用「AI 模型」里已有的 Gemini Key。',
    voiceGap: '还没有 Gemini Key。请到 设置 › 语音 里填写。',
    noVoice: '这个版本没有接入配音服务。',
  },
  en: {
    needsProvider: 'No AI model is set up yet. Add your API key in Settings › AI Model.',
    notSet: 'Not set',
    mediaHint: 'Choose a provider and enter its API key to use this.',
    searchFree: 'Free search',
    searchHint: 'Uses free public sources; no API key needed.',
    chatNote:
      'Chat uses your own API key. Set up images, media analysis and search under AI Media & Search.',
    voiceDesc:
      'Talk, and GenOffice edits the open file. The listening model makes small changes itself and hands the rest to the model chosen in the chat box. Your voice and the content of the open file are sent to Google. When on, a sound wave button appears in the tab bar.',
    voiceModel: 'Listening model',
    voiceNote: 'Uses Gemini Live. You can get an API key in Google AI Studio.',
    voiceElsewhere: 'Left empty, the Gemini key under AI Model is used.',
    voiceGap: 'No Gemini key yet. Add it in Settings › Voice.',
    noVoice: 'This version has no voice-over service.',
  },
  ja: {
    needsProvider:
      'AI モデルがまだ設定されていません。設定 › AIモデル で API キーを入力してください。',
    notSet: '未設定',
    mediaHint: 'プロバイダーを選び、API キーを入力すると使えます。',
    searchFree: '無料検索',
    searchHint: '無料の公開ソースを使います。API キーは不要です。',
    chatNote:
      'チャットには自分の API キーを使います。画像生成、メディア解析、検索は「AI メディアと検索」で設定します。',
    voiceDesc:
      '話しかけると、GenOffice が開いているファイルを編集します。小さな変更は聞き取りモデルが直接行い、それ以外はチャット欄で選んだモデルに任せます。音声と開いているファイルの内容は Google に送信されます。オンにすると、タブバーに音波ボタンが表示されます。',
    voiceModel: '聞き取りモデル',
    voiceNote: 'Gemini Live を使います。API キーは Google AI Studio で取得できます。',
    voiceElsewhere: '空欄の場合は「AIモデル」の Gemini キーを使います。',
    voiceGap: 'Gemini キーがありません。設定 › 音声 で入力してください。',
    noVoice: 'このバージョンにはナレーション音声サービスがありません。',
  },
  ko: {
    needsProvider: '아직 설정된 AI 모델이 없습니다. 설정 › AI 모델에서 API 키를 입력하세요.',
    notSet: '설정 안 됨',
    mediaHint: '제공업체를 선택하고 API 키를 입력하면 사용할 수 있습니다.',
    searchFree: '무료 검색',
    searchHint: '무료 공개 소스를 사용하며 API 키가 필요 없습니다.',
    chatNote:
      '채팅에는 내 API 키를 사용합니다. 이미지, 미디어 분석, 검색은 AI 미디어 및 검색에서 설정합니다.',
    voiceDesc:
      '말하면 GenOffice가 열려 있는 파일을 편집합니다. 작은 변경은 듣기 모델이 직접 하고, 나머지는 채팅창에서 선택한 모델에 맡깁니다. 음성과 열린 파일의 내용은 Google로 전송됩니다. 켜면 탭 표시줄에 음파 버튼이 나타납니다.',
    voiceModel: '듣기 모델',
    voiceNote: 'Gemini Live를 사용합니다. API 키는 Google AI Studio에서 받을 수 있습니다.',
    voiceElsewhere: '비워 두면 AI 모델에 있는 Gemini 키를 사용합니다.',
    voiceGap: 'Gemini 키가 없습니다. 설정 › 음성에서 입력하세요.',
    noVoice: '이 버전에는 음성 해설 서비스가 없습니다.',
  },
  fr: {
    needsProvider:
      'Aucun modèle d’IA n’est configuré. Ajoutez votre clé API dans Paramètres › Modèle IA.',
    notSet: 'Non défini',
    mediaHint: 'Choisissez un fournisseur et saisissez sa clé API pour l’utiliser.',
    searchFree: 'Recherche gratuite',
    searchHint: 'Utilise des sources publiques gratuites, sans clé API.',
    chatNote:
      'Le chat utilise votre propre clé API. Configurez les images, l’analyse de médias et la recherche dans Médias IA et recherche.',
    voiceDesc:
      'Parlez, et GenOffice modifie le fichier ouvert. Le modèle d’écoute fait lui-même les petites modifications et confie le reste au modèle choisi dans la zone de discussion. Votre voix et le contenu du fichier ouvert sont envoyés à Google. Une fois activé, un bouton en forme d’onde sonore apparaît dans la barre d’onglets.',
    voiceModel: 'Modèle d’écoute',
    voiceNote: 'Utilise Gemini Live. Vous pouvez obtenir une clé API dans Google AI Studio.',
    voiceElsewhere: 'Si ce champ est vide, la clé Gemini du modèle IA est utilisée.',
    voiceGap: 'Pas encore de clé Gemini. Ajoutez-la dans Paramètres › Voix.',
    noVoice: 'Cette version n’inclut pas de service de voix off.',
  },
  de: {
    needsProvider:
      'Es ist noch kein KI-Modell eingerichtet. Tragen Sie Ihren API-Schlüssel unter Einstellungen › KI-Modell ein.',
    notSet: 'Nicht festgelegt',
    mediaHint: 'Wählen Sie einen Anbieter und geben Sie dessen API-Schlüssel ein.',
    searchFree: 'Kostenlose Suche',
    searchHint: 'Nutzt kostenlose öffentliche Quellen, ohne API-Schlüssel.',
    chatNote:
      'Der Chat nutzt Ihren eigenen API-Schlüssel. Bilder, Medienanalyse und Suche richten Sie unter KI-Medien & Suche ein.',
    voiceDesc:
      'Sprechen Sie, und GenOffice bearbeitet die geöffnete Datei. Kleine Änderungen nimmt das zuhörende Modell selbst vor, den Rest übergibt es dem im Chatfeld gewählten Modell. Ihre Stimme und der Inhalt der geöffneten Datei werden an Google gesendet. Ist die Funktion aktiv, erscheint eine Schallwellen-Schaltfläche in der Tableiste.',
    voiceModel: 'Zuhörendes Modell',
    voiceNote: 'Nutzt Gemini Live. Einen API-Schlüssel erhalten Sie in Google AI Studio.',
    voiceElsewhere: 'Bleibt das Feld leer, wird der Gemini-Schlüssel unter KI-Modell verwendet.',
    voiceGap: 'Noch kein Gemini-Schlüssel. Tragen Sie ihn unter Einstellungen › Stimme ein.',
    noVoice: 'Diese Version enthält keinen Dienst für Sprachkommentare.',
  },
  es: {
    needsProvider:
      'Aún no hay ningún modelo de IA configurado. Añade tu clave API en Configuración › Modelo de IA.',
    notSet: 'Sin configurar',
    mediaHint: 'Elige un proveedor e introduce su clave API para usarlo.',
    searchFree: 'Búsqueda gratuita',
    searchHint: 'Usa fuentes públicas gratuitas; no necesita clave API.',
    chatNote:
      'El chat usa tu propia clave API. Configura las imágenes, el análisis multimedia y la búsqueda en Medios de IA y búsqueda.',
    voiceDesc:
      'Habla y GenOffice edita el archivo abierto. El modelo que escucha hace los cambios pequeños y deja el resto al modelo elegido en el cuadro de chat. Tu voz y el contenido del archivo abierto se envían a Google. Al activarlo, aparece un botón de onda sonora en la barra de pestañas.',
    voiceModel: 'Modelo que escucha',
    voiceNote: 'Usa Gemini Live. Puedes obtener una clave API en Google AI Studio.',
    voiceElsewhere: 'Si se deja vacío, se usa la clave de Gemini del modelo de IA.',
    voiceGap: 'Aún no hay clave de Gemini. Añádela en Configuración › Voz.',
    noVoice: 'Esta versión no incluye un servicio de locución.',
  },
  th: {
    needsProvider: 'ยังไม่ได้ตั้งค่าโมเดล AI โปรดเพิ่มคีย์ API ของคุณที่ การตั้งค่า › โมเดล AI',
    notSet: 'ยังไม่ได้ตั้งค่า',
    mediaHint: 'เลือกผู้ให้บริการและป้อนคีย์ API เพื่อใช้งาน',
    searchFree: 'ค้นหาฟรี',
    searchHint: 'ใช้แหล่งข้อมูลสาธารณะฟรี ไม่ต้องใช้คีย์ API',
    chatNote:
      'แชตใช้คีย์ API ของคุณเอง ตั้งค่ารูปภาพ การวิเคราะห์สื่อ และการค้นหาได้ที่ สื่อ AI และการค้นหา',
    voiceDesc:
      'พูดได้เลย แล้ว GenOffice จะแก้ไขไฟล์ที่เปิดอยู่ โมเดลที่ฟังจะแก้จุดเล็ก ๆ เอง ส่วนที่เหลือส่งต่อให้โมเดลที่เลือกในช่องแชต เสียงของคุณและเนื้อหาของไฟล์ที่เปิดอยู่จะถูกส่งไปยัง Google เมื่อเปิดใช้ ปุ่มคลื่นเสียงจะปรากฏในแถบแท็บ',
    voiceModel: 'โมเดลที่ฟัง',
    voiceNote: 'ใช้ Gemini Live ขอคีย์ API ได้ที่ Google AI Studio',
    voiceElsewhere: 'หากเว้นว่าง จะใช้คีย์ Gemini ในส่วนโมเดล AI',
    voiceGap: 'ยังไม่มีคีย์ Gemini โปรดเพิ่มที่ การตั้งค่า › เสียง',
    noVoice: 'เวอร์ชันนี้ไม่มีบริการเสียงบรรยาย',
  },
  id: {
    needsProvider:
      'Belum ada model AI yang disiapkan. Tambahkan kunci API Anda di Pengaturan › Model AI.',
    notSet: 'Belum diatur',
    mediaHint: 'Pilih penyedia dan masukkan kunci API-nya untuk memakainya.',
    searchFree: 'Pencarian gratis',
    searchHint: 'Memakai sumber publik gratis; tanpa kunci API.',
    chatNote:
      'Obrolan memakai kunci API Anda sendiri. Atur gambar, analisis media, dan pencarian di Media & Pencarian AI.',
    voiceDesc:
      'Bicaralah, dan GenOffice mengedit file yang terbuka. Model pendengar membuat sendiri perubahan kecil dan menyerahkan sisanya ke model yang dipilih di kotak chat. Suara Anda dan isi file yang terbuka dikirim ke Google. Jika aktif, tombol gelombang suara muncul di bilah tab.',
    voiceModel: 'Model pendengar',
    voiceNote: 'Memakai Gemini Live. Kunci API bisa didapat di Google AI Studio.',
    voiceElsewhere: 'Jika dikosongkan, kunci Gemini di Model AI yang dipakai.',
    voiceGap: 'Belum ada kunci Gemini. Tambahkan di Pengaturan › Suara.',
    noVoice: 'Versi ini tidak memiliki layanan sulih suara.',
  },
  ru: {
    needsProvider:
      'Модель ИИ ещё не настроена. Добавьте свой API-ключ в разделе Настройки › Модель ИИ.',
    notSet: 'Не задано',
    mediaHint: 'Выберите поставщика и введите его API-ключ.',
    searchFree: 'Бесплатный поиск',
    searchHint: 'Использует бесплатные открытые источники, API-ключ не нужен.',
    chatNote:
      'Чат использует ваш собственный API-ключ. Изображения, анализ медиа и поиск настраиваются в разделе «Медиа и поиск ИИ».',
    voiceDesc:
      'Говорите, и GenOffice изменит открытый файл. Слушающая модель сама вносит мелкие правки, а остальное передаёт модели, выбранной в поле чата. Ваш голос и содержимое открытого файла отправляются в Google. Когда функция включена, на панели вкладок появляется кнопка со звуковой волной.',
    voiceModel: 'Слушающая модель',
    voiceNote: 'Используется Gemini Live. Ключ API можно получить в Google AI Studio.',
    voiceElsewhere: 'Если поле пустое, используется ключ Gemini из раздела «Модель ИИ».',
    voiceGap: 'Ключа Gemini ещё нет. Добавьте его в разделе Настройки › Голос.',
    noVoice: 'В этой версии нет сервиса озвучивания.',
  },
  ar: {
    needsProvider:
      'لم يتم إعداد أي نموذج ذكاء اصطناعي بعد. أضف مفتاح API في الإعدادات › نموذج الذكاء الاصطناعي.',
    notSet: 'غير معيّن',
    mediaHint: 'اختر مزوّدًا وأدخل مفتاح API الخاص به لاستخدامه.',
    searchFree: 'بحث مجاني',
    searchHint: 'يستخدم مصادر عامة مجانية دون الحاجة إلى مفتاح API.',
    chatNote:
      'تستخدم المحادثة مفتاح API الخاص بك. اضبط الصور وتحليل الوسائط والبحث ضمن وسائط الذكاء الاصطناعي والبحث.',
    voiceDesc:
      'تحدّث وسيحرّر GenOffice الملف المفتوح. يُجري نموذج الاستماع التغييرات الصغيرة بنفسه ويسلّم الباقي إلى النموذج المختار في مربع الدردشة. يُرسَل صوتك ومحتوى الملف المفتوح إلى Google. عند التفعيل يظهر زر موجة صوتية في شريط علامات التبويب.',
    voiceModel: 'نموذج الاستماع',
    voiceNote: 'يستخدم Gemini Live. يمكنك الحصول على مفتاح API من Google AI Studio.',
    voiceElsewhere: 'إذا تُرك فارغًا، يُستخدم مفتاح Gemini الموجود ضمن نموذج الذكاء الاصطناعي.',
    voiceGap: 'لا يوجد مفتاح Gemini بعد. أضفه في الإعدادات › الصوت.',
    noVoice: 'لا يتضمن هذا الإصدار خدمة للتعليق الصوتي.',
  },
  pt: {
    needsProvider:
      'Nenhum modelo de IA está configurado. Adicione sua chave de API em Configurações › Modelo de IA.',
    notSet: 'Não definido',
    mediaHint: 'Escolha um provedor e insira a chave de API para usar.',
    searchFree: 'Pesquisa gratuita',
    searchHint: 'Usa fontes públicas gratuitas; não precisa de chave de API.',
    chatNote:
      'O chat usa sua própria chave de API. Configure imagens, análise de mídia e pesquisa em Mídia e busca de IA.',
    voiceDesc:
      'Fale, e o GenOffice edita o arquivo aberto. O modelo que escuta faz as pequenas alterações e passa o resto ao modelo escolhido na caixa de chat. Sua voz e o conteúdo do arquivo aberto são enviados ao Google. Quando ativado, um botão de onda sonora aparece na barra de abas.',
    voiceModel: 'Modelo que escuta',
    voiceNote: 'Usa o Gemini Live. Você pode obter uma chave de API no Google AI Studio.',
    voiceElsewhere: 'Se ficar vazio, é usada a chave do Gemini em Modelo de IA.',
    voiceGap: 'Ainda não há chave do Gemini. Adicione-a em Configurações › Voz.',
    noVoice: 'Esta versão não inclui um serviço de narração.',
  },
  it: {
    needsProvider:
      'Nessun modello di IA è configurato. Aggiungi la tua chiave API in Impostazioni › Modello IA.',
    notSet: 'Non impostato',
    mediaHint: 'Scegli un fornitore e inserisci la sua chiave API per usarlo.',
    searchFree: 'Ricerca gratuita',
    searchHint: 'Usa fonti pubbliche gratuite, senza chiave API.',
    chatNote:
      'La chat usa la tua chiave API. Configura immagini, analisi dei media e ricerca in Media e ricerca IA.',
    voiceDesc:
      'Parla e GenOffice modifica il file aperto. Il modello in ascolto fa da sé le piccole modifiche e affida il resto al modello scelto nella casella della chat. La tua voce e il contenuto del file aperto vengono inviati a Google. Se attivo, nella barra delle schede appare un pulsante a onda sonora.',
    voiceModel: 'Modello in ascolto',
    voiceNote: 'Usa Gemini Live. Puoi ottenere una chiave API in Google AI Studio.',
    voiceElsewhere: 'Se il campo è vuoto, si usa la chiave Gemini del modello IA.',
    voiceGap: 'Manca la chiave Gemini. Aggiungila in Impostazioni › Voce.',
    noVoice: 'Questa versione non include un servizio di voce narrante.',
  },
  pl: {
    needsProvider:
      'Nie skonfigurowano jeszcze modelu AI. Dodaj swój klucz API w Ustawienia › Model AI.',
    notSet: 'Nie ustawiono',
    mediaHint: 'Wybierz dostawcę i wpisz jego klucz API, aby korzystać z tej funkcji.',
    searchFree: 'Bezpłatne wyszukiwanie',
    searchHint: 'Korzysta z bezpłatnych źródeł publicznych, bez klucza API.',
    chatNote:
      'Czat korzysta z Twojego klucza API. Obrazy, analizę multimediów i wyszukiwanie ustawisz w sekcji Media i wyszukiwanie AI.',
    voiceDesc:
      'Mów, a GenOffice zmieni otwarty plik. Model słuchający sam wprowadza drobne zmiany, a resztę przekazuje modelowi wybranemu w polu czatu. Twój głos i treść otwartego pliku są wysyłane do Google. Po włączeniu na pasku kart pojawia się przycisk fali dźwiękowej.',
    voiceModel: 'Model słuchający',
    voiceNote: 'Używa Gemini Live. Klucz API można uzyskać w Google AI Studio.',
    voiceElsewhere: 'Gdy pole jest puste, używany jest klucz Gemini z sekcji Model AI.',
    voiceGap: 'Brak klucza Gemini. Dodaj go w Ustawienia › Głos.',
    noVoice: 'Ta wersja nie zawiera usługi lektora.',
  },
  cs: {
    needsProvider:
      'Zatím není nastaven žádný model AI. Přidejte svůj klíč API v Nastavení › Model AI.',
    notSet: 'Nenastaveno',
    mediaHint: 'Vyberte poskytovatele a zadejte jeho klíč API.',
    searchFree: 'Bezplatné vyhledávání',
    searchHint: 'Používá bezplatné veřejné zdroje, klíč API není potřeba.',
    chatNote:
      'Chat používá váš vlastní klíč API. Obrázky, analýzu médií a vyhledávání nastavíte v části AI média a vyhledávání.',
    voiceDesc:
      'Mluvte a GenOffice upraví otevřený soubor. Naslouchající model provádí drobné změny sám a zbytek předá modelu vybranému v poli chatu. Váš hlas a obsah otevřeného souboru se odesílají společnosti Google. Po zapnutí se na panelu karet objeví tlačítko se zvukovou vlnou.',
    voiceModel: 'Naslouchající model',
    voiceNote: 'Používá Gemini Live. Klíč API získáte v Google AI Studio.',
    voiceElsewhere: 'Když pole zůstane prázdné, použije se klíč Gemini z části Model AI.',
    voiceGap: 'Zatím chybí klíč Gemini. Přidejte ho v Nastavení › Hlas.',
    noVoice: 'Tato verze neobsahuje službu pro namluvení.',
  },
  nl: {
    needsProvider:
      'Er is nog geen AI-model ingesteld. Voeg je API-sleutel toe via Instellingen › AI-model.',
    notSet: 'Niet ingesteld',
    mediaHint: 'Kies een provider en voer de API-sleutel in om dit te gebruiken.',
    searchFree: 'Gratis zoeken',
    searchHint: 'Gebruikt gratis openbare bronnen; geen API-sleutel nodig.',
    chatNote:
      'De chat gebruikt je eigen API-sleutel. Stel afbeeldingen, media-analyse en zoeken in onder AI-media en zoeken.',
    voiceDesc:
      'Praat, en GenOffice bewerkt het geopende bestand. Het luisterende model doet kleine wijzigingen zelf en geeft de rest door aan het model dat in het chatvak is gekozen. Je stem en de inhoud van het geopende bestand worden naar Google gestuurd. Als dit aan staat, verschijnt er een geluidsgolfknop in de tabbalk.',
    voiceModel: 'Luisterend model',
    voiceNote: 'Gebruikt Gemini Live. Een API-sleutel krijg je in Google AI Studio.',
    voiceElsewhere: 'Als dit leeg is, wordt de Gemini-sleutel onder AI-model gebruikt.',
    voiceGap: 'Nog geen Gemini-sleutel. Voeg deze toe via Instellingen › Stem.',
    noVoice: 'Deze versie heeft geen voice-overdienst.',
  },
  ms: {
    needsProvider: 'Belum ada model AI disediakan. Tambah kunci API anda di Tetapan › Model AI.',
    notSet: 'Belum ditetapkan',
    mediaHint: 'Pilih penyedia dan masukkan kunci API untuk menggunakannya.',
    searchFree: 'Carian percuma',
    searchHint: 'Menggunakan sumber awam percuma; tiada kunci API diperlukan.',
    chatNote:
      'Sembang menggunakan kunci API anda sendiri. Tetapkan imej, analisis media dan carian di Media & Carian AI.',
    voiceDesc:
      'Bercakaplah, dan GenOffice menyunting fail yang terbuka. Model pendengar membuat sendiri perubahan kecil dan menyerahkan yang lain kepada model yang dipilih dalam kotak sembang. Suara anda dan kandungan fail yang terbuka dihantar kepada Google. Apabila dihidupkan, butang gelombang bunyi muncul pada bar tab.',
    voiceModel: 'Model pendengar',
    voiceNote: 'Menggunakan Gemini Live. Kunci API boleh diperoleh di Google AI Studio.',
    voiceElsewhere: 'Jika dikosongkan, kunci Gemini di bawah Model AI digunakan.',
    voiceGap: 'Belum ada kunci Gemini. Tambahkannya di Tetapan › Suara.',
    noVoice: 'Versi ini tiada perkhidmatan suara latar.',
  },
  he: {
    needsProvider: 'עדיין לא הוגדר מודל AI. הוסיפו את מפתח ה-API שלכם בהגדרות › מודל AI.',
    notSet: 'לא הוגדר',
    mediaHint: 'בחרו ספק והזינו את מפתח ה-API שלו כדי להשתמש.',
    searchFree: 'חיפוש חינם',
    searchHint: 'משתמש במקורות ציבוריים חינמיים, ללא מפתח API.',
    chatNote: 'הצ׳אט משתמש במפתח ה-API שלכם. תמונות, ניתוח מדיה וחיפוש מוגדרים תחת מדיה וחיפוש AI.',
    voiceDesc:
      'דברו, ו-GenOffice יערוך את הקובץ הפתוח. המודל המאזין מבצע בעצמו שינויים קטנים ומעביר את השאר למודל שנבחר בתיבת הצ׳אט. הקול שלכם ותוכן הקובץ הפתוח נשלחים ל-Google. כשהאפשרות פעילה, כפתור של גל קול מופיע בסרגל הכרטיסיות.',
    voiceModel: 'המודל המאזין',
    voiceNote: 'משתמש ב-Gemini Live. אפשר לקבל מפתח API ב-Google AI Studio.',
    voiceElsewhere: 'אם השדה ריק, נעשה שימוש במפתח Gemini שתחת מודל AI.',
    voiceGap: 'עדיין אין מפתח Gemini. הוסיפו אותו בהגדרות › קול.',
    noVoice: 'בגרסה זו אין שירות קריינות.',
  },
  hi: {
    needsProvider: 'अभी कोई AI मॉडल सेट नहीं है। सेटिंग्स › AI मॉडल में अपनी API कुंजी जोड़ें।',
    notSet: 'सेट नहीं है',
    mediaHint: 'इस्तेमाल करने के लिए प्रदाता चुनें और उसकी API कुंजी डालें।',
    searchFree: 'मुफ़्त खोज',
    searchHint: 'मुफ़्त सार्वजनिक स्रोतों का उपयोग करता है; API कुंजी ज़रूरी नहीं।',
    chatNote:
      'चैट आपकी अपनी API कुंजी का उपयोग करती है। चित्र, मीडिया विश्लेषण और खोज AI मीडिया और खोज में सेट करें।',
    voiceDesc:
      'बोलिए, और GenOffice खुली फ़ाइल को संपादित करेगा। सुनने वाला मॉडल छोटे बदलाव ख़ुद करता है और बाकी काम चैट बॉक्स में चुने गए मॉडल को देता है। आपकी आवाज़ और खुली फ़ाइल की सामग्री Google को भेजी जाती है। चालू होने पर टैब बार में ध्वनि तरंग का बटन दिखता है।',
    voiceModel: 'सुनने वाला मॉडल',
    voiceNote: 'Gemini Live का उपयोग करता है। API कुंजी Google AI Studio में मिल सकती है।',
    voiceElsewhere: 'खाली छोड़ने पर AI मॉडल में दी गई Gemini कुंजी का उपयोग होता है।',
    voiceGap: 'अभी कोई Gemini कुंजी नहीं है। इसे सेटिंग्स › आवाज़ में जोड़ें।',
    noVoice: 'इस संस्करण में वॉइस-ओवर सेवा नहीं है।',
  },
  'zh-TW': {
    needsProvider: '還沒有可用的 AI 模型。請在 設定 › AI 模型 填入你的 API Key。',
    notSet: '未設定',
    mediaHint: '選擇服務商並填入 API Key 後即可使用。',
    searchFree: '免費搜尋',
    searchHint: '使用免費的公開來源，無需 API Key。',
    chatNote: '對話使用你自己的 API Key；生圖、媒體解析和搜尋在「生圖、媒體與搜尋」設定。',
    voiceDesc:
      '開口說話，GenOffice 就會編輯目前開啟的檔案。小改動由前台語音模型直接完成，其餘交給聊天框裡選取的模型。你的聲音和開啟檔案的內容會傳送給 Google。開啟後，分頁列會出現一個聲波按鈕。',
    voiceModel: '前台語音模型',
    voiceNote: '使用 Gemini Live。可以在 Google AI Studio 申請 API Key。',
    voiceElsewhere: '留空時，使用「AI 模型」裡已有的 Gemini Key。',
    voiceGap: '還沒有 Gemini Key。請到 設定 › 語音 裡填寫。',
    noVoice: '這個版本沒有接入配音服務。',
  },
  vi: {
    needsProvider:
      'Chưa thiết lập mô hình AI nào. Hãy thêm khóa API của bạn trong Cài đặt › Mô hình AI.',
    notSet: 'Chưa đặt',
    mediaHint: 'Chọn nhà cung cấp và nhập khóa API để sử dụng.',
    searchFree: 'Tìm kiếm miễn phí',
    searchHint: 'Dùng các nguồn công khai miễn phí, không cần khóa API.',
    chatNote:
      'Trò chuyện dùng khóa API của riêng bạn. Thiết lập hình ảnh, phân tích phương tiện và tìm kiếm trong Phương tiện AI & Tìm kiếm.',
    voiceDesc:
      'Hãy nói, GenOffice sẽ chỉnh sửa tệp đang mở. Mô hình lắng nghe tự làm các thay đổi nhỏ và giao phần còn lại cho mô hình được chọn trong khung chat. Giọng nói của bạn và nội dung tệp đang mở được gửi tới Google. Khi bật, nút sóng âm sẽ xuất hiện trên thanh tab.',
    voiceModel: 'Mô hình lắng nghe',
    voiceNote: 'Dùng Gemini Live. Bạn có thể lấy khóa API tại Google AI Studio.',
    voiceElsewhere: 'Nếu để trống, khóa Gemini trong Mô hình AI sẽ được dùng.',
    voiceGap: 'Chưa có khóa Gemini. Hãy thêm trong Cài đặt › Giọng nói.',
    noVoice: 'Phiên bản này không có dịch vụ lồng tiếng.',
  },
  tr: {
    needsProvider:
      'Henüz bir yapay zekâ modeli ayarlanmadı. API anahtarınızı Ayarlar › AI Modeli bölümüne ekleyin.',
    notSet: 'Ayarlanmadı',
    mediaHint: 'Kullanmak için bir sağlayıcı seçip API anahtarını girin.',
    searchFree: 'Ücretsiz arama',
    searchHint: 'Ücretsiz açık kaynakları kullanır; API anahtarı gerekmez.',
    chatNote:
      'Sohbet kendi API anahtarınızı kullanır. Görseller, medya analizi ve aramayı AI Medya ve Arama bölümünde ayarlayın.',
    voiceDesc:
      'Konuşun, GenOffice açık dosyayı düzenlesin. Dinleyen model küçük değişiklikleri kendisi yapar, gerisini sohbet kutusunda seçilen modele bırakır. Sesiniz ve açık dosyanın içeriği Google’a gönderilir. Açıkken sekme çubuğunda bir ses dalgası düğmesi görünür.',
    voiceModel: 'Dinleyen model',
    voiceNote: 'Gemini Live kullanır. API anahtarını Google AI Studio’dan alabilirsiniz.',
    voiceElsewhere: 'Boş bırakılırsa Yapay Zeka Modeli altındaki Gemini anahtarı kullanılır.',
    voiceGap: 'Henüz Gemini anahtarı yok. Ayarlar › Ses bölümünden ekleyin.',
    noVoice: 'Bu sürümde seslendirme hizmeti yok.',
  },
  hu: {
    needsProvider:
      'Még nincs beállítva AI-modell. Add meg az API-kulcsodat a Beállítások › AI-modell részben.',
    notSet: 'Nincs beállítva',
    mediaHint: 'A használathoz válassz szolgáltatót, és add meg az API-kulcsát.',
    searchFree: 'Ingyenes keresés',
    searchHint: 'Ingyenes nyilvános forrásokat használ, API-kulcs nem kell.',
    chatNote:
      'A csevegés a saját API-kulcsodat használja. A képeket, a médiaelemzést és a keresést az AI média és keresés részben állíthatod be.',
    voiceDesc:
      'Beszéljen, és a GenOffice szerkeszti a megnyitott fájlt. A kisebb módosításokat a hallgató modell maga végzi el, a többit a csevegőmezőben kiválasztott modellre bízza. A hangja és a megnyitott fájl tartalma a Google-höz kerül. Bekapcsolva egy hanghullám gomb jelenik meg a lapsávon.',
    voiceModel: 'Hallgató modell',
    voiceNote: 'A Gemini Live-ot használja. API-kulcsot a Google AI Studióban kérhet.',
    voiceElsewhere: 'Ha üresen marad, az AI-modellnél megadott Gemini-kulcsot használja.',
    voiceGap: 'Még nincs Gemini-kulcs. Adja meg a Beállítások › Hang részben.',
    noVoice: 'Ebben a verzióban nincs narrációs szolgáltatás.',
  },
}

export function byokStrings(lang: string): ByokStrings {
  return (BYOK_STRINGS as Record<string, ByokStrings>)[lang] ?? BYOK_STRINGS.en
}
