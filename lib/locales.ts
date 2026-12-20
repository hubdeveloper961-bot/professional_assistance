export type AppLocale =
  | "sw"
  | "ha"
  | "yo"
  | "am"
  | "zu"
  | "en"
  | "fr"
  | "ar"
  | "es"
  | "pt";

export type LocaleGroup = "african" | "global";

export interface LocaleOption {
  code: AppLocale;
  shortCode: string;
  name: string;
  nativeName: string;
  flag: string;
  group: LocaleGroup;
  dir: "ltr" | "rtl";
}

export const APP_LOCALES: LocaleOption[] = [
  // African Languages (5)
  {
    code: "sw",
    shortCode: "SW",
    name: "Kiswahili",
    nativeName: "Kiswahili",
    flag: "🇹🇿",
    group: "african",
    dir: "ltr",
  },
  {
    code: "ha",
    shortCode: "HA",
    name: "Hausa",
    nativeName: "Hausa",
    flag: "🇳🇬",
    group: "african",
    dir: "ltr",
  },
  {
    code: "yo",
    shortCode: "YO",
    name: "Yorùbá",
    nativeName: "Yorùbá",
    flag: "🇳🇬",
    group: "african",
    dir: "ltr",
  },
  {
    code: "am",
    shortCode: "AM",
    name: "Amharic",
    nativeName: "አማርኛ",
    flag: "🇪🇹",
    group: "african",
    dir: "ltr",
  },
  {
    code: "zu",
    shortCode: "ZU",
    name: "isiZulu",
    nativeName: "isiZulu",
    flag: "🇿🇦",
    group: "african",
    dir: "ltr",
  },
  // Global Languages (5)
  {
    code: "en",
    shortCode: "EN",
    name: "English",
    nativeName: "English",
    flag: "🌐",
    group: "global",
    dir: "ltr",
  },
  {
    code: "fr",
    shortCode: "FR",
    name: "French",
    nativeName: "Français",
    flag: "🇫🇷",
    group: "global",
    dir: "ltr",
  },
  {
    code: "ar",
    shortCode: "AR",
    name: "Arabic",
    nativeName: "العربية",
    flag: "🇸🇦",
    group: "global",
    dir: "rtl",
  },
  {
    code: "es",
    shortCode: "ES",
    name: "Spanish",
    nativeName: "Español",
    flag: "🇪🇸",
    group: "global",
    dir: "ltr",
  },
  {
    code: "pt",
    shortCode: "PT",
    name: "Portuguese",
    nativeName: "Português",
    flag: "🇧🇷",
    group: "global",
    dir: "ltr",
  },
];

export interface UIStrings {
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  searchPlaceholder: string;
  trustLine: string;
  popularTitle: string;
  studiosTitle: string;
  studiosSubtitle: string;
  browseAllTools: string;
  openStudio: string;
  toolsLabel: string;
  nav: {
    home: string;
    allTools: string;
    favorites: string;
    history: string;
    settings: string;
    privacy: string;
    menu: string;
    close: string;
  };
  lang: {
    switchLabel: string;
    searchPlaceholder: string;
    africanGroup: string;
    globalGroup: string;
    noMatch: string;
  };
  common: {
    freeLocalBadge: string;
    backToHome: string;
    backToAllTools: string;
    saveFavorite: string;
    savedFavorite: string;
    relatedTools: string;
    clearSearch: string;
    noResults: string;
    noResultsHint: string;
    download: string;
    copy: string;
    copied: string;
    reset: string;
    cancel: string;
    offlineNote: string;
    installApp: string;
    lightMode: string;
    darkMode: string;
    privacyPromise: string;
    allStudios: string;
  };
  pages: {
    favoritesTitle: string;
    favoritesEmpty: string;
    historyTitle: string;
    historyEmpty: string;
    clearHistory: string;
    settingsTitle: string;
    settingsSubtitle: string;
    privacyTitle: string;
    privacySubtitle: string;
    allToolsTitle: string;
    allToolsSubtitle: string;
  };
  studios: Record<
    | "pdf"
    | "image"
    | "passport"
    | "media"
    | "docs"
    | "design"
    | "qr"
    | "dev"
    | "files"
    | "text"
    | "business"
    | "education",
    { title: string; short: string }
  >;
}

