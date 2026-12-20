/**
 * Client-side Fuzzy & Alias Route Matcher for NagaFile Smart Link Recovery.
 * Normalizes typos, dashes, slashes, underscores, and plurals to match broken
 * URLs against STUDIOS and TOOL_REGISTRY with zero backend and zero AI.
 */

import {
  STUDIOS,
  TOOL_REGISTRY,
  type StudioSlug,
} from "@/data/tools";
import { getToolHref } from "@/src/lib/navigation/toolRoutes";

export interface RouteMatchCandidate {
  id: string;
  type: "tool" | "studio" | "page";
  title: string;
  description: string;
  href: string;
  studio?: StudioSlug;
  score: number;
  confidence: "high" | "medium" | "low";
  matchedReason: string;
}

const STATIC_PAGE_TARGETS: Array<{ id: string; title: string; description: string; href: string; tokens: string[] }> = [
  { id: "page-all-tools", title: "All Tools Directory", description: "Browse all 13 studios and 80+ browser tools.", href: "/all-tools", tokens: ["all", "tools", "directory", "browse", "list", "catalog", "index", "sitemap"] },
  { id: "page-ceo", title: "Founder & CEO Spotlight", description: "Nickson H. Saidi profile and 101 searchable facts.", href: "/ceo", tokens: ["ceo", "founder", "nickson", "saidi", "developer", "author", "creator", "owner", "101"] },
  { id: "page-about", title: "About NagaFile", description: "Our 100% free, zero-upload local browser mission.", href: "/about", tokens: ["about", "mission", "info", "help", "faq", "guide", "contact"] },
  { id: "page-privacy", title: "Privacy Promise", description: "Files never leave your device — zero servers or tracking.", href: "/privacy", tokens: ["privacy", "security", "local", "offline", "terms", "policy", "safe"] },
  { id: "page-favorites", title: "Saved Favorites", description: "Quick access to your starred tools saved on this device.", href: "/favorites", tokens: ["favorite", "favorites", "favourite", "saved", "starred", "bookmark", "bookmarks"] },
  { id: "page-history", title: "Recent History", description: "Pick up where you left off in your browser.", href: "/history", tokens: ["history", "recent", "activity", "last"] },
  { id: "page-settings", title: "Settings & Preferences", description: "Language, theme, ZIP export, and auto-download options.", href: "/settings", tokens: ["settings", "setting", "config", "preferences", "theme", "dark", "language", "lang"] },
];

