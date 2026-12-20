/**
 * Single Source of Truth Canonical Deep-Link Registry & Collision Audit for NagaFile.
 * Every tool, sub-studio, and preset has a unique (route + tab + preset) target.
 * Resolves via getToolHref() — never "#", never stale hashes, never cross-routed siblings.
 */

import {
  STUDIOS,
  TOOL_REGISTRY,
  getToolsByStudio,
  type StudioSlug,
  type ToolRegistryItem,
} from "@/data/tools";

export const TOOL_ROUTE_HASH_EVENT = "nagafile:route-hash";

const VALID_STUDIOS = new Set<string>(STUDIOS.map((s) => s.slug));

export interface CanonicalDeepLink {
  /** Registry tool ID in data/tools.ts */
  toolId: string;
  /** Semantic alias IDs accepted by findToolByIdOrSlug / search */
  canonicalId?: string;
  route: string;
  query?: {
    tab?: string;
    mode?: string;
    preset?: string;
    stencil?: string;
  };
  aliases: string[];
}

export const CANONICAL_DEEP_LINKS: CanonicalDeepLink[] = [
  // Docs, CV, Resume, Letters, OCR, Scanner, Office
  {
    toolId: "docs-letter-builder",
    canonicalId: "pro-letters",
    route: "/studio/docs",
    query: { tab: "letters" },
    aliases: [
      "letter",
      "letters",
      "pro letter",
      "pro letters",
      "official letter",
      "official letters",
      "formal letter",
      "business letter",
      "barua",
      "cover letter",
      "resignation",
      "resignation letter",
      "application",
      "application letter",
      "recommendation",
      "recommendation letter",
      "scholarship letter",
      "internship letter",
      "visa letter",
      "invitation letter",
    ],
  },
  {
    toolId: "docs-cv-builder",
    canonicalId: "cv-builder",
    route: "/studio/docs",
    query: { tab: "cv" },
    aliases: [
      "cv",
      "cv builder",
      "curriculum vitae",
      "ats cv",
      "academic cv",
      "graduate cv",
      "corporate cv",
    ],
  },
  {
    toolId: "docs-resume-builder",
    canonicalId: "resume-builder",
    route: "/studio/docs",
    query: { tab: "resume" },
    aliases: [
      "resume",
      "resume builder",
      "chronological resume",
      "functional resume",
      "hybrid resume",
      "freelance resume",
    ],
  },
  {
    toolId: "docs-editors",
    route: "/studio/docs",
    query: { tab: "office", preset: "word-editor" },
    aliases: ["word editor", "docx", "rtf", "sheet editor", "office suite", "word"],
  },
  {
    toolId: "docs-csv-xlsx",
    route: "/studio/docs",
    query: { tab: "office", preset: "csv-to-excel" },
    aliases: ["csv to excel", "excel to csv", "csv", "xlsx", "excel", "spreadsheet"],
  },
  {
    toolId: "docs-ocr",
    route: "/studio/docs",
    query: { tab: "ocr" },
    aliases: ["ocr", "offline ocr", "extract text", "image to text", "tesseract", "scan text"],
  },
  {
    toolId: "docs-scanner",
    route: "/studio/docs",
    query: { tab: "scanner" },
    aliases: ["camera scanner", "document scanner", "doc scanner", "scan document", "scanner"],
  },

  // Education & Academic Authoring (also accepts /studio/docs?tab=exams|books|citations)
  {
    toolId: "edu-citations",
    canonicalId: "citation-studio",
    route: "/studio/education",
    query: { tab: "citations" },
    aliases: [
      "cite",
      "citation",
      "citations",
      "reference",
      "references",
      "bibliography",
      "apa",
      "apa 7",
      "apa 6",
      "mla",
      "chicago",
      "harvard",
      "ieee",
      "bibtex",
      "ris",
    ],
  },
  {
    toolId: "edu-exam",
    canonicalId: "exam-builder",
    route: "/studio/education",
    query: { tab: "exam" },
    aliases: [
      "exam",
      "exams",
      "exam builder",
      "teacher exam",
      "quiz",
      "test paper",
      "marking scheme",
      "mcq",
    ],
  },
  {
    toolId: "edu-book",
    canonicalId: "book-studio",
    route: "/studio/education",
    query: { tab: "book" },
    aliases: [
      "book",
      "books",
      "book studio",
      "book authoring",
      "manuscript",
      "chapters",
      "toc",
      "footnotes",
    ],
  },
  {
    toolId: "edu-calc",
    route: "/studio/education",
    query: { tab: "calc" },
    aliases: ["scientific calculator", "fraction calculator", "geometry calculator", "math calculator", "calculator"],
  },
  {
    toolId: "edu-gpa",
    route: "/studio/education",
    query: { tab: "gpa" },
    aliases: ["gpa", "cgpa", "grade calculator", "gpa calculator"],
  },
  {
    toolId: "edu-chem",
    route: "/studio/education",
    query: { tab: "chemistry" },
    aliases: ["periodic table", "molar mass", "molecular weight", "chemistry", "elements"],
  },
  {
    toolId: "edu-study",
    route: "/studio/education",
    query: { tab: "study" },
    aliases: ["flashcards", "study cards", "quick cite", "timetable"],
  },

  // NagaDiagram Studio
  {
    toolId: "diag-flowchart",
    canonicalId: "naga-diagram-flowchart",
    route: "/studio/diagrams",
    query: { tab: "flowchart" },
    aliases: ["flowchart", "flow chart", "process diagram", "decision diagram"],
  },
  {
    toolId: "diag-erd",
    canonicalId: "naga-diagram-erd",
    route: "/studio/diagrams",
    query: { tab: "erd" },
    aliases: ["erd", "er diagram", "database schema", "entity relationship", "crow foot"],
  },
  {
    toolId: "diag-uml",
    canonicalId: "naga-diagram-uml",
    route: "/studio/diagrams",
    query: { tab: "uml" },
    aliases: ["uml", "class diagram", "sequence diagram", "state diagram", "component diagram"],
  },
  {
    toolId: "diag-usecase",
    canonicalId: "naga-diagram-usecase",
    route: "/studio/diagrams",
    query: { tab: "use-case" },
    aliases: ["use case", "use-case", "usecase", "actor diagram", "system boundary"],
  },
  {
    toolId: "diag-dfd",
    canonicalId: "naga-diagram-dfd",
    route: "/studio/diagrams",
    query: { tab: "dfd" },
    aliases: ["dfd", "data flow", "data flow diagram", "context diagram", "level 0"],
  },
  {
    toolId: "diag-ipo",
    canonicalId: "naga-diagram-ipo",
    route: "/studio/diagrams",
    query: { tab: "ipo" },
    aliases: ["ipo", "input process output", "ipo chart"],
  },
  {
    toolId: "diag-swimlane",
    canonicalId: "naga-diagram-swimlane",
    route: "/studio/diagrams",
    query: { tab: "swimlane" },
    aliases: ["swimlane", "bpmn", "swim lane", "role lanes"],
  },
  {
    toolId: "diag-engineering",
    canonicalId: "naga-diagram-engineering",
    route: "/studio/diagrams",
    query: { tab: "engineering" },
    aliases: ["engineering diagram", "logic gates", "gantt", "pert", "microservices", "network diagram", "cad"],
  },

  // Creative Design (strictly separated targets)
  {
    toolId: "design-canvas",
    canonicalId: "naga-frame",
    route: "/studio/design",
    query: { tab: "frame" },
    aliases: ["nagaframe", "nagacraft", "flyer", "poster", "banner", "brand kit", "canva", "design studio"],
  },
  {
    toolId: "design-fabric-canvas",
    route: "/studio/design",
    query: { tab: "canvas" },
    aliases: ["quick vector canvas", "vector canvas", "fabric canvas"],
  },
  {
    toolId: "design-print-cards",
    route: "/studio/design",
    query: { tab: "frame", preset: "cards" },
    aliases: ["business card", "certificate", "id card", "cards", "invitation card"],
  },
  {
    toolId: "design-collage",
    route: "/studio/design",
    query: { tab: "frame", preset: "collage" },
    aliases: ["collage", "photo collage", "photo grid"],
  },
  {
    toolId: "design-meme",
    route: "/studio/design",
    query: { tab: "quick", preset: "meme" },
    aliases: ["meme", "meme maker", "quote poster"],
  },
  {
    toolId: "design-sticker",
    route: "/studio/design",
    query: { tab: "quick", preset: "sticker" },
    aliases: ["sticker", "whatsapp sticker", "status framer", "512x512"],
  },
  {
    toolId: "design-nagawire",
    canonicalId: "naga-wire",
    route: "/studio/design",
    query: { tab: "wire" },
    aliases: ["nagawire", "wireframe", "prototype", "figma", "ui flow", "flow wire", "nwire"],
  },
];

