import type {
  CompressOutputFormat,
  CompressToolOptions,
  CompressionPreset,
  FitMode,
  HorizontalAlign,
  ImageOutputFormat,
  LayoutConfig,
  PageOrientation,
  PageSize,
  PdfExportMode,
  QueueItem,
  RotationDeg,
  ToolId,
  VerticalAlign,
} from "./types";
import type { SortMode } from "@/components/FileQueue";

export const COMPRESSION_PRESETS: Record<
  Exclude<CompressionPreset, "custom">,
  Partial<CompressToolOptions>
> = {
  email: {
    preset: "email",
    imageQuality: 0.68,
    maxDimension: 1600,
    outputFormat: "jpeg",
    pdfMode: "balanced",
    pdfDpiScale: 1.2,
    targetBytes: null,
  },
  web: {
    preset: "web",
    imageQuality: 0.58,
    maxDimension: 1280,
    outputFormat: "webp",
    pdfMode: "balanced",
    pdfDpiScale: 1.1,
    targetBytes: null,
  },
  print: {
    preset: "print",
    imageQuality: 0.9,
    maxDimension: 0,
    outputFormat: "original",
    pdfMode: "lossless",
    pdfDpiScale: 1.8,
    targetBytes: null,
  },
};

export interface SmartEstimate {
  originalBytes: number;
  estimatedBytes: number;
  estimatedSavedPercent: number;
}

/**
 * Deterministic client-side estimate before export so users can gauge
 * preset impact immediately without waiting for encoding.
 */
export function estimateCompressedTotalBytes(
  items: QueueItem[],
  opts: CompressToolOptions
): SmartEstimate {
  const originalBytes = items.reduce((acc, i) => acc + i.size, 0);
  if (originalBytes <= 0) {
    return { originalBytes: 0, estimatedBytes: 0, estimatedSavedPercent: 0 };
  }

  let est = 0;
  for (const item of items) {
    if (item.kind === "pdf") {
      if (opts.pdfMode === "lossless") {
        est += item.size * 0.88;
      } else {
        const qFactor = Math.max(0.28, Math.min(0.95, 0.25 + opts.imageQuality * 0.68));
        const dpiFactor = Math.max(0.55, Math.min(1, (opts.pdfDpiScale || 1.35) / 1.65));
        est += item.size * Math.min(0.96, qFactor * dpiFactor);
      }
      continue;
    }

    // Image estimate
    if (opts.targetBytes && opts.targetBytes > 0) {
      est += Math.min(item.size, opts.targetBytes);
      continue;
    }

    let dimScale = 1;
    if (opts.maxDimension > 0 && item.width && item.height) {
      const maxSide = Math.max(item.width, item.height);
      if (maxSide > opts.maxDimension) {
        const ratio = opts.maxDimension / maxSide;
        dimScale = Math.max(0.18, ratio * ratio);
      }
    }

    const fmt = opts.outputFormat === "original" ? item.ext : opts.outputFormat;
    let formatFactor = 1;
    if (fmt === "webp") formatFactor = item.ext === "png" ? 0.34 : 0.7;
    else if (fmt === "jpeg" || fmt === "jpg") formatFactor = item.ext === "png" ? 0.38 : 0.85;
    else if (fmt === "png") formatFactor = 0.86;

    const qualityFactor =
      fmt === "png" ? 0.92 : Math.max(0.22, Math.min(1.02, Math.pow(opts.imageQuality, 1.15) * 0.96));

    const predicted = Math.max(8_192, item.size * dimScale * formatFactor * qualityFactor);
    est += Math.min(item.size, predicted);
  }

  const estimatedBytes = Math.round(est);
  const estimatedSavedPercent = Math.max(
    0,
    Math.round(((originalBytes - estimatedBytes) / originalBytes) * 100)
  );
  return { originalBytes, estimatedBytes, estimatedSavedPercent };
}

export type SmartSuggestionId =
  | "route-docs-pdf"
  | "route-heavy-compress"
  | "route-images-merge"
  | "route-png-webp"
  | "route-pdfs-compress"
  | "mixed-orientation"
  | "smart-margins"
  | "duplicates"
  | "corrupt";

export interface SmartSuggestion {
  id: SmartSuggestionId;
  severity: "recommend" | "info" | "warn";
  count?: number;
  targetIds?: string[];
  recommendedTool?: ToolId;
  recommendedMargin?: number;
  avgMb?: string;
}

