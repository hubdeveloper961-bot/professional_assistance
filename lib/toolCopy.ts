import type { Locale } from "./i18n";
import type { ToolId } from "./types";

export interface ExtraToolCopy {
  modeSimple: string;
  modePro: string;
  resetFresh: string;
  resetDone: string;
  brand: {
    openAria: string;
    modalTitle: string;
    modalSubtitle: string;
    uploadLabel: string;
    uploadHint: string;
    pathLabel: string;
    pathPlaceholder: string;
    applyPath: string;
    watermarkToggle: string;
    watermarkHint: string;
    opacity: string;
    previewLabel: string;
    resetDefault: string;
    close: string;
    saved: string;
    tooLarge: string;
  };
  simpleGuide: Record<ToolId, string>;
  mergeSplit: {
    modeLabel: string;
    merge: string;
    split: string;
    rangeLabel: string;
    rangePlaceholder: string;
    rangeHint: (total: number | null) => string;
    ctaMerge: string;
    ctaSplit: string;
    needTwo: string;
    mergeDone: (size: string) => string;
    splitDone: (extracted: number, total: number) => string;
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
    textLabel: string;
    textPlaceholder: string;
    logoMissing: string;
    useBrandLogo: string;
    uploadLogo: string;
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
    logoBrand: string;
    logoMonogram: string;
    logoCustom: string;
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
    brand: {
      openAria: "Mipangilio ya logo ya chapa",
      modalTitle: "Logo ya Chapa",
      modalSubtitle: "Weka logo yako ionekane kwenye kichwa cha ukurasa, favicon, na alama ya faili.",
      uploadLabel: "Pakia logo yako",
      uploadHint: "PNG · SVG · WEBP (upeo 1.5 MB)",
      pathLabel: "Au tumia njia ya faili (local path)",
      pathPlaceholder: "/nagafile-logo.png",
      applyPath: "Tumia",
      watermarkToggle: "Weka alama hafifu ya logo kwenye faili zinazohamishwa",
      watermarkHint: "Inatumika kwenye PDF na picha wakati wa kuhamisha.",
      opacity: "Uwazi wa alama",
      previewLabel: "Hakikisho",
      resetDefault: "Rudisha chaguo-msingi",
      close: "Funga",
      saved: "Logo ya chapa imehifadhiwa.",
      tooLarge: "Faili la logo ni kubwa mno (upeo 1.5 MB).",
    },
    simpleGuide: {
      pdf: "Hatua 1: Weka picha au nyaraka zako hapa, kisha bonyeza Geuza na pakua PDF.",
      picha: "Hatua 1: Weka picha zako hapa, chagua muundo (JPG/PNG/WEBP), kisha pakua.",
      banana: "Hatua 1: Weka picha au PDF, chagua lengo (Barua Pepe, Wavuti, Kuchapa), kisha banana.",
      "merge-split": "Hatua 1: Weka PDF zako ili kuziunganisha kuwa moja, au kata kurasa maalum.",
      "pdf-images": "Hatua 1: Weka faili la PDF na kila ukurasa utageuzwa kuwa picha.",
      crop: "Hatua 1: Weka picha, chagua ukubwa (Pasipoti, Social, Web), kisha pakua.",
      watermark: "Hatua 1: Weka PDF au picha, andika alama au tumia logo yako, kisha pakua.",
      qr: "Hatua 1: Chagua aina ya QR (Link, WhatsApp, Wi-Fi), jaza taarifa, kisha pakua PNG au SVG.",
    },
    mergeSplit: {
      modeLabel: "Chagua kitendo",
      merge: "Unganisha PDF",
      split: "Kata kurasa",
      rangeLabel: "Kurasa za kutoa",
      rangePlaceholder: "Mfano: 1-3, 5, 7-9",
      rangeHint: (total) =>
        total ? `Jumla ya kurasa zilizopatikana: ${total}. Acha wazi kwa kurasa zote.` : "Mfano: 1-3, 5.",
      ctaMerge: "Unganisha na pakua PDF",
      ctaSplit: "Kata na pakua PDF",
      needTwo: "Weka angalau faili 2 za PDF ili kuunganisha.",
      mergeDone: (size) => `PDF zimeunganishwa (${size}).`,
      splitDone: (extracted, total) => `Kurasa ${extracted} kati ya ${total} zimetolewa.`,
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
      presetLabel: "Ukubwa tayari",
      passport: "Pasipoti / ID",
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
      formatLabel: "Muundo wa mwisho",
      previewLabel: "Hakikisho la kukata",
      emptyHint: "Pakia picha kuona hakikisho la kukata.",
      cta: "Kata na pakua picha",
      done: (count) => `Picha ${count} zimekatwa na kupakuliwa.`,
    },
    watermark: {
      kindLabel: "Aina ya alama",
      kindText: "Maandishi",
      kindLogo: "Logo",
      textLabel: "Maandishi ya alama",
      textPlaceholder: "Mfano: SIRI au © Kampuni Yangu",
      logoMissing: "Bado hujapakia logo ya chapa.",
      useBrandLogo: "Weka logo ya chapa",
      uploadLogo: "Pakia logo nyingine",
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
      includeLogo: "Weka logo katikati",
      logoAutoNote: "Kiwango cha usalama kimewekwa H ili QR isomwe vizuri.",
      logoBrand: "Logo yangu",
      logoMonogram: "Alama ya N",
      logoCustom: "Pakia",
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
    brand: {
      openAria: "Brand logo settings",
      modalTitle: "Brand Logo",
      modalSubtitle: "Upload your logo to update the header, favicon, and optional export watermark.",
      uploadLabel: "Upload your logo",
      uploadHint: "PNG · SVG · WEBP (max 1.5 MB)",
      pathLabel: "Or use a local asset path",
      pathPlaceholder: "/nagafile-logo.png",
      applyPath: "Apply",
      watermarkToggle: "Add subtle logo watermark on exported PDFs & images",
      watermarkHint: "Applied gently in the corner during export.",
      opacity: "Watermark opacity",
      previewLabel: "Preview",
      resetDefault: "Reset to default",
      close: "Done",
      saved: "Brand logo updated.",
      tooLarge: "Logo file is too large (max 1.5 MB).",
    },
    simpleGuide: {
      pdf: "Drop your images or documents below, then click Convert & download PDF.",
      picha: "Drop your images below, choose JPG, PNG, or WEBP, then download.",
      banana: "Drop images or PDFs, pick a preset (Email, Web, or Print), then compress.",
      "merge-split": "Drop PDFs to merge them together or extract specific page ranges.",
      "pdf-images": "Drop a PDF file and export every page as crisp JPG or PNG images.",
      crop: "Drop an image, pick a size preset (Passport, Social, Web), then download.",
      watermark: "Drop a PDF or image, add text or your brand logo stamp, then download.",
      qr: "Pick a QR type (URL, WhatsApp, Wi-Fi, Contact), fill in details, and download PNG or SVG.",
    },
    mergeSplit: {
      modeLabel: "Action",
      merge: "Merge PDFs",
      split: "Split pages",
      rangeLabel: "Pages to extract",
      rangePlaceholder: "e.g. 1-3, 5, 7-9",
      rangeHint: (total) =>
        total ? `Detected ${total} pages. Leave blank to keep all pages.` : "Example: 1-3, 5.",
      ctaMerge: "Merge & download PDF",
      ctaSplit: "Extract & download PDF",
      needTwo: "Add at least 2 PDF files to merge.",
      mergeDone: (size) => `Merged PDF ready (${size}).`,
      splitDone: (extracted, total) => `Extracted ${extracted} of ${total} pages.`,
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
      presetLabel: "Preset size",
      passport: "Passport / ID",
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
      formatLabel: "Output format",
      previewLabel: "Crop preview",
      emptyHint: "Add an image to preview your crop frame.",
      cta: "Crop & download",
      done: (count) => `Cropped ${count} image${count === 1 ? "" : "s"}.`,
    },
    watermark: {
      kindLabel: "Stamp type",
      kindText: "Text",
      kindLogo: "Logo",
      textLabel: "Stamp text",
      textPlaceholder: "e.g. CONFIDENTIAL or © My Brand",
      logoMissing: "No brand logo uploaded yet.",
      useBrandLogo: "Set brand logo",
      uploadLogo: "Upload image",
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
      done: (count) => `Applied watermark to ${count} file${count === 1 ? "" : "s"}.`,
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
      includeLogo: "Center logo",
      logoAutoNote: "Auto-set to H error correction for reliable scanning.",
      logoBrand: "My logo",
      logoMonogram: "N mark",
      logoCustom: "Upload",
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
    brand: {
      openAria: "Paramètres du logo de marque",
      modalTitle: "Logo de Marque",
      modalSubtitle: "Importez votre logo pour l'en-tête, le favicon et le filigrane d'export.",
      uploadLabel: "Importer un logo",
      uploadHint: "PNG · SVG · WEBP (max 1,5 Mo)",
      pathLabel: "Ou chemin local",
      pathPlaceholder: "/nagafile-logo.png",
      applyPath: "Appliquer",
      watermarkToggle: "Ajouter un filigrane logo discret sur les PDF et images exportés",
      watermarkHint: "Appliqué discrètement dans un coin lors de l'export.",
      opacity: "Opacité du filigrane",
      previewLabel: "Aperçu",
      resetDefault: "Rétablir par défaut",
      close: "Fermer",
      saved: "Logo de marque mis à jour.",
      tooLarge: "Fichier logo trop volumineux (max 1,5 Mo).",
    },
    simpleGuide: {
      pdf: "Déposez vos images ou documents, puis cliquez sur Convertir et télécharger PDF.",
      picha: "Déposez vos images, choisissez JPG, PNG ou WEBP, puis téléchargez.",
      banana: "Déposez vos images ou PDF, choisissez un profil, puis compressez.",
      "merge-split": "Déposez des PDF pour les fusionner ou extraire des pages précises.",
      "pdf-images": "Déposez un PDF pour exporter chaque page en JPG ou PNG.",
      crop: "Déposez une image, choisissez un format (Passeport, Social, Web), puis téléchargez.",
      watermark: "Déposez un PDF ou une image, ajoutez un texte ou logo, puis téléchargez.",
      qr: "Choisissez un type de QR, saisissez vos infos et téléchargez en PNG ou SVG.",
    },
    mergeSplit: {
      modeLabel: "Action",
      merge: "Fusionner PDF",
      split: "Extraire pages",
      rangeLabel: "Pages à extraire",
      rangePlaceholder: "ex. 1-3, 5, 7-9",
      rangeHint: (total) =>
        total ? `${total} pages détectées. Laissez vide pour tout garder.` : "Exemple : 1-3, 5.",
      ctaMerge: "Fusionner et télécharger",
      ctaSplit: "Extraire et télécharger",
      needTwo: "Ajoutez au moins 2 fichiers PDF à fusionner.",
      mergeDone: (size) => `PDF fusionné prêt (${size}).`,
      splitDone: (extracted, total) => `${extracted} page(s) sur ${total} extraite(s).`,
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
      passport: "Passeport / ID",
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
      formatLabel: "Format final",
      previewLabel: "Aperçu du recadrage",
      emptyHint: "Ajoutez une image pour prévisualiser le recadrage.",
      cta: "Recadrer et télécharger",
      done: (count) => `${count} image(s) recadrée(s).`,
    },
    watermark: {
      kindLabel: "Type de tampon",
      kindText: "Texte",
      kindLogo: "Logo",
      textLabel: "Texte du filigrane",
      textPlaceholder: "ex. CONFIDENTIEL ou © Ma Marque",
      logoMissing: "Aucun logo de marque défini.",
      useBrandLogo: "Choisir mon logo",
      uploadLogo: "Importer",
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
      done: (count) => `Filigrane appliqué sur ${count} fichier(s).`,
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
      includeLogo: "Logo central",
      logoAutoNote: "Correction réglée sur H automatiquement pour une lecture fiable.",
      logoBrand: "Mon logo",
      logoMonogram: "Marque N",
      logoCustom: "Importer",
      downloadPng: "Télécharger PNG (1024px)",
      downloadSvg: "Télécharger SVG",
      emptyPreview: "Saisissez vos infos pour générer le QR code.",
      downloadedPng: "Code QR (PNG) téléchargé.",
      downloadedSvg: "Code QR (SVG) téléchargé.",
    },
  },
};
