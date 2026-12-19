import type { Locale, Translations } from "./i18n";
import type { ToolId } from "./types";

export type ToolCategoryId = "documents" | "photos" | "creative" | "media" | "utilities";

export interface ToolCategoryDef {
  id: ToolCategoryId;
  tools: ToolId[];
  labels: Record<Locale, string>;
}

export const TOOL_CATEGORIES: ToolCategoryDef[] = [
  {
    id: "documents",
    tools: ["pdf-suite", "office-suite", "pdf", "merge-split", "pdf-images", "banana"],
    labels: {
      sw: "Nyaraka & PDF",
      en: "Documents & PDF",
      fr: "Documents & PDF",
    },
  },
  {
    id: "photos",
    tools: ["image-suite", "id-photo-suite", "picha", "crop", "print-grid", "bg", "enhance"],
    labels: {
      sw: "Picha & Studio",
      en: "Photos & Studio",
      fr: "Photos & Studio",
    },
  },
  {
    id: "creative",
    tools: ["creative"],
    labels: {
      sw: "Ubunifu & WA",
      en: "Creative & WA",
      fr: "Créatif & WA",
    },
  },
  {
    id: "media",
    tools: ["media"],
    labels: {
      sw: "Video & Sauti",
      en: "Media & Voice",
      fr: "Média & Voix",
    },
  },
  {
    id: "utilities",
    tools: ["ocr", "watermark", "qr"],
    labels: {
      sw: "QR & Ziada",
      en: "QR & More",
      fr: "QR & Plus",
    },
  },
];

export const ALL_TOOL_IDS: ToolId[] = TOOL_CATEGORIES.flatMap((c) => c.tools);

export const DEFAULT_PINNED_TOOLS: ToolId[] = ["pdf-suite", "pdf", "banana", "crop"];

export interface ToolNavCopy {
  allTools: string;
  categoriesAria: string;
  toolsAria: string;
  quickAccess: string;
  pinnedBadge: string;
  pinCurrent: string;
  unpinCurrent: string;
  searchLabel: string;
  searchPlaceholder: string;
  toolsSection: string;
  quickSection: string;
  commandsSection: string;
  jumpLabel: string;
  runLabel: string;
  noResults: string;
  keyboardHint: string;
}

export const TOOL_NAV_COPY: Record<Locale, ToolNavCopy> = {
  sw: {
    allTools: "Zote",
    categoriesAria: "Kategoria za zana",
    toolsAria: "Zana katika kategoria",
    quickAccess: "Haraka",
    pinnedBadge: "Imebandikwa",
    pinCurrent: "Bandika zana hii",
    unpinCurrent: "Ondoa kibandiko",
    searchLabel: "Tafuta zana au andika amri",
    searchPlaceholder: "Tafuta zana (k.m. QR, Pasipoti, OCR, Usiku) au andika amri…",
    toolsSection: "Zana",
    quickSection: "Haraka / Hivi karibuni",
    commandsSection: "Amri za haraka",
    jumpLabel: "Fungua",
    runLabel: "Tekeleza",
    noResults: "Hakuna zana iliyolingana. Jaribu 'PDF', 'QR', 'Pasipoti', au 'OCR'.",
    keyboardHint: "↑↓ Chagua · Enter Fungua · Esc Funga",
  },
  en: {
    allTools: "All tools",
    categoriesAria: "Tool categories",
    toolsAria: "Tools in category",
    quickAccess: "Quick access",
    pinnedBadge: "Pinned",
    pinCurrent: "Pin current tool",
    unpinCurrent: "Unpin tool",
    searchLabel: "Search tools or type a command",
    searchPlaceholder: "Search tools (QR, Passport, OCR, Night…) or type a command…",
    toolsSection: "Tools",
    quickSection: "Pinned & recent",
    commandsSection: "Quick commands",
    jumpLabel: "Open",
    runLabel: "Run",
    noResults: "No matching tools found. Try 'PDF', 'QR', 'Passport', or 'OCR'.",
    keyboardHint: "↑↓ Navigate · Enter Open · Esc Close",
  },
  fr: {
    allTools: "Tous",
    categoriesAria: "Catégories d'outils",
    toolsAria: "Outils de la catégorie",
    quickAccess: "Accès rapide",
    pinnedBadge: "Épinglé",
    pinCurrent: "Épingler l'outil",
    unpinCurrent: "Désépingler",
    searchLabel: "Rechercher un outil ou une commande",
    searchPlaceholder: "Rechercher (QR, Passeport, OCR, Nuit…) ou taper une commande…",
    toolsSection: "Outils",
    quickSection: "Épinglés & récents",
    commandsSection: "Commandes rapides",
    jumpLabel: "Ouvrir",
    runLabel: "Exécuter",
    noResults: "Aucun outil trouvé. Essayez « PDF », « QR », « Passeport » ou « OCR ».",
    keyboardHint: "↑↓ Naviguer · Entrée Ouvrir · Échap Fermer",
  },
};