export function findDuplicateIds(items: QueueItem[]): string[] {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const item of items) {
    const key = `${item.name.toLowerCase()}::${item.size}`;
    if (seen.has(key)) {
      duplicates.push(item.id);
    } else {
      seen.add(key);
    }
  }
  return duplicates;
}

export function findCorruptIds(items: QueueItem[]): string[] {
  return items
    .filter((i) => i.size === 0 || i.isCorrupt || i.status === "error")
    .map((i) => i.id);
}

/**
 * Inspects queued files across orientation, size, duplicates, health, and file mix
 * to surface crisp, genuinely helpful one-click suggestions.
 */
export function analyzeQueueDiagnostics(
  items: QueueItem[],
  activeTool: ToolId,
  globalLayout: LayoutConfig
): SmartSuggestion[] {
  if (items.length === 0) return [];
  const suggestions: SmartSuggestion[] = [];

  // 1. Corrupt / zero-byte warnings
  const corruptIds = findCorruptIds(items);
  if (corruptIds.length > 0) {
    suggestions.push({
      id: "corrupt",
      severity: "warn",
      count: corruptIds.length,
      targetIds: corruptIds,
    });
  }

  // 2. Duplicate file warnings
  const duplicateIds = findDuplicateIds(items);
  if (duplicateIds.length > 0) {
    suggestions.push({
      id: "duplicates",
      severity: "warn",
      count: duplicateIds.length,
      targetIds: duplicateIds,
    });
  }

  // 3. Smart auto-routing suggestions based on file mix & size
  const images = items.filter((i) => i.kind === "image");
  const docs = items.filter((i) => ["docx", "pptx", "txt", "html"].includes(i.kind));
  const pdfs = items.filter((i) => i.kind === "pdf");
  const heavyImages = images.filter((i) => i.size >= 1_500_000 || (i.width ?? 0) >= 2400);
  const heavyPngs = images.filter((i) => i.ext === "png" && i.size >= 900_000);

  if (activeTool === "pdf" && images.length >= 2 && docs.length === 0) {
    // Mixed orientations check
    const hasPortrait = images.some((i) => i.width && i.height && i.height > i.width);
    const hasLandscape = images.some((i) => i.width && i.height && i.width > i.height);
    if (hasPortrait && hasLandscape && globalLayout.orientation !== "auto") {
      suggestions.push({
        id: "mixed-orientation",
        severity: "recommend",
        count: images.length,
      });
    }
  }

  if (activeTool === "pdf" && heavyImages.length > 0 && docs.length === 0) {
    const avg = heavyImages.reduce((a, b) => a + b.size, 0) / heavyImages.length / (1024 * 1024);
    suggestions.push({
      id: "route-heavy-compress",
      severity: "info",
      count: heavyImages.length,
      avgMb: avg.toFixed(1),
      recommendedTool: "banana",
    });
  }

  if (activeTool === "picha" && heavyPngs.length > 0) {
    suggestions.push({
      id: "route-png-webp",
      severity: "recommend",
      count: heavyPngs.length,
    });
  }

  if (activeTool === "picha" && images.length >= 3) {
    suggestions.push({
      id: "route-images-merge",
      severity: "info",
      count: images.length,
      recommendedTool: "pdf",
    });
  }

  if (activeTool === "banana" && pdfs.length === items.length && pdfs.length > 0) {
    suggestions.push({
      id: "route-pdfs-compress",
      severity: "info",
      count: pdfs.length,
    });
  }

  // 4. Smart margin suggestion on PDF tab
  if (activeTool === "pdf") {
    if (docs.length > 0 && images.length === 0 && globalLayout.marginPt < 24) {
      suggestions.push({
        id: "smart-margins",
        severity: "info",
        recommendedMargin: 32,
      });
    } else if (images.length > 0 && docs.length === 0 && globalLayout.marginPt >= 36) {
      suggestions.push({
        id: "smart-margins",
        severity: "info",
        recommendedMargin: 12,
      });
    }
  }

  return suggestions;
}

export interface ParsedCommandAction {
  switchTool?: ToolId;
  pdfExportMode?: PdfExportMode;
  layoutPatch?: Partial<LayoutConfig>;
  imageFormat?: ImageOutputFormat;
  compressPatch?: Partial<CompressToolOptions>;
  sortMode?: SortMode;
  removeDuplicates?: boolean;
  removeCorrupt?: boolean;
  triggerRun?: boolean;
  summaryKey:
    | "mergeA4Center"
    | "separatePdf"
    | "autoOrient"
    | "compressTarget"
    | "presetEmail"
    | "presetWeb"
    | "presetPrint"
    | "convertImage"
    | "removeDuplicates"
    | "removeCorrupt"
    | "sortApplied"
    | "layoutUpdated"
    | "runNow"
    | "unrecognized";
  summaryValue?: string;
}

