import type { AppLocale } from "@/src/i18n";
import { TOOL_TRANSLATIONS } from "./toolLocales";

export type StudioSlug =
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
  | "education"
  | "diagrams";

export interface StudioMeta {
  slug: StudioSlug;
  title: string;
  shortDesc: string;
  description: string;
  accent: string;
  toolCount: number;
  highlights: string[];
  keywords: string[];
}

export interface ToolRegistryItem {
  id: string;
  studio: StudioSlug;
  title: string;
  description: string;
  href: string;
  keywords: string[];
  popular?: boolean;
}

export const STUDIOS: StudioMeta[] = [
  {
    slug: "pdf",
    title: "PDF Studio",
    shortDesc: "Merge, split, compress, rotate, sign, protect & convert PDFs.",
    description:
      "45+ client-side PDF tools powered by pdf-lib and pdfjs-dist. Organize pages, watermark, redact, fill forms, sign, and convert images or Office docs with zero uploads.",
    accent: "#dc2626",
    toolCount: 47,
    highlights: ["Merge & Split", "PDF ↔ PUB", "Compress", "Sign & Protect"],
    keywords: ["pdf", "pub", "publisher", "merge", "split", "compress", "rotate", "sign", "watermark", "protect", "unlock", "forms"],
  },
  {
    slug: "image",
    title: "Image Studio",
    shortDesc: "Convert formats, target KB compress, resize, crop, filters & EXIF.",
    description:
      "40 client-side image tools for JPG, PNG, WEBP, AVIF, HEIC, SVG, GIF, Base64, target-KB compression, resizing, rounding, borders, filters, EXIF stripping, and before/after diffs.",
    accent: "#0284c7",
    toolCount: 40,
    highlights: ["Format Convert", "Target KB", "Resize & Crop", "EXIF Remover"],
    keywords: ["image", "photo", "jpg", "png", "webp", "avif", "heic", "svg", "gif", "compress", "resize", "crop", "exif", "base64"],
  },
  {
    slug: "passport",
    title: "Passport & ID Photo",
    shortDesc: "Passport, visa, student & employee IDs with print sheets.",
    description:
      "15 deterministic client-side ID photo tools with face position guides, background color swap, custom mm/cm/in/px sizes, and A4/4R/5R/6R print sheet layouts.",
    accent: "#0f766e",
    toolCount: 15,
    highlights: ["Passport / Visa", "BG Color Swap", "A4/4R/5R/6R Sheets", "Face Guide"],
    keywords: ["passport", "visa", "id", "photo", "student", "employee", "print sheet", "35x45", "2x2"],
  },
  {
    slug: "media",
    title: "Video & Audio",
    shortDesc: "Multi-track video editor, trim, convert, voice recorder & SRT/VTT.",
    description:
      "Device-adaptive browser video editor with multi-track timeline, trim/split/speed, transitions, captions, and aspect ratios — plus voice recorder, waveform viewer, and SRT/VTT subtitles.",
    accent: "#7c3aed",
    toolCount: 19,
    highlights: ["Timeline Video Editor", "Voice Recorder", "Audio Waveform", "SRT ↔ VTT"],
    keywords: ["video", "editor", "timeline", "capcut", "audio", "mp4", "mp3", "wav", "trim", "cut", "gif", "voice", "recorder", "waveform", "srt", "vtt", "subtitle"],
  },
  {
    slug: "docs",
    title: "Docs, CV & OCR",
    shortDesc: "CV/Resume/Letter Builder with photo, Word, Excel, scanner & OCR.",
    description:
      "25 live CV, Resume & Letter templates with profile photo upload/crop/PDF export, 29 office & data editors, offline OCR (tesseract.js), and camera document scanner.",
    accent: "#2563eb",
    toolCount: 56,
    highlights: ["CV / Resume / Letters", "Doc & Sheet Editors", "Offline OCR", "Doc Scanner"],
    keywords: ["word", "docx", "excel", "xlsx", "csv", "json", "xml", "markdown", "ocr", "scan", "resume", "cv", "cover letter", "letter", "career"],
  },
  {
    slug: "design",
    title: "Creative Design",
    shortDesc: "Print & Promo, NagaFrame, NagaCraft & NagaWire prototyping.",
    description:
      "Full browser design ecosystem uniting Print & Promo templates, NagaFrame rapid layouts & brand kits, NagaCraft layers/blend modes/filters/clone tools, and NagaWire screen-to-screen prototyping.",
    accent: "#db2777",
    toolCount: 18,
    highlights: ["Print & Promo", "NagaFrame Layouts", "NagaCraft Layers", "NagaWire Prototype"],
    keywords: ["design", "nagaframe", "nagacraft", "nagawire", "nagapulse", "prototype", "wireframe", "canvas", "poster", "flyer", "banner", "meme", "collage", "sticker", "business card", "id card", "certificate", "invitation", "whatsapp", "instagram", "tiktok", "youtube", "layers", "svg"],
  },
  {
    slug: "qr",
    title: "QR & Barcode",
    shortDesc: "URL, Wi-Fi, vCard, WhatsApp QR, bulk ZIP, barcodes & reader.",
    description:
      "Generate branded QR codes (URL, Text, Wi-Fi, Email, Phone, SMS, vCard, WhatsApp, Location, Event), bulk QR ZIP exports, 1D barcodes (EAN/CODE128/UPC), and decode QR images.",
    accent: "#16a34a",
    toolCount: 14,
    highlights: ["10 QR Types", "Bulk QR ZIP", "Barcode Studio", "Image/Cam Reader"],
    keywords: ["qr", "qrcode", "barcode", "wifi", "vcard", "whatsapp", "ean", "code128", "scanner", "reader", "bulk"],
  },
  {
    slug: "dev",
    title: "Developer & Code",
    shortDesc: "12-language CodeMirror editor, formatters, regex, JWT & hash.",
    description:
      "Full browser code editor supporting HTML, CSS, JS, TS, JSON, XML, SQL, Python, Markdown, YAML, PHP & Bash with live preview, plus formatters, encoders, regex, JWT, UUID, hashes & CSS generators.",
    accent: "#09090b",
    toolCount: 24,
    highlights: ["12-Language Editor", "Live Preview", "Format & Minify", "Regex / JWT / Hash"],
    keywords: ["code", "editor", "html", "css", "javascript", "typescript", "json", "xml", "sql", "python", "yaml", "php", "bash", "regex", "jwt", "base64", "uuid", "md5", "sha256", "diff"],
  },
  {
    slug: "files",
    title: "File Management",
    shortDesc: "ZIP, TAR/GZIP, bulk rename, split/merge, hash & duplicates.",
    description:
      "Manage files securely with ZIP creator & extractor, pure-JS TAR/GZIP extractor, bulk renaming, binary file splitter/merger, MD5/SHA checksum verifier, duplicate finder, and folder tree builder.",
    accent: "#d97706",
    toolCount: 8,
    highlights: ["ZIP & TAR/GZIP", "Bulk Renamer", "Hash Verifier", "Duplicate Finder"],
    keywords: ["zip", "tar", "gzip", "archive", "extract", "rename", "split", "hash", "checksum", "md5", "sha256", "duplicate", "folder", "tree"],
  },
  {
    slug: "text",
    title: "Text & Writing",
    shortDesc: "Counters, case, slug, sort, deduplicate, diff & Text to PDF.",
    description:
      "Fast writing helpers for word/character/reading-time counts, case & URL slug conversions, line sorting, deduplication, whitespace cleaning, text diffing, Markdown↔HTML, and Text to PDF/Image.",
    accent: "#4f46e5",
    toolCount: 11,
    highlights: ["Word Counter", "Case & Slug", "Line Diff", "Text to PDF/PNG"],
    keywords: ["text", "word", "counter", "case", "slug", "reverse", "sort", "deduplicate", "whitespace", "diff", "markdown", "html"],
  },
  {
    slug: "business",
    title: "Business & Productivity",
    shortDesc: "Invoices, receipts, quotes, VAT/profit, dates & daily planner.",
    description:
      "Generate professional PDF invoices, receipts, quotations, and purchase orders; compute VAT, profit margins, payroll, expenses, dates & working days; organize daily checklists locally.",
    accent: "#059669",
    toolCount: 12,
    highlights: ["Invoice & Receipt PDF", "Profit & VAT", "Date & Age Calc", "Daily Planner"],
    keywords: ["invoice", "receipt", "quotation", "purchase order", "vat", "profit", "margin", "discount", "payroll", "expense", "unit", "date", "age", "planner", "checklist"],
  },
  {
    slug: "education",
    title: "Education & Student",
    shortDesc: "Scientific & fraction math, GPA, periodic table & citations.",
    description:
      "All-in-one study desk with standard/scientific, fraction, percentage & geometry calculators, GPA/CGPA calculator, interactive periodic table + molecular weight, study timetable, flashcards, and citations.",
    accent: "#9333ea",
    toolCount: 11,
    highlights: ["Scientific & GPA", "Periodic Table", "Flashcards", "Citation Builder"],
    keywords: ["education", "student", "calculator", "scientific", "fraction", "geometry", "gpa", "cgpa", "periodic table", "chemistry", "molecular", "timetable", "flashcards", "citation", "apa", "mla"],
  },
  {
    slug: "diagrams",
    title: "NagaDiagram Studio",
    shortDesc: "Flowchart, ERD, UML, Use Case, DFD/Context, IPO, BPMN & Engineering.",
    description:
      "Complete client-side System Analysis & Engineering diagramming studio: Flowchart, ERD (Weak Entity & Crow's Foot), UML Suite (Class/Sequence/Activity/State/Component/Deployment), Use Case, DFD/Context/Identify, IPO, Swimlane/BPMN, Microservices, Network, IEEE Logic Gates & Gantt/PERT.",
    accent: "#0284c7",
    toolCount: 8,
    highlights: ["Flowchart & ERD", "UML & Use Case", "DFD, IPO & BPMN", "Logic Gates & PERT"],
    keywords: ["diagram", "nagadiagram", "flowchart", "erd", "uml", "use case", "dfd", "context", "ipo", "swimlane", "bpmn", "engineering", "logic gates", "gantt", "pert", "mermaid", "architecture", "system analysis"],
  },
];