/** Curated alias dictionary mapping common typos / third-party keywords to canonical targets. */
const ALIAS_GROUPS: Array<{ aliases: string[]; targetId: string; reason: string }> = [
  { aliases: ["compress", "shrink", "reduce", "smaller", "minpdf", "compresspdf", "compres", "cmprs"], targetId: "pdf-compress", reason: "Matched PDF compression alias" },
  { aliases: ["merge", "combine", "join", "mergepdf", "mrg"], targetId: "pdf-merge", reason: "Matched PDF merge alias" },
  { aliases: ["split", "extract", "splitpdf", "pages"], targetId: "pdf-split", reason: "Matched PDF split alias" },
  { aliases: ["pub", "publisher", "pdftopub", "pubtopdf", "mspub"], targetId: "pdf-pub-transfer", reason: "Matched PDF ↔ PUB transfer alias" },
  { aliases: ["jpg2pdf", "img2pdf", "imgtopdf", "jpgtopdf", "phototopdf", "images2pdf"], targetId: "images-to-pdf", reason: "Matched images-to-PDF alias" },
  { aliases: ["sign", "signature", "esign", "signpdf"], targetId: "pdf-sign", reason: "Matched PDF signature alias" },
  { aliases: ["cv", "resume", "curriculum", "vitae", "career", "job"], targetId: "docs-cv-builder", reason: "Matched CV & Resume builder alias" },
  { aliases: ["letter", "letters", "coverletter", "resignation", "official", "formal", "stamp"], targetId: "docs-letter-builder", reason: "Matched Official Letters Engine alias" },
  { aliases: ["ocr", "tesseract", "scantext", "imgtotext", "extracttext"], targetId: "docs-ocr", reason: "Matched Offline OCR alias" },
  { aliases: ["cite", "citation", "citations", "ref", "reference", "references", "apa", "mla", "chicago", "harvard", "ieee", "bibtex", "bib"], targetId: "edu-citations", reason: "Matched academic citation alias" },
  { aliases: ["exam", "exams", "test", "quiz", "paper", "marking", "teacher", "assessment"], targetId: "edu-exam", reason: "Matched Teacher Exam Builder alias" },
  { aliases: ["book", "books", "chapter", "chapters", "novel", "manuscript", "toc", "author"], targetId: "edu-book", reason: "Matched Book Authoring Studio alias" },
  { aliases: ["gpa", "cgpa", "grade", "grades", "transcript"], targetId: "edu-gpa", reason: "Matched GPA calculator alias" },
  { aliases: ["psd", "photoshop", "gimp", "craft", "nagacraft", "brush", "mask", "layers", "retouch"], targetId: "design-canvas", reason: "Matched NagaCraft layer studio alias" },
  { aliases: ["canva", "frame", "nagaframe", "poster", "flyer", "banner", "brandkit", "resize"], targetId: "design-canvas", reason: "Matched NagaFrame layout studio alias" },
  { aliases: ["figma", "fig", "wire", "nagawire", "prototype", "wireframe", "mockup", "ui", "ux", "flow"], targetId: "design-nagawire", reason: "Matched NagaWire prototyping alias" },
  { aliases: ["uml", "class", "sequence", "state", "activity"], targetId: "diag-uml", reason: "Matched UML diagram alias" },
  { aliases: ["erd", "entity", "schema", "crow", "database"], targetId: "diag-erd", reason: "Matched ERD database diagram alias" },
  { aliases: ["usecase", "actor", "boundary"], targetId: "diag-usecase", reason: "Matched Use Case diagram alias" },
  { aliases: ["dfd", "context", "dataflow", "identify"], targetId: "diag-dfd", reason: "Matched DFD / Context alias" },
  { aliases: ["ipo", "inputoutput"], targetId: "diag-ipo", reason: "Matched IPO diagram alias" },
  { aliases: ["swimlane", "bpmn", "lane", "gateway"], targetId: "diag-swimlane", reason: "Matched Swimlane / BPMN alias" },
  { aliases: ["diagram", "diagrams", "nagadiagram", "flowchart", "mermaid", "chart", "visio", "lucid"], targetId: "diag-flowchart", reason: "Matched NagaDiagram studio alias" },
  { aliases: ["cad", "dimension", "logic", "gate", "gantt", "pert", "network", "engineering", "blueprint"], targetId: "diag-engineering", reason: "Matched Engineering & CAD diagram alias" },
  { aliases: ["video", "capcut", "timeline", "reel", "reels", "tiktok", "editvideo", "mp4", "clip"], targetId: "media-timeline-editor", reason: "Matched Timeline Video Editor alias" },
  { aliases: ["audio", "voice", "mic", "record", "mp3", "wav", "waveform"], targetId: "media-audio", reason: "Matched Audio Recorder & Waveform alias" },
  { aliases: ["srt", "vtt", "subtitle", "subtitles", "caption", "captions"], targetId: "media-srt-vtt", reason: "Matched Subtitle Converter alias" },
  { aliases: ["passport", "visa", "idphoto", "35x45", "2x2", "biometric"], targetId: "id-passport", reason: "Matched Passport Photo Maker alias" },
  { aliases: ["qr", "qrcode", "wifiqr", "vcard"], targetId: "qr-generator", reason: "Matched QR Code Generator alias" },
  { aliases: ["barcode", "ean", "upc", "code128"], targetId: "qr-barcode", reason: "Matched Barcode Generator alias" },
  { aliases: ["code", "ide", "editor", "playground", "html", "css", "js", "python", "sql"], targetId: "dev-code-editor", reason: "Matched Multi-Language Code Studio alias" },
  { aliases: ["json", "xml", "yaml", "format", "formatter", "prettify", "minify"], targetId: "dev-formatter", reason: "Matched JSON / XML / YAML Formatter alias" },
  { aliases: ["zip", "unzip", "archive", "extract", "rar", "7z"], targetId: "files-zip", reason: "Matched ZIP Creator & Extractor alias" },
  { aliases: ["invoice", "receipt", "quote", "quotation", "vat", "bill"], targetId: "biz-invoice", reason: "Matched Invoice & Receipt PDF Maker alias" },
  { aliases: ["resize", "scale", "dimensions"], targetId: "img-resize", reason: "Matched Image Resize alias" },
  { aliases: ["exif", "gps", "metadata"], targetId: "img-exif", reason: "Matched EXIF Remover alias" },
  { aliases: ["webp", "avif", "heic", "png", "jpg", "convertimg", "convert"], targetId: "img-convert", reason: "Matched Image Converter alias" },
];

