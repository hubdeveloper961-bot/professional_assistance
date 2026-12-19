import type { Locale } from "./i18n";
import type { ToolId } from "./types";

export interface ExtraToolCopy {
  modeSimple: string;
  modePro: string;
  resetFresh: string;
  resetDone: string;
  stampToggle: string;
  exifNote: string;
  batchRenameLabel: string;
  batchRenamePlaceholder: string;
  batchRenameHint: string;
  simpleGuide: Record<ToolId, string>;
  mergeSplit: {
    modeLabel: string;
    merge: string;
    split: string;
    rotate: string;
    reorder: string;
    numbers: string;
    rangeLabel: string;
    rangePlaceholder: string;
    rangeHint: (total: number | null) => string;
    rotateDegLabel: string;
    reorderHint: string;
    keepCount: (kept: number, total: number) => string;
    pageLabel: (n: number) => string;
    numberPosLabel: string;
    posBottomCenter: string;
    posBottomRight: string;
    posTopRight: string;
    startNumLabel: string;
    ctaMerge: string;
    ctaSplit: string;
    ctaRotate: string;
    ctaReorder: string;
    ctaNumbers: string;
    needTwo: string;
    mergeDone: (size: string) => string;
    splitDone: (extracted: number, total: number) => string;
    rotateDone: (count: number) => string;
    reorderDone: (count: number) => string;
    numbersDone: (count: number) => string;
  };
  pdfImages: {
    formatLabel: string;
    scaleLabel: string;
    scaleStandard: string;
    scaleSharp: string;
    scaleUltra: string;
    cta: string;
    done: (count: number) => string;
  };
  crop: {
    presetLabel: string;
    passport: string;
    usPassport: string;
    square50: string;
    square: string;
    story: string;
    landscape: string;
    webOg: string;
    custom: string;
    widthLabel: string;
    heightLabel: string;
    zoom: string;
    panX: string;
    panY: string;
    sheetLabel: string;
    sheetNone: string;
    cutMarks: string;
    showGuide: string;
    formatLabel: string;
    previewLabel: string;
    emptyHint: string;
    cta: string;
    done: (count: number) => string;
  };
  watermark: {
    kindLabel: string;
    kindText: string;
    kindLogo: string;
    lockedMarkNote: string;
    textLabel: string;
    textPlaceholder: string;
    positionLabel: string;
    posBottomRight: string;
    posBottomLeft: string;
    posTopRight: string;
    posTopLeft: string;
    posCenter: string;
    posTiled: string;
    opacityLabel: string;
    sizeLabel: string;
    colorLabel: string;
    cta: string;
    done: (count: number) => string;
  };
  qr: {
    modeLabel: string;
    url: string;
    whatsapp: string;
    wifi: string;
    vcard: string;
    text: string;
    urlLabel: string;
    urlPlaceholder: string;
    waPhone: string;
    waPhonePlaceholder: string;
    waMessage: string;
    waMessagePlaceholder: string;
    wifiSsid: string;
    wifiPassword: string;
    wifiSecurity: string;
    wifiOpen: string;
    vcardName: string;
    vcardPhone: string;
    vcardEmail: string;
    vcardOrg: string;
    textLabel: string;
    textPlaceholder: string;
    fgColor: string;
    bgColor: string;
    errorLevel: string;
    includeLogo: string;
    logoAutoNote: string;
    downloadPng: string;
    downloadSvg: string;
    emptyPreview: string;
    downloadedPng: string;
    downloadedSvg: string;
  };
}

