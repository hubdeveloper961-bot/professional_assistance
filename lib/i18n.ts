import type { SupportedFileKind, ToolId } from "./types";

export type Locale = "sw" | "en" | "fr";

export const LOCALE_OPTIONS: Array<{ id: Locale; code: string; label: string; intl: string }> = [
  { id: "sw", code: "SW", label: "Kiswahili", intl: "sw-TZ" },
  { id: "en", code: "EN", label: "English", intl: "en-US" },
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
      kicker: "Inachakata ndani ya kivinjari · Faragha kamili · Bila matangazo",
    },
    tools: {
      pdf: {
        shortLabel: "Geuza PDF",
        title: "HatiSafi – Geuza Picha, Word, PPTX na TXT kuwa PDF",
        description:
          "Geuza picha za JPG, PNG, WEBP, nyaraka za Word (.docx), PPTX, TXT na HTML kuwa PDF safi moja kwa moja kwenye kivinjari chako kwa faragha na kasi.",
        heading: "Geuza faili kuwa PDF",
        subtitle:
          "Unganisha picha, nyaraka za Word, slaidi za PowerPoint, na maandishi kuwa PDF moja au tofauti bila kupakia faili zako kwenye seva.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · DOCX · PPTX · TXT · HTML",
      },
      picha: {
        shortLabel: "Badili Picha",
        title: "HatiSafi – Badili Muundo wa Picha (JPG, PNG, WEBP)",
        description:
          "Badilisha muundo wa picha nyingi kwa pamoja kati ya JPG, JPEG, PNG na WEBP ndani ya kivinjari chako na upakue faili moja au ZIP papo hapo.",
        heading: "Badili muundo wa picha",
        subtitle:
          "Badilisha picha nyingi kwa mpigo kati ya JPG, JPEG, PNG, na WEBP kwa ubora unaodhibiti mwenyewe na upakuaji wa haraka wa ZIP.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      banana: {
        shortLabel: "Banana Faili",
        title: "HatiSafi – Banana Picha na Punguza Ukubwa wa PDF",
        description:
          "Punguza ukubwa wa picha na PDF kwa ubora wa juu bila kupoteza muonekano. Linganisha ukubwa wa awali na mpya papo hapo kwenye kivinjari.",
        heading: "Banana picha na PDF",
        subtitle:
          "Punguza ukubwa wa faili zako kwa urahisi, dhibiti ubora na vipimo vya juu zaidi, na uone asilimia uliyookoa papo hapo.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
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
    dropzone: {
      aria: "Pakia faili kwa kuvuta na kudondosha au kubonyeza",
      dragging: "Achilia faili zako hapa",
      compactPrompt: "Ongeza faili zaidi kwa kuvuta au kubonyeza",
      prompt: "Vuta na udondoshe faili hapa, au bonyeza kuchagua",
      hint: "Unaweza kuchagua faili nyingi kwa pamoja na kupanga mpangilio wake baadaye.",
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
      outputPlaceholder: "hati-hatisafi",
      imageOutputFormat: "Muundo mpya wa picha",
      imageQuality: "Ubora wa picha",
      flattenColor: "Rangi ya uwazi (PNG → JPG)",
      imageHelp:
        "Picha moja inapakuliwa moja kwa moja. Picha nyingi zinafungwa kwenye faili moja la ZIP au zinapakuliwa moja baada ya nyingine kulingana na chaguo lako.",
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
        `Faili ${accepted} zimeongezwa. Faili ${rejected} haziungiwi mkono kwenye zana hii.`,
      allRejected: (hint) =>
        `Aina ya faili iliyochaguliwa haiungiwi mkono hapa. Miundo inayokubaliwa: ${hint}.`,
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
      heading: "Zana moja safi kwa nyaraka na picha zako zote",
      lead:
        "HatiSafi imeundwa kufanya kazi moja kwa moja ndani ya kivinjari chako — bila matangazo, bila kupakia faili zako kwenye seva za nje, na bila kusubiri. Inafaa kwa wanafunzi, ofisi, wabunifu, na yeyote anayehitaji nyaraka safi haraka.",
      cards: [
        {
          num: "01",
          title: "01. Geuza kuwa PDF",
          body: "Changanya picha za JPG, PNG, na WEBP pamoja na nyaraka za Word (.docx), PowerPoint (.pptx), TXT, na HTML kuwa PDF moja au PDF tofauti. Panga ukurasa wa kwanza, pambizo, mzunguko, na uone hakikisho papo hapo.",
          cta: "Fungua Geuza PDF",
          tool: "pdf",
        },
        {
          num: "02",
          title: "02. Badili muundo wa picha",
          body: "Badilisha makundi ya picha kati ya JPG, JPEG, PNG, na WEBP kwa wakati mmoja. Dhibiti ubora wa picha, jaza rangi ya nyuma kwa picha zenye uwazi, kisha pakua zote pamoja ndani ya faili moja la ZIP.",
          cta: "Fungua Badili Picha",
          tool: "picha",
        },
        {
          num: "03",
          title: "03. Banana picha na PDF",
          body: "Punguza ukubwa wa faili kabla ya kutuma kwa barua pepe au WhatsApp. Chagua kiwango cha ubora, weka kikomo cha vipimo vya picha, au boresha PDF kwa ubora usiobadilika, na uone nafasi uliyookoa.",
          cta: "Fungua Banana Faili",
          tool: "banana",
        },
      ],
      faqHeading: "Maswali yanayoulizwa mara kwa mara",
      faqSub: "Maelezo mafupi kuhusu faragha, mpangilio wa faili, na upakuaji wa kiotomatiki.",
      faqItems: [
        {
          question: "Je, faili zangu zinatumwa kwenye seva yoyote?",
          answer:
            "Hapana. Ubadilishaji na ubanaji wote unafanyika ndani ya kivinjari chako pekee. Faili zako haziondoki kwenye kifaa chako, hivyo unapata faragha kamili na kasi kubwa.",
        },
        {
          question: "Ninawezaje kuchagua picha au faili itakayoanza ya kwanza kwenye PDF?",
          answer:
            "Tumia mpini wa kuvuta na kudondosha (drag-and-drop), vitufe vya Juu/Chini, kitufe cha Weka #1, au andika namba ya mpangilio (1, 2, 3...) moja kwa moja kwenye kila safu.",
        },
        {
          question: "Je, ubadilishaji wa PowerPoint (.pptx) kwenda PDF unafanya kazi vipi?",
          answer:
            "HatiSafi husoma maandishi na picha zilizomo ndani ya slaidi za .pptx moja kwa moja kwenye kivinjari na kuziunda kuwa kurasa za PDF. Chati changamano au SmartArt zinaweza kuonekana zimerahisishwa.",
        },
        {
          question: "Ni nini hutokea nikipakia faili nyingi kwa pamoja?",
          answer:
            "Kwa zana ya Geuza PDF unaweza kuziunganisha kuwa PDF moja au kutoa PDF tofauti. Kwa Badili Picha na Banana Faili, faili nyingi hupakuliwa kiotomatiki kama ZIP moja au moja baada ya nyingine.",
        },
        {
          question: "Je, ninaweza kurekebisha mpangilio wa ukurasa kwa faili moja pekee?",
          answer:
            "Ndiyo. Chagua faili kwenye orodha kisha badili kichupo kwenda 'Faili #N' ili kubadili mwelekeo, mpangilio, mzunguko, au pambizo za faili hilo pekee.",
        },
        {
          question: "Je, HatiSafi inafanya kazi kwenye simu na kompyuta bila malipo?",
          answer:
            "Ndiyo. Inafanya kazi kwenye vivinjari vyote vya kisasa vya simu na kompyuta, bila matangazo, bila usajili, na bila kikomo cha faili za msingi.",
        },
      ],
    },
    footer: {
      privacy: "Faili zako hazitoki kwenye kifaa chako.",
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
      kicker: "Processed locally in your browser · Private · Zero ads",
    },
    tools: {
      pdf: {
        shortLabel: "To PDF",
        title: "HatiSafi – Convert Images, Word, PPTX & TXT to PDF",
        description:
          "Convert JPG, PNG, WEBP images, Word (.docx), PPTX, TXT, and HTML files into crisp PDFs privately inside your browser with live layout preview.",
        heading: "Convert files to PDF",
        subtitle:
          "Merge images, Word documents, PowerPoint slides, and text into a single or separate PDFs without uploading anything to a server.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · DOCX · PPTX · TXT · HTML",
      },
      picha: {
        shortLabel: "Convert Images",
        title: "HatiSafi – Batch Image Format Converter (JPG, PNG, WEBP)",
        description:
          "Batch convert images between JPG, JPEG, PNG, and WEBP right in your browser with custom quality control and instant ZIP download.",
        heading: "Convert image formats",
        subtitle:
          "Transform batches of images between JPG, JPEG, PNG, and WEBP with fine quality control and instant ZIP export.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      banana: {
        shortLabel: "Compress",
        title: "HatiSafi – Image & PDF Compressor",
        description:
          "Shrink images and PDFs with crisp visual fidelity right in your browser. Compare original vs compressed size and savings instantly.",
        heading: "Compress images & PDFs",
        subtitle:
          "Reduce file sizes effortlessly with custom quality and max dimension controls, showing exact byte savings in real time.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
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
    dropzone: {
      aria: "Drop files or click to select",
      dragging: "Release your files here",
      compactPrompt: "Add more files by dragging or clicking",
      prompt: "Drag and drop files here, or click to browse",
      hint: "Select multiple files at once and arrange their exact order below.",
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
      outputPlaceholder: "hatisafi-document",
      imageOutputFormat: "Target image format",
      imageQuality: "Image quality",
      flattenColor: "Transparency fill (PNG → JPG)",
      imageHelp:
        "Single files download directly. Multiple files bundle into a single ZIP or download sequentially based on your preference.",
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
        `${accepted} added. ${rejected} unsupported file${rejected === 1 ? "" : "s"} skipped for this tool.`,
      allRejected: (hint) =>
        `Unsupported file type for this tool. Accepted formats: ${hint}.`,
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
      heading: "One quiet workspace for every file and image",
      lead:
        "HatiSafi runs directly inside your browser — no ads, no cloud uploads, and zero waiting. Built for clarity, speed, and complete privacy on desktop and mobile.",
      cards: [
        {
          num: "01",
          title: "01. Convert to PDF",
          body: "Combine JPG, PNG, and WEBP images alongside Word (.docx), PowerPoint (.pptx), TXT, and HTML into one merged PDF or individual exports with live page preview.",
          cta: "Open To PDF",
          tool: "pdf",
        },
        {
          num: "02",
          title: "02. Convert image formats",
          body: "Batch convert between JPG, JPEG, PNG, and WEBP effortlessly. Tune compression quality, choose transparency fill colors, and export as a clean ZIP.",
          cta: "Open Convert Images",
          tool: "picha",
        },
        {
          num: "03",
          title: "03. Compress images & PDFs",
          body: "Shrink heavy files before sharing. Set quality and max resolution limits or optimize PDFs losslessly while seeing exact size savings per file.",
          cta: "Open Compress",
          tool: "banana",
        },
      ],
      faqHeading: "Frequently asked questions",
      faqSub: "Quick answers on privacy, queue ordering, and automatic downloads.",
      faqItems: [
        {
          question: "Are my files ever uploaded to a server?",
          answer:
            "No. All conversion and compression run locally inside your browser. Your files never leave your device, guaranteeing complete privacy and instant speed.",
        },
        {
          question: "How do I choose which image or file comes first in the PDF?",
          answer:
            "Drag and drop any row, click the Up/Down buttons, tap 'Set #1', or type the exact order number (1, 2, 3...) directly beside the thumbnail.",
        },
        {
          question: "How does PowerPoint (.pptx) to PDF conversion work?",
          answer:
            "HatiSafi reads slide text and embedded images directly from the .pptx archive inside your browser and formats them into PDF pages. Complex charts or SmartArt may appear simplified.",
        },
        {
          question: "What happens when I add multiple files?",
          answer:
            "In To PDF, merge them into one PDF or export separate PDFs. In Convert Images and Compress, multiple files export automatically as a single ZIP or sequentially.",
        },
        {
          question: "Can I customize page alignment for just one file?",
          answer:
            "Yes. Select a file in the queue and switch the layout scope tab to 'File #N' to override alignment, orientation, margins, or rotation for that page alone.",
        },
        {
          question: "Does HatiSafi work on mobile and desktop for free?",
          answer:
            "Yes. It works smoothly across modern mobile and desktop browsers with no ads, no account sign-up, and no hidden banners.",
        },
      ],
    },
    footer: {
      privacy: "Your files never leave your device.",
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
      kicker: "Traitement local dans le navigateur · Privé · Sans publicité",
    },
    tools: {
      pdf: {
        shortLabel: "En PDF",
        title: "HatiSafi – Convertir Images, Word, PPTX et TXT en PDF",
        description:
          "Convertissez JPG, PNG, WEBP, Word (.docx), PPTX, TXT et HTML en PDF nets directement dans votre navigateur, en toute confidentialité.",
        heading: "Convertir vos fichiers en PDF",
        subtitle:
          "Fusionnez images, documents Word, diapositives PowerPoint et texte en un ou plusieurs PDF sans rien envoyer vers un serveur.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · DOCX · PPTX · TXT · HTML",
      },
      picha: {
        shortLabel: "Images",
        title: "HatiSafi – Convertisseur d'images (JPG, PNG, WEBP)",
        description:
          "Convertissez vos images par lots entre JPG, JPEG, PNG et WEBP dans votre navigateur avec export ZIP instantané.",
        heading: "Convertir des formats d'image",
        subtitle:
          "Transformez des lots d'images entre JPG, JPEG, PNG et WEBP avec réglage de la qualité et téléchargement ZIP immédiat.",
        acceptedHint: "JPG · JPEG · PNG · WEBP",
      },
      banana: {
        shortLabel: "Compresser",
        title: "HatiSafi – Compresseur d'images et PDF",
        description:
          "Réduisez la taille de vos images et PDF sans perte visuelle. Comparez la taille d'origine et la nouvelle taille en temps réel.",
        heading: "Compresser images et PDF",
        subtitle:
          "Allégez vos fichiers avec contrôle de la qualité et des dimensions maximales, tout en affichant l'espace économisé.",
        acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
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
    dropzone: {
      aria: "Déposez des fichiers ou cliquez pour sélectionner",
      dragging: "Relâchez vos fichiers ici",
      compactPrompt: "Ajoutez d'autres fichiers par glisser-déposer ou clic",
      prompt: "Glissez-déposez vos fichiers ici, ou cliquez pour choisir",
      hint: "Ajoutez plusieurs fichiers d'un coup et ajustez leur ordre ensuite.",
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
      outputPlaceholder: "document-hatisafi",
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
        `Type de fichier non pris en charge ici. Formats acceptés : ${hint}.`,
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
      heading: "Un espace épuré pour tous vos fichiers et images",
      lead:
        "HatiSafi fonctionne directement dans votre navigateur — sans publicité, sans transfert serveur et sans attente. Conçu pour la rapidité, la clarté et une confidentialité totale.",
      cards: [
        {
          num: "01",
          title: "01. Convertir en PDF",
          body: "Rassemblez JPG, PNG, WEBP, Word (.docx), PowerPoint (.pptx), TXT et HTML en un PDF fusionné ou en exports individuels avec aperçu en direct.",
          cta: "Ouvrir En PDF",
          tool: "pdf",
        },
        {
          num: "02",
          title: "02. Changer le format d'image",
          body: "Convertissez par lots entre JPG, JPEG, PNG et WEBP. Réglez la qualité, gérez la transparence et exportez le tout dans un seul fichier ZIP.",
          cta: "Ouvrir Images",
          tool: "picha",
        },
        {
          num: "03",
          title: "03. Compresser images et PDF",
          body: "Réduisez le poids de vos documents avant partage. Ajustez la résolution ou optimisez vos PDF sans perte tout en visualisant l'économie réelle.",
          cta: "Ouvrir Compresser",
          tool: "banana",
        },
      ],
      faqHeading: "Questions fréquentes",
      faqSub: "Réponses rapides sur la confidentialité, l'ordre des fichiers et le téléchargement automatique.",
      faqItems: [
        {
          question: "Mes fichiers sont-ils envoyés sur un serveur ?",
          answer:
            "Non. Toutes les conversions et compressions s'effectuent localement dans votre navigateur. Vos fichiers ne quittent jamais votre appareil.",
        },
        {
          question: "Comment choisir le premier fichier ou la première image du PDF ?",
          answer:
            "Glissez-déposez une ligne, utilisez les flèches Monter/Descendre, cliquez sur « #1 », ou saisissez directement le numéro d'ordre (1, 2, 3...).",
        },
        {
          question: "Comment fonctionne la conversion PowerPoint (.pptx) vers PDF ?",
          answer:
            "HatiSafi lit le texte et les images de chaque diapositive localement pour créer des pages PDF. Les graphiques complexes ou animations peuvent être simplifiés.",
        },
        {
          question: "Que se passe-t-il avec plusieurs fichiers ?",
          answer:
            "En mode PDF, fusionnez-les en un seul document ou exportez-les séparément. Pour les images et la compression, ils sont téléchargés en ZIP ou un par un.",
        },
        {
          question: "Puis-je ajuster la mise en page pour un seul fichier ?",
          answer:
            "Oui. Sélectionnez un fichier puis passez sur l'onglet « Fichier #N » pour modifier l'alignement, l'orientation, les marges ou la rotation uniquement pour celui-ci.",
        },
        {
          question: "HatiSafi fonctionne-t-il gratuitement sur mobile et ordinateur ?",
          answer:
            "Oui, sur tous les navigateurs modernes, sans publicité ni inscription requise.",
        },
      ],
    },
    footer: {
      privacy: "Vos fichiers ne quittent jamais votre appareil.",
    },
  },
};
