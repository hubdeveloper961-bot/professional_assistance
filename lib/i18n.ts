import type { SupportedFileKind, ToolId } from "./types";
import type { ParsedCommandAction } from "./smartEngine";

export type Locale = "sw" | "en" | "fr";

export const LOCALE_OPTIONS: Array<{ id: Locale; code: string; label: string; intl: string }> = [
  { id: "en", code: "EN", label: "English", intl: "en-US" },
  { id: "sw", code: "SW", label: "Kiswahili", intl: "sw-TZ" },
  { id: "fr", code: "FR", label: "Français", intl: "fr-FR" },
];

export interface ToolCopy {
  shortLabel: string;
  title: string;
  description: string;
  heading: string;
  subtitle: string;
  acceptedHint: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface QuickIntentChip {
  label: string;
  command: string;
}

export interface Translations {
  locale: Locale;
  intl: string;
  nav: {
    ariaLabel: string;
    faq: string;
    toggleToLight: string;
    toggleToDark: string;
    light: string;
    dark: string;
    languageAria: string;
  };
  hero: {
    kicker: string;
  };
  tools: Record<ToolId, ToolCopy>;
  toolbar: {
    sectionAria: string;
    toolTabsAria: string;
    autoDownload: string;
    multiAria: string;
    multiZip: string;
    multiSeq: string;
  };
  command: {
    label: string;
    placeholder: string;
    apply: string;
    shortcutHint: string;
    quickIntents: QuickIntentChip[];
    feedback: (action: ParsedCommandAction) => string;
  };
  smart: {
    heading: string;
    apply: string;
    dismiss: string;
    clean: string;
    corruptTitle: (n: number) => string;
    corruptBody: string;
    duplicatesTitle: (n: number) => string;
    duplicatesBody: string;
    mixedOrientTitle: string;
    mixedOrientBody: string;
    heavyCompressTitle: (avgMb: string) => string;
    heavyCompressBody: string;
    pngWebpTitle: (n: number) => string;
    pngWebpBody: string;
    imagesMergeTitle: (n: number) => string;
    imagesMergeBody: string;
    pdfsCompressTitle: (n: number) => string;
    pdfsCompressBody: string;
    smartMarginsTitle: (pt: number) => string;
    smartMarginsBody: string;
    autoRouted: (toolLabel: string) => string;
    presetsLabel: string;
    presetEmail: string;
    presetWeb: string;
    presetPrint: string;
    estimateLabel: string;
    estimateSaved: (pct: number) => string;
    targetActive: (label: string) => string;
    clearTarget: string;
    corruptFileTag: string;
    emptyFileError: string;
  };
  dropzone: {
    aria: string;
    dragging: string;
    compactPrompt: string;
    prompt: string;
    hint: string;
  };
  queue: {
    filesCount: (n: number) => string;
    sortAria: string;
    sortPlaceholder: string;
    sortNameAsc: string;
    sortNameDesc: string;
    sortSizeAsc: string;
    sortSizeDesc: string;
    sortNewest: string;
    clearAll: string;
    dragTitle: string;
    orderAria: (name: string) => string;
    startsFirst: string;
    customLayout: string;
    processing: string;
    layoutBtn: string;
    setFirstTitle: string;
    setFirstShort: string;
    moveUpTitle: string;
    moveDownTitle: string;
    removeTitle: string;
    kindLabel: (kind: SupportedFileKind, ext: string) => string;
  };
  layout: {
    scopeAria: string;
    global: string;
    fileN: (n: number) => string;
    thisFile: string;
    reset: string;
    resetTitle: string;
    previewLabel: string;
    scopeCustom: string;
    scopeGlobal: string;
    horizontal: string;
    left: string;
    center: string;
    right: string;
    vertical: string;
    top: string;
    middle: string;
    bottom: string;
    fitLabel: string;
    fit: string;
    fill: string;
    stretch: string;
    original: string;
    pageSize: string;
    auto: string;
    orientation: string;
    portrait: string;
    landscape: string;
    rotation: string;
    rotate90: string;
    margins: string;
    pageColor: string;
    previewPlaceholder: (fit: string) => string;
    colors: {
      white: string;
      mist: string;
      ivory: string;
      black: string;
    };
  };
  sidebar: {
    aria: string;
    mobileOpenSettings: string;
    mobileCloseSettings: string;
    exportMode: string;
    mergeOnePdf: string;
    separatePdfs: string;
    outputName: string;
    outputPlaceholder: string;
    imageOutputFormat: string;
    imageQuality: string;
    flattenColor: string;
    imageHelp: string;
    compressFormat: string;
    originalFormat: string;
    qualityLevel: string;
    maxDimension: string;
    keepOriginalDims: string;
    maxPx: (px: number, label: string) => string;
    pdfCompressMode: string;
    pdfBalanced: string;
    pdfLossless: string;
    pdfCompressNote: string;
    cancel: string;
    working: string;
    ctaPdfMerge: string;
    ctaPdfSeparate: string;
    ctaImage: (fmt: string) => string;
    ctaCompress: string;
  };
  notices: {
    pptxAdvisory: string;
    someRejected: (accepted: number, rejected: number) => string;
    allRejected: (hint: string) => string;
    preparing: string;
    convertingItem: (name: string) => string;
    convertingProgress: (i: number, total: number, name: string) => string;
    zipping: string;
    pdfDoneAuto: (size: string) => string;
    pdfDoneManual: (size: string) => string;
    pdfSeparateDone: (count: number, auto: boolean) => string;
    pptxNoteShort: string;
    pptxNoteMerged: string;
    imageDone: (count: number, fmt: string, auto: boolean) => string;
    compressDoneSaved: (from: string, to: string, pct: number) => string;
    compressDone: (to: string) => string;
    keepOriginalNote: string;
    cancelled: string;
    unknownError: string;
  };
  history: {
    heading: string;
    clear: string;
    filesCount: (n: number) => string;
    saved: (pct: number) => string;
    redownload: string;
  };
  seo: {
    heading: string;
    lead: string;
    cards: Array<{ num: string; title: string; body: string; cta: string; tool: ToolId }>;
    faqHeading: string;
    faqSub: string;
    faqItems: FaqEntry[];
  };
  footer: {
    privacy: string;
    developer: {
      attribution: string;
      role: string;
      viewPortrait: string;
      closePortrait: string;
      portraitAlt: string;
      emailLabel: string;
      copyEmail: string;
      copiedEmail: string;
      copyFailed: string;
      phoneLabel: string;
      whatsappLabel: string;
      linkedinLabel: string;
      linkedinPending: string;
    };
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  sw: {
    locale: "sw",
    intl: "sw-TZ",
    nav: {
      ariaLabel: "Urambazaji mkuu",
      faq: "Maswali",
      toggleToLight: "Badili kwenda mwanga",
      toggleToDark: "Badili kwenda giza",
      light: "Mwanga",
      dark: "Giza",
      languageAria: "Chagua lugha",
    },
    hero: {
      kicker: "Inachakata ndani ya kivinjari · Utambuzi wa akili · Bila matangazo",
    },
    tools: {
      pdf: {
        shortLabel: "Geuza PDF",
        title: "NagaFile – Geuza Picha, Word, PPTX na TXT kuwa PDF",
        description:
          "Geuza picha za JPG, PNG, WEBP, nyaraka za Word (.docx), PPTX, TXT na HTML kuwa PDF safi ndani ya kivinjari chako kwa mapendekezo ya akili na faragha.",
        heading: "Geuza faili kuwa PDF",
        subtitle:
          "Unganisha picha, nyaraka za Word, slaidi za PowerPoint, na maandishi kuwa PDF moja au tofauti kwa mpangilio wa akili bila kupakia kwenye seva.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · DOCX · PPTX · TXT · HTML",
      },
      picha: {
        shortLabel: "Badili Picha",
        title: "NagaFile – Badili Muundo wa Picha (JPG, PNG, WEBP)",
        description:
          "Badilisha muundo wa picha nyingi kwa pamoja kati ya JPG, JPEG, PNG na WEBP ndani ya kivinjari chako na upakue faili moja au ZIP papo hapo.",
        heading: "Badili muundo wa picha",
        subtitle:
          "Badilisha picha nyingi kwa mpigo kati ya JPG, JPEG, PNG, na WEBP kwa ubora unaodhibiti mwenyewe na upakuaji wa haraka wa ZIP.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      banana: {
        shortLabel: "Banana Faili",
        title: "NagaFile – Banana Picha na Punguza Ukubwa wa PDF",
        description:
          "Punguza ukubwa wa picha na PDF kwa malengo maalum (barua pepe, wavuti, au uchapishaji) moja kwa moja kwenye kivinjari chako.",
        heading: "Banana picha na PDF",
        subtitle:
          "Punguza ukubwa wa faili zako kwa malengo tayari ya ubanaji, dhibiti ubora na vipimo vya juu zaidi, na uone makadirio ya akiba papo hapo.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
      },
      "merge-split": {
        shortLabel: "Unganisha / Kata",
        title: "NagaFile – Unganisha na Kata Kurasa za PDF",
        description:
          "Unganisha faili nyingi za PDF au toa kurasa maalum (1-3, 5) ndani ya kivinjari chako bila kupakia kwenye seva.",
        heading: "Unganisha au kata PDF",
        subtitle:
          "Changanya PDF nyingi kuwa faili moja au chagua kurasa mahususi unazohitaji pekee.",
        acceptedHint: "PDF",
      },
      "pdf-images": {
        shortLabel: "PDF → Picha",
        title: "NagaFile – Geuza Kurasa za PDF kuwa JPG / PNG",
        description:
          "Hamisha kurasa zote za PDF kuwa picha safi za JPG au PNG na upakue zote pamoja ndani ya ZIP.",
        heading: "Geuza PDF kuwa picha",
        subtitle:
          "Kila ukurasa wa PDF unageuzwa kuwa picha safi ya JPG au PNG tayari kwa kushiriki.",
        acceptedHint: "PDF",
      },
      enhance: {
        shortLabel: "Usiku / Mwanga",
        title: "NagaFile – Fufua Picha za Usiku na Okoa Maandishi",
        description:
          "Boresha picha za giza na mwanga hafifu kwa shadow recovery, denoise, sharpening, na mode ya kuokoa maandishi hafifu kuwa safi.",
        heading: "Fufua picha za usiku na maandishi",
        subtitle:
          "Ondoa giza na chenga kwenye picha za usiku au okoa maandishi hafifu kuwa safi tayari kwa OCR.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      crop: {
        shortLabel: "Pasipoti & Print",
        title: "NagaFile – Studio ya Pasipoti (35×45mm, 2×2 in, 51×51mm) & Print",
        description:
          "Kata picha za pasipoti na ID kwa mwongozo wa uso, zungusha, boresha mwanga, na unda karatasi ya kuchapisha yenye nakala 4–12 (150/300 DPI).",
        heading: "Studio ya pasipoti na uchapishaji",
        subtitle:
          "Kata vipimo vya pasipoti na uunde karatasi tayari kuchapisha (A4, Letter, 4R, 6R) au pakua PNG/PDF.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      "print-grid": {
        shortLabel: "Grid Print",
        title: "NagaFile – Mpangaji wa Gridi ya Picha na Kurasa Nyingi",
        description:
          "Panga picha nyingi kwenye gridi (1×2, 2×2, 2×3, 3×3, 3×4, au maalum) kwenye A4, Letter, Legal, 4R, au 6R na hamisha PDF au chapisha.",
        heading: "Mpangaji wa gridi ya picha",
        subtitle:
          "Panga picha nyingi kwenye kurasa za gridi zenye mipaka, maelezo mafupi, na PDF tayari kuchapisha.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      creative: {
        shortLabel: "Ubunifu & WA",
        title: "NagaFile – Studio ya Ubunifu na WhatsApp (Meme, Stika, Status)",
        description:
          "Tengeneza Meme, Stika za WhatsApp (512×512), Status 9:16, Poster za nukuu, Collage 2–4, na banana picha za WhatsApp ndani ya kivinjari.",
        heading: "Studio ya ubunifu na WhatsApp",
        subtitle:
          "Unda meme, stika za 512×512, status za 9:16, nukuu za poster, collage 2–4, na ubanaji wa haraka.",
        acceptedHint: "JPG · PNG · WEBP",
      },
      watermark: {
        shortLabel: "Alama",
        title: "NagaFile – Weka Alama au Logo kwenye PDF na Picha",
        description:
          "Weka muhuri wa maandishi au alama rasmi ya NagaFile kwenye PDF na picha kwa faragha kamili ndani ya kivinjari.",
        heading: "Weka alama au muhuri",
        subtitle:
          "Linda nyaraka na picha zako kwa muhuri wa maandishi au alama rasmi ya NagaFile.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
      },
      ocr: {
        shortLabel: "OCR Maandishi",
        title: "NagaFile – Soma Maandishi kutoka kwenye Picha (OCR)",
        description:
          "Toa maandishi kutoka kwenye picha kwa Kiswahili, Kiingereza au Kifaransa moja kwa moja ndani ya kivinjari.",
        heading: "Soma maandishi (OCR)",
        subtitle:
          "Toa maandishi yanayoweza kunakiliwa kutoka kwenye picha za risiti na nyaraka.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      bg: {
        shortLabel: "Ondoa Mandhari",
        title: "NagaFile – Ondoa na Badilisha Mandhari ya Nyuma",
        description:
          "Ondoa mandhari ya nyuma, weka rangi, gradient au picha mpya na boresha kingo kwa brashi.",
        heading: "Ondoa au badili mandhari",
        subtitle:
          "Kata mandhari ya nyuma, badili rangi/gradient/picha, na boresha kingo kwa brashi.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      media: {
        shortLabel: "Video & Sauti",
        title: "NagaFile – Studio ya Video na Sauti",
        description:
          "Geuza, punguza ukubwa, kata, boresha mwonekano wa video au sawazisha na badilisha sauti ndani ya kivinjari.",
        heading: "Studio ya video na sauti",
        subtitle:
          "Kata, punguza ukubwa, boresha mwanga wa video, au sawazisha na badilisha sauti.",
        acceptedHint: "MP4 · WEBM · MOV · MP3 · WAV · M4A",
      },
      qr: {
        shortLabel: "QR Code",
        title: "NagaFile – Tengeneza QR Code",
        description:
          "Tengeneza QR Code safi kwa URL, WhatsApp, Wi-Fi, vCard, au maandishi yenye alama ya NagaFile na upakue PNG au SVG.",
        heading: "Tengeneza QR Code",
        subtitle:
          "Unda QR Code ya URL, WhatsApp, Wi-Fi, au kadi ya mawasiliano yenye alama ya NagaFile.",
        acceptedHint: "PNG · SVG",
      },
      "pdf-suite": {
        shortLabel: "PDF Suite (45)",
        title: "NagaFile – Zana Zote 45 za PDF",
        description:
          "Kifurushi kamili cha zana 45 za PDF: geuza Office, picha, panga kurasa, linda/fungua, ficha taarifa nyeti, OCR, saini, fomu na linganisha PDF.",
        heading: "Zana zote 45 za PDF",
        subtitle:
          "Geuza, panga, linda, fanya OCR, saini, jaza fomu na linganisha PDF ndani ya kivinjari chako.",
        acceptedHint: "PDF · DOCX · XLSX · PPTX · JPG · PNG · HEIC",
      },
      "image-suite": {
        shortLabel: "Image Studio (40)",
        title: "NagaFile – Zana Zote 40 za Picha",
        description:
          "Studio kamili ya zana 40 za picha: geuza miundo (AVIF/HEIC/SVG/GIF/Base64), banana hadi KB maalum, kata, upscale, ondoa mandhari, vichujio, EXIF na picha pacha.",
        heading: "Studio kamili ya picha (40)",
        subtitle:
          "Geuza, banana hadi KB, boresha, paka rangi, kagua EXIF na linganisha picha ndani ya kivinjari chako.",
        acceptedHint: "JPG · PNG · WEBP · AVIF · HEIC · SVG · GIF",
      },
      "id-photo-suite": {
        shortLabel: "ID Photo Studio (15)",
        title: "NagaFile – Studio ya Picha za Pasipoti & ID (15)",
        description:
          "Zana 15 za kihisabati (bila AI) za picha za pasipoti, visa, mwanafunzi na mfanyakazi, rangi ya mandhari ya nyuma na brashi, karatasi za A4/4R/5R/6R na ukaguzi wa DPI.",
        heading: "Studio ya Picha za Pasipoti & ID",
        subtitle:
          "Panga vipimo halisi (mm/cm/inchi/px), mwongozo wa uso, rangi ya nyuma, karatasi za kuchapisha na ukaguzi wa ubora bila AI.",
        acceptedHint: "JPG · PNG · WEBP",
      },
      "office-suite": {
        shortLabel: "Office Tools (29)",
        title: "NagaFile – Zana za Nyaraka & Ofisi (29)",
        description:
          "Zana 29 za ofisi (bila AI): wahariri wa Word/Excel/PPTX/TXT/RTF/Markdown/HTML, CSV/JSON/XML, unganisha na linganisha hati, hesabu maneno/kurasa, na templeti za CV, ankara na vyeti.",
        heading: "Zana za Nyaraka & Ofisi",
        subtitle:
          "Hariri hati, jedwali zenye fomula, slaidi, data za CSV/JSON/XML, na templeti za biashara ndani ya kivinjari chako.",
        acceptedHint: "DOCX · XLSX · CSV · JSON · XML · MD · TXT · PDF",
      },
    },
    toolbar: {
      sectionAria: "Eneo la kazi",
      toolTabsAria: "Chagua zana",
      autoDownload: "Pakua kiotomatiki",
      multiAria: "Namna ya kupakua faili nyingi",
      multiZip: "Nyingi: ZIP moja",
      multiSeq: "Nyingi: Moja moja",
    },
    command: {
      label: "Amri ya haraka",
      placeholder: "Andika amri, k.m. 'unganisha yote A4 katikati' au 'compress under 500KB'…",
      apply: "Tekeleza",
      shortcutHint: "⌘K",
      quickIntents: [
        { label: "Unganisha A4 katikati", command: "merge all as A4 center" },
        { label: "Banana chini ya 500KB", command: "compress under 500KB" },
        { label: "Tayari kwa Barua Pepe", command: "email ready" },
        { label: "Badili zote kuwa JPG", command: "convert all to JPG" },
        { label: "Mwelekeo otomatiki", command: "auto orient" },
        { label: "Ondoa nakala", command: "remove duplicates" },
      ],
      feedback: (a) => {
        switch (a.summaryKey) {
          case "mergeA4Center":
            return "Imesanidiwa: Unganisha PDF moja, A4, katikati.";
          case "separatePdf":
            return "Imesanidiwa: PDF tofauti kwa kila faili.";
          case "autoOrient":
            return "Imesanidiwa: Mwelekeo otomatiki na pambizo 20pt bila kukata picha.";
          case "compressTarget":
            return `Imesanidiwa: Lengo la ubanaji chini ya ${a.summaryValue}.`;
          case "presetEmail":
            return "Imesanidiwa: Tayari kwa Barua Pepe / Chat.";
          case "presetWeb":
            return "Imesanidiwa: Wavuti Nyepesi Sana (WEBP).";
          case "presetPrint":
            return "Imesanidiwa: Ubora wa Kuchapisha.";
          case "convertImage":
            return `Imesanidiwa: Badili picha zote kuwa ${a.summaryValue}.`;
          case "removeDuplicates":
            return "Nakala zimeondolewa kwenye orodha.";
          case "removeCorrupt":
            return "Faili tupu au mbovu zimeondolewa.";
          case "sortApplied":
            return `Orodha imepangwa (${a.summaryValue}).`;
          case "layoutUpdated":
            return "Mipangilio ya ukurasa imesasishwa.";
          case "runNow":
            return "Inaanzisha uchakataji…";
          default:
            return "Jaribu amri kama: 'merge all as A4 center', 'compress under 500KB', au 'convert all to JPG'.";
        }
      },
    },
    smart: {
      heading: "Mapendekezo ya akili",
      apply: "Tumia",
      dismiss: "Ficha",
      clean: "Safisha",
      corruptTitle: (n) => `Faili ${n} zinaonekana kuwa tupu au mbovu`,
      corruptBody: "Zinaweza kusababisha hitilafu wakati wa kugeuza au kubana.",
      duplicatesTitle: (n) => `Nakala ${n} zimegunduliwa kwenye orodha`,
      duplicatesBody: "Faili zenye jina na ukubwa sawa zinaonekana zaidi ya mara moja.",
      mixedOrientTitle: "Mwelekeo mchanganyiko (Wima na Mlalo)",
      mixedOrientBody: "Weka mwelekeo wa otomatiki na Toshea ili kila picha ikae vizuri bila kukatwa.",
      heavyCompressTitle: (avgMb) => `Picha nzito zimegunduliwa (wastani ${avgMb} MB)`,
      heavyCompressBody: "Zibane kwanza kwenda WEBP/JPG ili kupunguza ukubwa wa PDF kwa kiasi kikubwa.",
      pngWebpTitle: (n) => `Faili ${n} kubwa za PNG zinaweza kuwa nyepesi zaidi`,
      pngWebpBody: "Badili kuwa WEBP ili kuhifadhi ubora huku ukipunguza ukubwa.",
      imagesMergeTitle: (n) => `Picha ${n} ziko tayari kuunganishwa`,
      imagesMergeBody: "Unataka kuziunganisha zote kuwa PDF moja yenye mpangilio mzuri?",
      pdfsCompressTitle: (n) => `PDF ${n} zimegunduliwa`,
      pdfsCompressBody: "Tumia lengo la 'Barua Pepe / Chat' au 'Ubora wa Kuchapisha' upande wa kulia.",
      smartMarginsTitle: (pt) => `Pendekezo la pambizo safi (${pt}pt)`,
      smartMarginsBody: "Rekebisha nafasi za pembeni ili zilingane na aina ya faili zako.",
      autoRouted: (toolLabel) => `NagaFile imekuelekeza kiotomatiki kwenye ${toolLabel}.`,
      presetsLabel: "Lengo la ubanaji",
      presetEmail: "Barua Pepe / Chat",
      presetWeb: "Wavuti Nyepesi",
      presetPrint: "Ubora wa Kuchapa",
      estimateLabel: "Makadirio kabla ya kuhamisha",
      estimateSaved: (pct) => `Takriban -${pct}%`,
      targetActive: (label) => `Lengo: chini ya ${label}`,
      clearTarget: "Ondoa lengo",
      corruptFileTag: "Faili mbovu/tupu",
      emptyFileError: "Faili haina data (0 B).",
    },
    dropzone: {
      aria: "Pakia faili kwa kuvuta na kudondosha au kubonyeza",
      dragging: "Achilia faili zako hapa",
      compactPrompt: "Ongeza faili zaidi kwa kuvuta au kubonyeza",
      prompt: "Vuta na udondoshe faili hapa, au bonyeza kuchagua",
      hint: "Pakia faili zozote zinazoungwa mkono — NagaFile itapendekeza zana na mpangilio bora.",
    },
    queue: {
      filesCount: (n) => `Faili ${n}`,
      sortAria: "Panga orodha",
      sortPlaceholder: "Panga kwa...",
      sortNameAsc: "Jina (A–Z)",
      sortNameDesc: "Jina (Z–A)",
      sortSizeAsc: "Ndogo kwanza",
      sortSizeDesc: "Kubwa kwanza",
      sortNewest: "Mpya kwanza",
      clearAll: "Futa yote",
      dragTitle: "Vuta kupanga upya",
      orderAria: (name) => `Namba ya mpangilio ya ${name}`,
      startsFirst: "Inaanza kwanza",
      customLayout: "Mpangilio binafsi",
      processing: "Inachakatwa…",
      layoutBtn: "Mpangilio",
      setFirstTitle: "Weka #1 (ianze kwanza)",
      setFirstShort: "Weka #1",
      moveUpTitle: "Sogeza juu",
      moveDownTitle: "Sogeza chini",
      removeTitle: "Ondoa faili",
      kindLabel: (kind, ext) => {
        switch (kind) {
          case "image":
            return `Picha (${ext.toUpperCase() || "IMG"})`;
          case "docx":
            return "Word (.docx)";
          case "pptx":
            return "PowerPoint (.pptx)";
          case "txt":
            return "Maandishi (.txt)";
          case "html":
            return "HTML (.html)";
          case "pdf":
            return "PDF";
          default:
            return ext.toUpperCase() || "Faili";
        }
      },
    },
    layout: {
      scopeAria: "Wigo wa mipangilio",
      global: "Jumla",
      fileN: (n) => `Faili #${n}`,
      thisFile: "Faili Hii",
      reset: "Rudisha",
      resetTitle: "Rudisha mipangilio ya jumla",
      previewLabel: "Hakikisho la ukurasa",
      scopeCustom: "Binafsi",
      scopeGlobal: "Jumla",
      horizontal: "Mlalo",
      left: "Kushoto",
      center: "Katikati",
      right: "Kulia",
      vertical: "Wima",
      top: "Juu",
      middle: "Kati",
      bottom: "Chini",
      fitLabel: "Ukubwa ndani ya ukurasa",
      fit: "Toshea",
      fill: "Jaza/Kata",
      stretch: "Vuta",
      original: "Asili",
      pageSize: "Saizi ya ukurasa",
      auto: "Oto",
      orientation: "Mwelekeo",
      portrait: "Wima",
      landscape: "Mlalo",
      rotation: "Mzunguko",
      rotate90: "Zungusha 90°",
      margins: "Pambizo (Margins)",
      pageColor: "Rangi ya ukurasa",
      previewPlaceholder: (fit) =>
        fit === "stretch" ? "Vuta" : fit === "fill" ? "Jaza" : fit === "original" ? "Asili" : "Picha",
      colors: {
        white: "Nyeupe",
        mist: "Kijivu hafifu",
        ivory: "Ivory",
        black: "Nyeusi",
      },
    },
    sidebar: {
      aria: "Mipangilio ya zana",
      mobileOpenSettings: "Mipangilio",
      mobileCloseSettings: "Funga",
      exportMode: "Hali ya kuhamisha",
      mergeOnePdf: "Unganisha PDF moja",
      separatePdfs: "PDF tofauti",
      outputName: "Jina la faili la mwisho",
      outputPlaceholder: "nagafile-hati",
      imageOutputFormat: "Muundo mpya wa picha",
      imageQuality: "Ubora wa picha",
      flattenColor: "Rangi ya uwazi (PNG → JPG)",
      imageHelp:
        "Picha moja inapakuliwa moja kwa moja. Picha nyingi zinafungwa kwenye faili moja la ZIP au zinapakuliwa moja baada ya nyingine.",
      compressFormat: "Muundo wa picha baada ya kubana",
      originalFormat: "Asili",
      qualityLevel: "Kiwango cha ubora",
      maxDimension: "Upeo wa ukubwa wa picha (hiari)",
      keepOriginalDims: "Weka vipimo vya awali",
      maxPx: (px, label) => `Upeo ${px} px (${label})`,
      pdfCompressMode: "Hali ya kubana PDF",
      pdfBalanced: "Wastani (Ndogo zaidi)",
      pdfLossless: "Ubora halisi",
      pdfCompressNote:
        "Mfumo huchagua faili ndogo zaidi kila wakati ili usipokee PDF kubwa kuliko ya awali.",
      cancel: "Sitisha",
      working: "Inachakata…",
      ctaPdfMerge: "Geuza na pakua PDF",
      ctaPdfSeparate: "Geuza PDF tofauti",
      ctaImage: (fmt) => `Badili kuwa ${fmt}`,
      ctaCompress: "Banana na pakua",
    },
    notices: {
      pptxAdvisory:
        "Kumbuka: Faili za PowerPoint (.pptx) hubadilishwa ndani ya kivinjari kwa kusoma maandishi na picha za kila slaidi. Chati changamano, SmartArt, au uhuishaji vinaweza kuonekana vimerahisishwa.",
      someRejected: (accepted, rejected) =>
        `Faili ${accepted} zimeongezwa. Faili ${rejected} haziungiwi mkono.`,
      allRejected: (hint) =>
        `Aina ya faili iliyochaguliwa haiungiwi mkono. Miundo inayokubaliwa: ${hint}.`,
      preparing: "Inaandaa faili...",
      convertingItem: (name) => `Inageuza: ${name}`,
      convertingProgress: (i, total, name) => `Inachakata ${i} / ${total}: ${name}`,
      zipping: "Inatengeneza ZIP...",
      pdfDoneAuto: (size) => `PDF imekamilika (${size}) na upakuaji umeanza.`,
      pdfDoneManual: (size) => `PDF imekamilika (${size}). Bonyeza 'Pakua tena' kwenye historia.`,
      pdfSeparateDone: (count, auto) =>
        `Faili ${count} za PDF zimekamilika${auto ? " na upakuaji umeanza." : "."}`,
      pptxNoteShort: "Slaid ya PPTX imerahisishwa kwa kivinjari.",
      pptxNoteMerged:
        "Slaid za PPTX zimegeuzwa kwa kivinjari; vipengele changamano vinaweza kuonekana vimerahisishwa.",
      imageDone: (count, fmt, auto) =>
        `Picha ${count} zimebadilishwa kuwa ${fmt}${auto ? " na upakuaji umeanza." : "."}`,
      compressDoneSaved: (from, to, pct) =>
        `Ubanaji umekamilika: ${from} → ${to} (umeokoa ${pct}%).`,
      compressDone: (to) => `Ubanaji umekamilika (${to}).`,
      keepOriginalNote: "Faili asili tayari lilikuwa dogo zaidi.",
      cancelled: "Uchakataji umesitishwa.",
      unknownError: "Hitilafu isiyotarajiwa imetokea.",
    },
    history: {
      heading: "Historia ya ubadilishaji",
      clear: "Safisha",
      filesCount: (n) => `Faili ${n}`,
      saved: (pct) => `Imeokolewa ${pct}%`,
      redownload: "Pakua tena",
    },
    seo: {
      heading: "Zana moja ya akili kwa nyaraka na picha zako zote",
      lead:
        "NagaFile imeundwa kufanya kazi moja kwa moja ndani ya kivinjari chako — bila matangazo, bila kupakia faili zako kwenye seva za nje, na kwa mapendekezo ya akili yanayoharakisha kazi zako.",
      cards: [
        {
          num: "01",
          title: "01. Geuza kuwa PDF",
          body: "Changanya picha za JPG, PNG, na WEBP pamoja na nyaraka za Word (.docx), PowerPoint (.pptx), TXT, na HTML kuwa PDF moja au PDF tofauti. NagaFile hutambua mwelekeo mchanganyiko na kupendekeza mpangilio bora.",
          cta: "Fungua Geuza PDF",
          tool: "pdf",
        },
        {
          num: "02",
          title: "02. Badili muundo wa picha",
          body: "Badilisha makundi ya picha kati ya JPG, JPEG, PNG, na WEBP kwa wakati mmoja. Pata mapendekezo ya kubadili PNG nzito kwenda WEBP na upakue zote ndani ya ZIP moja.",
          cta: "Fungua Badili Picha",
          tool: "picha",
        },
        {
          num: "03",
          title: "03. Banana picha na PDF",
          body: "Chagua lengo la ubanaji kama Barua Pepe/Chat, Wavuti Nyepesi, au Ubora wa Kuchapa. Ona makadirio ya ukubwa kabla ya kuhamisha au weka lengo kama chini ya 500KB.",
          cta: "Fungua Banana Faili",
          tool: "banana",
        },
      ],
      faqHeading: "Maswali yanayoulizwa mara kwa mara",
      faqSub: "Maelezo mafupi kuhusu faragha, amri za haraka, na mapendekezo ya akili.",
      faqItems: [
        {
          question: "Je, faili zangu zinatumwa kwenye seva yoyote?",
          answer:
            "Hapana. Ubadilishaji, uchambuzi wa akili, na ubanaji wote unafanyika ndani ya kivinjari chako pekee. Faili zako haziondoki kwenye kifaa chako.",
        },
        {
          question: "Upau wa Amri za Haraka (Command Bar) unafanya kazi vipi?",
          answer:
            "Andika au chagua amri fupi kama 'merge all as A4 center', 'compress under 500KB', au 'badili kuwa JPG' na NagaFile itasanidi zana na mipangilio papo hapo.",
        },
        {
          question: "Ninawezaje kuchagua picha au faili itakayoanza ya kwanza kwenye PDF?",
          answer:
            "Tumia mpini wa kuvuta na kudondosha (drag-and-drop), vitufe vya Juu/Chini, kitufe cha Weka #1, au andika namba ya mpangilio (1, 2, 3...) moja kwa moja kwenye kila safu.",
        },
        {
          question: "Je, ubadilishaji wa PowerPoint (.pptx) kwenda PDF unafanya kazi vipi?",
          answer:
            "NagaFile husoma maandishi na picha zilizomo ndani ya slaidi za .pptx moja kwa moja kwenye kivinjari na kuziunda kuwa kurasa za PDF. Chati changamano au SmartArt zinaweza kuonekana zimerahisishwa.",
        },
        {
          question: "Ni nini hutokea nikipakia faili nyingi au zenye mwelekeo mchanganyiko?",
          answer:
            "NagaFile hugundua picha za wima na mlalo, nakala, au faili tupu na kupendekeza mwelekeo wa otomatiki, pambizo safi, au kuondoa nakala kwa mbofyo mmoja.",
        },
        {
          question: "Je, NagaFile inafanya kazi kwenye simu na kompyuta bila malipo?",
          answer:
            "Ndiyo. Inafanya kazi kwenye vivinjari vyote vya kisasa vya simu na kompyuta, bila matangazo na bila usajili.",
        },
      ],
    },
    footer: {
      privacy: "Faili zako hazitoki kwenye kifaa chako.",
      developer: {
        attribution: "Imetengenezwa na Nickson H. Saidi",
        role: "Mbunifu wa programu na suluhisho za wavuti zinazolinda faragha",
        viewPortrait: "Tazama picha ya msanidi",
        closePortrait: "Funga hakikisho la picha",
        portraitAlt: "Picha rasmi ya Nickson H. Saidi, msanidi wa NagaFile",
        emailLabel: "Barua pepe",
        copyEmail: "Nakili",
        copiedEmail: "Imenakiliwa",
        copyFailed: "Imeshindwa kunakili",
        phoneLabel: "Simu",
        whatsappLabel: "WhatsApp",
        linkedinLabel: "LinkedIn",
        linkedinPending: "Kiungo cha wasifu bado hakijawekwa",
      },
    },
  },
  en: {
    locale: "en",
    intl: "en-US",
    nav: {
      ariaLabel: "Primary navigation",
      faq: "FAQ",
      toggleToLight: "Switch to light mode",
      toggleToDark: "Switch to dark mode",
      light: "Light",
      dark: "Dark",
      languageAria: "Select language",
    },
    hero: {
      kicker: "Local browser processing · Smart routing · Zero ads",
    },
    tools: {
      pdf: {
        shortLabel: "To PDF",
        title: "NagaFile – Smart PDF Converter for Images, Word, PPTX & TXT",
        description:
          "Convert JPG, PNG, WEBP images, Word (.docx), PPTX, TXT, and HTML into crisp PDFs locally with intelligent layout suggestions and live preview.",
        heading: "Convert files to PDF",
        subtitle:
          "Merge images, Word documents, PowerPoint slides, and text into one or separate PDFs with intelligent layout guidance and zero server uploads.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · DOCX · PPTX · TXT · HTML",
      },
      picha: {
        shortLabel: "Convert Images",
        title: "NagaFile – Batch Image Format Converter (JPG, PNG, WEBP)",
        description:
          "Batch convert images between JPG, JPEG, PNG, and WEBP right in your browser with smart format tips and instant ZIP download.",
        heading: "Convert image formats",
        subtitle:
          "Transform batches of images between JPG, JPEG, PNG, and WEBP with fine quality control, smart tips, and instant ZIP export.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      banana: {
        shortLabel: "Compress",
        title: "NagaFile – Smart Image & PDF Compressor",
        description:
          "Shrink images and PDFs with smart target presets (Email/Chat, Web Ultra-Light, Print Quality) and live size estimates in your browser.",
        heading: "Compress images & PDFs",
        subtitle:
          "Reduce file sizes with intelligent presets, target byte budgets, and real-time estimated savings before you export.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
      },
      "merge-split": {
        shortLabel: "Merge / Split",
        title: "NagaFile – Merge & Split PDF Pages",
        description:
          "Combine multiple PDFs into one file or extract exact page ranges (1-3, 5) privately inside your browser.",
        heading: "Merge or split PDFs",
        subtitle:
          "Combine multiple PDF files in order or extract only the exact pages you need.",
        acceptedHint: "PDF",
      },
      "pdf-images": {
        shortLabel: "PDF → Images",
        title: "NagaFile – Export PDF Pages as JPG or PNG",
        description:
          "Convert every page of a PDF into sharp JPG or PNG images with instant ZIP download.",
        heading: "Convert PDF to images",
        subtitle:
          "Turn each page of your PDF into a high-resolution JPG or PNG image.",
        acceptedHint: "PDF",
      },
      enhance: {
        shortLabel: "Night Enhance",
        title: "NagaFile – Night & Low-Light Image Recovery + Text Rescue",
        description:
          "Recover dark photos with shadow lift, gamma, edge-preserving denoise, sharpening, and OCR-ready Document/Text Rescue.",
        heading: "Night & low-light recovery",
        subtitle:
          "Lift shadows, cut low-light noise, sharpen details, or rescue faint document text for OCR.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      crop: {
        shortLabel: "Passport Studio",
        title: "NagaFile – Passport Photo & Print Studio (35×45mm, 2×2 in, 51×51mm)",
        description:
          "Crop to passport presets with head/eye guides, rotate, polish lighting, and print 4/6/8/12 copy sheets at 150 or 300 DPI.",
        heading: "Passport photo & print studio",
        subtitle:
          "Align and polish ID photos, build cut-mark print sheets (A4, Letter, 4R, 6R), and print or export PNG/PDF.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      "print-grid": {
        shortLabel: "Grid Print",
        title: "NagaFile – Grid & Multi-Page Photo Print Planner",
        description:
          "Arrange multiple photos into customizable grids (1×2, 2×2, 2×3, 3×3, 3×4, custom) with multi-page overflow, captions, and PDF/print export.",
        heading: "Grid & multi-page print planner",
        subtitle:
          "Lay out multiple photos across print-ready pages with borders, captions, page reordering, and PDF export.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      creative: {
        shortLabel: "Creative & WA",
        title: "NagaFile – Creative & WhatsApp Studio (Meme, Sticker, Status, Collage)",
        description:
          "Build memes, 512×512 WhatsApp stickers, 9:16 status frames, quote posters, 2–4 photo collages, and quick WhatsApp compression in your browser.",
        heading: "Creative & WhatsApp studio",
        subtitle:
          "Create memes, 512×512 stickers, 9:16 status frames, quote posters, 2–4 image collages, and quick WhatsApp exports.",
        acceptedHint: "JPG · PNG · WEBP",
      },
      watermark: {
        shortLabel: "Watermark",
        title: "NagaFile – Add Text or Logo Watermark to PDF & Images",
        description:
          "Stamp clean text or the official NagaFile mark onto PDFs and images locally with opacity and placement control.",
        heading: "Add watermark or stamp",
        subtitle:
          "Protect PDFs and images with a crisp text stamp or the official NagaFile mark.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
      },
      ocr: {
        shortLabel: "OCR Text",
        title: "NagaFile – Extract Text from Images (OCR)",
        description:
          "Extract editable text from receipts, scans, and screenshots in English, Swahili, or French inside your browser.",
        heading: "Extract text (OCR)",
        subtitle:
          "Convert image text into copyable, downloadable plain text right in your browser.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      bg: {
        shortLabel: "BG Studio",
        title: "NagaFile – Remove & Replace Image Background",
        description:
          "Remove backgrounds, replace with solid color, gradient, or image, and refine edges with a manual brush.",
        heading: "Remove or replace background",
        subtitle:
          "Auto-cut edges, swap in a solid, gradient, or image backdrop, and polish with the brush.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      media: {
        shortLabel: "Video & Audio",
        title: "NagaFile – Browser Video & Audio Studio",
        description:
          "Convert, compress, trim, enhance video, normalize audio, or replace video soundtracks locally.",
        heading: "Video & audio studio",
        subtitle:
          "Trim, resize, enhance video lighting, normalize audio, or swap a video soundtrack.",
        acceptedHint: "MP4 · WEBM · MOV · MP3 · WAV · M4A",
      },
      qr: {
        shortLabel: "QR Code",
        title: "NagaFile – QR Code Generator (URL, WhatsApp, Wi-Fi, vCard)",
        description:
          "Create crisp QR codes for links, WhatsApp, Wi-Fi, contact cards, or text with the NagaFile mark in PNG or SVG.",
        heading: "Create a QR code",
        subtitle:
          "Generate sharp QR codes for URLs, WhatsApp, Wi-Fi, or contacts with the NagaFile mark.",
        acceptedHint: "PNG · SVG",
      },
      "pdf-suite": {
        shortLabel: "PDF Suite (45)",
        title: "NagaFile – Complete 45-Tool PDF Management Suite",
        description:
          "All 45 PDF tools in your browser: Office conversion, image formats, page organization, AES-256 protection, redaction, OCR, signing, forms, and diff compare.",
        heading: "Complete PDF management suite",
        subtitle:
          "Convert, organize, protect, redact, OCR, sign, fill forms, and compare PDFs locally with zero uploads.",
        acceptedHint: "PDF · DOCX · XLSX · PPTX · JPG · PNG · HEIC",
      },
      "image-suite": {
        shortLabel: "Image Studio (40)",
        title: "NagaFile – Complete 40-Tool Image Studio",
        description:
          "All 40 browser image tools: format conversion (AVIF, HEIC, SVG, GIF, Base64), target-KB compression, resizing, upscaling, BG removal, filters, EXIF tools, duplicate finder, and diff compare.",
        heading: "Complete image studio",
        subtitle:
          "Convert, target-size, frame, polish, color-grade, audit EXIF, and compare images locally.",
        acceptedHint: "JPG · PNG · WEBP · AVIF · HEIC · SVG · GIF",
      },
      "id-photo-suite": {
        shortLabel: "ID Photo Studio (15)",
        title: "NagaFile – Passport & ID Photo Studio (15 Tools, No AI)",
        description:
          "15 deterministic client-side ID photo tools: passport, visa, student & employee IDs, custom mm/cm/in/px sizes, solid BG swap with manual brush, face guide, A4/4R/5R/6R sheets, print preview, and mathematical quality checker.",
        heading: "Passport & ID Photo Studio",
        subtitle:
          "Format ID dimensions, align manually with face guides, print A4/4R/5R/6R sheets, and check DPI mathematically — zero AI.",
        acceptedHint: "JPG · PNG · WEBP",
      },
      "office-suite": {
        shortLabel: "Office Tools (29)",
        title: "NagaFile – Document & Office Tools (29 Tools, No AI)",
        description:
          "29 deterministic browser office tools: Word/Excel/PPTX/TXT/RTF/Markdown/HTML editors, CSV/JSON/XML viewers & formatters, doc converter/merger/diff, counters, and 7 business templates.",
        heading: "Document & Office Tools",
        subtitle:
          "Edit docs, formula spreadsheets, slide decks, data formats, and business templates locally — zero AI.",
        acceptedHint: "DOCX · XLSX · CSV · JSON · XML · MD · TXT · PDF",
      },
    },
    toolbar: {
      sectionAria: "Workspace",
      toolTabsAria: "Choose tool",
      autoDownload: "Auto-download",
      multiAria: "Multiple file download mode",
      multiZip: "Multiple: Single ZIP",
      multiSeq: "Multiple: Sequential",
    },
    command: {
      label: "Quick command",
      placeholder: "Type an intent, e.g. 'merge all as A4 center' or 'compress under 500KB'…",
      apply: "Apply",
      shortcutHint: "⌘K",
      quickIntents: [
        { label: "Merge A4 center", command: "merge all as A4 center" },
        { label: "Compress under 500KB", command: "compress under 500KB" },
        { label: "Email / Chat Ready", command: "email ready" },
        { label: "Convert all to JPG", command: "convert all to JPG" },
        { label: "Auto-orient & fit", command: "auto orient" },
        { label: "Remove duplicates", command: "remove duplicates" },
      ],
      feedback: (a) => {
        switch (a.summaryKey) {
          case "mergeA4Center":
            return "Configured: Merge into one A4 PDF, centered.";
          case "separatePdf":
            return "Configured: Export separate PDFs per file.";
          case "autoOrient":
            return "Configured: Auto-orientation, smart 20pt margins, fit without clipping.";
          case "compressTarget":
            return `Configured: Target compression under ${a.summaryValue}.`;
          case "presetEmail":
            return "Configured: Email / Chat Ready preset.";
          case "presetWeb":
            return "Configured: Web Ultra-Light preset (WEBP).";
          case "presetPrint":
            return "Configured: Print Quality preset.";
          case "convertImage":
            return `Configured: Convert all images to ${a.summaryValue}.`;
          case "removeDuplicates":
            return "Duplicate files removed from the queue.";
          case "removeCorrupt":
            return "Empty or unreadable files removed.";
          case "sortApplied":
            return `Queue sorted (${a.summaryValue}).`;
          case "layoutUpdated":
            return "Page layout settings updated.";
          case "runNow":
            return "Starting export…";
          default:
            return "Try: 'merge all as A4 center', 'compress under 500KB', or 'convert all to JPG'.";
        }
      },
    },
    smart: {
      heading: "Smart suggestions",
      apply: "Apply",
      dismiss: "Dismiss",
      clean: "Clean up",
      corruptTitle: (n) => `${n} empty or unreadable file${n === 1 ? "" : "s"} detected`,
      corruptBody: "These may fail during conversion or compression.",
      duplicatesTitle: (n) => `${n} duplicate file${n === 1 ? "" : "s"} found in queue`,
      duplicatesBody: "Files with identical name and size appear more than once.",
      mixedOrientTitle: "Mixed orientations detected (Portrait & Landscape)",
      mixedOrientBody: "Switch to auto-orientation and Fit so nothing gets cropped or rotated awkwardly.",
      heavyCompressTitle: (avgMb) => `Heavy photos detected (avg ${avgMb} MB)`,
      heavyCompressBody: "Compress to WEBP/JPG first to dramatically reduce output size.",
      pngWebpTitle: (n) => `${n} large PNG file${n === 1 ? "" : "s"} can be lighter`,
      pngWebpBody: "Convert to WEBP to keep crisp quality at a fraction of the size.",
      imagesMergeTitle: (n) => `${n} images ready to combine`,
      imagesMergeBody: "Route them to PDF Studio to merge in your exact order?",
      pdfsCompressTitle: (n) => `${n} PDF file${n === 1 ? "" : "s"} ready to optimize`,
      pdfsCompressBody: "Pick 'Email / Chat Ready' or 'Print Quality' on the right.",
      smartMarginsTitle: (pt) => `Recommended margins (${pt}pt)`,
      smartMarginsBody: "Tune page padding to best fit your current document or photo mix.",
      autoRouted: (toolLabel) => `NagaFile auto-routed your files to ${toolLabel}.`,
      presetsLabel: "Compression target",
      presetEmail: "Email / Chat",
      presetWeb: "Web Ultra-Light",
      presetPrint: "Print Quality",
      estimateLabel: "Estimated before export",
      estimateSaved: (pct) => `Est. -${pct}%`,
      targetActive: (label) => `Target: under ${label}`,
      clearTarget: "Clear target",
      corruptFileTag: "Empty / unreadable",
      emptyFileError: "File contains no data (0 B).",
    },
    dropzone: {
      aria: "Drop files or click to select",
      dragging: "Release your files here",
      compactPrompt: "Add more files by dragging or clicking",
      prompt: "Drag and drop files here, or click to browse",
      hint: "Drop any supported files — NagaFile detects formats and routes you to the best action.",
    },
    queue: {
      filesCount: (n) => `${n} ${n === 1 ? "file" : "files"}`,
      sortAria: "Sort queue",
      sortPlaceholder: "Sort by...",
      sortNameAsc: "Name (A–Z)",
      sortNameDesc: "Name (Z–A)",
      sortSizeAsc: "Smallest first",
      sortSizeDesc: "Largest first",
      sortNewest: "Newest first",
      clearAll: "Clear all",
      dragTitle: "Drag to reorder",
      orderAria: (name) => `Order number for ${name}`,
      startsFirst: "Starts first",
      customLayout: "Custom layout",
      processing: "Processing…",
      layoutBtn: "Layout",
      setFirstTitle: "Set as #1 (starts first)",
      setFirstShort: "Set #1",
      moveUpTitle: "Move up",
      moveDownTitle: "Move down",
      removeTitle: "Remove file",
      kindLabel: (kind, ext) => {
        switch (kind) {
          case "image":
            return `Image (${ext.toUpperCase() || "IMG"})`;
          case "docx":
            return "Word (.docx)";
          case "pptx":
            return "PowerPoint (.pptx)";
          case "txt":
            return "Text (.txt)";
          case "html":
            return "HTML (.html)";
          case "pdf":
            return "PDF";
          default:
            return ext.toUpperCase() || "File";
        }
      },
    },
    layout: {
      scopeAria: "Layout scope",
      global: "Global",
      fileN: (n) => `File #${n}`,
      thisFile: "This File",
      reset: "Reset",
      resetTitle: "Reset to global layout",
      previewLabel: "Page preview",
      scopeCustom: "Custom",
      scopeGlobal: "Global",
      horizontal: "Horizontal",
      left: "Left",
      center: "Center",
      right: "Right",
      vertical: "Vertical",
      top: "Top",
      middle: "Middle",
      bottom: "Bottom",
      fitLabel: "Placement & scale",
      fit: "Fit",
      fill: "Fill/Crop",
      stretch: "Stretch",
      original: "Original",
      pageSize: "Page size",
      auto: "Auto",
      orientation: "Orientation",
      portrait: "Portrait",
      landscape: "Landscape",
      rotation: "Rotation",
      rotate90: "Rotate 90°",
      margins: "Margins",
      pageColor: "Page background",
      previewPlaceholder: (fit) =>
        fit === "stretch" ? "Stretch" : fit === "fill" ? "Fill" : fit === "original" ? "Original" : "Image",
      colors: {
        white: "White",
        mist: "Soft gray",
        ivory: "Ivory",
        black: "Black",
      },
    },
    sidebar: {
      aria: "Tool settings",
      mobileOpenSettings: "Settings",
      mobileCloseSettings: "Done",
      exportMode: "Export mode",
      mergeOnePdf: "Merge single PDF",
      separatePdfs: "Separate PDFs",
      outputName: "Output filename",
      outputPlaceholder: "nagafile-document",
      imageOutputFormat: "Target image format",
      imageQuality: "Image quality",
      flattenColor: "Transparency fill (PNG → JPG)",
      imageHelp:
        "Single files download directly. Multiple files bundle into a single ZIP or download sequentially.",
      compressFormat: "Output image format",
      originalFormat: "Original",
      qualityLevel: "Quality level",
      maxDimension: "Max image dimension (optional)",
      keepOriginalDims: "Keep original dimensions",
      maxPx: (px, label) => `Max ${px} px (${label})`,
      pdfCompressMode: "PDF compression mode",
      pdfBalanced: "Balanced (Smaller)",
      pdfLossless: "Lossless",
      pdfCompressNote:
        "Always keeps the smallest valid file so you never receive a PDF larger than the original.",
      cancel: "Cancel",
      working: "Processing…",
      ctaPdfMerge: "Convert & download PDF",
      ctaPdfSeparate: "Export separate PDFs",
      ctaImage: (fmt) => `Convert to ${fmt}`,
      ctaCompress: "Compress & download",
    },
    notices: {
      pptxAdvisory:
        "Note: PowerPoint (.pptx) files are parsed in the browser by extracting slide text and images. Complex charts, SmartArt, or animations may appear simplified.",
      someRejected: (accepted, rejected) =>
        `${accepted} added. ${rejected} unsupported file${rejected === 1 ? "" : "s"} skipped.`,
      allRejected: (hint) =>
        `Unsupported file type. Accepted formats: ${hint}.`,
      preparing: "Preparing files...",
      convertingItem: (name) => `Converting: ${name}`,
      convertingProgress: (i, total, name) => `Processing ${i} / ${total}: ${name}`,
      zipping: "Creating ZIP archive...",
      pdfDoneAuto: (size) => `PDF ready (${size}) — download started.`,
      pdfDoneManual: (size) => `PDF ready (${size}). Click 'Re-download' in history.`,
      pdfSeparateDone: (count, auto) =>
        `${count} PDF files ready${auto ? " — download started." : "."}`,
      pptxNoteShort: "PPTX slide rendered in simplified browser mode.",
      pptxNoteMerged:
        "PPTX slides converted in-browser; complex elements may appear simplified.",
      imageDone: (count, fmt, auto) =>
        `${count} image${count === 1 ? "" : "s"} converted to ${fmt}${auto ? " — download started." : "."}`,
      compressDoneSaved: (from, to, pct) =>
        `Compression complete: ${from} → ${to} (saved ${pct}%).`,
      compressDone: (to) => `Compression complete (${to}).`,
      keepOriginalNote: "Original file was already smaller.",
      cancelled: "Processing cancelled.",
      unknownError: "An unexpected error occurred.",
    },
    history: {
      heading: "Conversion history",
      clear: "Clear",
      filesCount: (n) => `${n} ${n === 1 ? "file" : "files"}`,
      saved: (pct) => `Saved ${pct}%`,
      redownload: "Re-download",
    },
    seo: {
      heading: "One intelligent workspace for every file and image",
      lead:
        "NagaFile runs directly inside your browser — no ads, no cloud uploads, and smart automation that detects file types, cleans duplicates, and optimizes output automatically.",
      cards: [
        {
          num: "01",
          title: "01. Smart PDF conversion",
          body: "Combine JPG, PNG, and WEBP images alongside Word (.docx), PowerPoint (.pptx), TXT, and HTML into merged or separate PDFs with automatic orientation guidance.",
          cta: "Open To PDF",
          tool: "pdf",
        },
        {
          num: "02",
          title: "02. Batch image conversion",
          body: "Switch effortlessly between JPG, JPEG, PNG, and WEBP. Get smart recommendations for heavy PNGs and export everything as a clean ZIP.",
          cta: "Open Convert Images",
          tool: "picha",
        },
        {
          num: "03",
          title: "03. Target-driven compression",
          body: "Choose Email/Chat Ready, Web Ultra-Light, or Print Quality presets with live estimated savings, or type targets like 'compress under 500KB' in the command bar.",
          cta: "Open Compress",
          tool: "banana",
        },
      ],
      faqHeading: "Frequently asked questions",
      faqSub: "Quick answers on privacy, the command bar, and smart file diagnostics.",
      faqItems: [
        {
          question: "Are my files ever uploaded to a server?",
          answer:
            "No. All file analysis, conversion, and compression run locally inside your browser. Your files never leave your device.",
        },
        {
          question: "How does the quick command bar work?",
          answer:
            "Type or pick an intent like 'merge all as A4 center', 'compress under 500KB', or 'convert all to JPG' and NagaFile configures the exact tool and settings instantly.",
        },
        {
          question: "How do I choose which image or file comes first in the PDF?",
          answer:
            "Drag and drop any row, click the Up/Down buttons, tap 'Set #1', or type the exact order number (1, 2, 3...) directly beside the thumbnail.",
        },
        {
          question: "How does PowerPoint (.pptx) to PDF conversion work?",
          answer:
            "NagaFile reads slide text and embedded images directly from the .pptx archive inside your browser and formats them into PDF pages. Complex charts or SmartArt may appear simplified.",
        },
        {
          question: "What happens when I drop mixed orientations or duplicate files?",
          answer:
            "NagaFile flags mixed portrait/landscape images, duplicates, and empty files and offers one-click auto-orientation, smart margins, or cleanup.",
        },
        {
          question: "Does NagaFile work on mobile and desktop for free?",
          answer:
            "Yes. It runs smoothly on modern mobile and desktop browsers with zero ads or sign-ups.",
        },
      ],
    },
    footer: {
      privacy: "Your files never leave your device.",
      developer: {
        attribution: "Developed by Nickson H. Saidi",
        role: "Software developer building privacy-first browser tools",
        viewPortrait: "View developer portrait",
        closePortrait: "Close portrait preview",
        portraitAlt: "Portrait of Nickson H. Saidi, developer of NagaFile",
        emailLabel: "Email",
        copyEmail: "Copy",
        copiedEmail: "Copied",
        copyFailed: "Copy failed",
        phoneLabel: "Phone",
        whatsappLabel: "WhatsApp",
        linkedinLabel: "LinkedIn",
        linkedinPending: "Profile link slot ready",
      },
    },
  },
  fr: {
    locale: "fr",
    intl: "fr-FR",
    nav: {
      ariaLabel: "Navigation principale",
      faq: "FAQ",
      toggleToLight: "Passer au mode clair",
      toggleToDark: "Passer au mode sombre",
      light: "Clair",
      dark: "Sombre",
      languageAria: "Choisir la langue",
    },
    hero: {
      kicker: "Traitement local · Routage intelligent · Sans publicité",
    },
    tools: {
      pdf: {
        shortLabel: "En PDF",
        title: "NagaFile – Convertir Images, Word, PPTX et TXT en PDF",
        description:
          "Convertissez JPG, PNG, WEBP, Word (.docx), PPTX, TXT et HTML en PDF nets localement avec suggestions de mise en page intelligentes.",
        heading: "Convertir vos fichiers en PDF",
        subtitle:
          "Fusionnez images, documents Word, diapositives PowerPoint et texte en un ou plusieurs PDF avec assistance intelligente et sans transfert serveur.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · DOCX · PPTX · TXT · HTML",
      },
      picha: {
        shortLabel: "Images",
        title: "NagaFile – Convertisseur d'images (JPG, PNG, WEBP)",
        description:
          "Convertissez vos images par lots entre JPG, JPEG, PNG et WEBP dans votre navigateur avec conseils intelligents et export ZIP.",
        heading: "Convertir des formats d'image",
        subtitle:
          "Transformez des lots d'images entre JPG, JPEG, PNG et WEBP avec réglage fin de la qualité et téléchargement ZIP immédiat.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      banana: {
        shortLabel: "Compresser",
        title: "NagaFile – Compresseur intelligent d'images et PDF",
        description:
          "Réduisez la taille de vos images et PDF grâce aux préréglages intelligents (Email/Chat, Web ultra-léger, Qualité impression).",
        heading: "Compresser images et PDF",
        subtitle:
          "Allégez vos fichiers avec des cibles intelligentes, un budget de taille et une estimation immédiate avant l'export.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
      },
      "merge-split": {
        shortLabel: "Fusion / Diviser",
        title: "NagaFile – Fusionner et Diviser des PDF",
        description:
          "Combinez plusieurs PDF en un seul document ou extrayez des pages précises (1-3, 5) localement.",
        heading: "Fusionner ou diviser des PDF",
        subtitle:
          "Assemblez plusieurs PDF dans l'ordre ou extrayez uniquement les pages souhaitées.",
        acceptedHint: "PDF",
      },
      "pdf-images": {
        shortLabel: "PDF → Images",
        title: "NagaFile – Convertir PDF en JPG ou PNG",
        description:
          "Exportez chaque page d'un PDF en images JPG ou PNG haute qualité avec téléchargement ZIP.",
        heading: "Convertir un PDF en images",
        subtitle:
          "Transformez chaque page de votre PDF en image JPG ou PNG nette.",
        acceptedHint: "PDF",
      },
      enhance: {
        shortLabel: "Nuit / Clarté",
        title: "NagaFile – Récupération Photo Nocturne & Texte (OCR)",
        description:
          "Récupérez les photos sombres : ombres, gamma, réduction de bruit, netteté et mode Document/Texte prêt pour l'OCR.",
        heading: "Récupération nuit & basse lumière",
        subtitle:
          "Débouchez les ombres, réduisez le bruit nocturne ou rendez les textes sombres parfaitement lisibles.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      crop: {
        shortLabel: "Studio Passeport",
        title: "NagaFile – Studio Photo Passeport & Impression (35×45mm, 2×2 in, 51×51mm)",
        description:
          "Recadrez aux normes passeport avec repères visage, ajustez la lumière et imprimez des planches de 4 à 12 copies (150/300 DPI).",
        heading: "Studio passeport et impression",
        subtitle:
          "Cadrez vos photos d'identité et générez des planches A4, Letter, 4R ou 6R prêtes à imprimer.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      "print-grid": {
        shortLabel: "Grille Print",
        title: "NagaFile – Planificateur de Grille Photo Multi-Pages",
        description:
          "Disposez plusieurs photos en grilles (1×2, 2×2, 2×3, 3×3, 3×4, perso) sur A4, Letter, Legal, 4R ou 6R avec export PDF.",
        heading: "Planificateur de grille multi-pages",
        subtitle:
          "Assemblez vos photos sur plusieurs pages avec marges, bordures, légendes et export PDF ou impression.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      creative: {
        shortLabel: "Créatif & WA",
        title: "NagaFile – Studio Créatif & WhatsApp (Mème, Sticker, Statut, Collage)",
        description:
          "Créez des mèmes, stickers WhatsApp 512×512, statuts 9:16, affiches citation, collages 2–4 photos et compression WhatsApp localement.",
        heading: "Studio créatif & WhatsApp",
        subtitle:
          "Créez mèmes, stickers 512×512, cadres statut 9:16, posters, collages 2–4 photos et compression rapide.",
        acceptedHint: "JPG · PNG · WEBP",
      },
      watermark: {
        shortLabel: "Filigrane",
        title: "NagaFile – Ajouter un Filigrane ou Logo (PDF & Images)",
        description:
          "Ajoutez un tampon texte ou la marque officielle NagaFile sur vos PDF et images localement.",
        heading: "Ajouter un filigrane",
        subtitle:
          "Protégez vos PDF et images avec un tampon texte ou la marque officielle NagaFile.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
      },
      ocr: {
        shortLabel: "OCR Texte",
        title: "NagaFile – Extraction de Texte (OCR)",
        description:
          "Extrayez le texte de vos images en français, anglais ou swahili directement dans le navigateur.",
        heading: "Extraire le texte (OCR)",
        subtitle:
          "Transformez le texte d'une image en texte copiable et téléchargeable.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      bg: {
        shortLabel: "Arrière-plan",
        title: "NagaFile – Supprimer et Remplacer le Fond",
        description:
          "Supprimez l'arrière-plan, remplacez-le par une couleur, un dégradé ou une image, et retouchez au pinceau.",
        heading: "Supprimer ou remplacer le fond",
        subtitle:
          "Découpez le fond, changez la couleur/dégradé/image et affinez au pinceau.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      media: {
        shortLabel: "Vidéo & Audio",
        title: "NagaFile – Studio Vidéo et Audio",
        description:
          "Convertissez, compressez, coupez, améliorez des vidéos ou normalisez et remplacez l'audio localement.",
        heading: "Studio vidéo et audio",
        subtitle:
          "Coupez, compressez, améliorez la vidéo ou normalisez et remplacez la piste audio.",
        acceptedHint: "MP4 · WEBM · MOV · MP3 · WAV · M4A",
      },
      qr: {
        shortLabel: "Code QR",
        title: "NagaFile – Générateur de Code QR",
        description:
          "Créez des codes QR pour liens, WhatsApp, Wi-Fi, contacts ou texte avec la marque NagaFile en PNG ou SVG.",
        heading: "Créer un code QR",
        subtitle:
          "Générez des codes QR nets pour URL, WhatsApp, Wi-Fi ou contacts avec le logo NagaFile.",
        acceptedHint: "PNG · SVG",
      },
      "pdf-suite": {
        shortLabel: "Suite PDF (45)",
        title: "NagaFile – Suite complète de 45 outils PDF",
        description:
          "Les 45 outils PDF dans votre navigateur : conversion Office, images, organisation des pages, protection AES-256, caviardage, OCR, signature, formulaires et comparaison.",
        heading: "Suite complète de gestion PDF",
        subtitle:
          "Convertissez, organisez, protégez, caviardez, signez, remplissez et comparez vos PDF localement.",
        acceptedHint: "PDF · DOCX · XLSX · PPTX · JPG · PNG · HEIC",
      },
      "image-suite": {
        shortLabel: "Studio Photo (40)",
        title: "NagaFile – Studio complet de 40 outils d'image",
        description:
          "Les 40 outils photo : conversion (AVIF, HEIC, SVG, GIF, Base64), compression en Ko, agrandissement, suppression du fond, filtres, EXIF, doublons et comparaison.",
        heading: "Studio photo complet",
        subtitle:
          "Convertissez, compressez, recadrez, retouchez, inspectez les EXIF et comparez vos images localement.",
        acceptedHint: "JPG · PNG · WEBP · AVIF · HEIC · SVG · GIF",
      },
      "id-photo-suite": {
        shortLabel: "Studio Photo ID (15)",
        title: "NagaFile – Studio Photo Passeport & ID (15 outils, sans IA)",
        description:
          "15 outils photo d'identité déterministes : passeport, visa, étudiant et employé, tailles mm/cm/in/px, fond uni + pinceau manuel, guide visage, planches A4/4R/5R/6R et contrôle DPI.",
        heading: "Studio Photo Passeport & ID",
        subtitle:
          "Préparez vos formats ID, alignez avec le guide visage, imprimez sur A4/4R/5R/6R et vérifiez le DPI sans IA.",
        acceptedHint: "JPG · PNG · WEBP",
      },
      "office-suite": {
        shortLabel: "Outils Office (29)",
        title: "NagaFile – Outils Bureautique & Documents (29 outils, sans IA)",
        description:
          "29 outils bureautiques locaux : éditeurs Word/Excel/PPTX/TXT/RTF/Markdown/HTML, CSV/JSON/XML, conversion/fusion/comparaison, compteurs et 7 modèles professionnels.",
        heading: "Outils Bureautique & Documents",
        subtitle:
          "Éditez vos docs, tableurs, présentations, formats de données et modèles pros localement sans IA.",
        acceptedHint: "DOCX · XLSX · CSV · JSON · XML · MD · TXT · PDF",
      },
    },
    toolbar: {
      sectionAria: "Espace de travail",
      toolTabsAria: "Choisir l'outil",
      autoDownload: "Téléchargement auto",
      multiAria: "Mode de téléchargement multiple",
      multiZip: "Multiples : Un seul ZIP",
      multiSeq: "Multiples : Un par un",
    },
    command: {
      label: "Commande rapide",
      placeholder: "Ex. « fusionner tout en A4 centre » ou « compresser sous 500KB »…",
      apply: "Appliquer",
      shortcutHint: "⌘K",
      quickIntents: [
        { label: "Fusionner A4 centré", command: "merge all as A4 center" },
        { label: "Compresser sous 500KB", command: "compress under 500KB" },
        { label: "Prêt pour Email / Chat", command: "email ready" },
        { label: "Tout convertir en JPG", command: "convert all to JPG" },
        { label: "Orientation auto", command: "auto orient" },
        { label: "Retirer doublons", command: "remove duplicates" },
      ],
      feedback: (a) => {
        switch (a.summaryKey) {
          case "mergeA4Center":
            return "Configuré : Fusion en un PDF A4, centré.";
          case "separatePdf":
            return "Configuré : PDF séparés par fichier.";
          case "autoOrient":
            return "Configuré : Orientation auto, marges 20pt, ajuster sans rogner.";
          case "compressTarget":
            return `Configuré : Cible de compression sous ${a.summaryValue}.`;
          case "presetEmail":
            return "Configuré : Prêt pour Email / Chat.";
          case "presetWeb":
            return "Configuré : Web ultra-léger (WEBP).";
          case "presetPrint":
            return "Configuré : Qualité impression.";
          case "convertImage":
            return `Configuré : Convertir toutes les images en ${a.summaryValue}.`;
          case "removeDuplicates":
            return "Doublons supprimés de la file.";
          case "removeCorrupt":
            return "Fichiers vides ou illisibles supprimés.";
          case "sortApplied":
            return `File triée (${a.summaryValue}).`;
          case "layoutUpdated":
            return "Mise en page mise à jour.";
          case "runNow":
            return "Démarrage de l'export…";
          default:
            return "Essayez : « merge all as A4 center », « compress under 500KB », ou « convert all to JPG ».";
        }
      },
    },
    smart: {
      heading: "Suggestions intelligentes",
      apply: "Appliquer",
      dismiss: "Masquer",
      clean: "Nettoyer",
      corruptTitle: (n) => `${n} fichier(s) vide(s) ou illisible(s) détecté(s)`,
      corruptBody: "Ils peuvent provoquer une erreur lors du traitement.",
      duplicatesTitle: (n) => `${n} doublon(s) détecté(s) dans la file`,
      duplicatesBody: "Des fichiers de nom et taille identiques apparaissent plusieurs fois.",
      mixedOrientTitle: "Orientations mixtes (Portrait et Paysage)",
      mixedOrientBody: "Activez l'orientation auto et Ajuster pour éviter tout recadrage indésirable.",
      heavyCompressTitle: (avgMb) => `Photos lourdes détectées (moy. ${avgMb} Mo)`,
      heavyCompressBody: "Compressez en WEBP/JPG d'abord pour réduire nettement le poids final.",
      pngWebpTitle: (n) => `${n} fichier(s) PNG lourd(s) optimisable(s)`,
      pngWebpBody: "Convertissez en WEBP pour garder la netteté tout en réduisant le poids.",
      imagesMergeTitle: (n) => `${n} images prêtes à être fusionnées`,
      imagesMergeBody: "Les envoyer vers En PDF pour les assembler dans votre ordre ?",
      pdfsCompressTitle: (n) => `${n} PDF prêt(s) à être optimisé(s)`,
      pdfsCompressBody: "Choisissez « Email / Chat » ou « Qualité impression » à droite.",
      smartMarginsTitle: (pt) => `Marges recommandées (${pt}pt)`,
      smartMarginsBody: "Ajustez l'espace autour du contenu selon le type de vos fichiers.",
      autoRouted: (toolLabel) => `NagaFile vous a redirigé automatiquement vers ${toolLabel}.`,
      presetsLabel: "Cible de compression",
      presetEmail: "Email / Chat",
      presetWeb: "Web ultra-léger",
      presetPrint: "Impression",
      estimateLabel: "Estimation avant export",
      estimateSaved: (pct) => `Env. -${pct}%`,
      targetActive: (label) => `Cible : sous ${label}`,
      clearTarget: "Retirer cible",
      corruptFileTag: "Vide / illisible",
      emptyFileError: "Le fichier est vide (0 o).",
    },
    dropzone: {
      aria: "Déposez des fichiers ou cliquez pour sélectionner",
      dragging: "Relâchez vos fichiers ici",
      compactPrompt: "Ajoutez d'autres fichiers par glisser-déposer ou clic",
      prompt: "Glissez-déposez vos fichiers ici, ou cliquez pour choisir",
      hint: "Déposez vos fichiers — NagaFile détecte le format et vous oriente vers la meilleure action.",
    },
    queue: {
      filesCount: (n) => `${n} ${n === 1 ? "fichier" : "fichiers"}`,
      sortAria: "Trier la file",
      sortPlaceholder: "Trier par...",
      sortNameAsc: "Nom (A–Z)",
      sortNameDesc: "Nom (Z–A)",
      sortSizeAsc: "Plus petit d'abord",
      sortSizeDesc: "Plus grand d'abord",
      sortNewest: "Plus récent d'abord",
      clearAll: "Tout effacer",
      dragTitle: "Glisser pour réorganiser",
      orderAria: (name) => `Numéro d'ordre de ${name}`,
      startsFirst: "En premier",
      customLayout: "Mise en page perso",
      processing: "Traitement…",
      layoutBtn: "Format",
      setFirstTitle: "Placer en #1 (en premier)",
      setFirstShort: "#1",
      moveUpTitle: "Monter",
      moveDownTitle: "Descendre",
      removeTitle: "Retirer",
      kindLabel: (kind, ext) => {
        switch (kind) {
          case "image":
            return `Image (${ext.toUpperCase() || "IMG"})`;
          case "docx":
            return "Word (.docx)";
          case "pptx":
            return "PowerPoint (.pptx)";
          case "txt":
            return "Texte (.txt)";
          case "html":
            return "HTML (.html)";
          case "pdf":
            return "PDF";
          default:
            return ext.toUpperCase() || "Fichier";
        }
      },
    },
    layout: {
      scopeAria: "Portée des réglages",
      global: "Global",
      fileN: (n) => `Fichier #${n}`,
      thisFile: "Ce fichier",
      reset: "Réinit.",
      resetTitle: "Rétablir la mise en page globale",
      previewLabel: "Aperçu de page",
      scopeCustom: "Perso",
      scopeGlobal: "Global",
      horizontal: "Horizontal",
      left: "Gauche",
      center: "Centre",
      right: "Droite",
      vertical: "Vertical",
      top: "Haut",
      middle: "Milieu",
      bottom: "Bas",
      fitLabel: "Ajustement sur la page",
      fit: "Ajuster",
      fill: "Remplir",
      stretch: "Étirer",
      original: "Original",
      pageSize: "Format page",
      auto: "Auto",
      orientation: "Orientation",
      portrait: "Portrait",
      landscape: "Paysage",
      rotation: "Rotation",
      rotate90: "Pivoter 90°",
      margins: "Marges",
      pageColor: "Fond de page",
      previewPlaceholder: (fit) =>
        fit === "stretch" ? "Étirer" : fit === "fill" ? "Remplir" : fit === "original" ? "Original" : "Image",
      colors: {
        white: "Blanc",
        mist: "Gris clair",
        ivory: "Ivoire",
        black: "Noir",
      },
    },
    sidebar: {
      aria: "Paramètres de l'outil",
      mobileOpenSettings: "Réglages",
      mobileCloseSettings: "Fermer",
      exportMode: "Mode d'export",
      mergeOnePdf: "Un seul PDF",
      separatePdfs: "PDF séparés",
      outputName: "Nom du fichier final",
      outputPlaceholder: "nagafile-document",
      imageOutputFormat: "Format d'image cible",
      imageQuality: "Qualité d'image",
      flattenColor: "Fond transparence (PNG → JPG)",
      imageHelp:
        "Un fichier unique se télécharge directement. Plusieurs fichiers sont regroupés en ZIP ou téléchargés successivement.",
      compressFormat: "Format après compression",
      originalFormat: "Original",
      qualityLevel: "Niveau de qualité",
      maxDimension: "Dimension max (optionnel)",
      keepOriginalDims: "Garder les dimensions d'origine",
      maxPx: (px, label) => `Max ${px} px (${label})`,
      pdfCompressMode: "Mode de compression PDF",
      pdfBalanced: "Équilibré (Plus léger)",
      pdfLossless: "Sans perte",
      pdfCompressNote:
        "Conserve toujours le fichier valide le plus léger afin d'éviter d'alourdir votre PDF.",
      cancel: "Annuler",
      working: "Traitement…",
      ctaPdfMerge: "Convertir et télécharger PDF",
      ctaPdfSeparate: "Exporter PDF séparés",
      ctaImage: (fmt) => `Convertir en ${fmt}`,
      ctaCompress: "Compresser et télécharger",
    },
    notices: {
      pptxAdvisory:
        "Note : Les fichiers PowerPoint (.pptx) sont convertis dans le navigateur en extrayant le texte et les images des diapositives. Les graphiques complexes ou animations peuvent être simplifiés.",
      someRejected: (accepted, rejected) =>
        `${accepted} ajoutés. ${rejected} fichier(s) non pris en charge ignoré(s).`,
      allRejected: (hint) =>
        `Type de fichier non pris en charge. Formats acceptés : ${hint}.`,
      preparing: "Préparation des fichiers...",
      convertingItem: (name) => `Conversion : ${name}`,
      convertingProgress: (i, total, name) => `Traitement ${i} / ${total} : ${name}`,
      zipping: "Création de l'archive ZIP...",
      pdfDoneAuto: (size) => `PDF prêt (${size}) — téléchargement lancé.`,
      pdfDoneManual: (size) => `PDF prêt (${size}). Cliquez sur « Retélécharger » dans l'historique.`,
      pdfSeparateDone: (count, auto) =>
        `${count} PDF prêts${auto ? " — téléchargement lancé." : "."}`,
      pptxNoteShort: "Diapositive PPTX rendue en mode navigateur simplifié.",
      pptxNoteMerged:
        "Diapositives PPTX converties localement ; certains éléments complexes sont simplifiés.",
      imageDone: (count, fmt, auto) =>
        `${count} image(s) convertie(s) en ${fmt}${auto ? " — téléchargement lancé." : "."}`,
      compressDoneSaved: (from, to, pct) =>
        `Compression terminée : ${from} → ${to} (${pct}% économisés).`,
      compressDone: (to) => `Compression terminée (${to}).`,
      keepOriginalNote: "Le fichier d'origine était déjà plus léger.",
      cancelled: "Traitement annulé.",
      unknownError: "Une erreur inattendue est survenue.",
    },
    history: {
      heading: "Historique des conversions",
      clear: "Effacer",
      filesCount: (n) => `${n} ${n === 1 ? "fichier" : "fichiers"}`,
      saved: (pct) => `${pct}% économisés`,
      redownload: "Retélécharger",
    },
    seo: {
      heading: "Un espace intelligent pour tous vos fichiers et images",
      lead:
        "NagaFile fonctionne directement dans votre navigateur — sans publicité, sans transfert serveur et avec des suggestions automatiques qui optimisent vos exports.",
      cards: [
        {
          num: "01",
          title: "01. Conversion PDF intelligente",
          body: "Rassemblez JPG, PNG, WEBP, Word (.docx), PowerPoint (.pptx), TXT et HTML en un PDF fusionné ou séparé avec orientation automatique.",
          cta: "Ouvrir En PDF",
          tool: "pdf",
        },
        {
          num: "02",
          title: "02. Conversion d'images par lots",
          body: "Convertissez entre JPG, JPEG, PNG et WEBP. Recevez des conseils pour alléger vos PNG et exportez le tout dans un seul ZIP.",
          cta: "Ouvrir Images",
          tool: "picha",
        },
        {
          num: "03",
          title: "03. Compression ciblée",
          body: "Choisissez Email/Chat, Web ultra-léger ou Impression avec estimation en direct, ou tapez « compresser sous 500KB » dans la barre de commande.",
          cta: "Ouvrir Compresser",
          tool: "banana",
        },
      ],
      faqHeading: "Questions fréquentes",
      faqSub: "Réponses rapides sur la confidentialité, la barre de commande et les diagnostics.",
      faqItems: [
        {
          question: "Mes fichiers sont-ils envoyés sur un serveur ?",
          answer:
            "Non. L'analyse, la conversion et la compression s'effectuent localement dans votre navigateur. Vos fichiers ne quittent jamais votre appareil.",
        },
        {
          question: "Comment fonctionne la barre de commande rapide ?",
          answer:
            "Tapez ou choisissez une intention comme « merge all as A4 center » ou « compress under 500KB » et NagaFile configure immédiatement l'outil et les réglages.",
        },
        {
          question: "Comment choisir le premier fichier ou la première image du PDF ?",
          answer:
            "Glissez-déposez une ligne, utilisez les flèches Monter/Descendre, cliquez sur « #1 », ou saisissez directement le numéro d'ordre (1, 2, 3...).",
        },
        {
          question: "Comment fonctionne la conversion PowerPoint (.pptx) vers PDF ?",
          answer:
            "NagaFile lit le texte et les images de chaque diapositive localement pour créer des pages PDF. Les graphiques complexes ou animations peuvent être simplifiés.",
        },
        {
          question: "Que se passe-t-il en cas d'orientations mixtes ou de doublons ?",
          answer:
            "NagaFile signale les orientations mixtes, doublons et fichiers vides, et propose une correction en un clic.",
        },
        {
          question: "NagaFile fonctionne-t-il gratuitement sur mobile et ordinateur ?",
          answer:
            "Oui, sur tous les navigateurs modernes, sans publicité ni inscription requise.",
        },
      ],
    },
    footer: {
      privacy: "Vos fichiers ne quittent jamais votre appareil.",
      developer: {
        attribution: "Développé par Nickson H. Saidi",
        role: "Développeur logiciel spécialisé en outils web respectueux de la vie privée",
        viewPortrait: "Voir le portrait du développeur",
        closePortrait: "Fermer l'aperçu du portrait",
        portraitAlt: "Portrait de Nickson H. Saidi, développeur de NagaFile",
        emailLabel: "E-mail",
        copyEmail: "Copier",
        copiedEmail: "Copié",
        copyFailed: "Échec de copie",
        phoneLabel: "Téléphone",
        whatsappLabel: "WhatsApp",
        linkedinLabel: "LinkedIn",
        linkedinPending: "Lien de profil prêt à ajouter",
      },
    },
  },
};