/**
 * Parses natural-language commands in English, Swahili, or French
 * into immediate structured tool & layout updates.
 */
export function parseQuickCommand(raw: string): ParsedCommandAction {
  const q = raw.trim().toLowerCase();
  if (!q) return { summaryKey: "unrecognized" };

  // Remove duplicates
  if (/(duplicate|dup\b|nakala|doublon)/.test(q)) {
    return { removeDuplicates: true, summaryKey: "removeDuplicates" };
  }

  // Remove corrupt/empty files
  if (/(corrupt|empty|broken|tupu|mbovu|corrompu|vide)/.test(q)) {
    return { removeCorrupt: true, summaryKey: "removeCorrupt" };
  }

  // Run/export immediately
  if (/^(run|go|start|export|download|anza|pakua|lancer|exporter)$/.test(q)) {
    return { triggerRun: true, summaryKey: "runNow" };
  }

  // Sort intents
  if (/(sort|panga|trier)/.test(q)) {
    if (/(small|ndogo|petit)/.test(q)) return { sortMode: "size-asc", summaryKey: "sortApplied", summaryValue: "size ↑" };
    if (/(large|big|kubwa|grand)/.test(q)) return { sortMode: "size-desc", summaryKey: "sortApplied", summaryValue: "size ↓" };
    if (/(z-a|z–a|desc)/.test(q)) return { sortMode: "name-desc", summaryKey: "sortApplied", summaryValue: "Z–A" };
    if (/(new|latest|mpya|récent|recent)/.test(q)) return { sortMode: "newest", summaryKey: "sortApplied", summaryValue: "newest" };
    return { sortMode: "name-asc", summaryKey: "sortApplied", summaryValue: "A–Z" };
  }

  // Compress under N KB / MB
  const sizeMatch = q.match(/(?:under|below|chini ya|sous|<|<=)\s*(\d+(?:\.\d+)?)\s*(kb|mb|k|m)\b/);
  if (sizeMatch || (/(compress|banana|shrink|compresser|punguza)/.test(q) && /\d+\s*(kb|mb)\b/.test(q))) {
    const m = sizeMatch || q.match(/(\d+(?:\.\d+)?)\s*(kb|mb|k|m)\b/);
    if (m) {
      const val = parseFloat(m[1]);
      const unit = m[2].startsWith("m") ? "MB" : "KB";
      const bytes = Math.round(val * (unit === "MB" ? 1024 * 1024 : 1024));
      return {
        switchTool: "banana",
        compressPatch: {
          preset: "custom",
          targetBytes: bytes,
          imageQuality: bytes < 250_000 ? 0.52 : bytes < 750_000 ? 0.68 : 0.78,
          maxDimension: bytes < 250_000 ? 1280 : bytes < 750_000 ? 1600 : 1920,
          pdfMode: "balanced",
          outputFormat: "jpeg",
        },
        summaryKey: "compressTarget",
        summaryValue: `${val}${unit}`,
      };
    }
  }

  // Compression presets
  if (/(email|whatsapp|chat|barua pepe|courriel|mail)/.test(q)) {
    return {
      switchTool: "banana",
      compressPatch: COMPRESSION_PRESETS.email,
      summaryKey: "presetEmail",
    };
  }
  if (/(web|ultra[- ]?light|light|nyepesi|léger|leger)/.test(q)) {
    return {
      switchTool: "banana",
      compressPatch: COMPRESSION_PRESETS.web,
      summaryKey: "presetWeb",
    };
  }
  if (/(print|high quality|lossless|chapisha|halisi|impression|sans perte)/.test(q)) {
    return {
      switchTool: "banana",
      compressPatch: COMPRESSION_PRESETS.print,
      summaryKey: "presetPrint",
    };
  }

  // Generic compress intent
  if (/(compress|banana|shrink|smaller|punguza|compresser|réduire|reduire)/.test(q)) {
    return {
      switchTool: "banana",
      compressPatch: COMPRESSION_PRESETS.email,
      summaryKey: "presetEmail",
    };
  }

  // Image format conversion intents
  const fmtMatch = q.match(/\b(webp|png|jpe?g)\b/);
  if (
    fmtMatch &&
    /(convert|change|badili|to |kuwa|en |convertir|format|batch|all|yote|tout)/.test(q)
  ) {
    const rawFmt = fmtMatch[1];
    const fmt: ImageOutputFormat = rawFmt === "png" ? "png" : rawFmt === "webp" ? "webp" : "jpeg";
    return {
      switchTool: "picha",
      imageFormat: fmt,
      summaryKey: "convertImage",
      summaryValue: fmt === "jpeg" ? "JPG" : fmt.toUpperCase(),
    };
  }

  // Separate PDFs intent
  if (/(separate|split|individual|tofauti|séparé|separe)/.test(q)) {
    const layoutPatch: Partial<LayoutConfig> = {};
    if (/(landscape|mlalo|paysage)/.test(q)) layoutPatch.orientation = "landscape";
    if (/(portrait|wima)/.test(q)) layoutPatch.orientation = "portrait";
    return {
      switchTool: "pdf",
      pdfExportMode: "separate",
      layoutPatch: Object.keys(layoutPatch).length ? layoutPatch : undefined,
      summaryKey: "separatePdf",
    };
  }

  // Auto-orient / auto-fit intent
  if (/(auto[- ]?orient|auto[- ]?rotate|auto[- ]?fit|otomatiki)/.test(q)) {
    return {
      switchTool: "pdf",
      layoutPatch: { orientation: "auto", fitMode: "fit", marginPt: 20 },
      summaryKey: "autoOrient",
    };
  }

  // Merge + layout options
  const layoutPatch: Partial<LayoutConfig> = {};
  if (/\ba4\b/.test(q)) layoutPatch.pageSize = "a4" as PageSize;
  if (/\bletter\b/.test(q)) layoutPatch.pageSize = "letter" as PageSize;
  if (/(auto size|saizi oto)/.test(q)) layoutPatch.pageSize = "auto" as PageSize;

  if (/(landscape|mlalo|paysage)/.test(q)) layoutPatch.orientation = "landscape" as PageOrientation;
  else if (/(portrait|wima)/.test(q)) layoutPatch.orientation = "portrait" as PageOrientation;

  if (/(center|centre|katikati|middle|kati)/.test(q)) {
    layoutPatch.horizontalAlign = "center" as HorizontalAlign;
    layoutPatch.verticalAlign = "middle" as VerticalAlign;
  } else {
    if (/(left|kushoto|gauche)/.test(q)) layoutPatch.horizontalAlign = "left";
    if (/(right|kulia|droite)/.test(q)) layoutPatch.horizontalAlign = "right";
    if (/(top|juu|haut)/.test(q)) layoutPatch.verticalAlign = "top";
    if (/(bottom|chini|bas)/.test(q)) layoutPatch.verticalAlign = "bottom";
  }

  if (/(fill|crop|jaza|kata|remplir)/.test(q)) layoutPatch.fitMode = "fill" as FitMode;
  else if (/(stretch|vuta|étirer|etirer)/.test(q)) layoutPatch.fitMode = "stretch" as FitMode;
  else if (/(original|asili)/.test(q)) layoutPatch.fitMode = "original" as FitMode;
  else if (/(fit|toshea|ajuster)/.test(q)) layoutPatch.fitMode = "fit" as FitMode;

  const rotMatch = q.match(/(?:rotate|zungusha|pivoter)\s*(0|90|180|270)/);
  if (rotMatch) layoutPatch.rotation = Number(rotMatch[1]) as RotationDeg;

  const marginMatch = q.match(/(?:margin|margins|pambizo|marge|marges)\s*(\d{1,2})/);
  if (marginMatch) layoutPatch.marginPt = Math.max(0, Math.min(80, Number(marginMatch[1])));
  else if (/(no margin|zero margin|bila pambizo|sans marge)/.test(q)) layoutPatch.marginPt = 0;

  const isMerge = /(merge|combine|pdf|unganisha|fusionner)/.test(q);
  if (isMerge || Object.keys(layoutPatch).length > 0) {
    return {
      switchTool: "pdf",
      pdfExportMode: isMerge ? "merge" : undefined,
      layoutPatch: Object.keys(layoutPatch).length ? layoutPatch : undefined,
      summaryKey:
        isMerge && layoutPatch.pageSize === "a4" && layoutPatch.horizontalAlign === "center"
          ? "mergeA4Center"
          : "layoutUpdated",
    };
  }

  return { summaryKey: "unrecognized" };
}

export function getSuggestedFormatLabel(fmt: CompressOutputFormat): string {
  return fmt === "original" ? "ASILI" : fmt === "jpeg" ? "JPG" : fmt.toUpperCase();
}