const EN: UIStrings = {
  tagline: "100% Free Client-Side Digital Toolkit",
  heroTitle: "Every digital tool you need, right in your browser.",
  heroSubtitle:
    "Convert, edit, compress, design, code, calculate, and manage files privately with zero uploads and zero accounts.",
  searchPlaceholder: "What do you want to do? e.g. Merge PDF, Resize Image, Format JSON...",
  trustLine: "100% Free · No Account · Private (Runs on Your Device)",
  popularTitle: "Popular quick actions",
  studiosTitle: "12 dedicated studios",
  studiosSubtitle: "Pick a studio below or search any tool above to get started immediately.",
  browseAllTools: "Browse all tools",
  openStudio: "Open studio",
  toolsLabel: "tools",
  nav: {
    home: "Home",
    allTools: "All Tools",
    favorites: "Favorites",
    history: "History",
    settings: "Settings",
    privacy: "Privacy",
    menu: "Menu",
    close: "Close",
  },
  lang: {
    switchLabel: "Language",
    searchPlaceholder: "Search language...",
    africanGroup: "African Languages",
    globalGroup: "Global Languages",
    noMatch: "No language found",
  },
  common: {
    freeLocalBadge: "Runs locally on your device · Never uploaded",
    backToHome: "Home",
    backToAllTools: "All Tools",
    saveFavorite: "Save to favorites",
    savedFavorite: "Favorited",
    relatedTools: "Related tools",
    clearSearch: "Clear",
    noResults: "No matching tools found",
    noResultsHint: "Try another keyword like PDF, resize, QR, JSON, invoice, or GPA.",
    download: "Download",
    copy: "Copy",
    copied: "Copied",
    reset: "Reset",
    cancel: "Cancel",
    offlineNote: "Offline mode — client-side tools continue to work locally.",
    installApp: "Install App",
    lightMode: "Light",
    darkMode: "Dark",
    privacyPromise: "Files stay strictly on your device",
    allStudios: "All Studios",
  },
  pages: {
    favoritesTitle: "Your saved tools",
    favoritesEmpty: "You have not favorited any tools yet. Tap the star icon on any tool to keep it here.",
    historyTitle: "Recent activity",
    historyEmpty: "Tools you open or run will appear here locally for quick return.",
    clearHistory: "Clear history",
    settingsTitle: "Settings & preferences",
    settingsSubtitle: "Customize language, theme, and local browser preferences.",
    privacyTitle: "Local-first privacy pledge",
    privacySubtitle: "Zero uploads, zero tracking cookies, zero accounts, zero paywalls.",
    allToolsTitle: "Complete tool directory",
    allToolsSubtitle: "Every studio and client-side utility in one searchable index.",
  },
  studios: {
    pdf: { title: "PDF Studio", short: "Merge, split, compress, rotate, sign, protect & convert PDFs." },
    image: { title: "Image Studio", short: "Convert formats, target KB compress, resize, crop, filters & EXIF." },
    passport: { title: "Passport & ID Photo", short: "Passport, visa, student & employee IDs with print sheet layouts." },
    media: { title: "Video & Audio", short: "Trim, compress, convert media, record voice, waveform & SRT/VTT." },
    docs: { title: "Docs, Office & OCR", short: "DOCX, XLSX, CSV, JSON, Markdown, templates, scanner & OCR." },
    design: { title: "Creative Design", short: "Posters, flyers, banners, memes, collages, stickers & cards." },
    qr: { title: "QR & Barcode", short: "URL, Wi-Fi, vCard, WhatsApp QR, bulk ZIP, barcodes & reader." },
    dev: { title: "Developer & Code", short: "12-language code editor, formatters, regex, JWT, hash & CSS tools." },
    files: { title: "File Management", short: "ZIP, TAR/GZIP, bulk rename, split/merge, hash & duplicate finder." },
    text: { title: "Text & Writing", short: "Counters, case, slug, sort, deduplicate, diff & Markdown to PDF." },
    business: { title: "Business & Productivity", short: "Invoices, receipts, quotes, VAT/profit, date calculators & planner." },
    education: { title: "Education & Student", short: "Scientific & fraction math, GPA, periodic table, flashcards & citations." },
  },
};