export const TOOL_REGISTRY: ToolRegistryItem[] = [
  // PDF Studio
  { id: "pdf-merge", studio: "pdf", title: "Merge PDF", description: "Combine multiple PDFs into one ordered file.", href: "/studio/pdf#pdf-suite/merge-pdf", keywords: ["merge", "combine", "join", "pdf"], popular: true },
  { id: "pdf-split", studio: "pdf", title: "Split PDF", description: "Extract page ranges or split pages apart.", href: "/studio/pdf#pdf-suite/split-pdf", keywords: ["split", "extract", "pages", "pdf"] },
  { id: "pdf-compress", studio: "pdf", title: "Compress PDF", description: "Shrink PDF file size locally.", href: "/studio/pdf#pdf-suite/compress-pdf", keywords: ["compress", "shrink", "reduce", "size", "pdf"], popular: true },
  { id: "pdf-rotate", studio: "pdf", title: "Rotate PDF Pages", description: "Turn individual or all PDF pages 90/180/270°.", href: "/studio/pdf#pdf-suite/rotate-pdf", keywords: ["rotate", "orientation", "pdf"] },
  { id: "pdf-sign", studio: "pdf", title: "Sign PDF", description: "Draw or place a signature onto any PDF page.", href: "/studio/pdf#pdf-suite/sign-pdf", keywords: ["sign", "signature", "pdf"] },
  { id: "pdf-watermark", studio: "pdf", title: "Watermark PDF", description: "Stamp text or logo marks across PDF pages.", href: "/studio/pdf#pdf-suite/watermark-pdf", keywords: ["watermark", "stamp", "pdf"] },
  { id: "pdf-protect", studio: "pdf", title: "Protect / Unlock PDF", description: "Lock or unlock authorized PDF files.", href: "/studio/pdf#pdf-suite/protect-pdf", keywords: ["protect", "password", "lock", "unlock", "pdf"] },
  { id: "pdf-to-image", studio: "pdf", title: "PDF to JPG / PNG", description: "Export every PDF page as crisp images.", href: "/studio/pdf#pdf-suite/pdf-to-jpg", keywords: ["pdf", "jpg", "png", "image", "export"] },
  { id: "pdf-pub-transfer", studio: "pdf", title: "PDF ↔ PUB Transfer", description: "Export PDF as open .pub package or extract .pub text to PDF.", href: "/studio/pdf#pub-transfer", keywords: ["pdf", "pub", "publisher", "convert", "transfer", "publishing"], popular: true },
  { id: "images-to-pdf", studio: "pdf", title: "Images to PDF", description: "Convert JPG, PNG, WEBP, HEIC to PDF.", href: "/studio/pdf#pdf-suite/jpg-to-pdf", keywords: ["jpg", "png", "heic", "images", "pdf"], popular: true },
  { id: "pdf-numbers", studio: "pdf", title: "Add Page Numbers", description: "Insert clean page numbers, headers & footers.", href: "/studio/pdf#pdf-suite/page-numbers", keywords: ["numbers", "header", "footer", "pdf"] },

  // Image Studio
  { id: "img-convert", studio: "image", title: "Image Format Converter", description: "Convert JPG, PNG, WEBP, AVIF, HEIC, SVG, GIF.", href: "/studio/image#image-converter", keywords: ["convert", "jpg", "png", "webp", "avif", "heic", "svg", "gif"], popular: true },
  { id: "img-compress-kb", studio: "image", title: "Compress Image (Target KB)", description: "Shrink photos to an exact KB target size.", href: "/studio/image#compress-target-kb", keywords: ["compress", "kb", "shrink", "image", "photo"], popular: true },
  { id: "img-resize", studio: "image", title: "Resize Image", description: "Resize images by px, % or aspect ratio.", href: "/studio/image#resize-image", keywords: ["resize", "dimensions", "width", "height", "image"], popular: true },
  { id: "img-crop", studio: "image", title: "Crop, Rotate & Flip", description: "Trim edges, rotate 90°, or flip horizontally/vertically.", href: "/studio/image#crop-image", keywords: ["crop", "rotate", "flip", "image"] },
  { id: "img-filters", studio: "image", title: "Filters & Adjustments", description: "Brightness, contrast, saturation, blur, sharpen, pixelate.", href: "/studio/image#photo-filters", keywords: ["filter", "brightness", "contrast", "blur", "sharpen", "grayscale"] },
  { id: "img-exif", studio: "image", title: "EXIF Viewer & Remover", description: "Inspect and strip hidden camera/GPS metadata.", href: "/studio/image#exif-remover", keywords: ["exif", "metadata", "gps", "strip", "privacy"] },
  { id: "img-base64", studio: "image", title: "Image ↔ Base64", description: "Encode images to data URLs or decode Base64.", href: "/studio/image#image-to-base64", keywords: ["base64", "data url", "encode", "decode"] },
  { id: "img-watermark", studio: "image", title: "Image Watermark & Border", description: "Add text/logo watermarks, borders & rounded corners.", href: "/studio/image#image-watermark", keywords: ["watermark", "border", "rounded corners", "image"] },

  // Passport & ID Photo
  { id: "id-passport", studio: "passport", title: "Passport Photo Maker", description: "Create 35×45mm, 2×2 in, 51×51mm or custom ID photos.", href: "/studio/passport#passport-photo-maker", keywords: ["passport", "id", "35x45", "2x2", "photo"], popular: true },
  { id: "id-visa", studio: "passport", title: "Visa & Student ID Photo", description: "Exact visa, employee, and student card sizes.", href: "/studio/passport#visa-photo-maker", keywords: ["visa", "student", "employee", "id"] },
  { id: "id-bg-swap", studio: "passport", title: "ID Background Color Swap", description: "Set white, blue, red, or gray ID background.", href: "/studio/passport#id-background-swap", keywords: ["background", "white", "blue", "id", "passport"] },
  { id: "id-print-sheet", studio: "passport", title: "A4 / 4R / 5R / 6R Print Sheet", description: "Tile multiple ID photos with cut marks for printing.", href: "/studio/passport#print-sheet-generator", keywords: ["print", "sheet", "a4", "4r", "5r", "6r", "cut marks"] },

  // Video & Audio
  { id: "media-timeline-editor", studio: "media", title: "Timeline Video Editor", description: "Multi-track video, captions, audio, split, speed, transitions & adaptive export.", href: "/studio/media#timeline", keywords: ["video", "editor", "timeline", "capcut", "reels", "tiktok", "trim", "split", "captions", "speed", "transitions"], popular: true },
  { id: "media-trim", studio: "media", title: "Video Trim, Resize & Convert", description: "Trim, crop, mute, speed-adjust & convert video locally.", href: "/studio/media#studio", keywords: ["video", "trim", "cut", "resize", "convert", "mute", "speed"] },
  { id: "media-audio", studio: "media", title: "Audio Recorder & Waveform", description: "Record voice, view waveform, adjust volume, fade & trim.", href: "/studio/media#audio-tools", keywords: ["audio", "recorder", "voice", "waveform", "trim", "volume", "fade"] },
  { id: "media-srt-vtt", studio: "media", title: "SRT ↔ VTT Subtitle Converter", description: "Convert subtitle files between SRT and WebVTT.", href: "/studio/media#subtitle-tools", keywords: ["srt", "vtt", "subtitle", "captions", "convert"] },
  { id: "media-frames", studio: "media", title: "Video Frame & Thumbnail Extractor", description: "Capture crisp PNG/JPG frames from any video.", href: "/studio/media#frame-tools", keywords: ["frame", "thumbnail", "screenshot", "video"] },

  // Docs, CV & OCR
  { id: "docs-cv-builder", studio: "docs", title: "CV Builder (8 Templates + Photo)", description: "Build corporate, ATS, academic, creative & graduate CVs with photo crop & PDF export.", href: "/studio/docs?tab=cv", keywords: ["cv", "curriculum vitae", "builder", "photo", "pdf", "job", "ats", "graduate"], popular: true },
  { id: "docs-resume-builder", studio: "docs", title: "Resume Builder (5 Templates)", description: "Chronological, functional, hybrid, federal & freelance resumes ready to print.", href: "/studio/docs?tab=resume", keywords: ["resume", "builder", "chronological", "functional", "hybrid", "freelance"] },
  { id: "docs-letter-builder", studio: "docs", title: "Official Letters Engine (12 Rules)", description: "Block, Modified & Semi-Block layouts, dual addresses, REF/VIA/CC & draw/upload/typed signatures.", href: "/studio/docs?tab=letters", keywords: ["letter", "letters", "barua", "cover letter", "resignation", "application", "scholarship", "internship", "visa", "recommendation", "business", "signature", "stamp", "official letter", "pro letters"], popular: true },
  { id: "docs-editors", studio: "docs", title: "Word, Sheet & Markdown Editors", description: "Edit TXT, RTF, Markdown, HTML & spreadsheets.", href: "/studio/docs?tab=office&preset=word-editor", keywords: ["word", "docx", "markdown", "html", "rtf", "editor"] },
  { id: "docs-csv-xlsx", studio: "docs", title: "CSV ↔ Excel Converter", description: "View CSV tables and convert between CSV & XLSX.", href: "/studio/docs?tab=office&preset=csv-to-excel", keywords: ["csv", "excel", "xlsx", "table", "convert"] },
  { id: "docs-ocr", studio: "docs", title: "Offline OCR Text Extractor", description: "Extract text from photos using tesseract.js.", href: "/studio/docs?tab=ocr", keywords: ["ocr", "extract text", "scan", "receipt", "image"], popular: true },
  { id: "docs-scanner", studio: "docs", title: "Camera Document Scanner", description: "Capture pages with your camera and save to PDF/JPG.", href: "/studio/docs?tab=scanner", keywords: ["camera", "scan", "document", "pdf", "jpg"] },

  // Creative Design
  { id: "design-canvas", studio: "design", title: "NagaFrame · NagaCraft · NagaWire", description: "Separated Print & Promo, NagaFrame brand layouts, NagaCraft pixel layers/blend modes, and NagaWire multi-device prototyping.", href: "/studio/design?tab=frame", keywords: ["design", "nagaframe", "nagacraft", "nagawire", "nagapulse", "prototype", "wireframe", "layers", "blend", "canvas", "banner", "flyer", "poster", "business card", "id card", "certificate", "invitation", "thumbnail", "instagram", "tiktok", "svg", "css"], popular: true },
  { id: "design-fabric-canvas", studio: "design", title: "Quick Vector Canvas", description: "Fast object-based canvas editor for quick posters, stickers & print graphics.", href: "/studio/design?tab=canvas", keywords: ["vector", "quick canvas", "poster", "sticker", "print"] },
  { id: "design-print-cards", studio: "design", title: "Business Card & Certificate Maker", description: "Design cards & certificates and export A4 print sheets with cut guides.", href: "/studio/design?tab=frame&preset=cards", keywords: ["business card", "certificate", "id card", "print sheet", "a4"] },
  { id: "design-meme", studio: "design", title: "Meme & Quote Poster Maker", description: "Create memes, quote posters, flyers & social graphics.", href: "/studio/design?tab=quick&preset=meme", keywords: ["meme", "poster", "flyer", "quote", "social"] },
  { id: "design-nagawire", studio: "design", title: "NagaWire Flow & Device Prototype", description: "Connect multi-screen UI flows, preview animations, test exact phone/tablet/watch shells, import .nagawire / JSON / SVG, and export .nagawire.", href: "/studio/design?tab=wire", keywords: ["nagawire", "wire", "flow", "prototype", "device", "iphone", "android", "watch", "fig", "nwire"], popular: true },
  { id: "design-collage", studio: "design", title: "Photo Collage & Grid", description: "Combine 2–4+ photos into balanced print or social grids.", href: "/studio/design?tab=frame&preset=collage", keywords: ["collage", "grid", "layout", "photo"] },
  { id: "design-sticker", studio: "design", title: "Sticker & Status Framer", description: "Build 512×512 stickers & 9:16 vertical status frames.", href: "/studio/design?tab=quick&preset=sticker", keywords: ["sticker", "status", "whatsapp", "9:16"] },

  // System Analysis & Design Diagrams (NagaDiagram)
  { id: "diag-flowchart", studio: "diagrams", title: "NagaDiagram Flowchart Studio", description: "Build Start/End, Process, Decision & I/O flowcharts with rule checks and Mermaid export.", href: "/studio/diagrams?tab=flowchart", keywords: ["flowchart", "diagram", "process", "decision", "nagadiagram", "mermaid"], popular: true },
  { id: "diag-erd", studio: "diagrams", title: "ERD Database Schema Diagram", description: "Design entities with PK/FK attributes and 1:1, 1:N, M:N Crow's Foot relationships.", href: "/studio/diagrams?tab=erd", keywords: ["erd", "database", "entity", "relationship", "pk", "fk", "sql"] },
  { id: "diag-uml", studio: "diagrams", title: "UML Class & Sequence Studio", description: "Model classes, lifelines, states, components & deployment nodes.", href: "/studio/diagrams?tab=uml", keywords: ["uml", "class", "sequence", "state", "component", "architecture"] },
  { id: "diag-usecase", studio: "diagrams", title: "Use Case Diagram Builder", description: "System boundaries, actors, use cases, <<include>> & <<extend>> links.", href: "/studio/diagrams?tab=use-case", keywords: ["use case", "use-case", "actor", "boundary", "include", "extend"] },
  { id: "diag-dfd", studio: "diagrams", title: "DFD / Context / Identify Map", description: "Data Flow diagrams (External Entities, Processes, Data Stores, Context/Level-0).", href: "/studio/diagrams?tab=dfd", keywords: ["dfd", "context", "data flow", "identify", "level 0"] },
  { id: "diag-ipo", studio: "diagrams", title: "IPO Input-Process-Output Builder", description: "Structured Input → Process → Output cards and pipelines.", href: "/studio/diagrams?tab=ipo", keywords: ["ipo", "input", "process", "output", "system"] },
  { id: "diag-swimlane", studio: "diagrams", title: "Swimlane & BPMN Builder", description: "Horizontal & vertical role lanes, Start/End events & BPMN gateways.", href: "/studio/diagrams?tab=swimlane", keywords: ["swimlane", "bpmn", "lane", "gateway", "process"] },
  { id: "diag-engineering", studio: "diagrams", title: "Engineering, Logic Gates & Gantt/PERT", description: "Microservices, CDN/LB/Queue/Cache/DB, Router/Firewall/Subnet, IEEE AND/OR/NOT/NAND/NOR/XOR gates, Gantt & PERT.", href: "/studio/diagrams?tab=engineering", keywords: ["engineering", "microservices", "network", "firewall", "router", "logic gate", "and", "or", "not", "nand", "nor", "xor", "gantt", "pert", "architecture", "cad"], popular: true },

  // QR & Barcode
  { id: "qr-generator", studio: "qr", title: "QR Code Generator", description: "URL, Wi-Fi, vCard, WhatsApp, SMS, Email, Event QR.", href: "/studio/qr", keywords: ["qr", "wifi", "vcard", "whatsapp", "url", "event"], popular: true },
  { id: "qr-barcode", studio: "qr", title: "Barcode Generator", description: "Generate CODE128, EAN-13, UPC, CODE39 & ITF barcodes.", href: "/studio/qr#barcode", keywords: ["barcode", "ean", "upc", "code128", "code39"] },
  { id: "qr-bulk", studio: "qr", title: "Bulk QR Generator (ZIP)", description: "Turn a list of links/codes into a ZIP of QR PNGs.", href: "/studio/qr#bulk", keywords: ["bulk", "batch", "qr", "zip"] },
  { id: "qr-reader", studio: "qr", title: "QR Image & Camera Reader", description: "Decode QR codes from uploaded images or webcam.", href: "/studio/qr#reader", keywords: ["qr", "scan", "decode", "reader", "camera"] },

  // Developer & Code
  { id: "dev-code-editor", studio: "dev", title: "Multi-Language Code Editor", description: "Edit 12 languages with syntax highlight & live preview.", href: "/studio/dev#editor", keywords: ["code", "editor", "html", "css", "js", "ts", "python", "sql", "php", "bash", "json", "xml", "yaml", "markdown"], popular: true },
  { id: "dev-formatter", studio: "dev", title: "JSON / XML / YAML Formatter", description: "Format, validate, minify & convert JSON, XML, YAML.", href: "/studio/dev#formatters", keywords: ["json", "xml", "yaml", "format", "minify", "validate", "prettify"], popular: true },
  { id: "dev-encoders", studio: "dev", title: "Base64, URL & HTML Entities", description: "Encode and decode Base64, URLs & HTML entities.", href: "/studio/dev#encoders", keywords: ["base64", "url", "encode", "decode", "html entities"] },
  { id: "dev-security", studio: "dev", title: "UUID, Password & Hash Generator", description: "Generate UUIDv4, strong passwords, MD5, SHA-1, SHA-256.", href: "/studio/dev#security", keywords: ["uuid", "password", "md5", "sha1", "sha256", "hash"] },
  { id: "dev-css", studio: "dev", title: "Color Picker & CSS Generators", description: "HEX/RGB/HSL converter, gradients, shadows & radius.", href: "/studio/dev#css", keywords: ["color", "hex", "rgb", "hsl", "gradient", "shadow", "radius", "css"] },
  { id: "dev-tools", studio: "dev", title: "Regex, JWT, Timestamp & Diff", description: "Test regex, decode JWT tokens, Unix time & code diff.", href: "/studio/dev#utils", keywords: ["regex", "jwt", "timestamp", "unix", "diff"] },

  // File Management
  { id: "files-zip", studio: "files", title: "ZIP Creator & Extractor", description: "Compress files to ZIP or inspect/extract archives.", href: "/studio/files#zip", keywords: ["zip", "archive", "compress", "extract", "unzip"], popular: true },
  { id: "files-tar", studio: "files", title: "TAR / GZIP Extractor", description: "Decompress .gz and .tar archives in your browser.", href: "/studio/files#tar", keywords: ["tar", "gzip", "gz", "tgz", "extract"] },
  { id: "files-rename", studio: "files", title: "Bulk File Renamer", description: "Prefix, suffix, replace, and number files in a ZIP.", href: "/studio/files#rename", keywords: ["rename", "bulk", "batch", "prefix", "suffix"] },
  { id: "files-hash", studio: "files", title: "File Hash & Checksum Verifier", description: "Compute MD5, SHA-1, SHA-256 & SHA-512 locally.", href: "/studio/files#hash", keywords: ["hash", "checksum", "md5", "sha256", "verify"] },
  { id: "files-split", studio: "files", title: "File Splitter & Merger", description: "Split big files into parts or merge parts back.", href: "/studio/files#split", keywords: ["split", "merge", "chunk", "binary"] },
  { id: "files-dupes", studio: "files", title: "Duplicate Finder & Tree Builder", description: "Detect identical files by hash & generate folder trees.", href: "/studio/files#analyze", keywords: ["duplicate", "metadata", "size", "folder", "tree"] },

  // Text & Writing
  { id: "text-counter", studio: "text", title: "Word & Reading Time Counter", description: "Count words, chars, sentences, paragraphs & read time.", href: "/studio/text#counter", keywords: ["word", "character", "sentence", "paragraph", "reading time"] },
  { id: "text-transform", studio: "text", title: "Case, Slug, Sort & Deduplicate", description: "Change case, make slugs, reverse, sort & clean spaces.", href: "/studio/text#transform", keywords: ["case", "uppercase", "lowercase", "slug", "sort", "deduplicate", "reverse", "whitespace"] },
  { id: "text-diff", studio: "text", title: "Text Diff Checker", description: "Compare two texts line by line with highlights.", href: "/studio/text#diff", keywords: ["diff", "compare", "text"] },
  { id: "text-export", studio: "text", title: "Markdown ↔ HTML & Text to PDF", description: "Convert Markdown/HTML and export text as PDF or PNG.", href: "/studio/text#export", keywords: ["markdown", "html", "text to pdf", "text to image"] },

  // Business & Productivity
  { id: "biz-invoice", studio: "business", title: "Invoice & Receipt PDF Maker", description: "Create invoices, receipts, quotes & purchase orders.", href: "/studio/business#documents", keywords: ["invoice", "receipt", "quotation", "po", "pdf"], popular: true },
  { id: "biz-finance", studio: "business", title: "Profit, VAT & Payroll Calculator", description: "Calculate margins, tax/VAT, discounts, payroll & expenses.", href: "/studio/business#finance", keywords: ["profit", "vat", "tax", "discount", "payroll", "expense", "percentage"] },
  { id: "biz-dates", studio: "business", title: "Unit, Date, Age & Workdays", description: "Convert units and count days, age, or business days.", href: "/studio/business#dates", keywords: ["unit", "date", "age", "time", "working days"] },
  { id: "biz-planner", studio: "business", title: "Daily Planner & Checklist", description: "Private localStorage task list and daily schedule.", href: "/studio/business#planner", keywords: ["planner", "task", "checklist", "todo"] },

  // Education & Student
  { id: "edu-citations", studio: "education", title: "Citations & References Engine", description: "APA 6th/7th, MLA 9th, Chicago, Harvard & IEEE in-text + auto-sorted bibliographies.", href: "/studio/education?tab=citations", keywords: ["citation", "apa", "mla", "chicago", "harvard", "ieee", "bibtex", "ris", "bibliography", "references"], popular: true },
  { id: "edu-exam", studio: "education", title: "Teacher Exam Builder", description: "Build multi-section exams (MCQ, True/False, Matching, Essay, Calc) with marking scheme & PDF export.", href: "/studio/education?tab=exam", keywords: ["exam", "exams", "quiz", "teacher", "marking scheme", "questions", "test", "pdf"] },
  { id: "edu-book", studio: "education", title: "Book Authoring Studio", description: "Multi-chapter book writer with auto TOC, footnotes, Roman/Arabic numbering & A5/B5/A4/6×9\" trims.", href: "/studio/education?tab=book", keywords: ["book", "books", "author", "chapters", "toc", "footnotes", "manuscript", "pdf"] },
  { id: "edu-calc", studio: "education", title: "Scientific, Fraction & Geometry Calc", description: "Standard, scientific, fraction, percent & area/volume math.", href: "/studio/education?tab=calc", keywords: ["calculator", "scientific", "fraction", "percentage", "geometry"] },
  { id: "edu-gpa", studio: "education", title: "GPA / CGPA Calculator", description: "Compute semester GPA and cumulative CGPA.", href: "/studio/education?tab=gpa", keywords: ["gpa", "cgpa", "grade", "student"] },
  { id: "edu-chem", studio: "education", title: "Periodic Table & Molar Mass", description: "Interactive elements lookup & molecular weight calculator.", href: "/studio/education?tab=chemistry", keywords: ["periodic table", "element", "chemistry", "molecular weight"] },
  { id: "edu-study", studio: "education", title: "Flashcards & Quick Cite", description: "Flip cards saved locally & quick APA/MLA/Chicago citation preview.", href: "/studio/education?tab=study", keywords: ["timetable", "flashcards", "citation", "bibliography", "apa", "mla"] },
];

export const POPULAR_TOOL_IDS = [
  "pdf-merge",
  "pdf-pub-transfer",
  "pdf-compress",
  "docs-cv-builder",
  "media-timeline-editor",
  "design-canvas",
  "img-compress-kb",
  "img-resize",
  "id-passport",
  "qr-generator",
  "dev-code-editor",
  "dev-formatter",
  "docs-ocr",
  "biz-invoice",
];

export function getStudioBySlug(slug: string): StudioMeta | undefined {
  return STUDIOS.find((s) => s.slug === slug);
}

export function getToolsByStudio(slug: StudioSlug): ToolRegistryItem[] {
  return TOOL_REGISTRY.filter((t) => t.studio === slug);
}

export function getTotalToolCount(): number {
  return STUDIOS.reduce((acc, s) => acc + s.toolCount, 0);
}

export function getLocalizedTool(
  tool: ToolRegistryItem,
  locale: AppLocale
): { title: string; description: string } {
  if (locale === "en") {
    return { title: tool.title, description: tool.description };
  }
  const override = TOOL_TRANSLATIONS[tool.id]?.[locale];
  return {
    title: override?.title ?? tool.title,
    description: override?.description ?? tool.description,
  };
}
