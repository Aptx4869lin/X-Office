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
  voiceNote: string
  /** {name} is one of the voice control models */
  voiceGap: string
  voiceDesc: string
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
    voiceNote: '语音识别、语音播报和快速处理模型使用你在下面填写的服务。',
    voiceGap: '{name}还没有设置好。请到 设置 › 语音 里填写。',
    voiceDesc:
      '说出或输入指令，GenOffice 就会编辑当前打开的文档，也可以替你打开、读取和操作其他应用。你的语音和指令会发送到你在下面设置的服务。开启后，标签栏会出现一个麦克风按钮。',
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
    voiceNote:
      'Speech recognition, spoken replies and the fast model use the services you fill in below.',
    voiceGap: '{name} is not set up. Fill it in under Settings › Voice.',
    voiceDesc:
      'Speak or type a command and GenOffice edits the open document, or opens, reads and operates other apps for you. Your voice and commands are sent to the services you set below. When on, a microphone button appears in the tab bar.',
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
    voiceNote: '音声認識、音声応答、高速モデルには、下で入力したサービスを使います。',
    voiceGap: '{name}が設定されていません。設定 › 音声 で入力してください。',
    voiceDesc:
      'コマンドを話すか入力すると、GenOffice が開いている文書を編集したり、ほかのアプリを開いて読み取り、操作したりします。音声とコマンドは、下で設定したサービスに送信されます。オンにすると、タブバーにマイクボタンが表示されます。',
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
    voiceNote: '음성 인식, 음성 응답, 빠른 모델은 아래에 입력한 서비스를 사용합니다.',
    voiceGap: '{name}이(가) 설정되지 않았습니다. 설정 › 음성에서 입력하세요.',
    voiceDesc:
      '명령을 말하거나 입력하면 GenOffice가 열려 있는 문서를 편집하고, 다른 앱을 열어 읽고 조작합니다. 음성과 명령은 아래에 설정한 서비스로 전송됩니다. 켜면 탭 표시줄에 마이크 버튼이 나타납니다.',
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
    voiceNote:
      'La reconnaissance vocale, les réponses vocales et le modèle rapide utilisent les services renseignés ci-dessous.',
    voiceGap: '{name} : non configuré. Renseignez-le dans Paramètres › Voix.',
    voiceDesc:
      'Dites ou saisissez une commande : GenOffice modifie le document ouvert, ou ouvre, lit et utilise d’autres applications pour vous. Votre voix et vos commandes sont envoyées aux services définis ci-dessous. Une fois activé, un bouton micro apparaît dans la barre d’onglets.',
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
    voiceNote:
      'Spracherkennung, gesprochene Antworten und das schnelle Modell nutzen die unten eingetragenen Dienste.',
    voiceGap: '{name}: nicht eingerichtet. Tragen Sie die Daten unter Einstellungen › Stimme ein.',
    voiceDesc:
      'Sprechen oder tippen Sie einen Befehl: GenOffice bearbeitet das geöffnete Dokument oder öffnet, liest und bedient andere Apps für Sie. Ihre Sprache und Befehle werden an die unten festgelegten Dienste gesendet. Wenn aktiviert, erscheint eine Mikrofontaste in der Tableiste.',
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
    voiceNote:
      'El reconocimiento de voz, las respuestas habladas y el modelo rápido usan los servicios que indiques abajo.',
    voiceGap: '{name}: sin configurar. Rellénalo en Configuración › Voz.',
    voiceDesc:
      'Di o escribe una orden y GenOffice edita el documento abierto, o abre, lee y maneja otras aplicaciones por ti. Tu voz y tus órdenes se envían a los servicios que configures abajo. Al activarlo, aparece un botón de micrófono en la barra de pestañas.',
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
    voiceNote: 'การรู้จำเสียง การตอบด้วยเสียง และโมเดลเร็ว ใช้บริการที่คุณกรอกด้านล่าง',
    voiceGap: '{name} ยังไม่ได้ตั้งค่า โปรดกรอกที่ การตั้งค่า › เสียง',
    voiceDesc:
      'พูดหรือพิมพ์คำสั่ง แล้ว GenOffice จะแก้ไขเอกสารที่เปิดอยู่ หรือเปิด อ่าน และควบคุมแอปอื่นให้คุณ เสียงและคำสั่งของคุณจะถูกส่งไปยังบริการที่คุณตั้งไว้ด้านล่าง เมื่อเปิดใช้ ปุ่มไมโครโฟนจะปรากฏในแถบแท็บ',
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
    voiceNote:
      'Pengenalan ucapan, balasan suara, dan model cepat memakai layanan yang Anda isi di bawah.',
    voiceGap: '{name} belum disiapkan. Isi di Pengaturan › Suara.',
    voiceDesc:
      'Ucapkan atau ketik perintah, lalu GenOffice mengedit dokumen yang terbuka, atau membuka, membaca, dan mengoperasikan aplikasi lain untuk Anda. Suara dan perintah Anda dikirim ke layanan yang Anda atur di bawah. Saat aktif, tombol mikrofon muncul di bilah tab.',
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
    voiceNote:
      'Распознавание речи, голосовые ответы и быстрая модель используют сервисы, указанные ниже.',
    voiceGap: '{name}: не настроено. Заполните данные в разделе Настройки › Голос.',
    voiceDesc:
      'Произнесите или введите команду, и GenOffice отредактирует открытый документ либо откроет, прочитает и выполнит действия в других приложениях. Голос и команды отправляются в сервисы, заданные ниже. После включения на панели вкладок появится кнопка микрофона.',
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
    voiceNote:
      'يستخدم التعرّف على الكلام والردود الصوتية والنموذج السريع الخدمات التي تدخلها أدناه.',
    voiceGap: '{name}: غير مُعَدّ. أدخل البيانات في الإعدادات › الصوت.',
    voiceDesc:
      'انطق أمرًا أو اكتبه ليحرّر GenOffice المستند المفتوح، أو يفتح التطبيقات الأخرى ويقرأها ويشغّلها نيابةً عنك. يُرسَل صوتك وأوامرك إلى الخدمات التي تحددها أدناه. عند التفعيل يظهر زر ميكروفون في شريط علامات التبويب.',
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
    voiceNote:
      'O reconhecimento de fala, as respostas faladas e o modelo rápido usam os serviços informados abaixo.',
    voiceGap: '{name}: não configurado. Preencha em Configurações › Voz.',
    voiceDesc:
      'Fale ou digite um comando e o GenOffice edita o documento aberto, ou abre, lê e opera outros aplicativos para você. Sua voz e seus comandos são enviados aos serviços definidos abaixo. Quando ativado, um botão de microfone aparece na barra de abas.',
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
    voiceNote:
      'Il riconoscimento vocale, le risposte vocali e il modello veloce usano i servizi indicati sotto.',
    voiceGap: '{name}: non configurato. Compila i dati in Impostazioni › Voce.',
    voiceDesc:
      'Pronuncia o digita un comando e GenOffice modifica il documento aperto, oppure apre, legge e usa altre app per te. La voce e i comandi vengono inviati ai servizi impostati sotto. Se attivo, nella barra delle schede compare un pulsante del microfono.',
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
    voiceNote:
      'Rozpoznawanie mowy, odpowiedzi głosowe i szybki model korzystają z usług podanych poniżej.',
    voiceGap: '{name}: nie skonfigurowano. Uzupełnij dane w Ustawienia › Głos.',
    voiceDesc:
      'Wypowiedz lub wpisz polecenie, a GenOffice zmieni otwarty dokument albo otworzy, odczyta i obsłuży inne aplikacje. Twój głos i polecenia są wysyłane do usług ustawionych poniżej. Po włączeniu na pasku kart pojawi się przycisk mikrofonu.',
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
    voiceNote: 'Rozpoznávání řeči, mluvené odpovědi a rychlý model používají služby vyplněné níže.',
    voiceGap: '{name}: není nastaveno. Vyplňte údaje v Nastavení › Hlas.',
    voiceDesc:
      'Řekněte nebo napište příkaz a GenOffice upraví otevřený dokument, případně otevře, přečte a ovládne jiné aplikace. Váš hlas a příkazy se odesílají službám nastaveným níže. Po zapnutí se na liště karet zobrazí tlačítko mikrofonu.',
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
    voiceNote:
      'Spraakherkenning, gesproken antwoorden en het snelle model gebruiken de diensten die je hieronder invult.',
    voiceGap: '{name} is niet ingesteld. Vul dit in via Instellingen › Stem.',
    voiceDesc:
      'Spreek of typ een opdracht en GenOffice bewerkt het geopende document, of opent, leest en bedient andere apps voor je. Je stem en opdrachten worden naar de hieronder ingestelde diensten gestuurd. Als dit aan staat, verschijnt er een microfoonknop in de tabbalk.',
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
    voiceNote:
      'Pengecaman pertuturan, balasan suara dan model pantas menggunakan perkhidmatan yang anda isi di bawah.',
    voiceGap: '{name} belum disediakan. Isikan di Tetapan › Suara.',
    voiceDesc:
      'Sebut atau taip arahan dan GenOffice akan menyunting dokumen yang terbuka, atau membuka, membaca dan mengendalikan aplikasi lain untuk anda. Suara dan arahan anda dihantar kepada perkhidmatan yang ditetapkan di bawah. Apabila dihidupkan, butang mikrofon muncul pada bar tab.',
    noVoice: 'Versi ini tiada perkhidmatan suara latar.',
  },
  he: {
    needsProvider: 'עדיין לא הוגדר מודל AI. הוסיפו את מפתח ה-API שלכם בהגדרות › מודל AI.',
    notSet: 'לא הוגדר',
    mediaHint: 'בחרו ספק והזינו את מפתח ה-API שלו כדי להשתמש.',
    searchFree: 'חיפוש חינם',
    searchHint: 'משתמש במקורות ציבוריים חינמיים, ללא מפתח API.',
    chatNote: 'הצ׳אט משתמש במפתח ה-API שלכם. תמונות, ניתוח מדיה וחיפוש מוגדרים תחת מדיה וחיפוש AI.',
    voiceNote: 'זיהוי הדיבור, התשובות הקוליות והמודל המהיר משתמשים בשירותים שתמלאו למטה.',
    voiceGap: '{name}: לא הוגדר. מלאו את הפרטים בהגדרות › קול.',
    voiceDesc:
      'אמרו או הקלידו פקודה ו-GenOffice יערוך את המסמך הפתוח, או יפתח, יקרא ויפעיל אפליקציות אחרות עבורכם. הקול והפקודות נשלחים לשירותים שהגדרתם למטה. כשהאפשרות פעילה, מופיע לחצן מיקרופון בסרגל הכרטיסיות.',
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
    voiceNote: 'वाक् पहचान, बोलकर जवाब और तेज़ मॉडल नीचे भरी गई सेवाओं का उपयोग करते हैं।',
    voiceGap: '{name} सेट नहीं है। इसे सेटिंग्स › आवाज़ में भरें।',
    voiceDesc:
      'कमांड बोलें या लिखें, और GenOffice खुले दस्तावेज़ को संपादित करेगा या आपके लिए दूसरे ऐप खोलेगा, पढ़ेगा और चलाएगा। आपकी आवाज़ और कमांड नीचे सेट की गई सेवाओं को भेजे जाते हैं। चालू करने पर टैब बार में माइक्रोफ़ोन बटन दिखता है।',
    noVoice: 'इस संस्करण में वॉइस-ओवर सेवा नहीं है।',
  },
  'zh-TW': {
    needsProvider: '還沒有可用的 AI 模型。請在 設定 › AI 模型 填入你的 API Key。',
    notSet: '未設定',
    mediaHint: '選擇服務商並填入 API Key 後即可使用。',
    searchFree: '免費搜尋',
    searchHint: '使用免費的公開來源，無需 API Key。',
    chatNote: '對話使用你自己的 API Key；生圖、媒體解析和搜尋在「生圖、媒體與搜尋」設定。',
    voiceNote: '語音辨識、語音播報和快速處理模型使用你在下方填寫的服務。',
    voiceGap: '{name}尚未設定。請到 設定 › 語音 填寫。',
    voiceDesc:
      '說出或輸入指令，GenOffice 就會編輯目前開啟的文件，也可以替你開啟、讀取和操作其他應用程式。你的語音和指令會傳送到你在下方設定的服務。開啟後，分頁列會出現一個麥克風按鈕。',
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
    voiceNote:
      'Nhận dạng giọng nói, trả lời bằng giọng nói và mô hình nhanh dùng các dịch vụ bạn điền bên dưới.',
    voiceGap: '{name} chưa được thiết lập. Hãy điền trong Cài đặt › Giọng nói.',
    voiceDesc:
      'Nói hoặc nhập lệnh, GenOffice sẽ chỉnh sửa tài liệu đang mở, hoặc mở, đọc và thao tác ứng dụng khác giúp bạn. Giọng nói và lệnh của bạn được gửi tới các dịch vụ bạn đặt bên dưới. Khi bật, nút micrô xuất hiện trên thanh thẻ.',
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
    voiceNote:
      'Konuşma tanıma, sesli yanıtlar ve hızlı model aşağıda girdiğiniz hizmetleri kullanır.',
    voiceGap: '{name} ayarlanmadı. Ayarlar › Ses bölümünde doldurun.',
    voiceDesc:
      'Bir komut söyleyin veya yazın; GenOffice açık belgeyi düzenler ya da diğer uygulamaları sizin için açar, okur ve kullanır. Sesiniz ve komutlarınız aşağıda ayarladığınız hizmetlere gönderilir. Açıldığında sekme çubuğunda bir mikrofon düğmesi görünür.',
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
    voiceNote:
      'A beszédfelismerés, a hangos válaszok és a gyors modell az alább megadott szolgáltatásokat használja.',
    voiceGap: '{name}: nincs beállítva. Töltsd ki a Beállítások › Hang részben.',
    voiceDesc:
      'Mondj vagy írj be egy parancsot, és a GenOffice szerkeszti a megnyitott dokumentumot, vagy megnyit, elolvas és kezel más alkalmazásokat. A hangod és a parancsaid az alább beállított szolgáltatásokhoz kerülnek. Bekapcsolva mikrofongomb jelenik meg a lapsávon.',
    noVoice: 'Ebben a verzióban nincs narrációs szolgáltatás.',
  },
}

export function byokStrings(lang: string): ByokStrings {
  return (BYOK_STRINGS as Record<string, ByokStrings>)[lang] ?? BYOK_STRINGS.en
}