export const EXTRA_COPY: Record<Locale, ExtraToolCopy> = {
  sw: {
    modeSimple: "Rahisi",
    modePro: "Pro",
    resetFresh: "Anza upya",
    resetDone: "Eneo la kazi limesafishwa.",
    stampToggle: "Weka alama hafifu ya NagaFile",
    exifNote: "EXIF huondolewa kiotomatiki kulinda faragha yako.",
    batchRenameLabel: "Badili majina (hiari)",
    batchRenamePlaceholder: "Mfano: picha-{001}",
    batchRenameHint: "Tumia {name}, {n}, au {001}.",
    simpleGuide: {
      pdf: "Weka picha au nyaraka zako hapa, kisha bonyeza Geuza na pakua PDF.",
      picha: "Weka picha, chagua muundo (JPG/PNG/WEBP), kisha pakua. EXIF huondolewa kiotomatiki.",
      "image-suite": "Chagua moja kati ya zana 40 za picha (Miundo, KB maalum, Boresha, Rangi, EXIF & Pacha).",
      "id-photo-suite": "Zana 15 za picha za pasipoti/ID (bila AI) — vipimo halisi, brashi ya nyuma, A4/4R/5R/6R na ukaguzi wa DPI.",
      banana: "Weka picha au PDF, chagua lengo (Barua Pepe, Wavuti, Kuchapa), kisha banana.",
      "merge-split": "Unganisha PDF, kata kurasa, zungusha, panga upya/futa kurasa, au weka namba.",
      "pdf-suite": "Chagua moja kati ya zana 45 za PDF (Ofisi, Picha, Kurasa, Usalama, OCR, Saini & Fomu).",
      "office-suite": "Zana 29 za ofisi (bila AI) — Word/Excel/PPTX/MD/HTML, CSV/JSON/XML, diff, hesabu & templeti za biashara.",
      "pdf-images": "Weka faili la PDF na kila ukurasa utageuzwa kuwa picha.",
      ocr: "Pakia picha yenye maandishi, chagua lugha, kisha soma maandishi (OCR).",
      bg: "Pakia picha kuondoa mandhari ya nyuma, badili rangi/gradient/picha, kisha boresha kwa brashi.",
      enhance: "Pakia picha yenye giza ili kufufua mwanga, kuondoa chenga, au kuokoa maandishi hafifu.",
      crop: "Kata picha ya pasipoti (35×45mm, 2×2 in, 51×51mm) na uchapishe nakala 4–12 kwa 150/300 DPI.",
      "print-grid": "Pakia picha nyingi, chagua gridi (1×2 hadi 3×4 au maalum), kisha chapisha au hamisha PDF.",
      watermark: "Weka PDF au picha, andika alama au tumia alama rasmi ya NagaFile, kisha pakua.",
      media: "Geuza video au safisha sauti na uchague sauti bunifu zisizoiga watu halisi.",
      qr: "Chagua aina ya QR (Link, WhatsApp, Wi-Fi), jaza taarifa, kisha pakua PNG au SVG.",
      creative: "Tengeneza Meme, Stika za WhatsApp (512×512), Status 9:16, Poster, na Collage 2–4 papo hapo.",
    },
    mergeSplit: {
      modeLabel: "Chagua kitendo",
      merge: "Unganisha",
      split: "Kata",
      rotate: "Zungusha",
      reorder: "Panga/Futa",
      numbers: "Namba",
      rangeLabel: "Kurasa",
      rangePlaceholder: "Mfano: 1-3, 5, 7-9",
      rangeHint: (total) =>
        total ? `Jumla ya kurasa: ${total}. Acha wazi kwa kurasa zote.` : "Mfano: 1-3, 5.",
      rotateDegLabel: "Pembe ya kuzungusha",
      reorderHint: "Panga upya au futa kurasa kabla ya kuhamisha PDF.",
      keepCount: (kept, total) => `${kept} kati ya ${total} zimebaki`,
      pageLabel: (n) => `Ukurasa ${n}`,
      numberPosLabel: "Nafasi ya namba",
      posBottomCenter: "Chini kati",
      posBottomRight: "Chini kulia",
      posTopRight: "Juu kulia",
      startNumLabel: "Anza kutoka namba",
      ctaMerge: "Unganisha na pakua PDF",
      ctaSplit: "Kata na pakua PDF",
      ctaRotate: "Zungusha na pakua PDF",
      ctaReorder: "Hifadhi mpangilio wa PDF",
      ctaNumbers: "Weka namba na pakua",
      needTwo: "Weka angalau faili 2 za PDF ili kuunganisha.",
      mergeDone: (size) => `PDF zimeunganishwa (${size}).`,
      splitDone: (extracted, total) => `Kurasa ${extracted} kati ya ${total} zimetolewa.`,
      rotateDone: (count) => `Kurasa ${count} zimezungushwa.`,
      reorderDone: (count) => `PDF mpya ina kurasa ${count}.`,
      numbersDone: (count) => `Namba zimewekwa kwenye kurasa ${count}.`,
    },
    pdfImages: {
      formatLabel: "Muundo wa picha",
      scaleLabel: "Ukali wa picha",
      scaleStandard: "Kawaida (1.2×)",
      scaleSharp: "Kali (1.6×)",
      scaleUltra: "Juu (2×)",
      cta: "Geuza kurasa kuwa picha",
      done: (count) => `Kurasa ${count} zimegeuzwa kuwa picha.`,
    },
    crop: {
      presetLabel: "Vipimo tayari",
      passport: "Pasipoti 35×45mm",
      usPassport: "2×2 in (US)",
      square50: "50×50mm",
      square: "Mraba 1:1",
      story: "Story 9:16",
      landscape: "16:9",
      webOg: "Web 1200×630",
      custom: "Huru",
      widthLabel: "Upana (px)",
      heightLabel: "Urefu (px)",
      zoom: "Kuza (Zoom)",
      panX: "Mlalo",
      panY: "Wima",
      sheetLabel: "Karatasi ya kuchapisha",
      sheetNone: "Picha moja",
      cutMarks: "Weka alama za kukata",
      showGuide: "Onyesha mwongozo wa uso",
      formatLabel: "Muundo wa mwisho",
      previewLabel: "Hakikisho",
      emptyHint: "Pakia picha kuona hakikisho la pasipoti/kukata.",
      cta: "Kata na pakua",
      done: (count) => `Faili ${count} zimetayarishwa na kupakuliwa.`,
    },
    watermark: {
      kindLabel: "Aina ya alama",
      kindText: "Maandishi",
      kindLogo: "Alama NagaFile",
      lockedMarkNote: "Inatumia alama rasmi isiyobadilika ya NagaFile.",
      textLabel: "Maandishi ya alama",
      textPlaceholder: "Mfano: SIRI au © NagaFile",
      positionLabel: "Nafasi",
      posBottomRight: "Chini kulia",
      posBottomLeft: "Chini kushoto",
      posTopRight: "Juu kulia",
      posTopLeft: "Juu kushoto",
      posCenter: "Katikati",
      posTiled: "Jaza ukurasa",
      opacityLabel: "Uwazi",
      sizeLabel: "Ukubwa",
      colorLabel: "Rangi",
      cta: "Weka alama na pakua",
      done: (count) => `Alama imewekwa kwenye faili ${count}.`,
    },
    qr: {
      modeLabel: "Aina ya QR Code",
      url: "Link / URL",
      whatsapp: "WhatsApp",
      wifi: "Wi-Fi",
      vcard: "Mawasiliano",
      text: "Maandishi",
      urlLabel: "Anwani ya tovuti (URL)",
      urlPlaceholder: "https://nagafile.app",
      waPhone: "Namba ya WhatsApp (na msimbo wa nchi)",
      waPhonePlaceholder: "255712345678",
      waMessage: "Ujumbe wa awali (hiari)",
      waMessagePlaceholder: "Habari, ningependa kupata maelezo zaidi.",
      wifiSsid: "Jina la mtandao (SSID)",
      wifiPassword: "Nenosiri la Wi-Fi",
      wifiSecurity: "Usalama",
      wifiOpen: "Bila nenosiri",
      vcardName: "Jina kamili",
      vcardPhone: "Namba ya simu",
      vcardEmail: "Barua pepe",
      vcardOrg: "Kampuni / Taasisi",
      textLabel: "Maandishi",
      textPlaceholder: "Andika ujumbe wowote…",
      fgColor: "Rangi ya QR",
      bgColor: "Rangi ya nyuma",
      errorLevel: "Urekebishaji makosa",
      includeLogo: "Weka alama ya NagaFile katikati",
      logoAutoNote: "Kiwango cha usalama kimewekwa H ili QR isomwe vizuri.",
      downloadPng: "Pakua PNG (1024px)",
      downloadSvg: "Pakua SVG",
      emptyPreview: "Jaza taarifa kutengeneza QR Code yako.",
      downloadedPng: "QR Code (PNG) imepakuliwa.",
      downloadedSvg: "QR Code (SVG) imepakuliwa.",
    },
  },
  en: {
    modeSimple: "Simple",
    modePro: "Pro",
    resetFresh: "Start fresh",
    resetDone: "Workspace cleared.",
    stampToggle: "Add subtle NagaFile export stamp",
    exifNote: "EXIF metadata is automatically stripped for privacy.",
    batchRenameLabel: "Batch rename pattern (optional)",
    batchRenamePlaceholder: "e.g. photo-{001}",
    batchRenameHint: "Use {name}, {n}, or {001}.",
    simpleGuide: {
      pdf: "Drop your images or documents below, then click Convert & download PDF.",
      picha: "Drop images, pick JPG/PNG/WEBP, and download. EXIF metadata is stripped automatically.",
      "image-suite": "Pick any of the 40 image tools — formats, target KB, polish, color grading, EXIF audit, and compare.",
      "id-photo-suite": "15 deterministic ID photo tools (no AI) — passport/visa sizes, manual brush BG swap, A4/4R/5R/6R print & DPI check.",
      banana: "Drop images or PDFs, pick a preset (Email, Web, or Print), then compress.",
      "merge-split": "Merge PDFs, split page ranges, rotate, reorder/delete pages, or add page numbers.",
      "pdf-suite": "Pick any of the 45 PDF tools — Office docs, formats, page layout, security, OCR, signing, forms, and diff.",
      "office-suite": "29 client-side office tools (no AI) — Word/Excel/PPTX/MD/HTML, CSV/JSON/XML, diff, counters & business templates.",
      "pdf-images": "Drop a PDF file and export every page as crisp JPG or PNG images.",
      ocr: "Upload an image with text, pick its language, and extract copyable text (OCR).",
      bg: "Upload an image to auto-cut the background, replace it, and refine edges with a brush.",
      enhance: "Upload a dark photo to lift shadows, denoise, sharpen, or rescue faint document text.",
      crop: "Crop to passport presets (35×45mm, 2×2 in, 51×51mm) and print 4–12 copies at 150/300 DPI.",
      "print-grid": "Add multiple photos, choose a grid across pages, add captions, and print or save PDF.",
      watermark: "Drop a PDF or image, stamp text or the official NagaFile mark, then download.",
      media: "Edit video, reduce noise, and apply safe stylized voice effects (no impersonation).",
      qr: "Pick a QR type (URL, WhatsApp, Wi-Fi, Contact), fill in details, and download PNG or SVG.",
      creative: "Create memes, 512×512 WhatsApp stickers, 9:16 status frames, quote posters, and 2–4 collages.",
    },
    mergeSplit: {
      modeLabel: "Action",
      merge: "Merge",
      split: "Split",
      rotate: "Rotate",
      reorder: "Reorder",
      numbers: "Numbers",
      rangeLabel: "Pages",
      rangePlaceholder: "e.g. 1-3, 5, 7-9",
      rangeHint: (total) =>
        total ? `Detected ${total} pages. Leave blank for all pages.` : "Example: 1-3, 5.",
      rotateDegLabel: "Rotation angle",
      reorderHint: "Move pages up/down or remove unwanted ones before exporting.",
      keepCount: (kept, total) => `${kept} of ${total} kept`,
      pageLabel: (n) => `Page ${n}`,
      numberPosLabel: "Number position",
      posBottomCenter: "Bottom center",
      posBottomRight: "Bottom right",
      posTopRight: "Top right",
      startNumLabel: "Start numbering at",
      ctaMerge: "Merge & download PDF",
      ctaSplit: "Extract & download PDF",
      ctaRotate: "Rotate & download PDF",
      ctaReorder: "Save page order PDF",
      ctaNumbers: "Add page numbers",
      needTwo: "Add at least 2 PDF files to merge.",
      mergeDone: (size) => `Merged PDF ready (${size}).`,
      splitDone: (extracted, total) => `Extracted ${extracted} of ${total} pages.`,
      rotateDone: (count) => `Rotated ${count} page(s).`,
      reorderDone: (count) => `Saved PDF with ${count} page(s).`,
      numbersDone: (count) => `Numbered ${count} page(s).`,
    },
    pdfImages: {
      formatLabel: "Output format",
      scaleLabel: "Resolution",
      scaleStandard: "Standard (1.2×)",
      scaleSharp: "Sharp (1.6×)",
      scaleUltra: "Ultra (2×)",
      cta: "Export pages as images",
      done: (count) => `Exported ${count} page images.`,
    },
    crop: {
      presetLabel: "Size preset",
      passport: "Passport 35×45mm",
      usPassport: "2×2 in (US)",
      square50: "50×50mm",
      square: "Square 1:1",
      story: "Story 9:16",
      landscape: "16:9",
      webOg: "Web 1200×630",
      custom: "Custom",
      widthLabel: "Width (px)",
      heightLabel: "Height (px)",
      zoom: "Zoom",
      panX: "Horizontal",
      panY: "Vertical",
      sheetLabel: "Print sheet",
      sheetNone: "Single photo",
      cutMarks: "Include cut marks",
      showGuide: "Show head framing guide",
      formatLabel: "Output format",
      previewLabel: "Preview",
      emptyHint: "Add an image to preview your passport/crop frame.",
      cta: "Export & download",
      done: (count) => `Prepared ${count} file${count === 1 ? "" : "s"}.`,
    },
    watermark: {
      kindLabel: "Stamp type",
      kindText: "Text",
      kindLogo: "NagaFile Mark",
      lockedMarkNote: "Uses the locked official NagaFile static mark.",
      textLabel: "Stamp text",
      textPlaceholder: "e.g. CONFIDENTIAL or © NagaFile",
      positionLabel: "Position",
      posBottomRight: "Bottom right",
      posBottomLeft: "Bottom left",
      posTopRight: "Top right",
      posTopLeft: "Top left",
      posCenter: "Center",
      posTiled: "Tiled",
      opacityLabel: "Opacity",
      sizeLabel: "Size",
      colorLabel: "Color",
      cta: "Apply stamp & download",
      done: (count) => `Applied stamp to ${count} file${count === 1 ? "" : "s"}.`,
    },
    qr: {
      modeLabel: "QR type",
      url: "URL",
      whatsapp: "WhatsApp",
      wifi: "Wi-Fi",
      vcard: "Contact",
      text: "Text",
      urlLabel: "Website URL",
      urlPlaceholder: "https://nagafile.app",
      waPhone: "WhatsApp number (with country code)",
      waPhonePlaceholder: "15551234567",
      waMessage: "Prefilled message (optional)",
      waMessagePlaceholder: "Hello, I would like more details.",
      wifiSsid: "Network name (SSID)",
      wifiPassword: "Wi-Fi password",
      wifiSecurity: "Security",
      wifiOpen: "None (Open)",
      vcardName: "Full name",
      vcardPhone: "Phone number",
      vcardEmail: "Email address",
      vcardOrg: "Organization",
      textLabel: "Plain text",
      textPlaceholder: "Write any note or message…",
      fgColor: "Foreground",
      bgColor: "Background",
      errorLevel: "Error correction",
      includeLogo: "Include NagaFile center mark",
      logoAutoNote: "Auto-set to H error correction for reliable scanning.",
      downloadPng: "Download PNG (1024px)",
      downloadSvg: "Download SVG",
      emptyPreview: "Enter details to generate your QR code.",
      downloadedPng: "QR code (PNG) downloaded.",
      downloadedSvg: "QR code (SVG) downloaded.",
    },
  },
  fr: {
    modeSimple: "Simple",
    modePro: "Pro",
    resetFresh: "Réinitialiser",
    resetDone: "Espace de travail réinitialisé.",
    stampToggle: "Ajouter le tampon discret NagaFile",
    exifNote: "Les métadonnées EXIF sont supprimées automatiquement.",
    batchRenameLabel: "Renommage par lot (optionnel)",
    batchRenamePlaceholder: "ex. photo-{001}",
    batchRenameHint: "Utilisez {name}, {n} ou {001}.",
    simpleGuide: {
      pdf: "Déposez vos images ou documents, puis cliquez sur Convertir et télécharger PDF.",
      picha: "Déposez vos images, choisissez JPG/PNG/WEBP et téléchargez (EXIF retiré).",
      "image-suite": "Choisissez l'un des 40 outils photo : formats, Ko cible, retouche, couleur, EXIF et comparaison.",
      "id-photo-suite": "15 outils photo ID (sans IA) : passeport/visa, fond uni + pinceau manuel, planches A4/4R/5R/6R et contrôle DPI.",
      banana: "Déposez vos images ou PDF, choisissez un profil, puis compressez.",
      "merge-split": "Fusionnez, coupez, pivotez, réorganisez ou numérotez vos pages PDF.",
      "pdf-suite": "Choisissez l'un des 45 outils PDF : Office, formats, pages, sécurité, OCR, signature, formulaires et comparaison.",
      "office-suite": "29 outils bureautiques (sans IA) : Word/Excel/PPTX/MD/HTML, CSV/JSON/XML, diff, compteurs et modèles pro.",
      "pdf-images": "Déposez un PDF pour exporter chaque page en JPG ou PNG.",
      ocr: "Importez une image avec du texte, choisissez la langue et extrayez-le (OCR).",
      bg: "Importez une image pour supprimer ou remplacer le fond et retoucher au pinceau.",
      enhance: "Importez une photo sombre pour récupérer les ombres, réduire le bruit ou lire le texte.",
      crop: "Cadrez au format passeport (35×45mm, 2×2 in, 51×51mm) et imprimez 4 à 12 copies.",
      "print-grid": "Disposez plusieurs photos en grilles multi-pages et exportez en PDF ou impression.",
      watermark: "Déposez un PDF ou une image, ajoutez un texte ou la marque NagaFile.",
      media: "Montez vos vidéos, réduisez le bruit et appliquez des voix créatives (sans imitation).",
      qr: "Choisissez un type de QR, saisissez vos infos et téléchargez en PNG ou SVG.",
      creative: "Créez mèmes, stickers 512×512, statuts 9:16, posters citation et collages 2–4 photos.",
    },
    mergeSplit: {
      modeLabel: "Action",
      merge: "Fusionner",
      split: "Extraire",
      rotate: "Pivoter",
      reorder: "Trier",
      numbers: "Numéros",
      rangeLabel: "Pages",
      rangePlaceholder: "ex. 1-3, 5, 7-9",
      rangeHint: (total) =>
        total ? `${total} pages détectées. Laissez vide pour tout garder.` : "Exemple : 1-3, 5.",
      rotateDegLabel: "Angle de rotation",
      reorderHint: "Réorganisez ou supprimez des pages avant d'exporter.",
      keepCount: (kept, total) => `${kept} sur ${total} conservées`,
      pageLabel: (n) => `Page ${n}`,
      numberPosLabel: "Position",
      posBottomCenter: "Bas centre",
      posBottomRight: "Bas droite",
      posTopRight: "Haut droite",
      startNumLabel: "Commencer à",
      ctaMerge: "Fusionner et télécharger",
      ctaSplit: "Extraire et télécharger",
      ctaRotate: "Pivoter et télécharger",
      ctaReorder: "Enregistrer l'ordre PDF",
      ctaNumbers: "Numéroter les pages",
      needTwo: "Ajoutez au moins 2 fichiers PDF à fusionner.",
      mergeDone: (size) => `PDF fusionné prêt (${size}).`,
      splitDone: (extracted, total) => `${extracted} page(s) sur ${total} extraite(s).`,
      rotateDone: (count) => `${count} page(s) pivotée(s).`,
      reorderDone: (count) => `PDF enregistré (${count} pages).`,
      numbersDone: (count) => `${count} page(s) numérotée(s).`,
    },
    pdfImages: {
      formatLabel: "Format de sortie",
      scaleLabel: "Résolution",
      scaleStandard: "Standard (1,2×)",
      scaleSharp: "Nette (1,6×)",
      scaleUltra: "Ultra (2×)",
      cta: "Exporter les pages en images",
      done: (count) => `${count} pages exportées en images.`,
    },
    crop: {
      presetLabel: "Format prédéfini",
      passport: "Passeport 35×45mm",
      usPassport: "2×2 in (US)",
      square50: "50×50mm",
      square: "Carré 1:1",
      story: "Story 9:16",
      landscape: "16:9",
      webOg: "Web 1200×630",
      custom: "Libre",
      widthLabel: "Largeur (px)",
      heightLabel: "Hauteur (px)",
      zoom: "Zoom",
      panX: "Horizontal",
      panY: "Vertical",
      sheetLabel: "Planche d'impression",
      sheetNone: "Photo unique",
      cutMarks: "Traits de coupe",
      showGuide: "Guide de cadrage",
      formatLabel: "Format final",
      previewLabel: "Aperçu",
      emptyHint: "Ajoutez une image pour prévisualiser le cadrage.",
      cta: "Exporter et télécharger",
      done: (count) => `${count} fichier(s) préparé(s).`,
    },
    watermark: {
      kindLabel: "Type de tampon",
      kindText: "Texte",
      kindLogo: "Marque NagaFile",
      lockedMarkNote: "Utilise la marque statique officielle NagaFile.",
      textLabel: "Texte du filigrane",
      textPlaceholder: "ex. CONFIDENTIEL ou © NagaFile",
      positionLabel: "Position",
      posBottomRight: "Bas droite",
      posBottomLeft: "Bas gauche",
      posTopRight: "Haut droite",
      posTopLeft: "Haut gauche",
      posCenter: "Centre",
      posTiled: "Mosaïque",
      opacityLabel: "Opacité",
      sizeLabel: "Taille",
      colorLabel: "Couleur",
      cta: "Appliquer et télécharger",
      done: (count) => `Tampon appliqué sur ${count} fichier(s).`,
    },
    qr: {
      modeLabel: "Type de QR",
      url: "URL",
      whatsapp: "WhatsApp",
      wifi: "Wi-Fi",
      vcard: "Contact",
      text: "Texte",
      urlLabel: "Adresse URL",
      urlPlaceholder: "https://nagafile.app",
      waPhone: "Numéro WhatsApp (avec indicatif)",
      waPhonePlaceholder: "33612345678",
      waMessage: "Message prérempli (optionnel)",
      waMessagePlaceholder: "Bonjour, je souhaite plus d'informations.",
      wifiSsid: "Nom du réseau (SSID)",
      wifiPassword: "Mot de passe Wi-Fi",
      wifiSecurity: "Sécurité",
      wifiOpen: "Aucune (Ouvert)",
      vcardName: "Nom complet",
      vcardPhone: "Téléphone",
      vcardEmail: "E-mail",
      vcardOrg: "Organisation",
      textLabel: "Texte libre",
      textPlaceholder: "Écrivez votre texte…",
      fgColor: "Couleur QR",
      bgColor: "Arrière-plan",
      errorLevel: "Correction d'erreur",
      includeLogo: "Inclure la marque NagaFile",
      logoAutoNote: "Correction réglée sur H automatiquement pour une lecture fiable.",
      downloadPng: "Télécharger PNG (1024px)",
      downloadSvg: "Télécharger SVG",
      emptyPreview: "Saisissez vos infos pour générer le QR code.",
      downloadedPng: "Code QR (PNG) téléchargé.",
      downloadedSvg: "Code QR (SVG) téléchargé.",
    },
  },
};
