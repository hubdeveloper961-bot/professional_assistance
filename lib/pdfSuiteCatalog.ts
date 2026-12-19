import type { Locale } from "./i18n";

export type PdfSuiteGroupId =
  | "core-office"
  | "convert-formats"
  | "organize-layout"
  | "security-optimize"
  | "edit-intelligence";

export type PdfSuiteToolId =
  // 1. Core & Convert (Office/Docs) — 9
  | "merge-pdf"
  | "split-pdf"
  | "compress-pdf"
  | "pdf-to-word"
  | "word-to-pdf"
  | "pdf-to-excel"
  | "excel-to-pdf"
  | "pdf-to-pptx"
  | "pptx-to-pdf"
  // 2. Convert (Images & Formats) — 10
  | "pdf-to-jpg"
  | "pdf-to-png"
  | "jpg-to-pdf"
  | "png-to-pdf"
  | "heic-to-pdf"
  | "pdf-to-text"
  | "pdf-to-html"
  | "pdf-to-markdown"
  | "pdf-to-csv"
  | "pdf-to-epub"
  // 3. Organize & Page Layout — 8
  | "rotate-pdf"
  | "crop-pdf"
  | "delete-pdf-pages"
  | "extract-pdf-pages"
  | "reorder-pdf-pages"
  | "duplicate-pdf-pages"
  | "page-numbers-pdf"
  | "page-size-pdf"
  // 4. Security & Optimization — 7
  | "protect-pdf"
  | "unlock-pdf"
  | "repair-pdf"
  | "flatten-pdf"
  | "redact-pdf"
  | "metadata-pdf"
  | "pdfa-converter"
  // 5. Edit, Forms & Intelligence — 11
  | "watermark-pdf"
  | "header-footer-pdf"
  | "ocr-pdf"
  | "searchable-pdf"
  | "sign-pdf"
  | "fill-forms-pdf"
  | "annotate-pdf"
  | "highlight-pdf"
  | "compare-pdf"
  | "extract-images-pdf"
  | "extract-tables-pdf";

export interface PdfSuiteGroupDef {
  id: PdfSuiteGroupId;
  labels: Record<Locale, string>;
  shortLabels: Record<Locale, string>;
  descriptions: Record<Locale, string>;
}

export interface PdfSuiteToolDef {
  id: PdfSuiteToolId;
  group: PdfSuiteGroupId;
  accept: string;
  multiple?: boolean;
  requiresTwoFiles?: boolean;
  labels: Record<Locale, string>;
  summaries: Record<Locale, string>;
  scanTexts: Record<Locale, string>;
  fidelityNote?: Record<Locale, string>;
  keywords: string[];
}

export const PDF_SUITE_GROUPS: PdfSuiteGroupDef[] = [
  {
    id: "core-office",
    labels: {
      en: "Core & Office Docs",
      sw: "Msingi & Ofisi",
      fr: "Essentiel & Bureau",
    },
    shortLabels: {
      en: "Core & Office",
      sw: "Msingi & Ofisi",
      fr: "Essentiel",
    },
    descriptions: {
      en: "Merge, split, compress, and convert between PDF, Word, Excel, and PowerPoint.",
      sw: "Unganisha, kata, banana, na geuza kati ya PDF, Word, Excel, na PowerPoint.",
      fr: "Fusionnez, divisez, compressez et convertissez entre PDF, Word, Excel et PowerPoint.",
    },
  },
  {
    id: "convert-formats",
    labels: {
      en: "Convert (Images & Formats)",
      sw: "Geuza (Picha & Miundo)",
      fr: "Conversion (Images & Formats)",
    },
    shortLabels: {
      en: "Images & Formats",
      sw: "Picha & Miundo",
      fr: "Formats",
    },
    descriptions: {
      en: "Transform PDFs to JPG, PNG, Text, HTML, Markdown, CSV, EPUB, or turn images into PDF.",
      sw: "Geuza PDF kuwa JPG, PNG, Maandishi, HTML, Markdown, CSV, EPUB, au picha kuwa PDF.",
      fr: "Convertissez en JPG, PNG, Texte, HTML, Markdown, CSV, EPUB, ou images en PDF.",
    },
  },
  {
    id: "organize-layout",
    labels: {
      en: "Organize & Page Layout",
      sw: "Panga & Kurasa",
      fr: "Organisation & Pages",
    },
    shortLabels: {
      en: "Organize & Layout",
      sw: "Panga Kurasa",
      fr: "Organisation",
    },
    descriptions: {
      en: "Rotate, crop, delete, extract, reorder, duplicate, number, or resize PDF pages.",
      sw: "Zungusha, kata, futa, toa, panga upya, rudufu, weka namba, au badili ukubwa wa kurasa.",
      fr: "Pivotez, recadrez, supprimez, extrayez, réorganisez, dupliquez ou numérotez les pages.",
    },
  },
  {
    id: "security-optimize",
    labels: {
      en: "Security & Optimization",
      sw: "Usalama & Uboreshaji",
      fr: "Sécurité & Optimisation",
    },
    shortLabels: {
      en: "Security & Optimize",
      sw: "Usalama",
      fr: "Sécurité",
    },
    descriptions: {
      en: "Protect, unlock authorized files, repair, flatten, redact, edit metadata, or export PDF/A.",
      sw: "Linda, fungua faili zenye ruhusa, rekebisha, bapa, ficha taarifa nyeti, hariri metadata, au PDF/A.",
      fr: "Protégez, déverrouillez (autorisé), réparez, aplatissez, caviardez, métadonnées ou PDF/A.",
    },
  },
  {
    id: "edit-intelligence",
    labels: {
      en: "Edit, Forms & Intelligence",
      sw: "Hariri, Fomu & Akili",
      fr: "Édition, Formulaires & IA",
    },
    shortLabels: {
      en: "Edit & Intelligence",
      sw: "Hariri & Fomu",
      fr: "Édition & IA",
    },
  descriptions: {
      en: "Watermarks, headers/footers, OCR, searchable PDFs, signing, forms, annotations, diff, and extraction.",
      sw: "Alama, vichwa/miguu ya ukurasa, OCR, PDF inayotafutika, saini, fomu, maelezo, linganisha, na utoaji.",
      fr: "Filigranes, en-têtes/pieds, OCR, PDF indexable, signature, formulaires, comparaison et extraction.",
    },
  },
];