const DEEP_LINK_BY_TOOL_ID = new Map<string, CanonicalDeepLink>();
const DEEP_LINK_BY_CANONICAL_ID = new Map<string, CanonicalDeepLink>();

for (const entry of CANONICAL_DEEP_LINKS) {
  DEEP_LINK_BY_TOOL_ID.set(entry.toolId, entry);
  if (entry.canonicalId) {
    DEEP_LINK_BY_CANONICAL_ID.set(entry.canonicalId.toLowerCase(), entry);
  }
}

export function buildHrefFromDeepLink(entry: CanonicalDeepLink): string {
  const params = new URLSearchParams();
  if (entry.query?.tab) params.set("tab", entry.query.tab);
  if (entry.query?.mode) params.set("mode", entry.query.mode);
  if (entry.query?.preset) params.set("preset", entry.query.preset);
  if (entry.query?.stencil) params.set("stencil", entry.query.stencil);
  const qs = params.toString();
  return qs ? `${entry.route}?${qs}` : entry.route;
}

export function getCanonicalAliasesForTool(toolId: string): string[] {
  return DEEP_LINK_BY_TOOL_ID.get(toolId)?.aliases ?? [];
}

export function getCanonicalIdForTool(toolId: string): string | undefined {
  return DEEP_LINK_BY_TOOL_ID.get(toolId)?.canonicalId;
}

