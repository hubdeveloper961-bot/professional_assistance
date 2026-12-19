import type { Locale } from "./i18n";

export type OfficeGroupId = "editors" | "data-formats" | "doc-ops" | "business-docs";

export type OfficeToolId =
  // 1. Editors (7)
  | "word-editor"
  | "excel-editor"
  | "pptx-editor"
  | "txt-editor"
  | "rtf-editor"
  | "markdown-editor"
  | "html-editor"
  // 2. Data & Format Tools (6)
  | "csv-viewer"
  | "csv-to-excel"
  | "excel-to-csv"
  | "json-viewer"
  | "json-formatter"
  | "xml-formatter"
  // 3. Document Operations & Counters (9)
  | "doc-converter"
  | "doc-merger"
  | "doc-comparison"
  | "doc-page-counter"
  | "word-counter"
  | "char-counter"
  | "text-case-converter"
  | "text-formatter"
  | "lorem-ipsum-generator"
  // 4. Business & Career Generators — Template-Based, No AI (7)
  | "resume-maker"
  | "cover-letter-maker"
  | "invoice-generator"
  | "receipt-generator"
  | "quotation-generator"
  | "business-letter-generator"
  | "certificate-generator";

export interface OfficeGroupDef {
  id: OfficeGroupId;
  labels: Record<Locale, string>;
  shortLabels: Record<Locale, string>;
}

export interface OfficeToolDef {
  id: OfficeToolId;
  group: OfficeGroupId;
  labels: Record<Locale, string>;
  summaries: Record<Locale, string>;
  scanTexts: Record<Locale, string>;
  keywords: string[];
}

export const OFFICE_GROUPS: OfficeGroupDef[] = [
  {
    id: "editors",
    labels: { en: "Editors", sw: "Wahariri", fr: "Éditeurs" },
    shortLabels: { en: "Editors", sw: "Wahariri", fr: "Éditeurs" },
  },
  {
    id: "data-formats",
    labels: { en: "Data & Formats", sw: "Data & Miundo", fr: "Données & Formats" },
    shortLabels: { en: "Data & Formats", sw: "Data", fr: "Données" },
  },
  {
    id: "doc-ops",
    labels: { en: "Docs, Diff & Counters", sw: "Operesheni & Hesabu", fr: "Outils & Compteurs" },
    shortLabels: { en: "Ops & Counters", sw: "Hesabu", fr: "Compteurs" },
  },
  {
    id: "business-docs",
    labels: { en: "Business & Career", sw: "Biashara & Kazi", fr: "Pro & Carrière" },
    shortLabels: { en: "Business Docs", sw: "Biashara", fr: "Modèles Pro" },
  },
];