/** Normalizes paths and search queries into clean, de-pluralized tokens. */
export function normalizeRouteTokens(raw: string): string[] {
  const cleaned = decodeURIComponent(raw || "")
    .toLowerCase()
    .replace(/[#?].*$/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  if (!cleaned) return [];

  const stop = new Set(["studio", "tool", "tools", "page", "app", "nagafile", "www", "http", "https", "index", "html", "php", "the", "and", "for", "with"]);
  const tokens = cleaned
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !stop.has(t));

  const expanded = new Set<string>();
  for (const t of tokens) {
    expanded.add(t);
    if (t.length > 4 && t.endsWith("ies")) expanded.add(`${t.slice(0, -3)}y`);
    else if (t.length > 3 && t.endsWith("es")) expanded.add(t.slice(0, -2));
    else if (t.length > 3 && t.endsWith("s")) expanded.add(t.slice(0, -1));
  }
  return Array.from(expanded);
}

/** Fast bounded Levenshtein distance for short typo forgiveness. */
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  if (Math.abs(a.length - b.length) > 3) return 4;

  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j += 1) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i += 1) {
      const temp = dp[i];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i] = Math.min(dp[i] + 1, dp[i - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[a.length];
}

function tokenSimilarity(queryToken: string, targetToken: string): number {
  if (queryToken === targetToken) return 1;
  if (targetToken.startsWith(queryToken) && queryToken.length >= 3) return 0.86;
  if (queryToken.startsWith(targetToken) && targetToken.length >= 3) return 0.82;
  if (targetToken.includes(queryToken) && queryToken.length >= 4) return 0.72;
  if (queryToken.length >= 4 && targetToken.length >= 4) {
    const dist = levenshtein(queryToken, targetToken);
    if (dist === 1) return 0.78;
    if (dist === 2 && queryToken.length >= 5) return 0.56;
  }
  return 0;
}

/** Ranks the top matching NagaFile tools, studios, and pages for any broken path or search query. */
export function matchBrokenRoute(rawInput: string, limit = 6): RouteMatchCandidate[] {
  const safeRaw = (rawInput || "").trim();
  const compact = safeRaw.toLowerCase().replace(/[^a-z0-9]/g, "");
  const queryTokens = normalizeRouteTokens(safeRaw);

  if (queryTokens.length === 0 && !compact) {
    return TOOL_REGISTRY.filter((t) => t.popular)
      .slice(0, limit)
      .map((t) => ({
        id: t.id,
        type: "tool",
        title: t.title,
        description: t.description,
        href: getToolHref(t),
        studio: t.studio,
        score: 0.4,
        confidence: "low",
        matchedReason: "Popular NagaFile workspace",
      }));
  }

  const scoreMap = new Map<string, RouteMatchCandidate>();

  const register = (cand: RouteMatchCandidate) => {
    const prev = scoreMap.get(cand.id);
    if (!prev || cand.score > prev.score) {
      scoreMap.set(cand.id, cand);
    }
  };

  // 1. Alias dictionary boost (highest precision for typos & cross-tool names)
  for (const group of ALIAS_GROUPS) {
    let bestAlias = 0;
    for (const alias of group.aliases) {
      if (compact === alias || queryTokens.includes(alias)) {
        bestAlias = Math.max(bestAlias, 1.0);
      } else if (compact.includes(alias) && alias.length >= 3) {
        bestAlias = Math.max(bestAlias, 0.85);
      } else {
        for (const qt of queryTokens) {
          bestAlias = Math.max(bestAlias, tokenSimilarity(qt, alias) * 0.92);
        }
      }
    }
    if (bestAlias >= 0.7) {
      const tool = TOOL_REGISTRY.find((t) => t.id === group.targetId);
      if (tool) {
        const finalScore = Math.min(1, bestAlias * 0.98);
        register({
          id: tool.id,
          type: "tool",
          title: tool.title,
          description: tool.description,
          href: getToolHref(tool),
          studio: tool.studio,
          score: finalScore,
          confidence: finalScore >= 0.86 ? "high" : finalScore >= 0.62 ? "medium" : "low",
          matchedReason: group.reason,
        });
      }
    }
  }

  // 2. Score all registered tools
  for (const tool of TOOL_REGISTRY) {
    const targetTokens = normalizeRouteTokens(`${tool.id} ${tool.title} ${tool.studio} ${tool.keywords.join(" ")}`);
    if (targetTokens.length === 0) continue;

    let hitSum = 0;
    let bestSingle = 0;
    for (const qt of queryTokens) {
      let bestForQt = 0;
      for (const tt of targetTokens) {
        bestForQt = Math.max(bestForQt, tokenSimilarity(qt, tt));
      }
      hitSum += bestForQt;
      bestSingle = Math.max(bestSingle, bestForQt);
    }

    const avg = queryTokens.length > 0 ? hitSum / queryTokens.length : 0;
    const score = Math.min(0.97, avg * 0.68 + bestSingle * 0.3 + (tool.popular ? 0.04 : 0));
    if (score >= 0.36) {
      register({
        id: tool.id,
        type: "tool",
        title: tool.title,
        description: tool.description,
        href: getToolHref(tool),
        studio: tool.studio,
        score,
        confidence: score >= 0.82 ? "high" : score >= 0.56 ? "medium" : "low",
        matchedReason: `Closest match inside ${tool.studio.toUpperCase()} Studio`,
      });
    }
  }

  // 3. Score all 13 studios
  for (const studio of STUDIOS) {
    const targetTokens = normalizeRouteTokens(`${studio.slug} ${studio.title} ${studio.keywords.join(" ")}`);
    let hitSum = 0;
    let bestSingle = 0;
    for (const qt of queryTokens) {
      let bestForQt = 0;
      for (const tt of targetTokens) {
        bestForQt = Math.max(bestForQt, tokenSimilarity(qt, tt));
      }
      hitSum += bestForQt;
      bestSingle = Math.max(bestSingle, bestForQt);
    }
    const avg = queryTokens.length > 0 ? hitSum / queryTokens.length : 0;
    const score = Math.min(0.94, avg * 0.65 + bestSingle * 0.32);
    if (score >= 0.42) {
      register({
        id: `studio-${studio.slug}`,
        type: "studio",
        title: studio.title,
        description: studio.shortDesc,
        href: `/studio/${studio.slug}`,
        studio: studio.slug,
        score,
        confidence: score >= 0.82 ? "high" : score >= 0.58 ? "medium" : "low",
        matchedReason: "Matched studio workspace",
      });
    }
  }

  // 4. Score core pages
  for (const page of STATIC_PAGE_TARGETS) {
    let best = 0;
    for (const qt of queryTokens) {
      for (const tt of page.tokens) {
        best = Math.max(best, tokenSimilarity(qt, tt));
      }
    }
    if (best >= 0.72) {
      register({
        id: page.id,
        type: "page",
        title: page.title,
        description: page.description,
        href: page.href,
        score: best * 0.9,
        confidence: best >= 0.92 ? "high" : "medium",
        matchedReason: "Matched NagaFile page",
      });
    }
  }

  const ranked = Array.from(scoreMap.values()).sort((a, b) => b.score - a.score);
  if (ranked.length > 0) {
    return ranked.slice(0, limit);
  }

  return TOOL_REGISTRY.filter((t) => t.popular)
    .slice(0, limit)
    .map((t) => ({
      id: t.id,
      type: "tool",
      title: t.title,
      description: t.description,
      href: getToolHref(t),
      studio: t.studio,
      score: 0.3,
      confidence: "low",
      matchedReason: "Recommended popular workspace",
    }));
}