const STALE_HREF_MAP: Record<string, string> = {
  "/studio/pdf#pdf": "/studio/pdf#pdf-suite/jpg-to-pdf",
  "/studio/design#canvas": "/studio/design?tab=frame",
  "/studio/design#naga-design": "/studio/design?tab=frame",
  "/studio/design#studio": "/studio/design?tab=frame",
  "/studio/design#frame": "/studio/design?tab=frame",
  "/studio/design#craft": "/studio/design?tab=craft",
  "/studio/design#wire": "/studio/design?tab=wire",
  "/studio/design#cards": "/studio/design?tab=frame&preset=cards",
  "/studio/design#quick": "/studio/design?tab=quick&preset=meme",
  "/studio/design/wire": "/studio/design?tab=wire",
  "/studio/docs#letter": "/studio/docs?tab=letters",
  "/studio/docs#letters": "/studio/docs?tab=letters",
  "/studio/docs#career-builder": "/studio/docs?tab=cv",
  "/studio/docs#cv": "/studio/docs?tab=cv",
  "/studio/docs#resume": "/studio/docs?tab=resume",
  "/studio/docs#ocr": "/studio/docs?tab=ocr",
  "/studio/docs#scanner": "/studio/docs?tab=scanner",
  "/studio/docs#exams": "/studio/docs?tab=exams",
  "/studio/docs#books": "/studio/docs?tab=books",
  "/studio/education#cite": "/studio/education?tab=citations",
  "/studio/education#references": "/studio/education?tab=citations",
  "/studio/education#citations": "/studio/education?tab=citations",
  "/studio/education#exams": "/studio/education?tab=exam",
  "/studio/education#exam": "/studio/education?tab=exam",
  "/studio/education#books": "/studio/education?tab=book",
  "/studio/education#book": "/studio/education?tab=book",
  "/studio/diagrams#usecase": "/studio/diagrams?tab=use-case",
  "/studio/diagrams#erd": "/studio/diagrams?tab=erd",
  "/studio/diagrams#uml": "/studio/diagrams?tab=uml",
  "/studio/diagrams#flowchart": "/studio/diagrams?tab=flowchart",
  "/studio/diagrams#dfd": "/studio/diagrams?tab=dfd",
  "/studio/diagrams#ipo": "/studio/diagrams?tab=ipo",
  "/studio/diagrams#swimlane": "/studio/diagrams?tab=swimlane",
  "/studio/diagrams#engineering": "/studio/diagrams?tab=engineering",
};