export const OFFICE_TOOLS: OfficeToolDef[] = [
  // Editors (7)
  {
    id: "word-editor",
    group: "editors",
    labels: { en: "Word Editor", sw: "Mhariri wa Word", fr: "Éditeur Word" },
    summaries: {
      en: "Write formatted rich text and export genuine .docx, .pdf, or .html locally.",
      sw: "Andika maandishi yaliyopangwa na upakue .docx, .pdf, au .html.",
      fr: "Rédigez du texte enrichi et exportez en .docx, .pdf ou .html.",
    },
    scanTexts: { en: "Exporting Word document...", sw: "Inahamisha hati ya Word...", fr: "Export du document Word..." },
    keywords: ["word", "docx", "rich text", "editor", "document"],
  },
  {
    id: "excel-editor",
    group: "editors",
    labels: { en: "Excel / Sheet Editor", sw: "Mhariri wa Jedwali", fr: "Éditeur Excel" },
    summaries: {
      en: "Interactive spreadsheet grid with formulas (SUM, AVG, MIN, MAX, COUNT) and .xlsx/.csv export.",
      sw: "Jedwali la kuingiliana lenye fomula (SUM, AVG, MIN, MAX, COUNT) na export ya .xlsx/.csv.",
      fr: "Tableur interactif avec formules (SUM, AVG, MIN, MAX, COUNT) et export .xlsx/.csv.",
    },
    scanTexts: { en: "Calculating sheet formulas...", sw: "Inakokotoa jedwali...", fr: "Calcul du tableur..." },
    keywords: ["excel", "xlsx", "spreadsheet", "formulas", "grid", "csv"],
  },
  {
    id: "pptx-editor",
    group: "editors",
    labels: { en: "PowerPoint Editor", sw: "Mhariri wa Slaidi", fr: "Éditeur PowerPoint" },
    summaries: {
      en: "Build slide decks with titles & bullet points and export native .pptx or .pdf.",
      sw: "Unda slaidi za mawasilisho na upakue faili halisi la .pptx au .pdf.",
      fr: "Créez des diapositives et exportez en .pptx ou .pdf.",
    },
    scanTexts: { en: "Building presentation deck...", sw: "Inaunda wasilisho la PPTX...", fr: "Création du diaporama..." },
    keywords: ["powerpoint", "pptx", "slides", "deck", "presentation"],
  },
  {
    id: "txt-editor",
    group: "editors",
    labels: { en: "TXT Editor", sw: "Mhariri wa TXT", fr: "Éditeur TXT" },
    summaries: {
      en: "Fast distraction-free plain text editor with live word count and file open/save.",
      sw: "Mhariri mwepesi wa maandishi ya kawaida mwenye hesabu ya maneno.",
      fr: "Éditeur texte brut léger avec compteur de mots instantané.",
    },
    scanTexts: { en: "Saving plain text...", sw: "Inahifadhi maandishi...", fr: "Enregistrement TXT..." },
    keywords: ["txt", "notepad", "plain text", "editor"],
  },
  {
    id: "rtf-editor",
    group: "editors",
    labels: { en: "RTF Editor", sw: "Mhariri wa RTF", fr: "Éditeur RTF" },
    summaries: {
      en: "Write and export cross-platform Rich Text Format (.rtf) documents cleanly.",
      sw: "Andika na hamisha hati za RTF zinazofunguka kwenye programu nyingi.",
      fr: "Rédigez et exportez au format universel .rtf.",
    },
    scanTexts: { en: "Encoding RTF document...", sw: "Inatengeneza RTF...", fr: "Encodage RTF..." },
    keywords: ["rtf", "rich text format", "editor"],
  },
  {
    id: "markdown-editor",
    group: "editors",
    labels: { en: "Markdown Editor", sw: "Mhariri wa Markdown", fr: "Éditeur Markdown" },
    summaries: {
      en: "Write Markdown with instant side-by-side preview and .md/.html/.pdf export.",
      sw: "Andika Markdown na uone hakikisho la papo hapo pamoja na export ya .md/.html/.pdf.",
      fr: "Rédigez en Markdown avec aperçu en direct et export .md/.html/.pdf.",
    },
    scanTexts: { en: "Rendering Markdown...", sw: "Inaandaa Markdown...", fr: "Rendu Markdown..." },
    keywords: ["markdown", "md", "preview", "html"],
  },
  {
    id: "html-editor",
    group: "editors",
    labels: { en: "HTML Editor", sw: "Mhariri wa HTML", fr: "Éditeur HTML" },
    summaries: {
      en: "Edit HTML/CSS with a live sandboxed iframe preview and instant download.",
      sw: "Hariri HTML/CSS na uone hakikisho salama ndani ya sandbox iframe.",
      fr: "Éditez HTML/CSS avec aperçu sécurisé dans un iframe sandbox.",
    },
    scanTexts: { en: "Packaging HTML output...", sw: "Inaandaa faili la HTML...", fr: "Export HTML..." },
    keywords: ["html", "css", "code", "preview", "sandbox"],
  },

  // Data & Formats (6)
  {
    id: "csv-viewer",
    group: "data-formats",
    labels: { en: "CSV Viewer", sw: "Kitazamaji cha CSV", fr: "Lecteur CSV" },
    summaries: {
      en: "Inspect large CSV files in a clean searchable table with instant sorting.",
      sw: "Kagua faili za CSV kwenye jedwali safi linalotafutika.",
      fr: "Parcourez vos fichiers CSV dans un tableau filtrable.",
    },
    scanTexts: { en: "Parsing CSV table...", sw: "Inasoma jedwali la CSV...", fr: "Lecture CSV..." },
    keywords: ["csv", "viewer", "table", "search"],
  },
  {
    id: "csv-to-excel",
    group: "data-formats",
    labels: { en: "CSV to Excel", sw: "CSV kwenda Excel", fr: "CSV vers Excel" },
    summaries: {
      en: "Convert CSV or TSV spreadsheets into real Microsoft Excel .xlsx workbooks.",
      sw: "Geuza faili za CSV/TSV kuwa Excel halisi (.xlsx).",
      fr: "Convertissez vos CSV en véritables classeurs Excel (.xlsx).",
    },
    scanTexts: { en: "Building XLSX workbook...", sw: "Inageuza kuwa Excel...", fr: "Conversion vers XLSX..." },
    keywords: ["csv", "excel", "xlsx", "convert"],
  },
  {
    id: "excel-to-csv",
    group: "data-formats",
    labels: { en: "Excel to CSV", sw: "Excel kwenda CSV", fr: "Excel vers CSV" },
    summaries: {
      en: "Extract sheets from .xlsx/.xls files directly into clean UTF-8 CSV.",
      sw: "Toa jedwali kutoka Excel (.xlsx/.xls) kwenda CSV safi ya UTF-8.",
      fr: "Extrayez les feuilles Excel en CSV UTF-8 propre.",
    },
    scanTexts: { en: "Exporting Excel to CSV...", sw: "Inageuza Excel kuwa CSV...", fr: "Conversion vers CSV..." },
    keywords: ["excel", "xlsx", "xls", "csv", "convert"],
  },
  {
    id: "json-viewer",
    group: "data-formats",
    labels: { en: "JSON Viewer", sw: "Kitazamaji cha JSON", fr: "Lecteur JSON" },
    summaries: {
      en: "Explore nested JSON trees cleanly with key counts and instant syntax checks.",
      sw: "Chunguza muundo wa JSON kwa uwazi na ukaguzi wa makosa.",
      fr: "Explorez votre JSON en arborescence claire avec validation.",
    },
    scanTexts: { en: "Parsing JSON tree...", sw: "Inasoma JSON...", fr: "Analyse JSON..." },
    keywords: ["json", "viewer", "tree", "inspect"],
  },
  {
    id: "json-formatter",
    group: "data-formats",
    labels: { en: "JSON Formatter", sw: "Panga JSON", fr: "Formateur JSON" },
    summaries: {
      en: "Validate, beautify (2/4 spaces), or minify JSON payloads instantaneously.",
      sw: "Kagua, pamba (beautify), au banana (minify) JSON papo hapo.",
      fr: "Validez, formatez ou minifiez vos données JSON.",
    },
    scanTexts: { en: "Formatting JSON payload...", sw: "Inapanga JSON...", fr: "Formatage JSON..." },
    keywords: ["json", "format", "beautify", "minify", "validate"],
  },
  {
    id: "xml-formatter",
    group: "data-formats",
    labels: { en: "XML Formatter", sw: "Panga XML", fr: "Formateur XML" },
    summaries: {
      en: "Validate XML structure, pretty-print nested tags, or minify compact XML.",
      sw: "Kagua makosa ya XML, panga mpangilio, au banana XML.",
      fr: "Validez, indentez ou minifiez vos fichiers XML.",
    },
    scanTexts: { en: "Validating XML nodes...", sw: "Inakagua XML...", fr: "Validation XML..." },
    keywords: ["xml", "format", "beautify", "minify", "validate"],
  },

  // Document Operations & Counters (9)
  {
    id: "doc-converter",
    group: "doc-ops",
    labels: { en: "Document Converter", sw: "Geuza Nyaraka", fr: "Convertisseur de docs" },
    summaries: {
      en: "Convert TXT, MD, HTML, RTF, or DOCX smoothly into PDF, DOCX, HTML, MD, RTF, or TXT.",
      sw: "Geuza TXT, MD, HTML, RTF au DOCX kwenda PDF, DOCX, HTML, MD, RTF au TXT.",
      fr: "Convertissez TXT, MD, HTML, RTF ou DOCX en PDF, DOCX, HTML, MD, RTF ou TXT.",
    },
    scanTexts: { en: "Converting document...", sw: "Inageuza hati...", fr: "Conversion du document..." },
    keywords: ["convert", "document", "docx", "txt", "md", "html", "pdf", "rtf"],
  },
  {
    id: "doc-merger",
    group: "doc-ops",
    labels: { en: "Document Merger", sw: "Unganisha Nyaraka", fr: "Fusion de documents" },
    summaries: {
      en: "Combine multiple TXT, Markdown, HTML, or DOCX files in order into one document.",
      sw: "Unganisha faili nyingi za TXT, MD, HTML, au DOCX kuwa hati moja.",
      fr: "Fusionnez plusieurs fichiers TXT, MD, HTML ou DOCX en un seul.",
    },
    scanTexts: { en: "Merging documents...", sw: "Inaunganisha nyaraka...", fr: "Fusion des documents..." },
    keywords: ["merge", "combine", "docs", "unganisha"],
  },
  {
    id: "doc-comparison",
    group: "doc-ops",
    labels: { en: "Document Comparison", sw: "Linganisha Nyaraka", fr: "Comparaison de textes" },
    summaries: {
      en: "Deterministic line-by-line side-by-side diff highlighting added and removed lines.",
      sw: "Linganisha maandishi mawili mstari kwa mstari kuona yaliyoongezwa na yaliyofutwa.",
      fr: "Comparez deux textes ligne par ligne pour visualiser les ajouts et suppressions.",
    },
    scanTexts: { en: "Diffing document lines...", sw: "Inalinganisha maandishi...", fr: "Comparaison des lignes..." },
    keywords: ["compare", "diff", "changes", "linganisha"],
  },
  {
    id: "doc-page-counter",
    group: "doc-ops",
    labels: { en: "Page Counter", sw: "Hesabu Kurasa", fr: "Compteur de pages" },
    summaries: {
      en: "Exact page count for PDFs and instant page estimate for DOCX, TXT, and pasted text.",
      sw: "Hesabu sahihi ya kurasa za PDF na makadirio ya kurasa za DOCX/TXT.",
      fr: "Nombre exact de pages pour PDF et estimation pour DOCX/TXT.",
    },
    scanTexts: { en: "Counting document pages...", sw: "Inahesabu kurasa...", fr: "Comptage des pages..." },
    keywords: ["page", "count", "pages", "pdf", "docx"],
  },
  {
    id: "word-counter",
    group: "doc-ops",
    labels: { en: "Word Counter", sw: "Hesabu Maneno", fr: "Compteur de mots" },
    summaries: {
      en: "Real-time counts for words, sentences, paragraphs, lines, and reading time.",
      sw: "Hesabu ya papo hapo ya maneno, sentensi, aya, mistari na muda wa kusoma.",
      fr: "Comptage en direct : mots, phrases, paragraphes, lignes et temps de lecture.",
    },
    scanTexts: { en: "Analyzing word statistics...", sw: "Inahesabu maneno...", fr: "Analyse du texte..." },
    keywords: ["word", "count", "reading time", "maneno"],
  },
  {
    id: "char-counter",
    group: "doc-ops",
    labels: { en: "Character Counter", sw: "Hesabu Herufi", fr: "Compteur de caractères" },
    summaries: {
      en: "Exact character totals with/without spaces, UTF-8 byte size, and social limit checks.",
      sw: "Hesabu ya herufi na nafasi/bila nafasi, ukubwa wa bytes na mipaka ya mitandao.",
      fr: "Caractères avec/sans espaces, taille UTF-8 et limites réseaux sociaux.",
    },
    scanTexts: { en: "Counting characters...", sw: "Inahesabu herufi...", fr: "Comptage des caractères..." },
    keywords: ["character", "char", "length", "bytes", "herufi"],
  },
  {
    id: "text-case-converter",
    group: "doc-ops",
    labels: { en: "Text Case Converter", sw: "Badili Ukubwa wa Herufi", fr: "Convertisseur de casse" },
    summaries: {
      en: "One-click UPPER, lower, Title Case, Sentence case, camelCase, and snake_case.",
      sw: "Badili kwenda HERUFI KUBWA, ndogo, Title Case, Sentence case, camelCase na snake_case.",
      fr: "MAJUSCULES, minuscules, Titre, Phrase, camelCase et snake_case.",
    },
    scanTexts: { en: "Converting text casing...", sw: "Inabadili muundo wa herufi...", fr: "Conversion de la casse..." },
    keywords: ["case", "uppercase", "lowercase", "title", "camel", "snake"],
  },
  {
    id: "text-formatter",
    group: "doc-ops",
    labels: { en: "Text Formatter", sw: "Panga Maandishi", fr: "Formateur de texte" },
    summaries: {
      en: "Trim whitespace, collapse blank lines, remove duplicates, sort A–Z / Z–A, or number lines.",
      sw: "Ondoa nafasi zisizo lazima, futa mistari pacha, panga A–Z / Z–A au weka namba.",
      fr: "Nettoyez espaces, supprimez doublons, triez A–Z / Z–A ou numérotez les lignes.",
    },
    scanTexts: { en: "Formatting text lines...", sw: "Inapanga mistari...", fr: "Mise en forme du texte..." },
    keywords: ["format", "trim", "deduplicate", "sort", "clean", "lines"],
  },
  {
    id: "lorem-ipsum-generator",
    group: "doc-ops",
    labels: { en: "Lorem Ipsum Generator", sw: "Zalisha Lorem Ipsum", fr: "Générateur Lorem Ipsum" },
    summaries: {
      en: "Generate deterministic placeholder paragraphs, sentences, or words for mockups.",
      sw: "Zalisha aya, sentensi au maneno ya mfano kwa kazi za usanifu.",
      fr: "Générez des paragraphes, phrases ou mots de remplissage pour maquettes.",
    },
    scanTexts: { en: "Generating placeholder copy...", sw: "Inazalisha maandishi...", fr: "Génération du texte..." },
    keywords: ["lorem", "ipsum", "placeholder", "dummy", "text"],
  },

  // Business & Career Generators (7 — Template-Based, No AI)
  {
    id: "resume-maker",
    group: "business-docs",
    labels: { en: "Resume / CV Maker", sw: "Tengeneza CV", fr: "Créateur de CV" },
    summaries: {
      en: "Structured editorial CV template with live preview and instant PDF/HTML export.",
      sw: "Templeti safi ya CV yenye hakikisho la papo hapo na export ya PDF/HTML.",
      fr: "Modèle de CV élégant avec aperçu en direct et export PDF/HTML.",
    },
    scanTexts: { en: "Rendering CV layout...", sw: "Inaunda CV...", fr: "Mise en page du CV..." },
    keywords: ["resume", "cv", "career", "job", "template"],
  },
  {
    id: "cover-letter-maker",
    group: "business-docs",
    labels: { en: "Cover Letter Maker", sw: "Barua ya Maombi", fr: "Lettre de motivation" },
    summaries: {
      en: "Clean fill-in-the-blank cover letter template ready to print or save as PDF.",
      sw: "Templeti ya barua ya maombi ya kazi tayari kuchapisha au kuhifadhi PDF.",
      fr: "Modèle de lettre de motivation prêt à imprimer ou enregistrer en PDF.",
    },
    scanTexts: { en: "Formatting cover letter...", sw: "Inapanga barua ya maombi...", fr: "Mise en page de la lettre..." },
    keywords: ["cover letter", "application", "job", "barua"],
  },
  {
    id: "invoice-generator",
    group: "business-docs",
    labels: { en: "Invoice Generator", sw: "Tengeneza Ankara (Invoice)", fr: "Générateur de facture" },
    summaries: {
      en: "Itemized invoice with automatic subtotal, tax %, discount, and crisp PDF export.",
      sw: "Ankara ya bidhaa na hesabu ya jumla, kodi %, punguzo na PDF safi.",
      fr: "Facture détaillée avec calcul auto de TVA, remise et export PDF.",
    },
    scanTexts: { en: "Calculating invoice totals...", sw: "Inakokotoa ankara...", fr: "Calcul de la facture..." },
    keywords: ["invoice", "bill", "ankara", "tax", "facture"],
  },
  {
    id: "receipt-generator",
    group: "business-docs",
    labels: { en: "Receipt Generator", sw: "Tengeneza Risiti", fr: "Générateur de reçu" },
    summaries: {
      en: "Simple payment receipt with receipt number, payment method, and instant PDF/PNG.",
      sw: "Risiti safi ya malipo yenye namba, njia ya malipo na PDF/PNG.",
      fr: "Reçu de paiement clair avec numéro, méthode et export PDF/PNG.",
    },
    scanTexts: { en: "Preparing payment receipt...", sw: "Inaunda risiti...", fr: "Création du reçu..." },
    keywords: ["receipt", "risiti", "payment", "recu"],
  },
  {
    id: "quotation-generator",
    group: "business-docs",
    labels: { en: "Quotation Generator", sw: "Nukuu ya Bei (Quote)", fr: "Générateur de devis" },
    summaries: {
      en: "Formal price quotation with validity window, line items, and downloadable PDF.",
      sw: "Nukuu ya bei yenye muda wa uhalali, orodha ya bidhaa na PDF.",
      fr: "Devis professionnel avec validité, lignes tarifaires et export PDF.",
    },
    scanTexts: { en: "Formatting price quotation...", sw: "Inaunda nukuu ya bei...", fr: "Création du devis..." },
    keywords: ["quotation", "quote", "estimate", "devis", "nukuu"],
  },
  {
    id: "business-letter-generator",
    group: "business-docs",
    labels: { en: "Business Letter", sw: "Barua ya Kibiashara", fr: "Lettre professionnelle" },
    summaries: {
      en: "Executive letterhead template for formal business notices and correspondence.",
      sw: "Templeti ya barua rasmi ya kibiashara tayari kwa PDF.",
      fr: "Modèle de courrier professionnel prêt à exporter en PDF.",
    },
    scanTexts: { en: "Formatting business letter...", sw: "Inapanga barua rasmi...", fr: "Mise en page du courrier..." },
    keywords: ["business", "letter", "formal", "memo", "correspondence"],
  },
  {
    id: "certificate-generator",
    group: "business-docs",
    labels: { en: "Certificate Generator", sw: "Tengeneza Cheti", fr: "Générateur de certificat" },
    summaries: {
      en: "Landscape award/completion certificate with live preview and crisp PNG/PDF export.",
      sw: "Cheti kizuri cha ushiriki/pongezi tayari kupakua kama PNG au PDF.",
      fr: "Certificat de réussite ou participation avec export PNG et PDF.",
    },
    scanTexts: { en: "Rendering certificate frame...", sw: "Inaunda cheti...", fr: "Création du certificat..." },
    keywords: ["certificate", "award", "cheti", "diploma", "completion"],
  },
];

export const OFFICE_MAP: Record<OfficeToolId, OfficeToolDef> = OFFICE_TOOLS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<OfficeToolId, OfficeToolDef>
);

export function isValidOfficeToolId(value: string): value is OfficeToolId {
  return Object.prototype.hasOwnProperty.call(OFFICE_MAP, value);
}

export function getOfficeToolsByGroup(groupId: OfficeGroupId): OfficeToolDef[] {
  return OFFICE_TOOLS.filter((t) => t.group === groupId);
}

export function searchOfficeTools(query: string, locale: Locale): OfficeToolDef[] {
  const q = query.trim().toLowerCase();
  if (!q) return OFFICE_TOOLS;
  const terms = q.split(/\s+/).filter(Boolean);
  return OFFICE_TOOLS.filter((t) => {
    const hay = [t.id, t.labels.en, t.labels.sw, t.labels.fr, t.summaries[locale], ...t.keywords]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => hay.includes(term));
  });
}