export const UI_STRINGS: Record<AppLocale, UIStrings> = {
  en: EN,
  sw: {
    ...EN,
    tagline: "Zana za Kidijitali Bure 100% Kwenye Kivinjari",
    heroTitle: "Zana zote za kidijitali unazohitaji, moja kwa moja kwenye kivinjari chako.",
    heroSubtitle: "Geuza, hariri, bana, buni, andika msimbo, hesabu, na dhibiti faili kwa faragha kamili bila kupakia kwenye seva.",
    searchPlaceholder: "Unataka kufanya nini? k.m. Unganisha PDF, Badili ukubwa wa picha, JSON...",
    trustLine: "Bure 100% · Bila Akaunti · Faragha (Inafanya Kazi Kwenye Kifaa Chako)",
    popularTitle: "Vitendo vya haraka maarufu",
    studiosTitle: "Studio 12 maalum",
    studiosSubtitle: "Chagua studio hapa chini au tafuta zana yoyote juu kuanza mara moja.",
    browseAllTools: "Tazama zana zote",
    openStudio: "Fungua studio",
    toolsLabel: "zana",
    nav: {
      home: "Nyumbani",
      allTools: "Zana Zote",
      favorites: "Vipendwa",
      history: "Historia",
      settings: "Mipangilio",
      privacy: "Faragha",
      menu: "Menyu",
      close: "Funga",
    },
    lang: {
      switchLabel: "Lugha",
      searchPlaceholder: "Tafuta lugha...",
      africanGroup: "Lugha za Kiafrika",
      globalGroup: "Lugha za Kimataifa",
      noMatch: "Hakuna lugha iliyopatikana",
    },
    common: {
      ...EN.common,
      freeLocalBadge: "Inafanya kazi kwenye kifaa chako · Haipakiwi popote",
      backToHome: "Nyumbani",
      backToAllTools: "Zana Zote",
      saveFavorite: "Hifadhi kwenye vipendwa",
      savedFavorite: "Imehifadhiwa",
      relatedTools: "Zana zinazohusiana",
      clearSearch: "Safisha",
      download: "Pakua",
      copy: "Nakili",
      copied: "Imenakiliwa",
      reset: "Rudisha",
      cancel: "Ghairi",
      lightMode: "Mwanga",
      darkMode: "Giza",
      installApp: "Sakinisha App",
      privacyPromise: "Faili zako hazitoki kwenye kifaa chako",
      allStudios: "Studio Zote",
    },
  },
  ha: {
    ...EN,
    tagline: "Kayan Aikin Dijital Kyauta 100% Cikin Burauza",
    heroTitle: "Dukkan kayan aikin dijital da kake bukata, kai tsaye a burauzarka.",
    heroSubtitle: "Sauya, gyara, matse, tsara, rubuta lamba, lissafa, da sarrafa fayiloli cikin sirri ba tare da loda su uwar garke ba.",
    searchPlaceholder: "Me kake son yi? misali Haɗa PDF, Rage girman hoto, JSON...",
    trustLine: "Kyauta 100% · Babu Asusu · Sirri (Yana Aiki A Na'urarka)",
    popularTitle: "Ayyukan gaggawa da aka fi amfani da su",
    studiosTitle: "Situdiyo 12 na musamman",
    browseAllTools: "Duba dukkan kayan aiki",
    openStudio: "Buɗe situdiyo",
    nav: {
      home: "Gida",
      allTools: "Duka",
      favorites: "Waɗanda Aka Fi So",
      history: "Tarihi",
      settings: "Saituna",
      privacy: "Sirri",
      menu: "Menu",
      close: "Rufe",
    },
    lang: {
      ...EN.lang,
      switchLabel: "Harshe",
      searchPlaceholder: "Nemi harshe...",
      africanGroup: "Harsunan Afirka",
      globalGroup: "Harsunan Duniya",
    },
    common: {
      ...EN.common,
      freeLocalBadge: "Yana aiki kai tsaye a na'urarka · Babu loda fayil",
      download: "Sauke",
      copy: "Kwafi",
      copied: "An kwafi",
      reset: "Sake saitawa",
    },
  },
  yo: {
    ...EN,
    tagline: "Àwọn Irinṣẹ́ Díjítà Ọ̀fẹ́ 100% Lórí Aṣàwákiri",
    heroTitle: "Gbogbo irinṣẹ́ díjítà tí o nílò, tààrà nínú aṣàwákiri rẹ.",
    heroSubtitle: "Yí padà, ṣàtúnṣe, dín ìwọ̀n kù, ṣe àpẹrẹ, kọ kóòdù, ṣírò, kí o sì ṣàkóso fáìlì láì fi wọ́n sókè sí ìpín-ojú.",
    searchPlaceholder: "Kí ni o fẹ́ ṣe? bíi Darapọ̀ PDF, Yí ìwọ̀n àwòrán padà, JSON...",
    trustLine: "Ọ̀fẹ́ 100% · Kò Nílò Àkáùntì · Àṣírí (Ó Ń Ṣiṣẹ́ Lórí Ẹ̀rọ Rẹ)",
    popularTitle: "Àwọn ìṣe kíákíá tí a mọ̀",
    studiosTitle: "Sítúdíò 12 pàtàkì",
    browseAllTools: "Wo gbogbo irinṣẹ́",
    openStudio: "Ṣí sítúdíò",
    nav: {
      home: "Ilé",
      allTools: "Gbogbo Irinṣẹ́",
      favorites: "Àwọn Àyànfẹ́",
      history: "Ìtàn",
      settings: "Ètò",
      privacy: "Àṣírí",
      menu: "Àtòjọ",
      close: "Padé",
    },
    lang: {
      ...EN.lang,
      switchLabel: "Èdè",
      searchPlaceholder: "Wá èdè...",
      africanGroup: "Àwọn Èdè Áfíríkà",
      globalGroup: "Àwọn Èdè Àgbáyé",
    },
  },
  am: {
    ...EN,
    tagline: "100% ነፃ የዲጂታል መሳሪያዎች ስብስብ",
    heroTitle: "የሚፈልጉት ሁሉም ዲጂታል መሳሪያ በአሳሽዎ ውስጥ።",
    heroSubtitle: "ፋይሎችን ወደ ሰርቨር ሳይጭኑ በመሳሪያዎ ላይ ብቻ ይቀይሩ፣ ያርትዑ፣ ያሳንሱ፣ ይንደፉ እና ያስሉ።",
    searchPlaceholder: "ምን ማድረግ ይፈልጋሉ? ለምሳሌ PDF አጣምር፣ ምስል አሳንስ፣ JSON...",
    trustLine: "100% ነፃ · መለያ አያስፈልግም · ግላዊ (በመሳሪያዎ ላይ ይሰራል)",
    popularTitle: "ታዋቂ ፈጣን ተግባራት",
    studiosTitle: "12 ስቱዲዮዎች",
    browseAllTools: "ሁሉንም መሳሪያዎች ይመልከቱ",
    openStudio: "ስቱዲዮ ክፈት",
    nav: {
      home: "መነሻ",
      allTools: "ሁሉም መሳሪያዎች",
      favorites: "ተወዳጆች",
      history: "ታሪክ",
      settings: "ቅንብሮች",
      privacy: "ግላዊነት",
      menu: "ምናሌ",
      close: "ዝጋ",
    },
    lang: {
      ...EN.lang,
      switchLabel: "ቋንቋ",
      searchPlaceholder: "ቋንቋ ይፈልጉ...",
      africanGroup: "የአፍሪካ ቋንቋዎች",
      globalGroup: "ዓለም አቀፍ ቋንቋዎች",
    },
    common: {
      ...EN.common,
      freeLocalBadge: "በመሳሪያዎ ላይ ብቻ ይሰራል · አይጫንም",
      download: "አውርድ",
      copy: "ቅዳ",
      copied: "ተቀድቷል",
      reset: "ዳግም አስጀምር",
    },
  },
  zu: {
    ...EN,
    tagline: "Amathuluzi Edijithali Amahhala 100% Kusiphequluli",
    heroTitle: "Wonke amathuluzi edijithali owadingayo, khona lapha kusiphequluli sakho.",
    heroSubtitle: "Guqula, hlela, nciphisa, klama, bhala ikhodi, bala futhi uphathe amafayela ngokuyimfihlo ngaphandle kokuwalayisha.",
    searchPlaceholder: "Ufuna ukwenzani? isib. Hlanganisa PDF, Nciphisa isithombe, JSON...",
    trustLine: "Mahhala 100% · Akukho Akhawunti · Okuyimfihlo (Kusebenza Kudivayisi Yakho)",
    popularTitle: "Izenzo ezisheshayo ezidumile",
    studiosTitle: "Izitudiyo ezikhethekile eziyi-12",
    browseAllTools: "Buka wonke amathuluzi",
    openStudio: "Vula isitudiyo",
    nav: {
      home: "Ikhaya",
      allTools: "Wonke",
      favorites: "Izintandokazi",
      history: "Umlando",
      settings: "Izilungiselelo",
      privacy: "Ubumfihlo",
      menu: "Imenyu",
      close: "Vala",
    },
    lang: {
      ...EN.lang,
      switchLabel: "Ulimi",
      searchPlaceholder: "Sesha ulimi...",
      africanGroup: "Izilimi Zase-Afrika",
      globalGroup: "Izilimi Zomhlaba",
    },
  },
  fr: {
    ...EN,
    tagline: "Boîte à outils numérique 100% gratuite",
    heroTitle: "Tous vos outils numériques, directement dans votre navigateur.",
    heroSubtitle:
      "Convertissez, modifiez, compressez, créez, codez et gérez vos fichiers en toute confidentialité, sans envoi ni compte.",
    searchPlaceholder: "Que voulez-vous faire ? ex. Fusionner PDF, Redimensionner image, JSON...",
    trustLine: "100% Gratuit · Sans compte · Privé (Exécuté sur votre appareil)",
    popularTitle: "Actions rapides populaires",
    studiosTitle: "12 studios dédiés",
    studiosSubtitle: "Choisissez un studio ci-dessous ou recherchez un outil pour commencer.",
    browseAllTools: "Voir tous les outils",
    openStudio: "Ouvrir le studio",
    toolsLabel: "outils",
    nav: {
      home: "Accueil",
      allTools: "Tous les outils",
      favorites: "Favoris",
      history: "Historique",
      settings: "Réglages",
      privacy: "Confidentialité",
      menu: "Menu",
      close: "Fermer",
    },
    lang: {
      switchLabel: "Langue",
      searchPlaceholder: "Rechercher une langue...",
      africanGroup: "Langues africaines",
      globalGroup: "Langues internationales",
      noMatch: "Aucune langue trouvée",
    },
    common: {
      ...EN.common,
      freeLocalBadge: "Exécuté localement · Aucun fichier envoyé",
      download: "Télécharger",
      copy: "Copier",
      copied: "Copié",
      reset: "Réinitialiser",
      cancel: "Annuler",
      lightMode: "Clair",
      darkMode: "Sombre",
      installApp: "Installer",
      privacyPromise: "Vos fichiers restent sur votre appareil",
      allStudios: "Tous les studios",
    },
  },
  ar: {
    ...EN,
    tagline: "مجموعة الأدوات الرقمية المجانية 100% داخل المتصفح",
    heroTitle: "كل الأدوات الرقمية التي تحتاجها، مباشرة في متصفحك.",
    heroSubtitle: "حوّل، حرّر، اضغط، صمّم، اكتب الكود، واحسب بخصوصية تامة دون رفع أي ملف أو إنشاء حساب.",
    searchPlaceholder: "ماذا تريد أن تفعل؟ مثال: دمج PDF، تصغير صورة، تنسيق JSON...",
    trustLine: "مجاني 100% · بدون حساب · خصوصية كاملة (يعمل على جهازك)",
    popularTitle: "إجراءات سريعة شائعة",
    studiosTitle: "12 استوديو متخصصًا",
    studiosSubtitle: "اختر استوديو أدناه أو ابحث عن أي أداة للبدء فورًا.",
    browseAllTools: "تصفح جميع الأدوات",
    openStudio: "افتح الاستوديو",
    toolsLabel: "أداة",
    nav: {
      home: "الرئيسية",
      allTools: "كل الأدوات",
      favorites: "المفضلة",
      history: "السجل",
      settings: "الإعدادات",
      privacy: "الخصوصية",
      menu: "القائمة",
      close: "إغلاق",
    },
    lang: {
      switchLabel: "اللغة",
      searchPlaceholder: "ابحث عن لغة...",
      africanGroup: "اللغات الأفريقية",
      globalGroup: "اللغات العالمية",
      noMatch: "لم يتم العثور على لغة",
    },
    common: {
      ...EN.common,
      freeLocalBadge: "يعمل محليًا على جهازك · لا يتم رفع الملفات",
      backToHome: "الرئيسية",
      backToAllTools: "كل الأدوات",
      saveFavorite: "حفظ في المفضلة",
      savedFavorite: "في المفضلة",
      relatedTools: "أدوات ذات صلة",
      clearSearch: "مسح",
      noResults: "لا توجد أدوات مطابقة",
      noResultsHint: "جرّب كلمة أخرى مثل PDF أو QR أو JSON أو فاتورة.",
      download: "تنزيل",
      copy: "نسخ",
      copied: "تم النسخ",
      reset: "إعادة ضبط",
      cancel: "إلغاء",
      lightMode: "فاتح",
      darkMode: "داكن",
      installApp: "تثبيت التطبيق",
      privacyPromise: "ملفاتك تبقى على جهازك فقط",
      allStudios: "جميع الاستوديوهات",
    },
  },
  es: {
    ...EN,
    tagline: "Kit digital 100% gratuito en el navegador",
    heroTitle: "Todas las herramientas digitales que necesitas, en tu navegador.",
    heroSubtitle:
      "Convierte, edita, comprime, diseña, programa y calcula en privado sin subir archivos ni crear cuentas.",
    searchPlaceholder: "¿Qué quieres hacer? ej. Unir PDF, Redimensionar imagen, JSON...",
    trustLine: "100% Gratis · Sin cuenta · Privado (Se ejecuta en tu dispositivo)",
    popularTitle: "Acciones rápidas populares",
    studiosTitle: "12 estudios dedicados",
    studiosSubtitle: "Elige un estudio abajo o busca cualquier herramienta arriba.",
    browseAllTools: "Ver todas las herramientas",
    openStudio: "Abrir estudio",
    toolsLabel: "herramientas",
    nav: {
      home: "Inicio",
      allTools: "Herramientas",
      favorites: "Favoritos",
      history: "Historial",
      settings: "Ajustes",
      privacy: "Privacidad",
      menu: "Menú",
      close: "Cerrar",
    },
    lang: {
      switchLabel: "Idioma",
      searchPlaceholder: "Buscar idioma...",
      africanGroup: "Idiomas africanos",
      globalGroup: "Idiomas globales",
      noMatch: "No se encontró ningún idioma",
    },
    common: {
      ...EN.common,
      freeLocalBadge: "Se ejecuta localmente · Sin subidas",
      download: "Descargar",
      copy: "Copiar",
      copied: "Copiado",
      reset: "Restablecer",
      cancel: "Cancelar",
      lightMode: "Claro",
      darkMode: "Oscuro",
      installApp: "Instalar",
      privacyPromise: "Tus archivos nunca salen de tu dispositivo",
      allStudios: "Todos los estudios",
    },
  },
  pt: {
    ...EN,
    tagline: "Kit digital 100% gratuito no navegador",
    heroTitle: "Todas as ferramentas digitais de que precisa, direto no navegador.",
    heroSubtitle:
      "Converta, edite, comprima, crie, programe e calcule com privacidade total sem enviar ficheiros nem criar conta.",
    searchPlaceholder: "O que pretende fazer? ex. Juntar PDF, Redimensionar imagem, JSON...",
    trustLine: "100% Grátis · Sem conta · Privado (Executa no seu dispositivo)",
    popularTitle: "Ações rápidas populares",
    studiosTitle: "12 estúdios dedicados",
    studiosSubtitle: "Escolha um estúdio abaixo ou pesquise qualquer ferramenta acima.",
    browseAllTools: "Ver todas as ferramentas",
    openStudio: "Abrir estúdio",
    toolsLabel: "ferramentas",
    nav: {
      home: "Início",
      allTools: "Ferramentas",
      favorites: "Favoritos",
      history: "Histórico",
      settings: "Definições",
      privacy: "Privacidade",
      menu: "Menu",
      close: "Fechar",
    },
    lang: {
      switchLabel: "Idioma",
      searchPlaceholder: "Procurar idioma...",
      africanGroup: "Idiomas africanos",
      globalGroup: "Idiomas globais",
      noMatch: "Nenhum idioma encontrado",
    },
    common: {
      ...EN.common,
      freeLocalBadge: "Executa localmente · Sem envios",
      download: "Baixar",
      copy: "Copiar",
      copied: "Copiado",
      reset: "Redefinir",
      cancel: "Cancelar",
      lightMode: "Claro",
      darkMode: "Escuro",
      installApp: "Instalar",
      privacyPromise: "Os seus ficheiros ficam no seu dispositivo",
      allStudios: "Todos os estúdios",
    },
  },
};

export function getLocaleOption(code: AppLocale): LocaleOption {
  return APP_LOCALES.find((l) => l.code === code) ?? APP_LOCALES[5];
}