/** Finds a tool by registry id, canonical alias id, or normalized slug/tab/hash match. */
export function findToolByIdOrSlug(slugOrId: string): ToolRegistryItem | undefined {
  const clean = decodeURIComponent(slugOrId || "").trim().toLowerCase();
  if (!clean) return undefined;

  const canonical = DEEP_LINK_BY_CANONICAL_ID.get(clean);
  if (canonical) {
    const exact = TOOL_REGISTRY.find((t) => t.id === canonical.toolId);
    if (exact) return exact;
  }

  return (
    TOOL_REGISTRY.find((t) => t.id.toLowerCase() === clean) ??
    TOOL_REGISTRY.find((t) => {
      const entry = DEEP_LINK_BY_TOOL_ID.get(t.id);
      return entry?.aliases.some((a) => a.toLowerCase() === clean);
    }) ??
    TOOL_REGISTRY.find((t) => t.href.toLowerCase().endsWith(`tab=${clean}`)) ??
    TOOL_REGISTRY.find((t) => t.href.toLowerCase().endsWith(`preset=${clean}`)) ??
    TOOL_REGISTRY.find((t) => t.href.toLowerCase().endsWith(`#${clean}`)) ??
    TOOL_REGISTRY.find((t) => t.href.toLowerCase().endsWith(`/${clean}`))
  );
}

/**
 * Resolves any tool item or slug to its canonical, verified deep-link route.
 * Falls back safely to /all-tools when a studio or href is invalid.
 */