export const PDF_SUITE_TOOLS: PdfSuiteToolDef[] = [
  // ── 1. Core & Convert (Office/Docs) — 9 tools ──
  {
    id: "merge-pdf",
    group: "core-office",
    accept: ".pdf,application/pdf",
    multiple: true,
    labels: { en: "Merge PDF", sw: "Unganisha PDF", fr: "Fusionner PDF" },
    summaries: {
      en: "Combine multiple PDF files in your exact order into one clean document.",
      sw: "Unganisha faili nyingi za PDF kwa mpangilio wako kuwa hati moja.",
      fr: "Combinez plusieurs PDF dans l'ordre exact en un seul document.",
    },
    scanTexts: { en: "Merging PDF pages...", sw: "Inaunganisha kurasa za PDF...", fr: "Fusion des pages PDF..." },
    keywords: ["merge", "combine", "join", "unganisha", "fusionner"],
  },
  {
    id: "split-pdf",
    group: "core-office",
    accept: ".pdf,application/pdf",
    labels: { en: "Split PDF", sw: "Kata PDF", fr: "Diviser PDF" },
    summaries: {
      en: "Extract exact ranges (e.g. 1-3, 5) or burst every page into separate PDFs (ZIP).",
      sw: "Toa kurasa maalum (k.m. 1-3, 5) au gawa kila ukurasa kuwa PDF tofauti (ZIP).",
      fr: "Extrayez des plages précises ou séparez chaque page en PDF distincts (ZIP).",
    },
    scanTexts: { en: "Splitting PDF ranges...", sw: "Inakata kurasa za PDF...", fr: "Découpage des pages PDF..." },
    keywords: ["split", "divide", "burst", "range", "kata", "diviser"],
  },
  {
    id: "compress-pdf",
    group: "core-office",
    accept: ".pdf,application/pdf",
    multiple: true,
    labels: { en: "Compress PDF", sw: "Banana PDF", fr: "Compresser PDF" },
    summaries: {
      en: "Shrink PDF file size using Email, Web, or Print presets while keeping readable text.",
      sw: "Punguza ukubwa wa PDF kwa malengo ya Barua Pepe, Wavuti, au Kuchapisha.",
      fr: "Réduisez la taille du PDF avec des préréglages Email, Web ou Impression.",
    },
    scanTexts: { en: "Optimizing PDF size...", sw: "Inaboresha ukubwa wa PDF...", fr: "Compression du PDF..." },
    keywords: ["compress", "shrink", "optimize", "reduce", "banana", "punguza", "compresser"],
  },
  {
    id: "pdf-to-word",
    group: "core-office",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF to Word", sw: "PDF kwenda Word", fr: "PDF en Word" },
    summaries: {
      en: "Extract document text into a native editable .docx Word file right in your browser.",
      sw: "Toa maandishi ya PDF kuwa faili la Word (.docx) linaloweza kuhaririwa.",
      fr: "Extrayez le texte du PDF dans un document Word (.docx) modifiable.",
    },
    scanTexts: { en: "Building editable DOCX...", sw: "Inaunda hati ya Word...", fr: "Création du fichier DOCX..." },
    fidelityNote: {
      en: "Browser text extraction creates an editable .docx; complex multi-column magazine layouts may simplify.",
      sw: "Utoaji wa ndani huunda .docx inayoweza kuhaririwa; miundo changamano inaweza kurahisishwa.",
      fr: "L'extraction locale crée un .docx modifiable ; les mises en page complexes peuvent être simplifiées.",
    },
    keywords: ["pdf to word", "docx", "doc", "office", "editable"],
  },
  {
    id: "word-to-pdf",
    group: "core-office",
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    multiple: true,
    labels: { en: "Word to PDF", sw: "Word kwenda PDF", fr: "Word en PDF" },
    summaries: {
      en: "Convert .docx Word documents into clean, printable PDF pages locally.",
      sw: "Geuza nyaraka za Word (.docx) kuwa kurasa safi za PDF ndani ya kivinjari.",
      fr: "Convertissez vos documents Word (.docx) en pages PDF prêtes à imprimer.",
    },
    scanTexts: { en: "Converting Word to PDF...", sw: "Inageuza Word kuwa PDF...", fr: "Conversion Word en PDF..." },
    fidelityNote: {
      en: "Converts text, headings, and lists locally. Advanced Word macros or tracked changes are omitted.",
      sw: "Inageuza maandishi, vichwa, na orodha ndani ya kifaa.",
      fr: "Convertit textes, titres et listes en local.",
    },
    keywords: ["word to pdf", "docx", "doc", "office"],
  },
  {
    id: "pdf-to-excel",
    group: "core-office",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF to Excel", sw: "PDF kwenda Excel", fr: "PDF en Excel" },
    summaries: {
      en: "Detect table rows and columns from your PDF and export an Excel-ready .xls workbook.",
      sw: "Tambua safu na nguzo kwenye PDF na hamisha kuwa faili la Excel (.xls).",
      fr: "Détectez lignes et colonnes du PDF et exportez un classeur Excel (.xls).",
    },
    scanTexts: { en: "Extracting spreadsheet grid...", sw: "Inatoa jedwali la Excel...", fr: "Extraction du tableur..." },
    fidelityNote: {
      en: "Exports SpreadsheetML (.xls) compatible with Excel, LibreOffice, and Google Sheets.",
      sw: "Inahamisha SpreadsheetML (.xls) inayofunguka kwenye Excel na Google Sheets.",
      fr: "Exporte un fichier SpreadsheetML (.xls) compatible Excel et Google Sheets.",
    },
    keywords: ["pdf to excel", "xlsx", "xls", "spreadsheet", "table"],
  },
  {
    id: "excel-to-pdf",
    group: "core-office",
    accept: ".xlsx,.csv,.tsv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv",
    multiple: true,
    labels: { en: "Excel to PDF", sw: "Excel kwenda PDF", fr: "Excel en PDF" },
    summaries: {
      en: "Render .xlsx spreadsheets, .csv, or .tsv data into cleanly paginated PDF tables.",
      sw: "Geuza faili za .xlsx, .csv, au .tsv kuwa majedwali safi ya PDF.",
      fr: "Transformez des feuilles .xlsx, .csv ou .tsv en tableaux PDF paginés.",
    },
    scanTexts: { en: "Formatting spreadsheet PDF...", sw: "Inapanga jedwali kuwa PDF...", fr: "Mise en page PDF du tableur..." },
    keywords: ["excel to pdf", "xlsx", "csv", "spreadsheet", "table"],
  },
  {
    id: "pdf-to-pptx",
    group: "core-office",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF to PowerPoint", sw: "PDF kwenda PPTX", fr: "PDF en PowerPoint" },
    summaries: {
      en: "Turn each PDF page into a crisp full-bleed slide inside a native .pptx presentation.",
      sw: "Geuza kila ukurasa wa PDF kuwa slaidi safi ndani ya faili la PowerPoint (.pptx).",
      fr: "Transformez chaque page PDF en diapositive nette dans un fichier .pptx.",
    },
    scanTexts: { en: "Packaging PowerPoint slides...", sw: "Inaunda slaidi za PPTX...", fr: "Assemblage des diapositives..." },
    fidelityNote: {
      en: "Each page is embedded as a crisp slide image to preserve exact typography and layout.",
      sw: "Kila ukurasa unawekwa kama picha ya slaidi ili kuhifadhi muonekano kamili.",
      fr: "Chaque page est intégrée en haute netteté pour préserver la mise en page exacte.",
    },
    keywords: ["pdf to pptx", "pdf to powerpoint", "slides", "presentation"],
  },
  {
    id: "pptx-to-pdf",
    group: "core-office",
    accept: ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    multiple: true,
    labels: { en: "PowerPoint to PDF", sw: "PowerPoint kwenda PDF", fr: "PowerPoint en PDF" },
    summaries: {
      en: "Convert .pptx slide text and embedded graphics into clean PDF pages locally.",
      sw: "Geuza maandishi na picha za slaidi za .pptx kuwa kurasa za PDF.",
      fr: "Convertissez textes et images de diapositives .pptx en pages PDF.",
    },
    scanTexts: { en: "Converting PPTX slides...", sw: "Inageuza slaidi za PPTX...", fr: "Conversion PPTX en PDF..." },
    fidelityNote: {
      en: "In-browser conversion extracts slide text and images; complex SmartArt or animations simplify.",
      sw: "Ubadilishaji wa ndani husoma maandishi na picha; SmartArt changamano hurahisishwa.",
      fr: "Extrait textes et images localement ; SmartArt complexes peuvent être simplifiés.",
    },
    keywords: ["pptx to pdf", "powerpoint to pdf", "slides", "presentation"],
  },

  // ── 2. Convert (Images & Formats) — 10 tools ──
  {
    id: "pdf-to-jpg",
    group: "convert-formats",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF to JPG", sw: "PDF kwenda JPG", fr: "PDF en JPG" },
    summaries: {
      en: "Render every PDF page into compact, sharp JPG images (single file or ZIP).",
      sw: "Geuza kila ukurasa wa PDF kuwa picha safi ya JPG (faili moja au ZIP).",
      fr: "Exportez chaque page PDF en image JPG nette (fichier unique ou ZIP).",
    },
    scanTexts: { en: "Rendering JPG pages...", sw: "Inatengeneza picha za JPG...", fr: "Rendu des pages JPG..." },
    keywords: ["pdf to jpg", "jpeg", "image", "export"],
  },
  {
    id: "pdf-to-png",
    group: "convert-formats",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF to PNG", sw: "PDF kwenda PNG", fr: "PDF en PNG" },
    summaries: {
      en: "Export PDF pages as lossless, crisp PNG graphics ideal for text and diagrams.",
      sw: "Hamisha kurasa za PDF kuwa PNG safi bila kupoteza ubora wa maandishi.",
      fr: "Exportez les pages PDF en PNG sans perte pour textes et schémas.",
    },
    scanTexts: { en: "Rendering PNG pages...", sw: "Inatengeneza picha za PNG...", fr: "Rendu des pages PNG..." },
    keywords: ["pdf to png", "lossless", "image", "export"],
  },
  {
    id: "jpg-to-pdf",
    group: "convert-formats",
    accept: ".jpg,.jpeg,image/jpeg",
    multiple: true,
    labels: { en: "JPG to PDF", sw: "JPG kwenda PDF", fr: "JPG en PDF" },
    summaries: {
      en: "Combine one or more JPG photos into a cleanly aligned, printable PDF document.",
      sw: "Unganisha picha za JPG kuwa PDF safi yenye mpangilio mzuri.",
      fr: "Combinez vos photos JPG en un PDF propre et prêt à imprimer.",
    },
    scanTexts: { en: "Packaging JPG into PDF...", sw: "Inaunganisha JPG kuwa PDF...", fr: "Création du PDF depuis JPG..." },
    keywords: ["jpg to pdf", "jpeg to pdf", "photo", "image"],
  },
  {
    id: "png-to-pdf",
    group: "convert-formats",
    accept: ".png,image/png",
    multiple: true,
    labels: { en: "PNG to PDF", sw: "PNG kwenda PDF", fr: "PNG en PDF" },
    summaries: {
      en: "Turn PNG screenshots, charts, or graphics into a crisp multi-page PDF.",
      sw: "Geuza picha za PNG au picha za skrini kuwa PDF safi ya kurasa nyingi.",
      fr: "Convertissez captures et graphiques PNG en un PDF multi-pages net.",
    },
    scanTexts: { en: "Packaging PNG into PDF...", sw: "Inaunganisha PNG kuwa PDF...", fr: "Création du PDF depuis PNG..." },
    keywords: ["png to pdf", "screenshot", "image"],
  },
  {
    id: "heic-to-pdf",
    group: "convert-formats",
    accept: ".heic,.heif,image/heic,image/heif",
    multiple: true,
    labels: { en: "HEIC to PDF", sw: "HEIC kwenda PDF", fr: "HEIC en PDF" },
    summaries: {
      en: "Convert iPhone HEIC/HEIF photos directly to PDF when your browser supports HEIC.",
      sw: "Geuza picha za iPhone HEIC/HEIF kuwa PDF ikiwa kivinjari kinazitambua.",
      fr: "Convertissez vos photos HEIC/HEIF en PDF si le navigateur décode le HEIC.",
    },
    scanTexts: { en: "Decoding HEIC images...", sw: "Inafungua picha za HEIC...", fr: "Décodage HEIC..." },
    fidelityNote: {
      en: "Requires native browser HEIC decoding (e.g. Safari). Other browsers will guide you to export JPG first.",
      sw: "Inategemea kivinjari chenye msaada wa HEIC (mf. Safari).",
      fr: "Nécessite le décodage HEIC natif du navigateur (ex. Safari).",
    },
    keywords: ["heic", "heif", "iphone", "apple", "pdf"],
  },
  {
    id: "pdf-to-text",
    group: "convert-formats",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF to Text", sw: "PDF kwenda Maandishi", fr: "PDF en Texte" },
    summaries: {
      en: "Extract clean plain text (.txt) page by page with zero server uploads.",
      sw: "Toa maandishi safi (.txt) ukurasa kwa ukurasa bila kupakia kwenye seva.",
      fr: "Extrayez le texte brut (.txt) page par page sans envoi serveur.",
    },
    scanTexts: { en: "Extracting plain text...", sw: "Inatoa maandishi...", fr: "Extraction du texte..." },
    keywords: ["pdf to text", "txt", "plain text", "copy"],
  },
  {
    id: "pdf-to-html",
    group: "convert-formats",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF to HTML", sw: "PDF kwenda HTML", fr: "PDF en HTML" },
    summaries: {
      en: "Export semantic, styled HTML web pages containing all extracted PDF text.",
      sw: "Hamisha maandishi ya PDF kuwa ukurasa safi wa wavuti wa HTML.",
      fr: "Exportez le PDF en page web HTML sémantique et lisible.",
    },
    scanTexts: { en: "Generating HTML document...", sw: "Inaunda ukurasa wa HTML...", fr: "Génération HTML..." },
    keywords: ["pdf to html", "web", "markup"],
  },
  {
    id: "pdf-to-markdown",
    group: "convert-formats",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF to Markdown", sw: "PDF kwenda Markdown", fr: "PDF en Markdown" },
    summaries: {
      en: "Convert PDF content into clean .md Markdown sections ready for notes and docs.",
      sw: "Geuza maudhui ya PDF kuwa Markdown (.md) safi kwa noti na nyaraka.",
      fr: "Convertissez le PDF en Markdown (.md) propre pour vos notes.",
    },
    scanTexts: { en: "Structuring Markdown...", sw: "Inapanga Markdown...", fr: "Structuration Markdown..." },
    keywords: ["pdf to markdown", "md", "notion", "obsidian"],
  },
  {
    id: "pdf-to-csv",
    group: "convert-formats",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF to CSV", sw: "PDF kwenda CSV", fr: "PDF en CSV" },
    summaries: {
      en: "Detect horizontal rows and columns and download clean RFC-4180 CSV data.",
      sw: "Tambua safu na nguzo na pakua data safi ya CSV.",
      fr: "Détectez lignes et colonnes et téléchargez un CSV propre.",
    },
    scanTexts: { en: "Parsing CSV rows...", sw: "Inachambua safu za CSV...", fr: "Analyse des lignes CSV..." },
    keywords: ["pdf to csv", "data", "spreadsheet", "rows"],
  },
  {
    id: "pdf-to-epub",
    group: "convert-formats",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF to EPUB", sw: "PDF kwenda EPUB", fr: "PDF en EPUB" },
    summaries: {
      en: "Package extracted PDF chapters into a reflowable .epub e-book for any reader.",
      sw: "Funga kurasa za PDF kuwa kitabu cha kielektroniki cha .epub.",
      fr: "Compilez le PDF en livre numérique .epub adaptable à tout écran.",
    },
    scanTexts: { en: "Building EPUB e-book...", sw: "Inaunda kitabu cha EPUB...", fr: "Création de l'EPUB..." },
    keywords: ["pdf to epub", "ebook", "kindle", "reader"],
  },

  // ── 3. Organize & Page Layout — 8 tools ──
  {
    id: "rotate-pdf",
    group: "organize-layout",
    accept: ".pdf,application/pdf",
    labels: { en: "Rotate PDF", sw: "Zungusha PDF", fr: "Pivoter PDF" },
    summaries: {
      en: "Rotate all or selected pages by 90°, 180°, or 270° permanently.",
      sw: "Zungusha kurasa zote au maalum kwa 90°, 180°, au 270°.",
      fr: "Pivotez toutes les pages ou une sélection de 90°, 180° ou 270°.",
    },
    scanTexts: { en: "Rotating PDF pages...", sw: "Inazungusha kurasa...", fr: "Rotation des pages..." },
    keywords: ["rotate", "turn", "orientation", "zungusha", "pivoter"],
  },
  {
    id: "crop-pdf",
    group: "organize-layout",
    accept: ".pdf,application/pdf",
    labels: { en: "Crop PDF", sw: "Kata Kingo za PDF", fr: "Recadrer PDF" },
    summaries: {
      en: "Trim excess top, right, bottom, and left page margins accurately in points.",
      sw: "Punguza pambizo za ziada juu, kulia, chini, na kushoto kwa usahihi.",
      fr: "Rognez les marges excessives haut, droite, bas et gauche en points.",
    },
    scanTexts: { en: "Cropping PDF margins...", sw: "Inakata kingo za ukurasa...", fr: "Recadrage des marges..." },
    keywords: ["crop", "trim", "margins", "recadrer"],
  },
  {
    id: "delete-pdf-pages",
    group: "organize-layout",
    accept: ".pdf,application/pdf",
    labels: { en: "Delete PDF Pages", sw: "Futa Kurasa za PDF", fr: "Supprimer des Pages" },
    summaries: {
      en: "Remove unwanted page numbers or ranges (e.g. 2, 4-5) and download a clean PDF.",
      sw: "Ondoa kurasa zisizohitajika (k.m. 2, 4-5) na pakua PDF safi.",
      fr: "Supprimez les pages indésirables (ex. 2, 4-5) en un clic.",
    },
    scanTexts: { en: "Removing selected pages...", sw: "Inafuta kurasa zilizochaguliwa...", fr: "Suppression des pages..." },
    keywords: ["delete", "remove", "pages", "futa", "supprimer"],
  },
  {
    id: "extract-pdf-pages",
    group: "organize-layout",
    accept: ".pdf,application/pdf",
    labels: { en: "Extract PDF Pages", sw: "Toa Kurasa za PDF", fr: "Extraire des Pages" },
    summaries: {
      en: "Save only the specific pages you choose into a brand-new PDF document.",
      sw: "Hifadhi kurasa mahususi unazochagua pekee kuwa faili jipya la PDF.",
      fr: "Conservez uniquement les pages sélectionnées dans un nouveau PDF.",
    },
    scanTexts: { en: "Extracting chosen pages...", sw: "Inatoa kurasa maalum...", fr: "Extraction des pages..." },
    keywords: ["extract", "pages", "subset", "toa", "extraire"],
  },
  {
    id: "reorder-pdf-pages",
    group: "organize-layout",
    accept: ".pdf,application/pdf",
    labels: { en: "Reorder PDF Pages", sw: "Panga Upya Kurasa", fr: "Réorganiser les Pages" },
    summaries: {
      en: "Rearrange pages by order sequence (e.g. 3,1,2,4), reverse, or interactive arrows.",
      sw: "Panga upya mfuatano wa kurasa (k.m. 3,1,2,4) au geuza kinyume.",
      fr: "Réordonnez les pages par séquence (ex. 3,1,2,4), inversion ou flèches.",
    },
    scanTexts: { en: "Reordering page sequence...", sw: "Inapanga upya kurasa...", fr: "Réorganisation des pages..." },
    keywords: ["reorder", "rearrange", "sort", "reverse", "panga"],
  },
  {
    id: "duplicate-pdf-pages",
    group: "organize-layout",
    accept: ".pdf,application/pdf",
    labels: { en: "Duplicate PDF Pages", sw: "Rudufu Kurasa za PDF", fr: "Dupliquer des Pages" },
    summaries: {
      en: "Repeat chosen pages 2×, 3×, or custom times inline or at the end of the file.",
      sw: "Rudia kurasa zilizochaguliwa mara 2, 3 au zaidi ndani ya PDF.",
      fr: "Dupliquez les pages choisies plusieurs fois dans le document.",
    },
    scanTexts: { en: "Duplicating PDF pages...", sw: "Inarudufu kurasa...", fr: "Duplication des pages..." },
    keywords: ["duplicate", "copy", "clone", "repeat", "rudufu"],
  },
  {
    id: "page-numbers-pdf",
    group: "organize-layout",
    accept: ".pdf,application/pdf",
    labels: { en: "Add PDF Page Numbers", sw: "Weka Namba za Kurasa", fr: "Numéroter les Pages" },
    summaries: {
      en: "Stamp crisp, aligned page numbers across every page with custom position and start.",
      sw: "Weka namba safi za kurasa kwa nafasi na namba ya kuanzia unayotaka.",
      fr: "Ajoutez des numéros de page nets avec position et départ personnalisés.",
    },
    scanTexts: { en: "Numbering PDF pages...", sw: "Inaweka namba za kurasa...", fr: "Numérotation des pages..." },
    keywords: ["page numbers", "numbering", "paginate", "namba", "numéroter"],
  },
  {
    id: "page-size-pdf",
    group: "organize-layout",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF Page Size Changer", sw: "Badili Saizi ya Ukurasa", fr: "Changer le Format PDF" },
    summaries: {
      en: "Refit every page cleanly onto A4, Letter, Legal, A5, or Tabloid with margins.",
      sw: "Sawazisha kurasa zote kuwa A4, Letter, Legal, A5, au Tabloid.",
      fr: "Adaptez chaque page en A4, Letter, Legal, A5 ou Tabloid avec marges.",
    },
    scanTexts: { en: "Resizing page geometry...", sw: "Inabadili ukubwa wa ukurasa...", fr: "Redimensionnement des pages..." },
    keywords: ["page size", "resize", "a4", "letter", "legal", "a5"],
  },

  // ── 4. Security & Optimization — 7 tools ──
  {
    id: "protect-pdf",
    group: "security-optimize",
    accept: ".pdf,application/pdf",
    labels: { en: "Protect PDF", sw: "Linda PDF kwa Nenosiri", fr: "Protéger le PDF" },
    summaries: {
      en: "Encrypt your PDF client-side using Web Crypto AES-256-GCM into a locked portable vault.",
      sw: "Simba PDF yako kwa AES-256-GCM ndani ya kifaa na nenosiri lako.",
      fr: "Chiffrez votre PDF côté client en AES-256-GCM dans un coffre protégé.",
    },
    scanTexts: { en: "Encrypting document...", sw: "Inasimba hati kwa usalama...", fr: "Chiffrement du document..." },
    fidelityNote: {
      en: "Because pdf-lib cannot emit native /Encrypt trailers, NagaFile wraps your exact PDF inside a zero-server AES-256-GCM self-decrypting .html vault.",
      sw: "Inalinda PDF yako halisi ndani ya kontena salama la .html lililosimbwa kwa AES-256-GCM.",
      fr: "Emballe votre PDF exact dans un fichier .html chiffré AES-256-GCM ouvrable sans serveur.",
    },
    keywords: ["protect", "encrypt", "password", "lock", "aes", "linda", "protéger"],
  },
  {
    id: "unlock-pdf",
    group: "security-optimize",
    accept: ".pdf,.html,application/pdf,text/html",
    labels: { en: "Unlock PDF", sw: "Fungua PDF", fr: "Déverrouiller PDF" },
    summaries: {
      en: "Unlock authorized NagaFile AES-256 vaults with your password or strip owner restrictions.",
      sw: "Fungua faili za PDF au kontena la AES-256 unazomiliki kwa nenosiri sahihi.",
      fr: "Déverrouillez vos coffres AES-256 autorisés ou retirez les restrictions propriétaire.",
    },
    scanTexts: { en: "Unlocking authorized file...", sw: "Inafungua faili iliyoidhinishwa...", fr: "Déverrouillage autorisé..." },
    fidelityNote: {
      en: "For authorized files you own or have permission to access. Password-locked external PDFs may require the original viewer to print-to-PDF.",
      sw: "Kwa faili zenye ruhusa pekee. PDF zingine zilizofungwa kwa nenosiri zinahitaji nenosiri la asili.",
      fr: "Pour les fichiers autorisés uniquement. Les PDF chiffrés externes nécessitent le lecteur d'origine.",
    },
    keywords: ["unlock", "decrypt", "password", "remove restrictions", "fungua"],
  },
  {
    id: "repair-pdf",
    group: "security-optimize",
    accept: ".pdf,application/pdf",
    labels: { en: "Repair PDF", sw: "Rekebisha PDF", fr: "Réparer le PDF" },
    summaries: {
      en: "Rebuild cross-reference tables and copy recoverable pages into a clean PDF container.",
      sw: "Jenga upya muundo wa PDF na okoa kurasa zote zinazosomeka.",
      fr: "Reconstruisez la structure PDF et récupérez toutes les pages lisibles.",
    },
    scanTexts: { en: "Rebuilding PDF structure...", sw: "Inarekebisha muundo wa PDF...", fr: "Réparation de la structure..." },
    keywords: ["repair", "fix", "recover", "corrupt", "rekebisha", "réparer"],
  },
  {
    id: "flatten-pdf",
    group: "security-optimize",
    accept: ".pdf,application/pdf",
    labels: { en: "Flatten PDF", sw: "Bapa PDF (Flatten)", fr: "Aplatir le PDF" },
    summaries: {
      en: "Bake form fields and interactive layers permanently so layouts cannot shift.",
      sw: "Funga sehemu za fomu na tabaka zote ili zisibadilike.",
      fr: "Figez définitivement les champs de formulaire et calques interactifs.",
    },
    scanTexts: { en: "Flattening layers & forms...", sw: "Inabapa tabaka na fomu...", fr: "Aplatissement des calques..." },
    keywords: ["flatten", "bake", "forms", "layers", "aplatir"],
  },
  {
    id: "redact-pdf",
    group: "security-optimize",
    accept: ".pdf,application/pdf",
    labels: { en: "Redact Sensitive Info", sw: "Ficha Taarifa Nyeti", fr: "Caviarder (Redaction)" },
    summaries: {
      en: "Find sensitive words/emails/numbers and burn permanent black bars onto flattened pages.",
      sw: "Tafuta maneno au namba nyeti na funika kabisa kwa wino mweusi usiofutika.",
      fr: "Masquez définitivement mots sensibles, emails ou numéros sur des pages aplaties.",
    },
    scanTexts: { en: "Redacting sensitive content...", sw: "Inaficha taarifa nyeti...", fr: "Caviardage des données..." },
    fidelityNote: {
      en: "Rasterizes redacted pages so underlying text cannot be copied or recovered from the PDF stream.",
      sw: "Inageuza kurasa kuwa picha ili maandishi yaliyofichwa yasiweze kurudishwa.",
      fr: "Rastérise les pages caviardées afin que le texte masqué soit irrécupérable.",
    },
    keywords: ["redact", "hide", "blackout", "privacy", "sensitive", "ficha", "caviarder"],
  },
  {
    id: "metadata-pdf",
    group: "security-optimize",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF Metadata Editor", sw: "Hariri Metadata ya PDF", fr: "Éditeur de Métadonnées" },
    summaries: {
      en: "View, edit, or wipe Title, Author, Subject, Keywords, Creator, and Producer fields.",
      sw: "Tazama, hariri, au safisha Kichwa, Mwandishi, Mada, na Maneno Muhimu.",
      fr: "Consultez, modifiez ou effacez Titre, Auteur, Sujet et Mots-clés.",
    },
    scanTexts: { en: "Updating PDF metadata...", sw: "Inasasisha metadata...", fr: "Mise à jour des métadonnées..." },
    keywords: ["metadata", "author", "title", "properties", "keywords", "strip"],
  },
  {
    id: "pdfa-converter",
    group: "security-optimize",
    accept: ".pdf,application/pdf",
    labels: { en: "PDF/A Converter", sw: "Geuza kuwa PDF/A", fr: "Convertisseur PDF/A" },
    summaries: {
      en: "Prepare archival-ready PDFs by flattening forms, standardizing boxes, and writing archive metadata.",
      sw: "Andaa PDF ya kuhifadhi kwa muda mrefu kwa kubapa fomu na kuweka metadata ya kumbukumbu.",
      fr: "Préparez un PDF d'archivage (formulaires aplatis, boîtes normalisées, métadonnées).",
    },
    scanTexts: { en: "Preparing archival PDF/A...", sw: "Inaandaa PDF/A ya hifadhi...", fr: "Préparation PDF/A..." },
    fidelityNote: {
      en: "Applies archival normalization locally. For strict legal ISO PDF/A-2b ICC conformance, verify with VeraPDF.",
      sw: "Hufanya ulinganishaji wa hifadhi ndani ya kivinjari; hakiki kwa VeraPDF kwa viwango vikali vya ISO.",
      fr: "Normalisation locale pour archivage ; vérifiez la conformité ISO stricte avec VeraPDF.",
    },
    keywords: ["pdfa", "pdf/a", "archive", "iso", "long term"],
  },

  // ── 5. Edit, Forms & Intelligence — 11 tools ──
  {
    id: "watermark-pdf",
    group: "edit-intelligence",
    accept: ".pdf,application/pdf",
    multiple: true,
    labels: { en: "Add Watermark", sw: "Weka Alama / Muhuri", fr: "Ajouter un Filigrane" },
    summaries: {
      en: "Stamp custom text or the locked NagaFile mark at any corner, center, or tiled.",
      sw: "Weka maandishi au alama rasmi ya NagaFile kwenye pembe, katikati, au kurudiwa.",
      fr: "Ajoutez un texte ou la marque NagaFile en coin, centrée ou en mosaïque.",
    },
    scanTexts: { en: "Applying watermark layer...", sw: "Inaweka alama kwenye PDF...", fr: "Application du filigrane..." },
    keywords: ["watermark", "stamp", "logo", "confidential", "alama", "filigrane"],
  },
  {
    id: "header-footer-pdf",
    group: "edit-intelligence",
    accept: ".pdf,application/pdf",
    labels: { en: "Add Header & Footer", sw: "Weka Kichwa & Mguu", fr: "En-tête & Pied de page" },
    summaries: {
      en: "Add crisp Left/Center/Right headers and footers with {page} and {total} tokens.",
      sw: "Ongeza maandishi juu na chini ya kila ukurasa ukitumia {page} na {total}.",
      fr: "Ajoutez en-têtes et pieds de page avec les variables {page} et {total}.",
    },
    scanTexts: { en: "Stamping headers & footers...", sw: "Inaweka vichwa na miguu...", fr: "Ajout en-tête et pied..." },
    keywords: ["header", "footer", "running", "page", "kichwa", "pied"],
  },
  {
    id: "ocr-pdf",
    group: "edit-intelligence",
    accept: ".pdf,application/pdf",
    labels: { en: "OCR PDF", sw: "OCR PDF (Soma Maandishi)", fr: "OCR PDF" },
    summaries: {
      en: "Run lazy-loaded Tesseract OCR across scanned PDF pages in English, Swahili, or French.",
      sw: "Soma maandishi kutoka kwenye PDF zilizoskaniwa kwa Kiingereza, Kiswahili, au Kifaransa.",
      fr: "Exécutez Tesseract OCR sur vos pages PDF scannées (EN, SW, FR).",
    },
    scanTexts: { en: "Running OCR...", sw: "Inasoma maandishi (OCR)...", fr: "Exécution de l'OCR..." },
    keywords: ["ocr", "scan", "text", "tesseract", "recognize", "soma"],
  },
  {
    id: "searchable-pdf",
    group: "edit-intelligence",
    accept: ".pdf,application/pdf",
    labels: { en: "Searchable PDF", sw: "PDF Inayotafutika", fr: "PDF Indexable" },
    summaries: {
      en: "Embed an invisible selectable OCR text layer behind scanned PDF pages.",
      sw: "Weka tabaka lisiloonekana la maandishi ya OCR ili PDF itafutike na kunakiliwa.",
      fr: "Ajoutez une couche texte OCR invisible et sélectionnable sous vos scans.",
    },
    scanTexts: { en: "Embedding searchable text layer...", sw: "Inaweka tabaka la maandishi...", fr: "Intégration de la couche OCR..." },
    keywords: ["searchable", "ocr", "selectable", "copyable", "index"],
  },
  {
    id: "sign-pdf",
    group: "edit-intelligence",
    accept: ".pdf,application/pdf",
    labels: { en: "Sign PDF", sw: "Weka Saini kwenye PDF", fr: "Signer le PDF" },
    summaries: {
      en: "Draw or type a crisp signature and stamp it onto any page corner or custom spot.",
      sw: "Chora au andika saini yako na kuiweka kwenye ukurasa wowote wa PDF.",
      fr: "Dessinez ou tapez votre signature et placez-la sur la page souhaitée.",
    },
    scanTexts: { en: "Applying signature...", sw: "Inaweka saini...", fr: "Application de la signature..." },
    keywords: ["sign", "signature", "esign", "saini", "signer"],
  },
  {
    id: "fill-forms-pdf",
    group: "edit-intelligence",
    accept: ".pdf,application/pdf",
    labels: { en: "Fill PDF Forms", sw: "Jaza Fomu za PDF", fr: "Remplir Formulaires" },
    summaries: {
      en: "Detect fillable AcroForm text boxes, checkboxes, and dropdowns and export saved PDF.",
      sw: "Tambua na ujaze sehemu za fomu za PDF moja kwa moja kwenye kivinjari.",
      fr: "Détectez et remplissez champs texte, cases et menus déroulants PDF.",
    },
    scanTexts: { en: "Reading form fields...", sw: "Inasoma sehemu za fomu...", fr: "Lecture des champs..." },
    keywords: ["form", "fill", "acroform", "checkbox", "jaza", "formulaire"],
  },
  {
    id: "annotate-pdf",
    group: "edit-intelligence",
    accept: ".pdf,application/pdf",
    labels: { en: "Annotate PDF", sw: "Weka Maelezo (Annotate)", fr: "Annoter le PDF" },
    summaries: {
      en: "Add clean callout notes, review comments, and colored sticky boxes to any page.",
      sw: "Ongeza noti, maoni, na visanduku vya rangi kwenye ukurasa wowote.",
      fr: "Ajoutez notes, commentaires et encadrés colorés sur n'importe quelle page.",
    },
    scanTexts: { en: "Adding annotations...", sw: "Inaweka maelezo...", fr: "Ajout des annotations..." },
    keywords: ["annotate", "note", "comment", "review", "maelezo"],
  },
  {
    id: "highlight-pdf",
    group: "edit-intelligence",
    accept: ".pdf,application/pdf",
    labels: { en: "Highlight PDF", sw: "Paka Rangi Maandishi", fr: "Surligner le PDF" },
    summaries: {
      en: "Search any word or phrase and automatically highlight every match inside the PDF.",
      sw: "Tafuta neno au sentensi na weka alama ya rangi kila linapoonekana kwenye PDF.",
      fr: "Recherchez un mot ou une phrase et surlignez chaque occurrence dans le PDF.",
    },
    scanTexts: { en: "Highlighting matches...", sw: "Inaweka alama za rangi...", fr: "Surlignage des occurrences..." },
    keywords: ["highlight", "marker", "search", "find", "surligner"],
  },
  {
    id: "compare-pdf",
    group: "edit-intelligence",
    accept: ".pdf,application/pdf",
    requiresTwoFiles: true,
    labels: { en: "Compare Two PDFs", sw: "Linganisha PDF Mbili", fr: "Comparer deux PDF" },
    summaries: {
      en: "Compare two document versions page-by-page and export a clear added/removed diff report.",
      sw: "Linganisha matoleo mawili ya PDF na pakua ripoti ya mabadiliko.",
      fr: "Comparez deux versions PDF page par page et exportez le rapport des écarts.",
    },
    scanTexts: { en: "Comparing document diffs...", sw: "Inalinganisha hati mbili...", fr: "Comparaison des documents..." },
    keywords: ["compare", "diff", "changes", "versions", "linganisha", "comparer"],
  },
  {
    id: "extract-images-pdf",
    group: "edit-intelligence",
    accept: ".pdf,application/pdf",
    labels: { en: "Extract Images from PDF", sw: "Toa Picha kutoka PDF", fr: "Extraire les Images" },
    summaries: {
      en: "Scan PDF pages for embedded images and download them bundled cleanly in a ZIP.",
      sw: "Changanua na kutoa picha zote zilizomo ndani ya PDF katika ZIP.",
      fr: "Extrayez les images intégrées du PDF dans une archive ZIP propre.",
    },
    scanTexts: { en: "Extracting embedded images...", sw: "Inatoa picha za ndani...", fr: "Extraction des images..." },
    keywords: ["extract images", "assets", "pictures", "zip", "picha"],
  },
  {
    id: "extract-tables-pdf",
    group: "edit-intelligence",
    accept: ".pdf,application/pdf",
    labels: { en: "Extract Tables from PDF", sw: "Toa Majedwali (PDF)", fr: "Extraire les Tableaux" },
    summaries: {
      en: "Detect tabular data visually across pages, preview rows, and export CSV or Excel (.xls).",
      sw: "Tambua majedwali kwenye PDF, yahakiki, na pakua CSV au Excel (.xls).",
      fr: "Détectez les tableaux du PDF, prévisualisez et exportez en CSV ou Excel.",
    },
    scanTexts: { en: "Detecting table structures...", sw: "Inatambua majedwali...", fr: "Détection des tableaux..." },
    keywords: ["extract tables", "table", "csv", "excel", "jedwali"],
  },
];

export const PDF_SUITE_MAP: Record<PdfSuiteToolId, PdfSuiteToolDef> = Object.fromEntries(
  PDF_SUITE_TOOLS.map((t) => [t.id, t])
) as Record<PdfSuiteToolId, PdfSuiteToolDef>;

export function isValidPdfSuiteToolId(id: unknown): id is PdfSuiteToolId {
  return typeof id === "string" && id in PDF_SUITE_MAP;
}

export function getPdfSuiteToolsByGroup(group: PdfSuiteGroupId): PdfSuiteToolDef[] {
  return PDF_SUITE_TOOLS.filter((t) => t.group === group);
}

export function searchPdfSuiteTools(query: string, locale: Locale): PdfSuiteToolDef[] {
  const q = query.trim().toLowerCase();
  if (!q) return PDF_SUITE_TOOLS;
  const terms = q.split(/\s+/).filter(Boolean);
  return PDF_SUITE_TOOLS.filter((tool) => {
    const hay = [
      tool.id,
      tool.labels[locale],
      tool.labels.en,
      tool.summaries[locale],
      ...tool.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => hay.includes(term));
  });
}