export const TOOL_SEARCH_KEYWORDS: Record<ToolId, string[]> = {
  pdf: ["pdf", "word", "docx", "pptx", "powerpoint", "txt", "html", "convert", "geuza", "document"],
  picha: ["image", "photo", "picha", "jpg", "jpeg", "png", "webp", "convert", "format", "batch"],
  "image-suite": ["image studio", "40", "avif", "heic", "svg", "gif", "base64", "target kb", "resize", "crop", "rotate", "flip", "border", "rounded", "upscale", "sharpen", "blur", "bg remover", "transparency", "pixelate", "restore", "filters", "brightness", "contrast", "saturation", "hue", "grayscale", "watermark", "screenshot", "metadata", "exif", "duplicate", "compare", "heatmap"],
  "id-photo-suite": ["id photo", "passport", "visa", "student id", "employee id", "custom size", "mm", "cm", "inch", "dpi", "face guide", "oval", "a4 photo", "4r", "5r", "6r", "cut marks", "print preview", "quality checker", "blur", "laplacian", "pasipoti", "kitambulisho"],
  "office-suite": ["office", "word", "excel", "spreadsheet", "formulas", "powerpoint", "pptx", "txt", "rtf", "markdown", "html", "csv", "json", "xml", "converter", "merger", "compare", "diff", "page counter", "word counter", "character counter", "case converter", "text formatter", "lorem ipsum", "resume", "cv", "cover letter", "invoice", "receipt", "quotation", "business letter", "certificate"],
  banana: ["compress", "shrink", "reduce", "size", "banana", "punguza", "compresser", "kb", "mb", "pdf", "image"],
  "merge-split": ["merge", "split", "combine", "rotate", "reorder", "page numbers", "unganisha", "kata", "pdf"],
  "pdf-suite": ["pdf suite", "45", "word", "excel", "powerpoint", "pptx", "xlsx", "epub", "markdown", "csv", "html", "heic", "crop", "delete", "extract", "duplicate", "page size", "protect", "unlock", "repair", "flatten", "redact", "metadata", "pdf/a", "header", "footer", "watermark", "ocr", "searchable", "sign", "form", "annotate", "highlight", "compare", "tables"],
  "pdf-images": ["pdf", "images", "jpg", "png", "extract", "export", "pages", "picha"],
  ocr: ["ocr", "text", "read", "scan", "receipt", "maandishi", "soma", "texte", "extract"],
  bg: ["background", "bg", "remove", "transparent", "cutout", "mandhari", "ondoa", "fond"],
  enhance: ["night", "low light", "dark", "denoise", "sharpen", "text rescue", "scan", "usiku", "mwanga", "nuit"],
  crop: ["passport", "id", "visa", "photo", "crop", "print", "sheet", "35x45", "2x2", "51x51", "pasipoti", "passeport"],
  "print-grid": ["grid", "collage", "print", "multi page", "sheet", "a4", "letter", "4r", "6r", "layout", "grille"],
  creative: ["meme", "sticker", "whatsapp", "status", "story", "quote", "poster", "collage", "badge", "stamp", "512", "9:16", "ubunifu", "stika", "mème"],
  watermark: ["watermark", "stamp", "logo", "protect", "alama", "muhuri", "filigrane"],
  media: ["video", "audio", "voice", "sound", "noise", "pitch", "podcast", "robot", "trim", "mp4", "mp3", "wav", "sauti", "voix"],
  qr: ["qr", "qrcode", "barcode", "whatsapp", "wifi", "vcard", "url", "link", "code"],
};

export function getCategoryForTool(toolId: ToolId): ToolCategoryId {
  const found = TOOL_CATEGORIES.find((c) => c.tools.includes(toolId));
  return found ? found.id : "documents";
}

export function getCategoryLabel(categoryId: ToolCategoryId, locale: Locale): string {
  const found = TOOL_CATEGORIES.find((c) => c.id === categoryId);
  return found ? found.labels[locale] : TOOL_CATEGORIES[0].labels[locale];
}

export function getQuickAccessTools(
  pinned: ToolId[],
  recent: ToolId[],
  limit = 4
): Array<{ id: ToolId; isPinned: boolean }> {
  const seen = new Set<ToolId>();
  const result: Array<{ id: ToolId; isPinned: boolean }> = [];

  for (const id of pinned) {
    if (seen.has(id) || !ALL_TOOL_IDS.includes(id)) continue;
    seen.add(id);
    result.push({ id, isPinned: true });
    if (result.length >= limit) return result;
  }

  for (const id of recent) {
    if (seen.has(id) || !ALL_TOOL_IDS.includes(id)) continue;
    seen.add(id);
    result.push({ id, isPinned: false });
    if (result.length >= limit) return result;
  }

  for (const id of DEFAULT_PINNED_TOOLS) {
    if (seen.has(id)) continue;
    seen.add(id);
    result.push({ id, isPinned: false });
    if (result.length >= limit) return result;
  }

  return result;
}

export function filterToolsByQuery(
  rawQuery: string,
  t: Translations,
  locale: Locale
): ToolId[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return ALL_TOOL_IDS;

  const terms = q.split(/\s+/).filter(Boolean);

  return ALL_TOOL_IDS.filter((id) => {
    const meta = t.tools[id];
    const catLabel = getCategoryLabel(getCategoryForTool(id), locale);
    const haystack = [
      id,
      meta.shortLabel,
      meta.heading,
      meta.subtitle,
      meta.acceptedHint,
      catLabel,
      ...TOOL_SEARCH_KEYWORDS[id],
    ]
      .join(" ")
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });
}

export function isValidToolId(value: unknown): value is ToolId {
  return typeof value === "string" && ALL_TOOL_IDS.includes(value as ToolId);
}