export function getToolHref(tool: ToolRegistryItem | string | undefined | null): string {
  if (!tool) return "/all-tools";

  const item = typeof tool === "string" ? findToolByIdOrSlug(tool) : tool;
  if (!item) {
    const clean = typeof tool === "string" ? tool.trim().toLowerCase() : "";
    if (clean && VALID_STUDIOS.has(clean)) {
      return `/studio/${clean}`;
    }
    return "/all-tools";
  }

  const canonical = DEEP_LINK_BY_TOOL_ID.get(item.id);
  if (canonical) {
    return buildHrefFromDeepLink(canonical);
  }

  const raw = (item.href || "").trim();
  if (!raw || raw === "#" || raw.startsWith("javascript:")) {
    return VALID_STUDIOS.has(item.studio) ? `/studio/${item.studio}` : "/all-tools";
  }

  const normalized = STALE_HREF_MAP[raw] ?? raw;

  if (normalized.startsWith("/")) {
    if (normalized.startsWith("/studio/")) {
      const studioPart = normalized.slice("/studio/".length).split(/[?#\/]/)[0];
      if (!VALID_STUDIOS.has(studioPart)) {
        return "/all-tools";
      }
    }
    return normalized;
  }

  return VALID_STUDIOS.has(item.studio) ? `/studio/${item.studio}` : "/all-tools";
}

/** Extracts the hash fragment (without leading #) from any href string. */
export function extractHashFromHref(href: string): string {
  const idx = href.indexOf("#");
  return idx >= 0 ? href.slice(idx + 1).trim() : "";
}

/** Extracts the query string (without leading ?) from any href string. */
export function extractQueryFromHref(href: string): string {
  const qIdx = href.indexOf("?");
  if (qIdx < 0) return "";
  const hIdx = href.indexOf("#", qIdx);
  return hIdx >= 0 ? href.slice(qIdx + 1, hIdx).trim() : href.slice(qIdx + 1).trim();
}

/** Extracts the pathname (without query/hash) from any href string. */
export function extractPathFromHref(href: string): string {
  return href.split(/[?#]/)[0] || "/";
}

/** Builds a normalized uniqueness key from (route + tab + mode + preset + stencil + hash). */
export function getToolTargetKey(href: string): string {
  const path = extractPathFromHref(href).toLowerCase();
  const qs = extractQueryFromHref(href);
  const hash = extractHashFromHref(href).toLowerCase();
  const params = new URLSearchParams(qs);
  const parts = [
    path,
    `tab=${(params.get("tab") ?? "").toLowerCase()}`,
    `mode=${(params.get("mode") ?? "").toLowerCase()}`,
    `preset=${(params.get("preset") ?? "").toLowerCase()}`,
    `stencil=${(params.get("stencil") ?? "").toLowerCase()}`,
    `hash=${hash}`,
  ];
  return parts.join("|");
}

/**
 * Notifies StudioRouter immediately when a user clicks a deep link pointing to the same route,
 * because Next.js App Router <Link> does not always emit window.hashchange.
 */
export function dispatchToolRouteChange(href: string): void {
  if (typeof window === "undefined") return;
  const hash = extractHashFromHref(href);
  const query = extractQueryFromHref(href);
  const path = extractPathFromHref(href);
  window.dispatchEvent(
    new CustomEvent(TOOL_ROUTE_HASH_EVENT, {
      detail: { href, path, query, hash },
    })
  );
}

/**
 * Returns verified, deduplicated Related Tools for a studio page.
 * Excludes the currently active tool when provided, and never returns broken links.
 */
export function getRelatedToolsFor(
  studio: StudioSlug,
  currentToolId?: string,
  limit = 6
): ToolRegistryItem[] {
  const sameStudio = getToolsByStudio(studio).filter((t) => {
    if (currentToolId && (t.id === currentToolId || t.id === `studio-${studio}`)) {
      return false;
    }
    const href = getToolHref(t);
    return href !== "#" && href.startsWith("/");
  });

  if (sameStudio.length >= limit) {
    return sameStudio.slice(0, limit);
  }

  const seen = new Set(sameStudio.map((t) => t.id));
  const extras = TOOL_REGISTRY.filter((t) => {
    if (seen.has(t.id)) return false;
    if (currentToolId && t.id === currentToolId) return false;
    return Boolean(t.popular) && getToolHref(t) !== "#";
  });

  return [...sameStudio, ...extras].slice(0, limit);
}

export interface ToolRegistryAuditResult {
  valid: boolean;
  totalTools: number;
  issues: string[];
  collisions: Array<{ key: string; toolIds: string[] }>;
}

/**
 * Self-check validating every registered tool has:
 * 1. A unique id
 * 2. A valid studio
 * 3. A navigable canonical href
 * 4. A unique (route + tab + mode + preset + stencil + hash) target — zero cross-route collisions!
 */
export function validateToolRegistry(): ToolRegistryAuditResult {
  const issues: string[] = [];
  const seenIds = new Set<string>();
  const targetMap = new Map<string, string[]>();

  for (const tool of TOOL_REGISTRY) {
    if (seenIds.has(tool.id)) {
      issues.push(`Duplicate tool id: "${tool.id}"`);
    }
    seenIds.add(tool.id);

    if (!VALID_STUDIOS.has(tool.studio)) {
      issues.push(`Tool "${tool.id}" references unknown studio "${tool.studio}"`);
    }

    const href = getToolHref(tool);
    if (!href || href === "#" || !href.startsWith("/")) {
      issues.push(`Tool "${tool.id}" resolved to invalid href "${href}"`);
      continue;
    }

    const key = getToolTargetKey(href);
    const list = targetMap.get(key) ?? [];
    list.push(tool.id);
    targetMap.set(key, list);
  }

  const collisions: Array<{ key: string; toolIds: string[] }> = [];
  for (const [key, toolIds] of targetMap.entries()) {
    if (toolIds.length > 1) {
      collisions.push({ key, toolIds });
      issues.push(`Deep-link target collision on "${key}": ${toolIds.join(", ")}`);
    }
  }

  return {
    valid: issues.length === 0,
    totalTools: TOOL_REGISTRY.length,
    issues,
    collisions,
  };
}
