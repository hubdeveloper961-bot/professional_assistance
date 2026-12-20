export type CeoFactCategory =
  | "identity"
  | "privacy"
  | "studios"
  | "tech"
  | "global"
  | "ux"
  | "support";

export interface CeoFact {
  id: number;
  category: CeoFactCategory;
  question: string;
  answer: string;
  keywords: string[];
}

export const CEO_FACT_CATEGORIES: CeoFactCategory[] = [
  "identity",
  "privacy",
  "studios",
  "tech",
  "global",
  "ux",
  "support",
];

/**
 * 101 instant-searchable facts about the CEO, Founder & Lead Architect (Nickson H. Saidi)
 * and the NagaFile 100% free client-side digital toolkit.
 */
export const CEO_FACTS_101: CeoFact[] = [
  // Identity & Leadership (1–15)
  { id: 1, category: "identity", question: "Who is the CEO and founder of NagaFile?", answer: "Nickson H. Saidi — CEO, Founder & Lead Architect of NagaFile.", keywords: ["ceo", "founder", "nickson", "owner", "creator"] },
  { id: 2, category: "identity", question: "Where is the CEO based?", answer: "Dar es Salaam, Tanzania.", keywords: ["location", "city", "tanzania", "dar es salaam", "africa"] },
  { id: 3, category: "identity", question: "What is Nickson H. Saidi's primary role?", answer: "CEO, Founder & Lead Architect leading product design, architecture, and browser engineering.", keywords: ["role", "title", "architect", "leader"] },
  { id: 4, category: "identity", question: "Why was NagaFile created?", answer: "To give everyone—students, freelancers, offices, and creators—fast, private, zero-cost digital tools right inside any browser.", keywords: ["mission", "purpose", "why", "vision"] },
  { id: 5, category: "identity", question: "What is the official website of NagaFile?", answer: "https://nagafile.vercel.app/", keywords: ["website", "url", "domain", "link"] },
  { id: 6, category: "identity", question: "Is NagaFile independently built and led?", answer: "Yes, designed and architected independently with a strict focus on speed, trust, and universal access.", keywords: ["independent", "leadership", "built"] },
  { id: 7, category: "identity", question: "What does the founder value most in product design?", answer: "Clarity within 3 seconds, zero friction, zero dark patterns, and respectful performance on every device.", keywords: ["design", "values", "philosophy", "clarity"] },
  { id: 8, category: "identity", question: "Who should partners contact for collaborations?", answer: "Reach Nickson H. Saidi directly at hubdeveloper961@gmail.com or via LinkedIn.", keywords: ["partners", "collaboration", "business", "contact"] },
  { id: 9, category: "identity", question: "Does the CEO maintain a public LinkedIn profile?", answer: "Yes: linkedin.com/in/nickson-hamisi-1719a0441.", keywords: ["linkedin", "profile", "network", "social"] },
  { id: 10, category: "identity", question: "Can visitors verify the creator attribution inside the app?", answer: "Yes, it is permanently visible on Home, /ceo, /about, and in the global Footer.", keywords: ["attribution", "footer", "about", "ceo"] },
  { id: 11, category: "identity", question: "What are the CEO's fallback avatar initials?", answer: "NHS (Nickson H. Saidi).", keywords: ["initials", "nhs", "avatar"] },
  { id: 12, category: "identity", question: "Who approves the zero-upload architecture standard?", answer: "Nickson H. Saidi enforces 100% client-side execution as a non-negotiable engineering rule.", keywords: ["standard", "architecture", "rule"] },
  { id: 13, category: "identity", question: "Is NagaFile built to replace dozens of paid utility sites?", answer: "Yes—12 focused studios unified in one fast, watermark-free toolkit.", keywords: ["replace", "unified", "all-in-one"] },
  { id: 14, category: "identity", question: "What is the long-term vision for NagaFile?", answer: "To remain the world's most approachable, free, private browser toolkit across Africa and globally.", keywords: ["vision", "future", "global", "africa"] },
  { id: 15, category: "identity", question: "Where can executives read all 101 highlights at once?", answer: "Visit the dedicated /ceo page for the full searchable index of 101 facts.", keywords: ["executives", "101", "ceo page"] },

  // Privacy & Zero-Cost (16–30)
  { id: 16, category: "privacy", question: "Are files ever uploaded to a server?", answer: "Never. Every file is read and processed strictly in your browser memory.", keywords: ["upload", "server", "privacy", "local"] },
  { id: 17, category: "privacy", question: "Does NagaFile cost money or require a subscription?", answer: "No. It is 100% free forever with zero subscriptions or paywalls.", keywords: ["free", "price", "cost", "subscription", "paywall"] },
  { id: 18, category: "privacy", question: "Do I need to create an account or log in?", answer: "No accounts, passwords, or email sign-ups are required.", keywords: ["account", "login", "signup", "register"] },
  { id: 19, category: "privacy", question: "Are there watermarks on exported files?", answer: "Never. All exported PDFs, images, cards, and invoices are 100% watermark-free.", keywords: ["watermark", "clean", "export"] },
  { id: 20, category: "privacy", question: "Are there daily usage limits or credit tokens?", answer: "No usage limits, no quotas, and no credit systems.", keywords: ["limits", "credits", "quota", "unlimited"] },
  { id: 21, category: "privacy", question: "Does NagaFile include any AI APIs or chatbots?", answer: "No. Strictly zero AI tools, zero remote LLM calls, and zero paid cloud services.", keywords: ["ai", "zero ai", "chatbot", "llm", "cloud"] },
  { id: 22, category: "privacy", question: "Are tracking cookies or ad pixels used?", answer: "No advertising trackers or third-party tracking cookies are embedded.", keywords: ["cookies", "ads", "tracking", "analytics"] },
  { id: 23, category: "privacy", question: "Where are my favorites and recent tools stored?", answer: "Strictly inside your own browser's localStorage.", keywords: ["storage", "localstorage", "favorites", "history"] },
  { id: 24, category: "privacy", question: "Can I wipe all local preferences in one click?", answer: "Yes, use 'Reset local data' on the /settings page.", keywords: ["reset", "delete", "clear", "wipe"] },
  { id: 25, category: "privacy", question: "Are camera scans sent to the cloud?", answer: "No. Camera document scanning converts frames to PDF/JPG directly on your device.", keywords: ["camera", "scan", "cloud"] },
  { id: 26, category: "privacy", question: "Is offline OCR private?", answer: "Yes, tesseract.js runs text recognition locally inside your browser.", keywords: ["ocr", "tesseract", "private"] },
  { id: 27, category: "privacy", question: "Are passwords generated by the Dev Studio ever logged?", answer: "No. Passwords and UUIDv4 values are generated locally using browser crypto APIs.", keywords: ["password", "uuid", "security", "logged"] },
  { id: 28, category: "privacy", question: "Can I strip hidden GPS and camera metadata from photos?", answer: "Yes, use the EXIF Viewer & Remover in Image Studio.", keywords: ["exif", "gps", "metadata", "strip"] },
  { id: 29, category: "privacy", question: "Are JWT tokens sent anywhere when decoded?", answer: "No. JWT decoding executes purely inside client-side JavaScript.", keywords: ["jwt", "token", "decode"] },
  { id: 30, category: "privacy", question: "Does NagaFile display 'Pro' badges or upsells?", answer: "Never. Every single studio and tool is unlocked for everyone.", keywords: ["pro", "upsell", "badges", "locked"] },

  // File Formats & Studios (31–48)
  { id: 31, category: "studios", question: "How many dedicated studios does NagaFile offer?", answer: "12 specialized studios covering documents, media, design, code, business, and study.", keywords: ["studios", "12", "count", "toolkit"] },
  { id: 32, category: "studios", question: "What PDF tools are included?", answer: "Merge, split, compress, rotate, crop, page numbers, watermark, sign, protect/unlock, forms, metadata, and JPG/PNG/HEIC ↔ PDF.", keywords: ["pdf", "merge", "split", "compress", "sign", "watermark"] },
  { id: 33, category: "studios", question: "Does NagaFile support PDF ↔ PUB workflows?", answer: "Yes, with structured open-container .pub export and best-effort client-side .pub → PDF text extraction plus clear compatibility notes.", keywords: ["pub", "publisher", "pdf", "transfer"] },
  { id: 34, category: "studios", question: "Which image formats are supported in Image Studio?", answer: "JPG, PNG, WEBP, AVIF, HEIC, SVG, and GIF conversions plus Base64 encoding.", keywords: ["image", "jpg", "png", "webp", "avif", "heic", "svg", "gif"] },
  { id: 35, category: "studios", question: "Can I compress a photo to an exact KB target?", answer: "Yes, Target KB compression iteratively tunes quality to match your exact size goal.", keywords: ["compress", "kb", "target", "photo"] },
  { id: 36, category: "studios", question: "What sizes does Passport & ID Photo Studio offer?", answer: "Passport, visa, student, employee, and custom dimensions with A4, 4R, 5R, and 6R print sheets.", keywords: ["passport", "visa", "id", "a4", "4r", "print"] },
  { id: 37, category: "studios", question: "Does Passport Studio note country differences?", answer: "Yes—it clearly reminds users that passport dimensions and requirements vary by country.", keywords: ["passport", "country", "requirements"] },
  { id: 38, category: "studios", question: "What can Video & Audio Studio do?", answer: "Trim, resize, speed-adjust, mute, extract frames, record voice, inspect waveforms, and convert SRT ↔ VTT subtitles.", keywords: ["video", "audio", "mp4", "mp3", "srt", "vtt", "waveform"] },
  { id: 39, category: "studios", question: "Which office formats are supported in Docs Studio?", answer: "TXT, RTF, Markdown, HTML, CSV ↔ Excel (XLSX), JSON/XML formatting, plus CV, invoice, and certificate PDFs.", keywords: ["docx", "xlsx", "csv", "excel", "markdown", "cv"] },
  { id: 40, category: "studios", question: "What can I build in Creative Design Studio?", answer: "Posters, flyers, banners, memes, collages, stickers (512×512), status frames (9:16), and cards.", keywords: ["design", "poster", "meme", "collage", "sticker"] },
  { id: 41, category: "studios", question: "Which QR code payloads are supported?", answer: "URL, Text, Wi-Fi, Email, Phone, SMS, vCard, Location, WhatsApp, and Calendar Events.", keywords: ["qr", "wifi", "vcard", "whatsapp", "sms", "event"] },
  { id: 42, category: "studios", question: "Can I generate barcodes and bulk QR ZIPs?", answer: "Yes—CODE128, EAN-13, UPC, CODE39, ITF barcodes plus batch QR export as ZIP.", keywords: ["barcode", "ean", "upc", "bulk", "zip"] },
  { id: 43, category: "studios", question: "Can NagaFile read existing QR codes?", answer: "Yes, upload an image or scan via webcam locally using jsQR.", keywords: ["qr", "reader", "scanner", "decode"] },
  { id: 44, category: "studios", question: "How many programming languages does the code editor support?", answer: "12 languages: HTML, CSS, JS, TS, JSON, XML, SQL, Python, Markdown, YAML, PHP, and Bash.", keywords: ["code", "editor", "12", "html", "python", "sql", "javascript"] },
  { id: 45, category: "studios", question: "Does File Management support TAR and GZIP?", answer: "Yes—ZIP creation/extraction, pure-JS TAR & GZIP extraction, bulk rename, split/merge, checksums, and duplicate detection.", keywords: ["zip", "tar", "gzip", "hash", "duplicate", "rename"] },
  { id: 46, category: "studios", question: "What writing utilities exist in Text Studio?", answer: "Word/character/reading-time counter, case & slug tools, sort, deduplicate, whitespace cleaner, diff, MD ↔ HTML, and Text → PDF/PNG.", keywords: ["text", "word", "counter", "slug", "diff", "markdown"] },
  { id: 47, category: "studios", question: "What Business & Productivity tools are built in?", answer: "PDF invoices, receipts, quotes, purchase orders, profit/VAT/discount/payroll calculators, date/workday math, and a local daily planner.", keywords: ["business", "invoice", "receipt", "vat", "profit", "planner"] },
  { id: 48, category: "studios", question: "What Education & Student tools are included?", answer: "Scientific, fraction & geometry calculators, GPA/CGPA calculator, periodic table + molar mass, study timetable, flashcards, and APA/MLA/Chicago citations.", keywords: ["education", "student", "gpa", "cgpa", "chemistry", "flashcards", "citation"] },

  // Browser Tech & Performance (49–62)
  { id: 49, category: "tech", question: "What framework powers NagaFile?", answer: "Next.js App Router with React 19, TypeScript, and Tailwind CSS.", keywords: ["nextjs", "react", "typescript", "tailwind", "stack"] },
  { id: 50, category: "tech", question: "Which libraries handle client-side PDFs?", answer: "pdf-lib, pdfjs-dist, and jsPDF run entirely in browser memory.", keywords: ["pdf-lib", "pdfjs", "jspdf", "library"] },
  { id: 51, category: "tech", question: "What powers the multi-language code editor?", answer: "CodeMirror 6 with language packs, One Dark theme, and a sandboxed live HTML/CSS/JS preview.", keywords: ["codemirror", "editor", "preview", "sandbox"] },
  { id: 52, category: "tech", question: "How does NagaFile handle file archiving locally?", answer: "JSZip plus native browser DecompressionStream for GZIP and a pure-JS TAR reader.", keywords: ["jszip", "decompressionstream", "gzip", "tar"] },
  { id: 53, category: "tech", question: "How are file hashes computed?", answer: "Native crypto.subtle computes SHA-1, SHA-256, and SHA-512; SparkMD5 computes MD5 locally.", keywords: ["hash", "sha256", "md5", "crypto"] },
  { id: 54, category: "tech", question: "Does NagaFile convert iPhone HEIC photos in-browser?", answer: "Yes, powered by client-side heic2any decoding.", keywords: ["heic", "iphone", "convert", "heic2any"] },
  { id: 55, category: "tech", question: "How does the holographic scan loader keep users reassured?", answer: "ScanProgressOverlay displays a live scanning beam, format transfer pill, elapsed timer, and dynamic 10s+ encouragement copy.", keywords: ["scan", "loader", "timer", "10s", "overlay"] },
  { id: 56, category: "tech", question: "Can long jobs be cancelled or run in the background?", answer: "Yes, ScanProgressOverlay provides both Cancel and Run in background actions.", keywords: ["cancel", "background", "job"] },
  { id: 57, category: "tech", question: "How is the ambient backdrop optimized for 60fps?", answer: "DraftGridBackdrop animates strictly GPU-composited transform and opacity layers.", keywords: ["backdrop", "60fps", "gpu", "draft grid"] },
  { id: 58, category: "tech", question: "Does NagaFile work as an installable Progressive Web App?", answer: "Yes, configured with manifest.webmanifest and multi-size branded icons including maskable 512×512.", keywords: ["pwa", "install", "manifest", "offline"] },
  { id: 59, category: "tech", question: "Does NagaFile keep working when the internet drops?", answer: "Yes, client-side tools continue operating locally with an automatic offline status indicator.", keywords: ["offline", "no internet", "local"] },
  { id: 60, category: "tech", question: "Are brand assets served without default Next.js icons?", answer: "Yes—all favicons, Apple Touch icon, PWA icons, and OG/Twitter cards use custom NagaFile brand assets in public/brand/.", keywords: ["favicon", "og", "brand", "logo", "icons"] },
  { id: 61, category: "tech", question: "What powers Excel and CSV conversion?", answer: "SheetJS (xlsx) parses and writes spreadsheets directly inside the browser.", keywords: ["xlsx", "sheetjs", "excel", "csv"] },
  { id: 62, category: "tech", question: "Is TypeScript strict mode enforced across translations?", answer: "Yes—every language JSON file is checked against MessageSchema at compile time for zero missing keys.", keywords: ["typescript", "i18n", "schema", "parity"] },

  // Global Reach & Languages (63–75)
  { id: 63, category: "global", question: "How many languages does NagaFile support?", answer: "10 complete languages: 5 African and 5 Global.", keywords: ["languages", "10", "i18n", "multilingual"] },
  { id: 64, category: "global", question: "Which 5 African languages are included?", answer: "Kiswahili (sw), Hausa (ha), Yorùbá (yo), Amharic (am), and isiZulu (zu).", keywords: ["african", "swahili", "hausa", "yoruba", "amharic", "zulu"] },
  { id: 65, category: "global", question: "Which 5 Global languages are included?", answer: "English (en), French (fr), Arabic (ar), Spanish (es), and Portuguese (pt).", keywords: ["global", "english", "french", "arabic", "spanish", "portuguese"] },
  { id: 66, category: "global", question: "Does Arabic automatically enable right-to-left (RTL) layout?", answer: "Yes—selecting Arabic switches document dir='rtl' and mirrors navigation and icons.", keywords: ["arabic", "rtl", "right-to-left"] },
  { id: 67, category: "global", question: "Are tool names and descriptions translated too?", answer: "Yes, every registry tool carries localized titles and descriptions across all 10 languages.", keywords: ["tool names", "localized", "translations"] },
  { id: 68, category: "global", question: "Does the selected language persist across visits?", answer: "Yes, stored locally in localStorage and applied instantly on page load.", keywords: ["persist", "language", "remember"] },
  { id: 69, category: "global", question: "How is the Language Switcher organized?", answer: "Glassmorphic searchable modal neatly grouped into African Languages (5) and Global Languages (5).", keywords: ["switcher", "modal", "search"] },
  { id: 70, category: "global", question: "Are scan overlay encouragement messages localized?", answer: "Yes, both 0–9s and 10s+ reassurance messages translate reactively in all 10 languages.", keywords: ["scan", "localized", "encouragement"] },
  { id: 71, category: "global", question: "Are developer credit buttons localized?", answer: "Yes—Email, Copy, LinkedIn, WhatsApp, and role labels adapt to the active language.", keywords: ["developer", "credit", "localized"] },
  { id: 72, category: "global", question: "What happens if a translation key is ever missing?", answer: "The deterministic t(key, vars) helper falls back cleanly: locale → English → key.", keywords: ["fallback", "helper", "missing key"] },
  { id: 73, category: "global", question: "Does NagaFile serve students and businesses across East Africa?", answer: "Yes—built in Dar es Salaam, Tanzania with first-class Kiswahili support and mobile-first speed.", keywords: ["east africa", "tanzania", "swahili", "students"] },
  { id: 74, category: "global", question: "Does NagaFile work on low-bandwidth connections?", answer: "Yes, zero file uploads mean zero bandwidth wasted sending documents to remote servers.", keywords: ["bandwidth", "slow internet", "data saving"] },
  { id: 75, category: "global", question: "Are canonical SEO URLs configured globally?", answer: "Yes, sitemap.xml, robots.txt, and OpenGraph cards strictly reference https://nagafile.vercel.app/.", keywords: ["seo", "sitemap", "robots", "canonical"] },

  // UX & Accessibility (76–88)
  { id: 76, category: "ux", question: "What screen sizes does NagaFile support?", answer: "Fluidly responsive from smartwatches (<= 280px) through phones, tablets, desktops, and ultrawide displays.", keywords: ["responsive", "watch", "mobile", "tablet", "desktop", "ultrawide"] },
  { id: 77, category: "ux", question: "Are any tools hidden on mobile or watch screens?", answer: "Never. Every studio and page is reachable via the mobile drawer, /, and /all-tools.", keywords: ["hidden", "mobile", "drawer", "discoverable"] },
  { id: 78, category: "ux", question: "Does NagaFile support both Light and Dark modes?", answer: "Yes, with instant switching and matching architectural draft grid & warm/gold/emerald glow palettes.", keywords: ["dark mode", "light mode", "theme"] },
  { id: 79, category: "ux", question: "Does NagaFile respect prefers-reduced-motion?", answer: "Yes, all ambient glow, shimmer, and scan animations pause automatically when reduced motion is enabled.", keywords: ["reduced motion", "accessibility", "animation"] },
  { id: 80, category: "ux", question: "Is there a larger text accessibility option?", answer: "Yes—toggle 'Larger text size' inside /settings to scale base typography upward.", keywords: ["font size", "large text", "readability"] },
  { id: 81, category: "ux", question: "Can I bookmark favorite tools?", answer: "Yes, tap the star icon on any tool to save it inside /favorites locally.", keywords: ["favorites", "bookmark", "star"] },
  { id: 82, category: "ux", question: "Does NagaFile prevent horizontal scrolling bugs?", answer: "Yes, overflow-x: clip and fluid CSS clamp() tokens prevent overflow across LTR and RTL.", keywords: ["overflow", "scroll", "clamp"] },
  { id: 83, category: "ux", question: "Are keyboard Escape shortcuts supported in overlays?", answer: "Yes, Escape cleanly closes the mobile drawer, Language Switcher, and ScanProgressOverlay.", keywords: ["keyboard", "escape", "shortcuts"] },
  { id: 84, category: "ux", question: "How fast can a first-time user find any tool?", answer: "Type into the hero instant search bar on / or filter the full directory at /all-tools.", keywords: ["search", "fast", "beginner", "easy"] },
  { id: 85, category: "ux", question: "Does every tool share a consistent layout?", answer: "Yes, ToolLayout gives unified breadcrumbs, favorite toggle, privacy badge, and related tools.", keywords: ["toollayout", "consistent", "breadcrumbs"] },
  { id: 86, category: "ux", question: "What is the 'chap tu pale mbele' CEO spotlight design?", answer: "An instant-access executive profile & 101-fact search right up front on / and in full on /ceo.", keywords: ["chap", "mbele", "spotlight", "fast", "instant"] },
  { id: 87, category: "ux", question: "Can I switch between single file and ZIP batch downloads?", answer: "Yes, configure auto-download and ZIP bundling in /settings.", keywords: ["zip", "batch", "auto-download", "settings"] },
  { id: 88, category: "ux", question: "Are controls comfortably tappable on touchscreens?", answer: "Yes, mobile buttons and drawer links maintain generous touch target heights.", keywords: ["touch", "tap", "buttons", "mobile"] },

  // Support & Contact (89–101)
  { id: 89, category: "support", question: "What is the official email to reach the CEO?", answer: "hubdeveloper961@gmail.com (clickable mailto + one-click Copy Email).", keywords: ["email", "mailto", "copy", "contact", "hubdeveloper961"] },
  { id: 90, category: "support", question: "What is the direct WhatsApp contact?", answer: "https://wa.me/255617163450 (+255 617 163 450).", keywords: ["whatsapp", "phone", "number", "chat", "255"] },
  { id: 91, category: "support", question: "How do I connect on LinkedIn?", answer: "https://www.linkedin.com/in/nickson-hamisi-1719a0441.", keywords: ["linkedin", "connect", "professional"] },
  { id: 92, category: "support", question: "Can organizations request custom client-side studio workflows?", answer: "Yes—email hubdeveloper961@gmail.com or message via WhatsApp to discuss.", keywords: ["custom", "enterprise", "request", "organization"] },
  { id: 93, category: "support", question: "How should I report a bug or file format edge case?", answer: "Send the format name, browser type, and steps (no private files needed) via email or WhatsApp.", keywords: ["bug", "report", "issue", "help"] },
  { id: 94, category: "support", question: "Do I ever need to send sensitive files for support?", answer: "No—keep your private documents strictly on your device.", keywords: ["sensitive", "privacy", "support"] },
  { id: 95, category: "support", question: "Where can I inspect NagaFile's full privacy pledge?", answer: "Open the /privacy page from the top bar or footer at any time.", keywords: ["privacy", "pledge", "policy"] },
  { id: 96, category: "support", question: "Where can I view all tools at a glance?", answer: "Open /all-tools for the complete searchable, filterable index.", keywords: ["all tools", "directory", "index"] },
  { id: 97, category: "support", question: "Where can I review my recently opened tools?", answer: "Open /history—entries stay privately on your device.", keywords: ["history", "recent", "activity"] },
  { id: 98, category: "support", question: "How can I share NagaFile on WhatsApp or Telegram?", answer: "Share https://nagafile.vercel.app/ — custom NagaFile logo and OG card preview automatically.", keywords: ["share", "whatsapp", "telegram", "preview"] },
  { id: 99, category: "support", question: "What should I do if a large PDF or video takes over 10 seconds?", answer: "Wait cleanly—the ScanProgressOverlay timer updates with reassurance while processing locally.", keywords: ["slow", "10 seconds", "large file", "wait"] },
  { id: 100, category: "support", question: "Can I copy any of these 101 facts quickly?", answer: "Yes—every fact card includes a one-click Copy button for instant sharing.", keywords: ["copy", "fact", "share", "quick"] },
  { id: 101, category: "support", question: "Will NagaFile always honor creator attribution and free access?", answer: "Yes—100% free, zero-upload privacy, and Nickson H. Saidi's creator attribution are core permanent commitments.", keywords: ["commitment", "forever", "attribution", "free"] },
];
