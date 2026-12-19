"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FileArchive,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import type {
  CompressOutputFormat,
  CompressToolOptions,
  CompressionPreset,
  HistoryEntry,
  ImageOutputFormat,
  ImageToolOptions,
  LayoutConfig,
  MultiDownloadMode,
  PdfToolOptions,
  QueueItem,
  ToolId,
  UxMode,
} from "@/lib/types";
import { DEFAULT_LAYOUT } from "@/lib/types";
import { SITE_NAME, buildJsonLd } from "@/lib/seo";
import { TRANSLATIONS, type Locale } from "@/lib/i18n";
import { EXTRA_COPY } from "@/lib/toolCopy";
import {
  COMPRESSION_PRESETS,
  analyzeQueueDiagnostics,
  estimateCompressedTotalBytes,
  findCorruptIds,
  findDuplicateIds,
  parseQuickCommand,
  type SmartSuggestion,
} from "@/lib/smartEngine";
import {
  applyBatchRenamePattern,
  calcSavedPercent,
  createUid,
  detectFileKind,
  formatBytes,
  getExtension,
  isFileAcceptedForTool,
  loadImageDimensions,
  mimeToExtension,
  nextTick,
  sanitizeFileName,
  stripExtension,
  triggerDownload,
} from "@/lib/utils";
import { transformImageFile } from "@/lib/imageProcessor";
import { compressPdfFile, convertItemsToPdf } from "@/lib/pdfEngine";
import {
  addPageNumbersToPdf,
  applyWatermarkToPdf,
  getPdfPageCount,
  mergePdfFiles,
  pdfToImageBlobs,
  reorderAndDeletePdfPages,
  rotatePdfPages,
  splitPdfByRanges,
  type PageNumberPosition,
  type WatermarkOptions,
  type WatermarkPosition,
} from "@/lib/pdfTools";
import {
  PHOTO_SHEET_SPECS,
  applyWatermarkToImage,
  cropAndResizeImage,
  type CropOptions,
  type CropPresetId,
  type PhotoSheetId,
} from "@/lib/imageTools";
import { bundleFilesAsZip } from "@/lib/zipHelper";
import { TopBar } from "./TopBar";
import { DropZone } from "./DropZone";
import { FileQueue, type SortMode } from "./FileQueue";
import { LayoutControls } from "./LayoutControls";
import { HistoryPanel } from "./HistoryPanel";
import { SeoContentSection } from "./SeoContentSection";
import { ProgressRing } from "./ProgressRing";
import { CommandBar } from "./CommandBar";
import { SmartInsightsBar } from "./SmartInsightsBar";
import { QrStudio } from "./QrStudio";
import { OcrStudio } from "./OcrStudio";
import { BackgroundStudio } from "./BackgroundStudio";
import { MediaStudio } from "./MediaStudio";
import { PassportStudio } from "./PassportStudio";
import { GridPrintStudio } from "./GridPrintStudio";
import { NightEnhanceStudio } from "./NightEnhanceStudio";
import { NagaFileLogo } from "./NagaFileLogo";
import { DeveloperFooterCard } from "./DeveloperFooterCard";
import { ToolNavBar } from "./ToolNavBar";
import { HolographicAmbient } from "./HolographicAmbient";
import { HolographicScanGate, type ScanGatePhase } from "./HolographicScanGate";
import { CreativeStudio } from "./CreativeStudio";
import { PdfSuiteStudio } from "./PdfSuiteStudio";
import { ImageSuiteStudio } from "./ImageSuiteStudio";
import { IdPhotoSuiteStudio } from "./IdPhotoSuiteStudio";
import { OfficeSuiteStudio } from "./OfficeSuiteStudio";
import { isValidPdfSuiteToolId, type PdfSuiteToolId } from "@/lib/pdfSuiteCatalog";
import { isValidImageSuiteToolId, type ImageSuiteToolId } from "@/lib/imageSuiteCatalog";
import { isValidIdPhotoToolId, type IdPhotoToolId } from "@/lib/idPhotoSuiteCatalog";
import { isValidOfficeToolId, type OfficeToolId } from "@/lib/officeSuiteCatalog";
import { DEFAULT_PINNED_TOOLS, isValidToolId } from "@/lib/toolNav";
import { ScanLine } from "lucide-react";

const TOOL_ORDER: ToolId[] = [
  "pdf-suite",
  "office-suite",
  "pdf",
  "image-suite",
  "id-photo-suite",
  "picha",
  "banana",
  "merge-split",
  "pdf-images",
  "ocr",
  "bg",
  "enhance",
  "crop",
  "print-grid",
  "creative",
  "watermark",
  "media",
  "qr",
];
const STANDALONE_TOOLS = new Set<ToolId>([
  "pdf-suite",
  "office-suite",
  "image-suite",
  "id-photo-suite",
  "qr",
  "ocr",
  "bg",
  "enhance",
  "crop",
  "print-grid",
  "creative",
  "media",
]);
const SHEET_SPRING = { type: "spring" as const, stiffness: 380, damping: 36, mass: 0.85 };

type PdfToolkitMode = "merge" | "split" | "rotate" | "reorder" | "numbers";

function updateDocumentSeo(tool: ToolId, locale: Locale) {
  const meta = TRANSLATIONS[locale].tools[tool];
  document.documentElement.lang = locale;
  document.title = meta.title;

  const setMeta = (selector: string, attr: string, value: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute(attr, value);
  };

  setMeta('meta[name="description"]', "content", meta.description);
  setMeta('meta[property="og:title"]', "content", meta.title);
  setMeta('meta[property="og:description"]', "content", meta.description);
  setMeta('meta[name="twitter:title"]', "content", meta.title);
  setMeta('meta[name="twitter:description"]', "content", meta.description);

  const canonicalUrl = `${window.location.origin}${window.location.pathname}#${tool}`;
  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", canonicalUrl);

  // Live update JSON-LD structured data to match active locale & tool
  const jsonLdScript = document.querySelector('script[type="application/ld+json"]');
  if (jsonLdScript) {
    const localized = buildJsonLd({
      locale,
      description: meta.description,
      faqItems: TRANSLATIONS[locale].seo.faqItems,
    });
    jsonLdScript.textContent = JSON.stringify(localized);
  }
}

const EMPTY_QUEUES: Record<ToolId, QueueItem[]> = {
  "pdf-suite": [],
  "office-suite": [],
  pdf: [],
  "image-suite": [],
  "id-photo-suite": [],
  picha: [],
  banana: [],
  "merge-split": [],
  "pdf-images": [],
  ocr: [],
  bg: [],
  enhance: [],
  crop: [],
  "print-grid": [],
  creative: [],
  watermark: [],
  media: [],
  qr: [],
};

const EMPTY_SELECTED: Record<ToolId, string | null> = {
  "pdf-suite": null,
  "office-suite": null,
  pdf: null,
  "image-suite": null,
  "id-photo-suite": null,
  picha: null,
  banana: null,
  "merge-split": null,
  "pdf-images": null,
  ocr: null,
  bg: null,
  enhance: null,
  crop: null,
  "print-grid": null,
  creative: null,
  watermark: null,
  media: null,
  qr: null,
};

const DEFAULT_CROP: CropOptions = {
  preset: "passport",
  customWidth: 1080,
  customHeight: 1080,
  zoom: 1,
  panX: 0.5,
  panY: 0.5,
  format: "jpeg",
  quality: 0.92,
  backgroundColor: "#ffffff",
  sheet: "none",
  cutMarks: true,
  showGuide: true,
};

export function NagaFileWorkspace() {
  const [activeTool, setActiveTool] = useState<ToolId>("pdf");
  const [activePdfSuiteTool, setActivePdfSuiteTool] = useState<PdfSuiteToolId>("merge-pdf");
  const [pinnedPdfTools, setPinnedPdfTools] = useState<PdfSuiteToolId[]>(["merge-pdf", "compress-pdf", "pdf-to-word"]);
  const [activeImageSuiteTool, setActiveImageSuiteTool] = useState<ImageSuiteToolId>("image-converter");
  const [pinnedImageTools, setPinnedImageTools] = useState<ImageSuiteToolId[]>(["image-converter", "compress-target-kb", "heic-converter"]);
  const [activeIdPhotoTool, setActiveIdPhotoTool] = useState<IdPhotoToolId>("passport-photo-maker");
  const [activeOfficeTool, setActiveOfficeTool] = useState<OfficeToolId>("word-editor");
  const [locale, setLocale] = useState<Locale>("en");
  const [isDark, setIsDark] = useState(false);
  const [uxMode, setUxMode] = useState<UxMode>("simple");
  const [stampNagaFile, setStampNagaFile] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [dismissedSuggestions, setDismissedSuggestions] = useState<Set<string>>(new Set());
  const [pinnedTools, setPinnedTools] = useState<ToolId[]>(DEFAULT_PINNED_TOOLS);
  const [recentTools, setRecentTools] = useState<ToolId[]>([]);
  const [hologramEnabled, setHologramEnabled] = useState(true);
  const [scanGateEnabled, setScanGateEnabled] = useState(true);
  const [scanGate, setScanGate] = useState<{
    open: boolean;
    minimized: boolean;
    isLive: boolean;
    phase: ScanGatePhase;
    label?: string;
    progress: number | null;
    startedAt: number;
  }>({
    open: false,
    minimized: false,
    isLive: false,
    phase: "upload",
    progress: null,
    startedAt: 0,
  });
  const scanTokenRef = useRef(0);

  const t = TRANSLATIONS[locale];
  const extra = EXTRA_COPY[locale];

  const [queues, setQueues] = useState<Record<ToolId, QueueItem[]>>(EMPTY_QUEUES);
  const [selectedIds, setSelectedIds] = useState<Record<ToolId, string | null>>(EMPTY_SELECTED);

  const [globalLayout, setGlobalLayout] = useState<LayoutConfig>(DEFAULT_LAYOUT);
  const [layoutScope, setLayoutScope] = useState<"global" | "file">("global");

  const [pdfOptions, setPdfOptions] = useState<PdfToolOptions>({
    exportMode: "merge",
    outputName: "nagafile-document",
    backgroundColor: "#ffffff",
  });
  const [imageOptions, setImageOptions] = useState<ImageToolOptions>({
    format: "webp",
    quality: 0.88,
    backgroundColor: "#ffffff",
  });
  const [batchRenamePattern, setBatchRenamePattern] = useState("");
  const [compressOptions, setCompressOptions] = useState<CompressToolOptions>({
    imageQuality: 0.68,
    maxDimension: 1600,
    outputFormat: "jpeg",
    pdfMode: "balanced",
    pdfDpiScale: 1.2,
    preset: "email",
    targetBytes: null,
  });

  // PDF Toolkit state
  const [toolkitMode, setToolkitMode] = useState<PdfToolkitMode>("merge");
  const [splitRange, setSplitRange] = useState("");
  const [splitTotalPages, setSplitTotalPages] = useState<number | null>(null);
  const [rotateDeg, setRotateDeg] = useState<90 | 180 | 270>(90);
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [numberPos, setNumberPos] = useState<PageNumberPosition>("bottom-center");
  const [numberStart, setNumberStart] = useState(1);

  const [pdfImgFormat, setPdfImgFormat] = useState<"jpeg" | "png">("jpeg");
  const [pdfImgScale, setPdfImgScale] = useState<number>(1.6);

  const [cropOptions, setCropOptions] = useState<CropOptions>(DEFAULT_CROP);

  const [watermarkOptions, setWatermarkOptions] = useState<WatermarkOptions>({
    kind: "text",
    text: "© NagaFile",
    position: "bottom-right",
    opacity: 0.35,
    sizePercent: 18,
    color: "#09090b",
  });

  const [autoDownload, setAutoDownload] = useState(true);
  const [multiDownloadMode, setMultiDownloadMode] = useState<MultiDownloadMode>("zip");

  const [isProcessing, setIsProcessing] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [notice, setNotice] = useState<{ kind: "info" | "success" | "error"; text: string } | null>(null);
  const cancelRef = useRef(false);

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const historyUrlsRef = useRef<string[]>([]);
  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#/, "").toLowerCase();
      if (hash.startsWith("pdf-suite/")) {
        const sub = hash.slice("pdf-suite/".length);
        setActiveTool("pdf-suite");
        if (isValidPdfSuiteToolId(sub)) {
          setActivePdfSuiteTool(sub);
        }
        return;
      }
      if (hash.startsWith("image-suite/")) {
        const sub = hash.slice("image-suite/".length);
        setActiveTool("image-suite");
        if (isValidImageSuiteToolId(sub)) {
          setActiveImageSuiteTool(sub);
        }
        return;
      }
      if (hash.startsWith("id-photo-suite/")) {
        const sub = hash.slice("id-photo-suite/".length);
        setActiveTool("id-photo-suite");
        if (isValidIdPhotoToolId(sub)) {
          setActiveIdPhotoTool(sub);
        }
        return;
      }
      if (hash.startsWith("office-suite/")) {
        const sub = hash.slice("office-suite/".length);
        setActiveTool("office-suite");
        if (isValidOfficeToolId(sub)) {
          setActiveOfficeTool(sub);
        }
        return;
      }
      if (TOOL_ORDER.includes(hash as ToolId)) {
        setActiveTool(hash as ToolId);
      }
    };

    const rafId = window.requestAnimationFrame(() => {
      setIsDark(document.documentElement.classList.contains("dark"));
      try {
        const savedLang = localStorage.getItem("nagafile-lang");
        if (savedLang === "sw" || savedLang === "en" || savedLang === "fr") {
          setLocale(savedLang);
        }
        const savedUx = localStorage.getItem("nagafile-ux-mode");
        if (savedUx === "simple" || savedUx === "pro") {
          setUxMode(savedUx);
        }
        const savedAuto = localStorage.getItem("nagafile-autodownload");
        if (savedAuto === "false") setAutoDownload(false);
        const savedMulti = localStorage.getItem("nagafile-multidownload");
        if (savedMulti === "sequential" || savedMulti === "zip") {
          setMultiDownloadMode(savedMulti);
        }
        const savedPinned = localStorage.getItem("nagafile-pinned-tools");
        if (savedPinned) {
          const parsed: unknown = JSON.parse(savedPinned);
          if (Array.isArray(parsed)) {
            setPinnedTools(parsed.filter(isValidToolId).slice(0, 4));
          }
        }
        const savedRecent = localStorage.getItem("nagafile-recent-tools");
        if (savedRecent) {
          const parsed: unknown = JSON.parse(savedRecent);
          if (Array.isArray(parsed)) {
            setRecentTools(parsed.filter(isValidToolId).slice(0, 6));
          }
        }
        const savedAmbient = localStorage.getItem("nagafile-ambient-mode");
        if (savedAmbient === "calm") setHologramEnabled(false);
        const savedScan = localStorage.getItem("nagafile-scan-gate");
        if (savedScan === "off") setScanGateEnabled(false);
      } catch {
        // ignore storage restrictions
      }
      syncFromHash();
    });

    window.addEventListener("hashchange", syncFromHash);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("hashchange", syncFromHash);
    };
  }, []);

  // Auto-detect page count & initialize reorder list for PDF Toolkit
  const toolkitFirstFile = queues["merge-split"][0]?.file ?? null;
  useEffect(() => {
    let cancelled = false;
    if (!toolkitFirstFile) {
      const raf = window.requestAnimationFrame(() => {
        setSplitTotalPages(null);
        setPageOrder([]);
      });
      return () => window.cancelAnimationFrame(raf);
    }
    getPdfPageCount(toolkitFirstFile)
      .then((count) => {
        if (!cancelled) {
          setSplitTotalPages(count);
          setPageOrder(Array.from({ length: count }, (_, i) => i));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSplitTotalPages(null);
          setPageOrder([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [toolkitFirstFile]);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileDrawerOpen]);

  useEffect(() => {
    updateDocumentSeo(activeTool, locale);
  }, [activeTool, locale]);

  useEffect(() => {
    const historyUrls = historyUrlsRef.current;
    const previewUrls = previewUrlsRef.current;
    return () => {
      historyUrls.forEach((u) => URL.revokeObjectURL(u));
      previewUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.setItem("nagafile-theme", next ? "dark" : "light");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleSelectLocale = useCallback((next: Locale) => {
    setLocale(next);
    try {
      localStorage.setItem("nagafile-lang", next);
    } catch {
      // ignore
    }
  }, []);

  const handleSelectTool = useCallback((tool: ToolId) => {
    setActiveTool(tool);
    setNotice(null);
    setDismissedSuggestions(new Set());
    setRecentTools((prev) => {
      const next = [tool, ...prev.filter((id) => id !== tool)].slice(0, 6);
      try {
        localStorage.setItem("nagafile-recent-tools", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    if (window.location.hash !== `#${tool}`) {
      window.history.replaceState(null, "", `#${tool}`);
    }
  }, []);

  const handleSelectPdfSuiteTool = useCallback((pdfToolId: PdfSuiteToolId) => {
    setActivePdfSuiteTool(pdfToolId);
    setActiveTool("pdf-suite");
    setNotice(null);
    setDismissedSuggestions(new Set());
    if (window.location.hash !== `#pdf-suite/${pdfToolId}`) {
      window.history.replaceState(null, "", `#pdf-suite/${pdfToolId}`);
    }
  }, []);

  const handleTogglePinPdfTool = useCallback((pdfToolId: PdfSuiteToolId) => {
    setPinnedPdfTools((prev) =>
      prev.includes(pdfToolId)
        ? prev.filter((id) => id !== pdfToolId)
        : [pdfToolId, ...prev].slice(0, 6)
    );
  }, []);

  const handleSelectImageSuiteTool = useCallback((imgToolId: ImageSuiteToolId) => {
    setActiveImageSuiteTool(imgToolId);
    setActiveTool("image-suite");
    setNotice(null);
    setDismissedSuggestions(new Set());
    if (window.location.hash !== `#image-suite/${imgToolId}`) {
      window.history.replaceState(null, "", `#image-suite/${imgToolId}`);
    }
  }, []);

  const handleTogglePinImageTool = useCallback((imgToolId: ImageSuiteToolId) => {
    setPinnedImageTools((prev) =>
      prev.includes(imgToolId)
        ? prev.filter((id) => id !== imgToolId)
        : [imgToolId, ...prev].slice(0, 6)
    );
  }, []);

  const handleSelectIdPhotoTool = useCallback((idToolId: IdPhotoToolId) => {
    setActiveIdPhotoTool(idToolId);
    setActiveTool("id-photo-suite");
    setNotice(null);
    setDismissedSuggestions(new Set());
    if (window.location.hash !== `#id-photo-suite/${idToolId}`) {
      window.history.replaceState(null, "", `#id-photo-suite/${idToolId}`);
    }
  }, []);

  const handleSelectOfficeTool = useCallback((officeToolId: OfficeToolId) => {
    setActiveOfficeTool(officeToolId);
    setActiveTool("office-suite");
    setNotice(null);
    setDismissedSuggestions(new Set());
    if (window.location.hash !== `#office-suite/${officeToolId}`) {
      window.history.replaceState(null, "", `#office-suite/${officeToolId}`);
    }
  }, []);

  const handleTogglePinTool = useCallback((tool: ToolId) => {
    setPinnedTools((prev) => {
      const exists = prev.includes(tool);
      const next = exists
        ? prev.filter((id) => id !== tool)
        : [tool, ...prev].slice(0, 4);
      try {
        localStorage.setItem("nagafile-pinned-tools", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleToggleHologram = useCallback(() => {
    setHologramEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("nagafile-ambient-mode", next ? "hologram" : "calm");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleToggleScanGate = useCallback(() => {
    setScanGateEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("nagafile-scan-gate", next ? "on" : "off");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const runWithScanGate = useCallback(
    (
      phase: ScanGatePhase,
      action: () => void | Promise<unknown>,
      label?: string
    ) => {
      if (!scanGateEnabled) {
        try {
          void action();
        } catch {
          // caller handles errors
        }
        return;
      }

      const token = ++scanTokenRef.current;
      const startedAt = Date.now();
      setScanGate({
        open: true,
        minimized: false,
        isLive: true,
        phase,
        label,
        progress: null,
        startedAt,
      });

      const minBeatMs = phase === "download" || phase === "upload" ? 520 : 650;

      // Defer execution by one frame so the holographic scan beam paints immediately
      window.requestAnimationFrame(() => {
        let maybePromise: void | Promise<unknown>;
        try {
          maybePromise = action();
        } catch {
          if (scanTokenRef.current === token) {
            setScanGate((prev) => ({ ...prev, open: false, isLive: false, minimized: false, progress: null }));
          }
          return;
        }

        const isPromise =
          maybePromise !== null &&
          typeof maybePromise === "object" &&
          typeof (maybePromise as Promise<unknown>).then === "function";

        const closeIfCurrent = () => {
          const elapsed = Date.now() - startedAt;
          const remaining = Math.max(0, minBeatMs - elapsed);
          window.setTimeout(() => {
            if (scanTokenRef.current === token) {
              setScanGate((prev) => ({
                ...prev,
                open: false,
                isLive: false,
                minimized: false,
                progress: null,
              }));
            }
          }, remaining);
        };

        if (isPromise) {
          Promise.resolve(maybePromise).then(closeIfCurrent, closeIfCurrent);
        } else {
          // Synchronous actions keep a crisp brief visual beat and never stall
          setScanGate((prev) =>
            scanTokenRef.current === token ? { ...prev, progress: 100 } : prev
          );
          closeIfCurrent();
        }
      });
    },
    [scanGateEnabled]
  );

  // Safely hide the overlay into background while letting the running job & auto-download finish
  const minimizeScanGate = useCallback(() => {
    setScanGate((prev) => ({
      ...prev,
      open: false,
      minimized: prev.isLive,
    }));
  }, []);

  const restoreScanGate = useCallback(() => {
    setScanGate((prev) => ({
      ...prev,
      open: prev.isLive,
      minimized: false,
    }));
  }, []);

  const handleToggleAutoDownload = useCallback((next: boolean) => {
    setAutoDownload(next);
    try {
      localStorage.setItem("nagafile-autodownload", String(next));
    } catch {
      // ignore
    }
  }, []);

  const handleMultiDownloadChange = useCallback((mode: MultiDownloadMode) => {
    setMultiDownloadMode(mode);
    try {
      localStorage.setItem("nagafile-multidownload", mode);
    } catch {
      // ignore
    }
  }, []);

  const handleToggleUxMode = useCallback((mode: UxMode) => {
    setUxMode(mode);
    try {
      localStorage.setItem("nagafile-ux-mode", mode);
    } catch {
      // ignore
    }
  }, []);

  const handleStartFresh = useCallback(() => {
    setQueues((prev) => {
      prev[activeTool].forEach((it) => {
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      });
      return { ...prev, [activeTool]: [] };
    });
    setSelectedIds((prev) => ({ ...prev, [activeTool]: null }));
    setDismissedSuggestions(new Set());
    setLayoutScope("global");
    setSplitRange("");
    setSplitTotalPages(null);
    setPageOrder([]);
    setBatchRenamePattern("");
    setCropOptions(DEFAULT_CROP);
    setNotice({ kind: "info", text: extra.resetDone });
  }, [activeTool, extra.resetDone]);

  const currentItems = queues[activeTool];
  const selectedId = selectedIds[activeTool];
  const selectedIndex = useMemo(
    () => Math.max(0, currentItems.findIndex((i) => i.id === selectedId)),
    [currentItems, selectedId]
  );
  const selectedItem = currentItems.find((i) => i.id === selectedId) ?? currentItems[0] ?? null;
  const hasPptxInQueue = useMemo(
    () => activeTool === "pdf" && currentItems.some((i) => i.kind === "pptx"),
    [activeTool, currentItems]
  );
  const activeMeta = t.tools[activeTool];
  const isStandalone = STANDALONE_TOOLS.has(activeTool);

  const smartSuggestions = useMemo(() => {
    const all = analyzeQueueDiagnostics(currentItems, activeTool, globalLayout);
    const filtered = all.filter((s) => !dismissedSuggestions.has(s.id));
    if (uxMode === "simple") {
      return filtered.filter((s) => s.id === "corrupt" || s.id === "duplicates");
    }
    return filtered;
  }, [currentItems, activeTool, globalLayout, dismissedSuggestions, uxMode]);

  const compressionEstimate = useMemo(() => {
    if (activeTool !== "banana" || currentItems.length === 0) return null;
    return estimateCompressedTotalBytes(currentItems, compressOptions);
  }, [activeTool, currentItems, compressOptions]);

  const handleFilesAdded = useCallback(
    async (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;

      let targetTool: ToolId = activeTool;
      let autoRouted = false;

      const kinds = incoming.map((f) => detectFileKind(f));
      const matchesActive = kinds.some((k) => isFileAcceptedForTool(k, activeTool));
      if (!matchesActive) {
        if (kinds.some((k) => ["docx", "pptx", "txt", "html"].includes(k))) {
          targetTool = "pdf";
          autoRouted = true;
        } else if (kinds.some((k) => k === "video" || k === "audio")) {
          targetTool = "media";
          autoRouted = true;
        } else if (kinds.some((k) => k === "pdf")) {
          targetTool = "merge-split";
          autoRouted = true;
        } else if (kinds.some((k) => k === "image")) {
          targetTool = "picha";
          autoRouted = true;
        }
      }

      const rejected: string[] = [];
      const acceptedItems: QueueItem[] = [];

      for (const file of incoming) {
        const kind = detectFileKind(file);
        if (!isFileAcceptedForTool(kind, targetTool)) {
          rejected.push(file.name);
          continue;
        }
        const ext = getExtension(file.name);
        const isEmpty = file.size === 0;
        let previewUrl: string | undefined;
        if (kind === "image" && !isEmpty) {
          previewUrl = URL.createObjectURL(file);
          previewUrlsRef.current.push(previewUrl);
        }
        acceptedItems.push({
          id: createUid(),
          file,
          name: file.name,
          ext,
          size: file.size,
          lastModified: file.lastModified,
          kind,
          previewUrl,
          addedAt: Date.now(),
          status: isEmpty ? "error" : "idle",
          isCorrupt: isEmpty,
          errorMessage: isEmpty ? t.smart.emptyFileError : undefined,
        });
      }

      if (acceptedItems.length > 0) {
        const applyAccepted = () => {
          if (autoRouted && targetTool !== activeTool) {
            setActiveTool(targetTool);
            if (window.location.hash !== `#${targetTool}`) {
              window.history.replaceState(null, "", `#${targetTool}`);
            }
          }
          setDismissedSuggestions(new Set());
          setQueues((prev) => ({
            ...prev,
            [targetTool]: [...prev[targetTool], ...acceptedItems],
          }));
          setSelectedIds((prev) => ({
            ...prev,
            [targetTool]: prev[targetTool] ?? acceptedItems[0].id,
          }));

          if (autoRouted) {
            setNotice({ kind: "info", text: t.smart.autoRouted(t.tools[targetTool].shortLabel) });
          } else if (rejected.length > 0) {
            setNotice({ kind: "info", text: t.notices.someRejected(acceptedItems.length, rejected.length) });
          } else {
            setNotice(null);
          }

          for (const item of acceptedItems) {
            if (item.kind === "image" && item.previewUrl && !item.isCorrupt) {
              loadImageDimensions(item.previewUrl)
                .then(({ width, height }) => {
                  setQueues((prev) => ({
                    ...prev,
                    [targetTool]: prev[targetTool].map((row) =>
                      row.id === item.id ? { ...row, width, height } : row
                    ),
                  }));
                })
                .catch(() => {
                  setQueues((prev) => ({
                    ...prev,
                    [targetTool]: prev[targetTool].map((row) =>
                      row.id === item.id
                        ? { ...row, isCorrupt: true, status: "error", errorMessage: t.smart.corruptFileTag }
                        : row
                    ),
                  }));
                });
            }
          }
        };

        runWithScanGate("upload", applyAccepted);
      } else if (rejected.length > 0) {
        setNotice({ kind: "error", text: t.notices.allRejected(t.tools[activeTool].acceptedHint) });
      }
    },
    [activeTool, t, runWithScanGate]
  );

  const handleReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      setQueues((prev) => {
        const list = [...prev[activeTool]];
        if (fromIndex < 0 || fromIndex >= list.length) return prev;
        const clampedTo = Math.max(0, Math.min(list.length - 1, toIndex));
        const [moved] = list.splice(fromIndex, 1);
        list.splice(clampedTo, 0, moved);
        return { ...prev, [activeTool]: list };
      });
    },
    [activeTool]
  );

  const handleMoveToFirst = useCallback(
    (index: number) => {
      const name = queues[activeTool][index]?.name;
      runWithScanGate("queue", () => handleReorder(index, 0), name);
    },
    [activeTool, handleReorder, queues, runWithScanGate]
  );

  const handleRemove = useCallback(
    (id: string) => {
      setQueues((prev) => {
        const target = prev[activeTool].find((i) => i.id === id);
        if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
        const nextList = prev[activeTool].filter((i) => i.id !== id);
        setSelectedIds((selPrev) => ({
          ...selPrev,
          [activeTool]: selPrev[activeTool] === id ? nextList[0]?.id ?? null : selPrev[activeTool],
        }));
        return { ...prev, [activeTool]: nextList };
      });
    },
    [activeTool]
  );

  const handleRemoveMany = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      setQueues((prev) => {
        prev[activeTool].forEach((it) => {
          if (idSet.has(it.id) && it.previewUrl) URL.revokeObjectURL(it.previewUrl);
        });
        const nextList = prev[activeTool].filter((i) => !idSet.has(i.id));
        setSelectedIds((selPrev) => ({
          ...selPrev,
          [activeTool]:
            selPrev[activeTool] && idSet.has(selPrev[activeTool]!)
              ? nextList[0]?.id ?? null
              : selPrev[activeTool],
        }));
        return { ...prev, [activeTool]: nextList };
      });
    },
    [activeTool]
  );

  const handleClearAll = useCallback(() => {
    setQueues((prev) => {
      prev[activeTool].forEach((it) => {
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      });
      return { ...prev, [activeTool]: [] };
    });
    setSelectedIds((prev) => ({ ...prev, [activeTool]: null }));
    setLayoutScope("global");
    setDismissedSuggestions(new Set());
    setNotice(null);
  }, [activeTool]);

  const handleSort = useCallback(
    (mode: SortMode) => {
      setQueues((prev) => {
        const sorted = [...prev[activeTool]];
        switch (mode) {
          case "name-asc":
            sorted.sort((a, b) => a.name.localeCompare(b.name, t.intl));
            break;
          case "name-desc":
            sorted.sort((a, b) => b.name.localeCompare(a.name, t.intl));
            break;
          case "size-asc":
            sorted.sort((a, b) => a.size - b.size);
            break;
          case "size-desc":
            sorted.sort((a, b) => b.size - a.size);
            break;
          case "newest":
            sorted.sort((a, b) => b.lastModified - a.lastModified);
            break;
        }
        return { ...prev, [activeTool]: sorted };
      });
    },
    [activeTool, t.intl]
  );

  const handleUpdateLayout = useCallback(
    (patch: Partial<LayoutConfig>) => {
      if (layoutScope === "file" && selectedItem) {
        setQueues((prev) => ({
          ...prev,
          pdf: prev.pdf.map((row) =>
            row.id === selectedItem.id
              ? { ...row, layoutOverride: { ...row.layoutOverride, ...patch } }
              : row
          ),
        }));
      } else {
        setGlobalLayout((prev) => ({ ...prev, ...patch }));
      }
    },
    [layoutScope, selectedItem]
  );

  const handleResetFileOverride = useCallback(() => {
    if (!selectedItem) return;
    setQueues((prev) => ({
      ...prev,
      pdf: prev.pdf.map((row) =>
        row.id === selectedItem.id ? { ...row, layoutOverride: undefined } : row
      ),
    }));
  }, [selectedItem]);

  const moveQueueItemsToTool = useCallback(
    (dest: ToolId) => {
      const movable = currentItems.filter((i) => isFileAcceptedForTool(i.kind, dest));
      if (movable.length === 0) return;
      setQueues((prev) => ({
        ...prev,
        [dest]: [...prev[dest], ...movable.filter((m) => !prev[dest].some((e) => e.id === m.id))],
      }));
      setSelectedIds((prev) => ({ ...prev, [dest]: prev[dest] ?? movable[0].id }));
      setActiveTool(dest);
      setDismissedSuggestions(new Set());
      if (window.location.hash !== `#${dest}`) {
        window.history.replaceState(null, "", `#${dest}`);
      }
    },
    [currentItems]
  );

  const handleApplySuggestion = useCallback(
    (s: SmartSuggestion) => {
      if (s.id === "corrupt" && s.targetIds) {
        handleRemoveMany(s.targetIds);
        setNotice({ kind: "success", text: t.command.feedback({ summaryKey: "removeCorrupt" }) });
      } else if (s.id === "duplicates" && s.targetIds) {
        handleRemoveMany(s.targetIds);
        setNotice({ kind: "success", text: t.command.feedback({ summaryKey: "removeDuplicates" }) });
      } else if (s.id === "mixed-orientation") {
        setGlobalLayout((prev) => ({ ...prev, orientation: "auto", fitMode: "fit", marginPt: 20 }));
        setNotice({ kind: "success", text: t.command.feedback({ summaryKey: "autoOrient" }) });
      } else if (s.id === "smart-margins" && typeof s.recommendedMargin === "number") {
        setGlobalLayout((prev) => ({ ...prev, marginPt: s.recommendedMargin! }));
        setNotice({ kind: "success", text: t.command.feedback({ summaryKey: "layoutUpdated" }) });
      } else if (s.id === "route-heavy-compress") {
        setCompressOptions((prev) => ({ ...prev, ...COMPRESSION_PRESETS.email }));
        moveQueueItemsToTool("banana");
        setNotice({ kind: "info", text: t.smart.autoRouted(t.tools.banana.shortLabel) });
      } else if (s.id === "route-png-webp") {
        setImageOptions((prev) => ({ ...prev, format: "webp" }));
        setNotice({ kind: "success", text: t.command.feedback({ summaryKey: "convertImage", summaryValue: "WEBP" }) });
      } else if (s.id === "route-images-merge") {
        setPdfOptions((prev) => ({ ...prev, exportMode: "merge" }));
        moveQueueItemsToTool("pdf");
        setNotice({ kind: "info", text: t.smart.autoRouted(t.tools.pdf.shortLabel) });
      } else if (s.id === "route-pdfs-compress") {
        setCompressOptions((prev) => ({ ...prev, ...COMPRESSION_PRESETS.email }));
      }
      setDismissedSuggestions((prev) => new Set(prev).add(s.id));
    },
    [handleRemoveMany, moveQueueItemsToTool, t]
  );

  const handleDismissSuggestion = useCallback((id: string) => {
    setDismissedSuggestions((prev) => new Set(prev).add(id));
  }, []);

  const recordAndMaybeDownload = useCallback(
    async (
      blob: Blob,
      fileName: string,
      originalBytes: number,
      itemCount: number,
      note?: string,
      skipAutoDownload = false
    ) => {
      const blobUrl = URL.createObjectURL(blob);
      historyUrlsRef.current.push(blobUrl);
      const savedPercent = calcSavedPercent(originalBytes, blob.size);

      const entry: HistoryEntry = {
        id: createUid(),
        tool: activeTool,
        title: t.tools[activeTool].shortLabel,
        fileName,
        mimeType: blob.type || "application/octet-stream",
        itemCount,
        originalBytes,
        outputBytes: blob.size,
        savedPercent,
        createdAt: Date.now(),
        blobUrl,
        note,
      };
      setHistory((prev) => [entry, ...prev].slice(0, 25));

      if (autoDownload && !skipAutoDownload) {
        runWithScanGate("download", () => triggerDownload(blobUrl, fileName), fileName);
      }
    },
    [activeTool, autoDownload, runWithScanGate, t.tools]
  );

  const updateRowStatus = useCallback(
    (tool: ToolId, id: string, patch: Partial<QueueItem>) => {
      setQueues((prev) => ({
        ...prev,
        [tool]: prev[tool].map((row) => (row.id === id ? { ...row, ...patch } : row)),
      }));
    },
    []
  );

  const maybeStampPdf = async (blob: Blob): Promise<Blob> => {
    if (!stampNagaFile) return blob;
    try {
      return await applyWatermarkToPdf(blob, {
        kind: "logo",
        text: "",
        position: "bottom-right",
        opacity: 0.22,
        sizePercent: 12,
        color: "#09090b",
      });
    } catch {
      return blob;
    }
  };

  const maybeStampImage = async (blob: Blob, fmt: ImageOutputFormat): Promise<Blob> => {
    if (!stampNagaFile) return blob;
    try {
      return await applyWatermarkToImage(
        blob,
        {
          kind: "logo",
          text: "",
          position: "bottom-right",
          opacity: 0.22,
          sizePercent: 12,
          color: "#09090b",
        },
        fmt
      );
    } catch {
      return blob;
    }
  };

  const deliverOutputs = async (
    outputs: Array<{ name: string; blob: Blob; orig: number; note?: string }>,
    zipFileName: string,
    totalOrigBytes: number
  ) => {
    if (outputs.length === 1) {
      await recordAndMaybeDownload(
        outputs[0].blob,
        outputs[0].name,
        outputs[0].orig,
        1,
        outputs[0].note
      );
    } else if (multiDownloadMode === "zip") {
      setProgressText(t.notices.zipping);
      setProgressPct(94);
      const zipBlob = await bundleFilesAsZip(outputs);
      await recordAndMaybeDownload(zipBlob, zipFileName, totalOrigBytes, outputs.length);
    } else {
      for (const out of outputs) {
        await recordAndMaybeDownload(out.blob, out.name, out.orig, 1, out.note, false);
        await new Promise((r) => window.setTimeout(r, 180));
      }
    }
  };

  const executeConversion = async () => {
    const runnable = currentItems.filter((i) => !i.isCorrupt && i.size > 0);
    if (runnable.length === 0 || isProcessing) return;

    setMobileDrawerOpen(false);
    cancelRef.current = false;
    setIsProcessing(true);
    setProgressPct(4);
    setProgressText(t.notices.preparing);
    setNotice(null);

    const tool = activeTool;
    const totalOrigBytes = runnable.reduce((acc, i) => acc + i.size, 0);

    try {
      if (tool === "pdf") {
        if (pdfOptions.exportMode === "merge") {
          const { blob: rawBlob, hasPptxNote } = await convertItemsToPdf(
            runnable,
            globalLayout,
            pdfOptions.backgroundColor,
            (curr, total, label) => {
              const name = label.replace(/^[^:]+:\s*/, "");
              setProgressText(t.notices.convertingItem(name));
              setProgressPct(Math.round((curr / total) * 90));
            },
            () => cancelRef.current
          );
          const blob = await maybeStampPdf(rawBlob);
          const outName = `${sanitizeFileName(pdfOptions.outputName, "nagafile-document")}.pdf`;
          await recordAndMaybeDownload(
            blob,
            outName,
            totalOrigBytes,
            runnable.length,
            hasPptxNote ? t.notices.pptxNoteMerged : undefined
          );
          setQueues((prev) => ({
            ...prev,
            pdf: prev.pdf.map((r) => (r.isCorrupt ? r : { ...r, status: "done" })),
          }));
          setProgressPct(100);
          setNotice({
            kind: "success",
            text: autoDownload
              ? t.notices.pdfDoneAuto(formatBytes(blob.size))
              : t.notices.pdfDoneManual(formatBytes(blob.size)),
          });
        } else {
          const outputs: Array<{ name: string; blob: Blob; orig: number; note?: string }> = [];
          for (let i = 0; i < runnable.length; i++) {
            if (cancelRef.current) throw new Error("CANCELLED");
            const item = runnable[i];
            updateRowStatus("pdf", item.id, { status: "processing", errorMessage: undefined });
            setProgressText(t.notices.convertingProgress(i + 1, runnable.length, item.name));
            setProgressPct(Math.round((i / runnable.length) * 88));
            const { blob: rawBlob, hasPptxNote } = await convertItemsToPdf(
              [item],
              globalLayout,
              pdfOptions.backgroundColor
            );
            const blob = await maybeStampPdf(rawBlob);
            updateRowStatus("pdf", item.id, { status: "done", resultSize: blob.size });
            outputs.push({
              name: `${sanitizeFileName(stripExtension(item.name))}.pdf`,
              blob,
              orig: item.size,
              note: hasPptxNote ? t.notices.pptxNoteShort : undefined,
            });
            await nextTick();
          }
          await deliverOutputs(
            outputs,
            `${sanitizeFileName(pdfOptions.outputName, "nagafile-pdf")}.zip`,
            totalOrigBytes
          );
          setProgressPct(100);
          setNotice({ kind: "success", text: t.notices.pdfSeparateDone(outputs.length, autoDownload) });
        }
      } else if (tool === "picha") {
        const outputs: Array<{ name: string; blob: Blob; orig: number }> = [];
        const outExt = imageOptions.format === "jpeg" ? "jpg" : imageOptions.format;
        for (let i = 0; i < runnable.length; i++) {
          if (cancelRef.current) throw new Error("CANCELLED");
          const item = runnable[i];
          updateRowStatus("picha", item.id, { status: "processing", errorMessage: undefined });
          setProgressText(t.notices.convertingProgress(i + 1, runnable.length, item.name));
          setProgressPct(Math.round((i / runnable.length) * 88));
          const result = await transformImageFile(item.file, {
            format: imageOptions.format,
            quality: imageOptions.quality,
            backgroundColor: imageOptions.backgroundColor,
          });
          const stamped = await maybeStampImage(result.blob, imageOptions.format);
          const outName = applyBatchRenamePattern(batchRenamePattern, item.name, i, outExt);
          updateRowStatus("picha", item.id, { status: "done", resultSize: stamped.size });
          outputs.push({ name: outName, blob: stamped, orig: item.size });
          await nextTick();
        }
        await deliverOutputs(outputs, `nagafile-images-${outExt}.zip`, totalOrigBytes);
        setProgressPct(100);
        setNotice({
          kind: "success",
          text: t.notices.imageDone(outputs.length, imageOptions.format.toUpperCase(), autoDownload),
        });
      } else if (tool === "merge-split") {
        const target = runnable[0];
        if (toolkitMode === "merge") {
          if (runnable.length < 2) {
            setNotice({ kind: "error", text: extra.mergeSplit.needTwo });
            setIsProcessing(false);
            return;
          }
          const merged = await mergePdfFiles(
            runnable.map((r) => r.file),
            (curr, total, name) => {
              setProgressText(t.notices.convertingProgress(curr, total, name));
              setProgressPct(Math.round((curr / total) * 90));
            }
          );
          await recordAndMaybeDownload(merged, "nagafile-merged.pdf", totalOrigBytes, runnable.length);
          setProgressPct(100);
          setNotice({ kind: "success", text: extra.mergeSplit.mergeDone(formatBytes(merged.size)) });
        } else if (toolkitMode === "split") {
          const { blob, extractedCount, totalPages } = await splitPdfByRanges(target.file, splitRange);
          await recordAndMaybeDownload(
            blob,
            `${sanitizeFileName(stripExtension(target.name))}-split.pdf`,
            target.size,
            1
          );
          setProgressPct(100);
          setNotice({ kind: "success", text: extra.mergeSplit.splitDone(extractedCount, totalPages) });
        } else if (toolkitMode === "rotate") {
          const { blob, rotatedCount } = await rotatePdfPages(target.file, rotateDeg, splitRange);
          await recordAndMaybeDownload(
            blob,
            `${sanitizeFileName(stripExtension(target.name))}-rotated.pdf`,
            target.size,
            1
          );
          setProgressPct(100);
          setNotice({ kind: "success", text: extra.mergeSplit.rotateDone(rotatedCount) });
        } else if (toolkitMode === "reorder") {
          const { blob, keptCount } = await reorderAndDeletePdfPages(target.file, pageOrder);
          await recordAndMaybeDownload(
            blob,
            `${sanitizeFileName(stripExtension(target.name))}-reordered.pdf`,
            target.size,
            1
          );
          setProgressPct(100);
          setNotice({ kind: "success", text: extra.mergeSplit.reorderDone(keptCount) });
        } else {
          const { blob, totalPages } = await addPageNumbersToPdf(target.file, numberPos, numberStart);
          await recordAndMaybeDownload(
            blob,
            `${sanitizeFileName(stripExtension(target.name))}-numbered.pdf`,
            target.size,
            1
          );
          setProgressPct(100);
          setNotice({ kind: "success", text: extra.mergeSplit.numbersDone(totalPages) });
        }
      } else if (tool === "pdf-images") {
        const allOutputs: Array<{ name: string; blob: Blob; orig: number }> = [];
        for (let i = 0; i < runnable.length; i++) {
          if (cancelRef.current) throw new Error("CANCELLED");
          const item = runnable[i];
          updateRowStatus("pdf-images", item.id, { status: "processing", errorMessage: undefined });
          const pages = await pdfToImageBlobs(
            item.file,
            pdfImgFormat,
            pdfImgScale,
            0.9,
            (curr, total) => {
              setProgressText(`${item.name} · ${curr}/${total}`);
              setProgressPct(Math.round(((i + curr / total) / runnable.length) * 88));
            },
            () => cancelRef.current
          );
          for (const p of pages) {
            allOutputs.push({
              name: p.name,
              blob: p.blob,
              orig: Math.round(item.size / Math.max(1, pages.length)),
            });
          }
          updateRowStatus("pdf-images", item.id, { status: "done" });
        }
        await deliverOutputs(allOutputs, "nagafile-pdf-pages.zip", totalOrigBytes);
        setProgressPct(100);
        setNotice({ kind: "success", text: extra.pdfImages.done(allOutputs.length) });
      } else if (tool === "crop") {
        const outputs: Array<{ name: string; blob: Blob; orig: number }> = [];
        const outExt = cropOptions.format === "jpeg" ? "jpg" : cropOptions.format;
        for (let i = 0; i < runnable.length; i++) {
          if (cancelRef.current) throw new Error("CANCELLED");
          const item = runnable[i];
          updateRowStatus("crop", item.id, { status: "processing", errorMessage: undefined });
          setProgressText(t.notices.convertingProgress(i + 1, runnable.length, item.name));
          setProgressPct(Math.round((i / runnable.length) * 88));
          const blob = await cropAndResizeImage(item.file, cropOptions);
          const suffix = cropOptions.sheet !== "none" ? `sheet-${cropOptions.sheet}` : cropOptions.preset;
          const outName = `${sanitizeFileName(stripExtension(item.name))}-${suffix}.${outExt}`;
          updateRowStatus("crop", item.id, { status: "done", resultSize: blob.size });
          outputs.push({ name: outName, blob, orig: item.size });
          await nextTick();
        }
        await deliverOutputs(outputs, "nagafile-passport-photos.zip", totalOrigBytes);
        setProgressPct(100);
        setNotice({ kind: "success", text: extra.crop.done(outputs.length) });
      } else if (tool === "watermark") {
        const outputs: Array<{ name: string; blob: Blob; orig: number }> = [];
        for (let i = 0; i < runnable.length; i++) {
          if (cancelRef.current) throw new Error("CANCELLED");
          const item = runnable[i];
          updateRowStatus("watermark", item.id, { status: "processing", errorMessage: undefined });
          setProgressText(t.notices.convertingProgress(i + 1, runnable.length, item.name));
          setProgressPct(Math.round((i / runnable.length) * 88));
          let outBlob: Blob;
          let outExt = item.ext || "png";
          if (item.kind === "pdf") {
            outBlob = await applyWatermarkToPdf(item.file, watermarkOptions);
            outExt = "pdf";
          } else {
            const fmt: "jpeg" | "png" | "webp" =
              item.ext === "jpg" || item.ext === "jpeg"
                ? "jpeg"
                : item.ext === "webp"
                ? "webp"
                : "png";
            outBlob = await applyWatermarkToImage(item.file, watermarkOptions, fmt);
            outExt = fmt === "jpeg" ? "jpg" : fmt;
          }
          updateRowStatus("watermark", item.id, { status: "done", resultSize: outBlob.size });
          outputs.push({
            name: `${sanitizeFileName(stripExtension(item.name))}-stamped.${outExt}`,
            blob: outBlob,
            orig: item.size,
          });
          await nextTick();
        }
        await deliverOutputs(outputs, "nagafile-watermarked.zip", totalOrigBytes);
        setProgressPct(100);
        setNotice({ kind: "success", text: extra.watermark.done(outputs.length) });
      } else {
        // Compressor ("banana")
        const outputs: Array<{ name: string; blob: Blob; orig: number; note?: string }> = [];
        let totalOutBytes = 0;

        for (let i = 0; i < runnable.length; i++) {
          if (cancelRef.current) throw new Error("CANCELLED");
          const item = runnable[i];
          updateRowStatus("banana", item.id, { status: "processing", errorMessage: undefined });
          setProgressText(t.notices.convertingProgress(i + 1, runnable.length, item.name));
          setProgressPct(Math.round((i / runnable.length) * 88));

          if (item.kind === "pdf") {
            const res = await compressPdfFile(item.file, compressOptions, (msg) =>
              setProgressText(msg)
            );
            updateRowStatus("banana", item.id, { status: "done", resultSize: res.blob.size });
            outputs.push({
              name: `${sanitizeFileName(stripExtension(item.name))}-compressed.pdf`,
              blob: res.blob,
              orig: item.size,
              note: res.note,
            });
            totalOutBytes += res.blob.size;
          } else {
            let targetFmt: ImageOutputFormat = "jpeg";
            if (compressOptions.outputFormat === "original") {
              if (item.ext === "png") targetFmt = "png";
              else if (item.ext === "webp") targetFmt = "webp";
            } else {
              targetFmt = compressOptions.outputFormat;
            }

            let res = await transformImageFile(item.file, {
              format: targetFmt,
              quality: compressOptions.imageQuality,
              maxDimension: compressOptions.maxDimension || undefined,
              backgroundColor: "#ffffff",
            });

            const budget = compressOptions.targetBytes;
            if (budget && budget > 0 && res.blob.size > budget && targetFmt !== "png") {
              const steps = [
                { q: 0.68, d: 1600 },
                { q: 0.56, d: 1400 },
                { q: 0.45, d: 1200 },
                { q: 0.35, d: 1000 },
                { q: 0.25, d: 800 },
              ];
              for (const step of steps) {
                if (cancelRef.current) throw new Error("CANCELLED");
                const attempt = await transformImageFile(item.file, {
                  format: targetFmt,
                  quality: Math.min(step.q, compressOptions.imageQuality),
                  maxDimension:
                    compressOptions.maxDimension > 0
                      ? Math.min(step.d, compressOptions.maxDimension)
                      : step.d,
                  backgroundColor: "#ffffff",
                });
                if (attempt.blob.size < res.blob.size) res = attempt;
                if (res.blob.size <= budget) break;
              }
            }

            const keepOrig =
              compressOptions.outputFormat === "original" &&
              res.blob.size >= item.size &&
              compressOptions.maxDimension === 0 &&
              !budget;
            const finalBlob = keepOrig ? item.file : res.blob;
            const outExt = keepOrig
              ? item.ext || mimeToExtension(res.mimeType)
              : targetFmt === "jpeg"
              ? "jpg"
              : targetFmt;

            updateRowStatus("banana", item.id, { status: "done", resultSize: finalBlob.size });
            outputs.push({
              name: `${sanitizeFileName(stripExtension(item.name))}-compressed.${outExt}`,
              blob: finalBlob,
              orig: item.size,
              note: keepOrig ? t.notices.keepOriginalNote : undefined,
            });
            totalOutBytes += finalBlob.size;
          }
          await nextTick();
        }

        const totalSavedPct = calcSavedPercent(totalOrigBytes, totalOutBytes);
        await deliverOutputs(outputs, "nagafile-compressed.zip", totalOrigBytes);
        setProgressPct(100);
        setNotice({
          kind: "success",
          text:
            totalSavedPct > 0
              ? t.notices.compressDoneSaved(
                  formatBytes(totalOrigBytes),
                  formatBytes(totalOutBytes),
                  totalSavedPct
                )
              : t.notices.compressDone(formatBytes(totalOutBytes)),
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.notices.unknownError;
      setNotice({ kind: msg === "CANCELLED" ? "info" : "error", text: msg === "CANCELLED" ? t.notices.cancelled : msg });
    } finally {
      setIsProcessing(false);
      setProgressText("");
    }
  };

  const handleRunConversion = () => {
    const runnable = currentItems.filter((i) => !i.isCorrupt && i.size > 0);
    if (runnable.length === 0 || isProcessing) return;
    const phase: ScanGatePhase =
      activeTool === "banana"
        ? "compress"
        : activeTool === "merge-split" && toolkitMode === "merge"
        ? "queue"
        : activeTool === "crop"
        ? "passport"
        : "convert";
    runWithScanGate(phase, () => executeConversion(), t.tools[activeTool].shortLabel);
  };

  const handleQuickCommand = useCallback(
    (raw: string) => {
      const action = parseQuickCommand(raw);
      if (action.removeDuplicates) handleRemoveMany(findDuplicateIds(currentItems));
      if (action.removeCorrupt) handleRemoveMany(findCorruptIds(currentItems));
      if (action.sortMode) handleSort(action.sortMode);
      if (action.pdfExportMode) setPdfOptions((p) => ({ ...p, exportMode: action.pdfExportMode! }));
      if (action.layoutPatch) setGlobalLayout((p) => ({ ...p, ...action.layoutPatch }));
      if (action.imageFormat) setImageOptions((p) => ({ ...p, format: action.imageFormat! }));
      if (action.compressPatch) setCompressOptions((p) => ({ ...p, ...action.compressPatch }));
      if (action.switchTool && action.switchTool !== activeTool) {
        const compatible = currentItems.filter((i) => isFileAcceptedForTool(i.kind, action.switchTool!));
        if (compatible.length > 0) moveQueueItemsToTool(action.switchTool);
        else handleSelectTool(action.switchTool);
      }
      setNotice({
        kind: action.summaryKey === "unrecognized" ? "info" : "success",
        text: t.command.feedback(action),
      });
      if (action.triggerRun && currentItems.length > 0) {
        window.setTimeout(() => {
          void handleRunConversion();
        }, 60);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeTool, currentItems, handleRemoveMany, handleSelectTool, handleSort, moveQueueItemsToTool, t]
  );

  const handleClearHistory = useCallback(() => {
    historyUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    historyUrlsRef.current = [];
    setHistory([]);
  }, []);

  const runnableCount = useMemo(
    () => currentItems.filter((i) => !i.isCorrupt && i.size > 0).length,
    [currentItems]
  );

  const primaryCtaLabel =
    activeTool === "pdf"
      ? pdfOptions.exportMode === "merge"
        ? t.sidebar.ctaPdfMerge
        : t.sidebar.ctaPdfSeparate
      : activeTool === "picha"
      ? t.sidebar.ctaImage(imageOptions.format.toUpperCase())
      : activeTool === "merge-split"
      ? toolkitMode === "merge"
        ? extra.mergeSplit.ctaMerge
        : toolkitMode === "split"
        ? extra.mergeSplit.ctaSplit
        : toolkitMode === "rotate"
        ? extra.mergeSplit.ctaRotate
        : toolkitMode === "reorder"
        ? extra.mergeSplit.ctaReorder
        : extra.mergeSplit.ctaNumbers
      : activeTool === "pdf-images"
      ? extra.pdfImages.cta
      : activeTool === "crop"
      ? extra.crop.cta
      : activeTool === "watermark"
      ? extra.watermark.cta
      : t.sidebar.ctaCompress;

  const smallOptBtn = (active: boolean) =>
    `flex-1 inline-flex h-8 min-w-0 items-center justify-center rounded-md px-2 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] active:scale-[0.97] ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] shadow-[0_1px_2px_rgba(0,0,0,0.06)] border border-[var(--border-hairline)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  const renderSettingsContent = () => (
    <>
      {activeTool === "pdf" && (
        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {t.sidebar.exportMode}
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              <button type="button" onClick={() => setPdfOptions((p) => ({ ...p, exportMode: "merge" }))} className={smallOptBtn(pdfOptions.exportMode === "merge")}>
                <span className="truncate">{t.sidebar.mergeOnePdf}</span>
              </button>
              <button type="button" onClick={() => setPdfOptions((p) => ({ ...p, exportMode: "separate" }))} className={smallOptBtn(pdfOptions.exportMode === "separate")}>
                <span className="truncate">{t.sidebar.separatePdfs}</span>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="pdf-output-name" className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {t.sidebar.outputName}
            </label>
            <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 focus-within:border-[var(--ink)] focus-within:ring-2 focus-within:ring-[var(--ink)]/15">
              <input
                id="pdf-output-name"
                type="text"
                value={pdfOptions.outputName}
                onChange={(e) => setPdfOptions((p) => ({ ...p, outputName: e.target.value }))}
                className="h-9 flex-1 min-w-0 bg-transparent text-xs text-[var(--ink)] outline-none"
                placeholder={t.sidebar.outputPlaceholder}
              />
              <span className="font-mono text-xs text-[var(--ink-muted)] shrink-0">.pdf</span>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--ink)]">
            <input
              type="checkbox"
              checked={stampNagaFile}
              onChange={(e) => setStampNagaFile(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
            />
            <NagaFileLogo size={16} />
            <span>{extra.stampToggle}</span>
          </label>

          {uxMode === "pro" && (
            <>
              <div className="h-px bg-[var(--border-hairline)]" />
              <LayoutControls
                globalLayout={globalLayout}
                selectedItem={selectedItem}
                selectedIndex={selectedIndex}
                scope={layoutScope}
                onScopeChange={setLayoutScope}
                onUpdateLayout={handleUpdateLayout}
                onResetFileOverride={handleResetFileOverride}
                backgroundColor={pdfOptions.backgroundColor}
                onBackgroundColorChange={(color) => setPdfOptions((p) => ({ ...p, backgroundColor: color }))}
                t={t}
              />
            </>
          )}
        </div>
      )}

      {activeTool === "picha" && (
        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {t.sidebar.imageOutputFormat}
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              {(
                [
                  { v: "webp", label: "WEBP" },
                  { v: "jpeg", label: "JPG" },
                  { v: "png", label: "PNG" },
                ] as Array<{ v: ImageOutputFormat; label: string }>
              ).map(({ v, label }) => (
                <button key={v} type="button" onClick={() => setImageOptions((p) => ({ ...p, format: v }))} className={smallOptBtn(imageOptions.format === v)}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {imageOptions.format !== "png" && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="img-quality" className="text-xs font-medium text-[var(--ink-secondary)]">
                  {t.sidebar.imageQuality}
                </label>
                <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                  {Math.round(imageOptions.quality * 100)}%
                </span>
              </div>
              <input
                id="img-quality"
                type="range"
                min={0.15}
                max={1}
                step={0.01}
                value={imageOptions.quality}
                onChange={(e) => setImageOptions((p) => ({ ...p, quality: Number(e.target.value) }))}
                className="range-luxury"
              />
            </div>
          )}

          <div>
            <label htmlFor="batch-rename" className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.batchRenameLabel}
            </label>
            <input
              id="batch-rename"
              type="text"
              value={batchRenamePattern}
              onChange={(e) => setBatchRenamePattern(e.target.value)}
              placeholder={extra.batchRenamePlaceholder}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
            />
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">{extra.batchRenameHint}</p>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--ink)]">
            <input
              type="checkbox"
              checked={stampNagaFile}
              onChange={(e) => setStampNagaFile(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
            />
            <NagaFileLogo size={16} />
            <span>{extra.stampToggle}</span>
          </label>

          <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">{extra.exifNote}</p>
        </div>
      )}

      {activeTool === "banana" && (
        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {t.smart.presetsLabel}
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              {(
                [
                  { id: "email", label: t.smart.presetEmail },
                  { id: "web", label: t.smart.presetWeb },
                  { id: "print", label: t.smart.presetPrint },
                ] as Array<{ id: Exclude<CompressionPreset, "custom">; label: string }>
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setCompressOptions((p) => ({ ...p, ...COMPRESSION_PRESETS[preset.id] }))}
                  className={smallOptBtn(compressOptions.preset === preset.id)}
                >
                  <span className="truncate">{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {t.sidebar.compressFormat}
            </label>
            <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
              {(
                [
                  { v: "original", label: t.sidebar.originalFormat },
                  { v: "webp", label: "WEBP" },
                  { v: "jpeg", label: "JPG" },
                  { v: "png", label: "PNG" },
                ] as Array<{ v: CompressOutputFormat; label: string }>
              ).map(({ v, label }) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setCompressOptions((p) => ({ ...p, outputFormat: v, preset: "custom" }))}
                  className={smallOptBtn(compressOptions.outputFormat === v)}
                >
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="compress-quality" className="text-xs font-medium text-[var(--ink-secondary)]">
                {t.sidebar.qualityLevel}
              </label>
              <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                {Math.round(compressOptions.imageQuality * 100)}%
              </span>
            </div>
            <input
              id="compress-quality"
              type="range"
              min={0.15}
              max={0.95}
              step={0.01}
              value={compressOptions.imageQuality}
              onChange={(e) =>
                setCompressOptions((p) => ({ ...p, imageQuality: Number(e.target.value), preset: "custom", targetBytes: null }))
              }
              className="range-luxury"
            />
          </div>

          <div>
            <label htmlFor="max-dimension" className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {t.sidebar.maxDimension}
            </label>
            <select
              id="max-dimension"
              value={compressOptions.maxDimension}
              onChange={(e) => setCompressOptions((p) => ({ ...p, maxDimension: Number(e.target.value), preset: "custom" }))}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink)]"
            >
              <option value={0}>{t.sidebar.keepOriginalDims}</option>
              <option value={2560}>{t.sidebar.maxPx(2560, "2K")}</option>
              <option value={1920}>{t.sidebar.maxPx(1920, "Full HD")}</option>
              <option value={1600}>{t.sidebar.maxPx(1600, "Email")}</option>
              <option value={1280}>{t.sidebar.maxPx(1280, "Web")}</option>
              <option value={800}>{t.sidebar.maxPx(800, "Small")}</option>
            </select>
          </div>

          {compressionEstimate && compressionEstimate.originalBytes > 0 && (
            <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3.5 text-xs">
              <span className="text-[var(--ink-secondary)]">{t.smart.estimateLabel}</span>
              <span className="font-mono tabular-nums text-[var(--ink)]">
                {formatBytes(compressionEstimate.estimatedBytes)}
                {compressionEstimate.estimatedSavedPercent > 0 && (
                  <span className="ml-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                    ({t.smart.estimateSaved(compressionEstimate.estimatedSavedPercent)})
                  </span>
                )}
              </span>
            </div>
          )}
        </div>
      )}

      {activeTool === "merge-split" && (
        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.mergeSplit.modeLabel}
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              {(
                [
                  { id: "merge", label: extra.mergeSplit.merge },
                  { id: "split", label: extra.mergeSplit.split },
                  { id: "rotate", label: extra.mergeSplit.rotate },
                  { id: "reorder", label: extra.mergeSplit.reorder },
                  { id: "numbers", label: extra.mergeSplit.numbers },
                ] as Array<{ id: PdfToolkitMode; label: string }>
              ).map((m) => (
                <button key={m.id} type="button" onClick={() => setToolkitMode(m.id)} className={smallOptBtn(toolkitMode === m.id)}>
                  <span className="truncate">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {(toolkitMode === "split" || toolkitMode === "rotate") && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.mergeSplit.rangeLabel}
              </label>
              <input
                type="text"
                value={splitRange}
                onChange={(e) => setSplitRange(e.target.value)}
                placeholder={extra.mergeSplit.rangePlaceholder}
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
              />
              <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                {extra.mergeSplit.rangeHint(splitTotalPages)}
              </p>
            </div>
          )}

          {toolkitMode === "rotate" && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.mergeSplit.rotateDegLabel}
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                {([90, 180, 270] as const).map((deg) => (
                  <button key={deg} type="button" onClick={() => setRotateDeg(deg)} className={smallOptBtn(rotateDeg === deg)}>
                    {deg}°
                  </button>
                ))}
              </div>
            </div>
          )}

          {toolkitMode === "reorder" && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--ink-secondary)]">{extra.mergeSplit.reorderHint}</span>
                {splitTotalPages && (
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums shrink-0">
                    {extra.mergeSplit.keepCount(pageOrder.length, splitTotalPages)}
                  </span>
                )}
              </div>
              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {pageOrder.map((origIdx, pos) => (
                  <div key={`${origIdx}-${pos}`} className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs">
                    <span className="font-mono text-[var(--ink)]">{extra.mergeSplit.pageLabel(origIdx + 1)}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={pos === 0}
                        onClick={() =>
                          setPageOrder((prev) => {
                            const next = [...prev];
                            [next[pos - 1], next[pos]] = [next[pos], next[pos - 1]];
                            return next;
                          })
                        }
                        className="rounded p-1 text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={pos === pageOrder.length - 1}
                        onClick={() =>
                          setPageOrder((prev) => {
                            const next = [...prev];
                            [next[pos + 1], next[pos]] = [next[pos], next[pos + 1]];
                            return next;
                          })
                        }
                        className="rounded p-1 text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={pageOrder.length <= 1}
                        onClick={() => setPageOrder((prev) => prev.filter((_, i) => i !== pos))}
                        className="rounded p-1 text-red-500 hover:bg-red-500/10 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {toolkitMode === "numbers" && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                  {extra.mergeSplit.numberPosLabel}
                </label>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                  {(
                    [
                      { id: "bottom-center", label: extra.mergeSplit.posBottomCenter },
                      { id: "bottom-right", label: extra.mergeSplit.posBottomRight },
                      { id: "top-right", label: extra.mergeSplit.posTopRight },
                    ] as Array<{ id: PageNumberPosition; label: string }>
                  ).map((p) => (
                    <button key={p.id} type="button" onClick={() => setNumberPos(p.id)} className={smallOptBtn(numberPos === p.id)}>
                      <span className="truncate">{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                  {extra.mergeSplit.startNumLabel}
                </label>
                <input
                  type="number"
                  min={1}
                  value={numberStart}
                  onChange={(e) => setNumberStart(Math.max(1, Number(e.target.value) || 1))}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 font-mono text-xs text-[var(--ink)]"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {activeTool === "pdf-images" && (
        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.pdfImages.formatLabel}
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              <button type="button" onClick={() => setPdfImgFormat("jpeg")} className={smallOptBtn(pdfImgFormat === "jpeg")}>JPG</button>
              <button type="button" onClick={() => setPdfImgFormat("png")} className={smallOptBtn(pdfImgFormat === "png")}>PNG</button>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.pdfImages.scaleLabel}
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              {(
                [
                  { v: 1.2, label: extra.pdfImages.scaleStandard },
                  { v: 1.6, label: extra.pdfImages.scaleSharp },
                  { v: 2.0, label: extra.pdfImages.scaleUltra },
                ] as Array<{ v: number; label: string }>
              ).map(({ v, label }) => (
                <button key={v} type="button" onClick={() => setPdfImgScale(v)} className={smallOptBtn(pdfImgScale === v)}>
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTool === "crop" && (
        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.crop.presetLabel}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "passport", label: extra.crop.passport },
                  { id: "us-passport", label: extra.crop.usPassport },
                  { id: "square-50", label: extra.crop.square50 },
                  { id: "square", label: extra.crop.square },
                  { id: "story", label: extra.crop.story },
                  { id: "landscape", label: extra.crop.landscape },
                  { id: "web-og", label: extra.crop.webOg },
                  { id: "free", label: extra.crop.custom },
                ] as Array<{ id: CropPresetId; label: string }>
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCropOptions((prev) => ({ ...prev, preset: p.id }))}
                  className={`inline-flex h-8 items-center justify-center rounded-lg border px-2 text-xs font-medium transition-colors ${
                    cropOptions.preset === p.id
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                  }`}
                >
                  <span className="truncate">{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {cropOptions.preset === "free" && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">{extra.crop.widthLabel}</label>
                <input
                  type="number"
                  min={64}
                  max={4096}
                  value={cropOptions.customWidth}
                  onChange={(e) => setCropOptions((prev) => ({ ...prev, customWidth: Math.max(64, Math.min(4096, Number(e.target.value) || 1080)) }))}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">{extra.crop.heightLabel}</label>
                <input
                  type="number"
                  min={64}
                  max={4096}
                  value={cropOptions.customHeight}
                  onChange={(e) => setCropOptions((prev) => ({ ...prev, customHeight: Math.max(64, Math.min(4096, Number(e.target.value) || 1080)) }))}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
                />
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{extra.crop.zoom}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">{cropOptions.zoom.toFixed(2)}×</span>
              </div>
              <input type="range" min={1} max={3} step={0.05} value={cropOptions.zoom} onChange={(e) => setCropOptions((prev) => ({ ...prev, zoom: Number(e.target.value) }))} className="range-luxury" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{extra.crop.panX}</span>
                  <span className="font-mono text-[var(--ink-muted)]">{Math.round(cropOptions.panX * 100)}%</span>
                </div>
                <input type="range" min={0} max={1} step={0.01} value={cropOptions.panX} onChange={(e) => setCropOptions((prev) => ({ ...prev, panX: Number(e.target.value) }))} className="range-luxury" />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{extra.crop.panY}</span>
                  <span className="font-mono text-[var(--ink-muted)]">{Math.round(cropOptions.panY * 100)}%</span>
                </div>
                <input type="range" min={0} max={1} step={0.01} value={cropOptions.panY} onChange={(e) => setCropOptions((prev) => ({ ...prev, panY: Number(e.target.value) }))} className="range-luxury" />
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.crop.sheetLabel}
              </label>
              <select
                value={cropOptions.sheet}
                onChange={(e) => setCropOptions((prev) => ({ ...prev, sheet: e.target.value as PhotoSheetId }))}
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink)]"
              >
                <option value="none">{extra.crop.sheetNone}</option>
                {Object.values(PHOTO_SHEET_SPECS).map((spec) => (
                  <option key={spec.id} value={spec.id}>{spec.label}</option>
                ))}
              </select>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={cropOptions.showGuide}
                onChange={(e) => setCropOptions((prev) => ({ ...prev, showGuide: e.target.checked }))}
                className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
              />
              <span>{extra.crop.showGuide}</span>
            </label>
            {cropOptions.sheet !== "none" && (
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--ink-secondary)]">
                <input
                  type="checkbox"
                  checked={cropOptions.cutMarks}
                  onChange={(e) => setCropOptions((prev) => ({ ...prev, cutMarks: e.target.checked }))}
                  className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                />
                <span>{extra.crop.cutMarks}</span>
              </label>
            )}
          </div>
        </div>
      )}

      {activeTool === "watermark" && (
        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.watermark.kindLabel}
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              <button type="button" onClick={() => setWatermarkOptions((prev) => ({ ...prev, kind: "text" }))} className={smallOptBtn(watermarkOptions.kind === "text")}>
                {extra.watermark.kindText}
              </button>
              <button type="button" onClick={() => setWatermarkOptions((prev) => ({ ...prev, kind: "logo" }))} className={smallOptBtn(watermarkOptions.kind === "logo")}>
                {extra.watermark.kindLogo}
              </button>
            </div>
          </div>

          {watermarkOptions.kind === "text" ? (
            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                  {extra.watermark.textLabel}
                </label>
                <input
                  type="text"
                  value={watermarkOptions.text}
                  onChange={(e) => setWatermarkOptions((prev) => ({ ...prev, text: e.target.value }))}
                  placeholder={extra.watermark.textPlaceholder}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">{extra.watermark.colorLabel}</span>
                <div className="flex items-center gap-2">
                  {["#09090b", "#64748b", "#b91c1c", "#ffffff"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={c}
                      onClick={() => setWatermarkOptions((prev) => ({ ...prev, color: c }))}
                      className={`h-6 w-6 rounded-full border ${
                        watermarkOptions.color === c
                          ? "border-[var(--ink)] scale-110 ring-2 ring-[var(--ink)]/20"
                          : "border-[var(--border-strong)]"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
              <NagaFileLogo size={32} />
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                {extra.watermark.lockedMarkNote}
              </p>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.watermark.positionLabel}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "top-left", label: extra.watermark.posTopLeft },
                  { id: "center", label: extra.watermark.posCenter },
                  { id: "top-right", label: extra.watermark.posTopRight },
                  { id: "bottom-left", label: extra.watermark.posBottomLeft },
                  { id: "tiled", label: extra.watermark.posTiled },
                  { id: "bottom-right", label: extra.watermark.posBottomRight },
                ] as Array<{ id: WatermarkPosition; label: string }>
              ).map((pos) => (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => setWatermarkOptions((prev) => ({ ...prev, position: pos.id }))}
                  className={`inline-flex h-8 items-center justify-center rounded-lg border px-1.5 text-[11px] font-medium transition-colors ${
                    watermarkOptions.position === pos.id
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                  }`}
                >
                  <span className="truncate">{pos.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{extra.watermark.opacityLabel}</span>
                <span className="font-mono text-[var(--ink-muted)]">{Math.round(watermarkOptions.opacity * 100)}%</span>
              </div>
              <input type="range" min={0.08} max={1} step={0.02} value={watermarkOptions.opacity} onChange={(e) => setWatermarkOptions((prev) => ({ ...prev, opacity: Number(e.target.value) }))} className="range-luxury" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{extra.watermark.sizeLabel}</span>
                <span className="font-mono text-[var(--ink-muted)]">{watermarkOptions.sizePercent}%</span>
              </div>
              <input type="range" min={8} max={48} step={1} value={watermarkOptions.sizePercent} onChange={(e) => setWatermarkOptions((prev) => ({ ...prev, sizePercent: Number(e.target.value) }))} className="range-luxury" />
            </div>
          </div>
        </div>
      )}
    </>
  );

  const renderPrimaryAction = () => (
    <div className="mt-6 border-t border-[var(--border-hairline)] pt-5">
      {isProcessing ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2.5 text-xs">
            <span className="inline-flex min-w-0 items-center gap-2.5 text-[var(--ink)]">
              <ProgressRing percent={progressPct} size={20} strokeWidth={2.25} />
              <span className="truncate">{progressText || t.sidebar.working}</span>
            </span>
            <span className="font-mono text-[var(--ink-muted)] tabular-nums shrink-0">{progressPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
            <div
              className="h-full origin-left bg-[var(--ink)] transition-transform duration-200 ease-out"
              style={{ transform: `scaleX(${Math.max(0.04, progressPct / 100)})` }}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              cancelRef.current = true;
            }}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
          >
            {t.sidebar.cancel}
          </button>
        </div>
      ) : (
        <motion.button
          whileTap={{ scale: 0.985 }}
          whileHover={{ y: runnableCount > 0 ? -1 : 0 }}
          transition={{ type: "spring", stiffness: 520, damping: 32 }}
          type="button"
          disabled={runnableCount === 0}
          onClick={handleRunConversion}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-5 text-sm font-medium text-[var(--canvas)] shadow-[0_8px_20px_-10px_rgba(9,9,11,0.35)] dark:shadow-none transition-opacity hover:opacity-92 disabled:opacity-35 disabled:cursor-not-allowed"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{primaryCtaLabel}</span>
        </motion.button>
      )}
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-screen flex-col overflow-x-clip">
        <HolographicAmbient enabled={hologramEnabled} />
        <HolographicScanGate
          open={scanGate.open}
          phase={scanGate.phase}
          label={isProcessing && progressText ? progressText : scanGate.label}
          progress={isProcessing ? progressPct : scanGate.progress}
          startedAt={scanGate.startedAt}
          isLive={scanGate.isLive || isProcessing}
          locale={locale}
          onComplete={minimizeScanGate}
          onSkip={minimizeScanGate}
        />

        {/* Non-blocking pill shown when a live scan job is minimized to background */}
        <AnimatePresence>
          {scanGate.minimized && (scanGate.isLive || isProcessing) && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={restoreScanGate}
              className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] shadow-lg transition-colors hover:bg-[var(--surface-subtle)] print:hidden"
            >
              <ScanLine className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="max-w-[180px] truncate">
                {isProcessing && progressText
                  ? progressText
                  : scanGate.label || t.sidebar.working}
              </span>
              {isProcessing && (
                <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
                  {progressPct}%
                </span>
              )}
            </motion.button>
          )}
        </AnimatePresence>

        <TopBar
          activeTool={activeTool}
          onSelectTool={handleSelectTool}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          hologramEnabled={hologramEnabled}
          onToggleHologram={handleToggleHologram}
          locale={locale}
          onSelectLocale={handleSelectLocale}
          t={t}
        />

        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 pt-9 pb-28 sm:px-6 lg:px-8 lg:pt-14 lg:pb-20 print:max-w-none print:p-0">
          {/* Editorial Hero Header */}
          <section className="max-w-2xl min-h-[120px] sm:min-h-[132px] print:hidden">
            <p className="text-xs font-medium text-[var(--ink-muted)] tracking-wide">
              {t.hero.kicker}
            </p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${activeTool}-${locale}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <h1 className="mt-2.5 font-display text-[clamp(1.85rem,4vw,3.1rem)] font-semibold leading-[1.07] tracking-[-0.03em] text-[var(--ink)] text-balance">
                  {activeMeta.heading}
                </h1>
                <p className="mt-3 text-[15px] sm:text-base leading-relaxed text-[var(--ink-secondary)]">
                  {activeMeta.subtitle}
                </p>
              </motion.div>
            </AnimatePresence>
          </section>

          {/* Workspace Toolbar */}
          <section id="zana" aria-label={t.toolbar.sectionAria} className="mt-8 scroll-mt-20 print:mt-0">
            <div className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-4 print:hidden">
              {/* Instant Search & Command Palette (Ctrl/Cmd + K) — always accessible */}
              <CommandBar
                activeTool={activeTool}
                onSelectTool={handleSelectTool}
                onSelectPdfSuiteTool={handleSelectPdfSuiteTool}
                onSelectImageSuiteTool={handleSelectImageSuiteTool}
                onSelectIdPhotoTool={handleSelectIdPhotoTool}
                onSelectOfficeTool={handleSelectOfficeTool}
                onExecute={handleQuickCommand}
                pinnedTools={pinnedTools}
                recentTools={recentTools}
                locale={locale}
                t={t}
              />

              {/* Wrapped Category Navigation + Pinned/Recent Quick Access (Zero horizontal overflow) */}
              <ToolNavBar
                activeTool={activeTool}
                onSelectTool={handleSelectTool}
                pinnedTools={pinnedTools}
                recentTools={recentTools}
                onTogglePin={handleTogglePinTool}
                locale={locale}
                t={t}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
                <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                  {extra.simpleGuide[activeTool]}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Scan Animation Toggle */}
                  <button
                    type="button"
                    onClick={handleToggleScanGate}
                    aria-pressed={scanGateEnabled}
                    title={
                      locale === "sw"
                        ? scanGateEnabled
                          ? "Zima uhuishaji wa ukaguzi"
                          : "Washa uhuishaji wa ukaguzi"
                        : locale === "fr"
                        ? scanGateEnabled
                          ? "Désactiver l'animation de scan"
                          : "Activer l'animation de scan"
                        : scanGateEnabled
                        ? "Disable scan animation"
                        : "Enable scan animation"
                    }
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                      scanGateEnabled
                        ? "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <ScanLine className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {locale === "sw"
                        ? scanGateEnabled
                          ? "Ukaguzi"
                          : "Bila ukaguzi"
                        : locale === "fr"
                        ? scanGateEnabled
                          ? "Scan actif"
                          : "Sans scan"
                        : scanGateEnabled
                        ? "Scan on"
                        : "Scan off"}
                    </span>
                  </button>

                  {/* Simple / Pro Toggle */}
                  <div role="group" aria-label="Workspace mode" className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5 shrink-0">
                    {(["simple", "pro"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleToggleUxMode(m)}
                        className={`inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                          uxMode === m
                            ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                            : "text-[var(--ink-muted)] hover:text-[var(--ink)] border border-transparent"
                        }`}
                      >
                        {m === "simple" ? extra.modeSimple : extra.modePro}
                      </button>
                    ))}
                  </div>

                  {!isStandalone && (
                    <>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--ink-secondary)] select-none whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={autoDownload}
                          onChange={(e) => handleToggleAutoDownload(e.target.checked)}
                          className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                        />
                        <span>{t.toolbar.autoDownload}</span>
                      </label>

                      <div className="flex items-center gap-1.5 text-[var(--ink-muted)]">
                        <FileArchive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <select
                          aria-label={t.toolbar.multiAria}
                          value={multiDownloadMode}
                          onChange={(e) => handleMultiDownloadChange(e.target.value as MultiDownloadMode)}
                          className="bg-transparent text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] rounded"
                        >
                          <option value="zip" className="bg-[var(--surface)] text-[var(--ink)]">{t.toolbar.multiZip}</option>
                          <option value="sequential" className="bg-[var(--surface)] text-[var(--ink)]">{t.toolbar.multiSeq}</option>
                        </select>
                      </div>

                      {currentItems.length > 0 && (
                        <button
                          type="button"
                          onClick={handleStartFresh}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap transition-colors"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{extra.resetFresh}</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Standalone Studios */}
            {activeTool === "qr" && (
              <div className="mt-6 print:hidden">
                <QrStudio
                  extra={extra}
                  onNotify={(msg) => setNotice({ kind: "success", text: msg })}
                  onRunScan={runWithScanGate}
                />
              </div>
            )}
            {activeTool === "ocr" && (
              <div className="mt-6 print:hidden">
                <OcrStudio
                  locale={locale}
                  onNotify={(text, kind = "info") => setNotice({ kind, text })}
                  onRunScan={runWithScanGate}
                />
              </div>
            )}
            {activeTool === "bg" && (
              <div className="mt-6 print:hidden">
                <BackgroundStudio
                  locale={locale}
                  onNotify={(text, kind = "info") => setNotice({ kind, text })}
                  onRunScan={runWithScanGate}
                />
              </div>
            )}
            {activeTool === "enhance" && (
              <div className="mt-6 print:hidden">
                <NightEnhanceStudio
                  locale={locale}
                  onNotify={(text, kind = "info") => setNotice({ kind, text })}
                  onRunScan={runWithScanGate}
                />
              </div>
            )}
            {activeTool === "crop" && (
              <div className="mt-6 print:mt-0">
                <PassportStudio
                  locale={locale}
                  autoDownload={autoDownload}
                  onNotify={(text, kind = "info") => setNotice({ kind, text })}
                  onRunScan={runWithScanGate}
                />
              </div>
            )}
            {activeTool === "print-grid" && (
              <div className="mt-6 print:mt-0">
                <GridPrintStudio
                  locale={locale}
                  onNotify={(text, kind = "info") => setNotice({ kind, text })}
                  onRunScan={runWithScanGate}
                />
              </div>
            )}
            {activeTool === "creative" && (
              <div className="mt-6 print:hidden">
                <CreativeStudio
                  locale={locale}
                  autoDownload={autoDownload}
                  onBeforeDownload={(run, label) => runWithScanGate("creative", run, label)}
                  onRunScan={runWithScanGate}
                  onNotify={(text, kind = "info") => setNotice({ kind, text })}
                />
              </div>
            )}
            {activeTool === "pdf-suite" && (
              <div className="mt-6 print:hidden">
                <PdfSuiteStudio
                  locale={locale}
                  uxMode={uxMode}
                  autoDownload={autoDownload}
                  multiDownloadMode={multiDownloadMode}
                  activePdfTool={activePdfSuiteTool}
                  onSelectPdfTool={handleSelectPdfSuiteTool}
                  onRunScan={(phase, label, onComplete) =>
                    runWithScanGate(phase, onComplete ?? (() => {}), label)
                  }
                  onNotify={(text, kind = "info") => setNotice({ kind, text })}
                  pinnedPdfTools={pinnedPdfTools}
                  onTogglePinPdfTool={handleTogglePinPdfTool}
                />
              </div>
            )}
            {activeTool === "image-suite" && (
              <div className="mt-6 print:hidden">
                <ImageSuiteStudio
                  locale={locale}
                  uxMode={uxMode}
                  autoDownload={autoDownload}
                  multiDownloadMode={multiDownloadMode}
                  activeImageTool={activeImageSuiteTool}
                  onSelectImageTool={handleSelectImageSuiteTool}
                  onRunScan={(phase, label, onComplete) =>
                    runWithScanGate(phase, onComplete ?? (() => {}), label)
                  }
                  onNotify={(text, kind = "info") => setNotice({ kind, text })}
                  pinnedImageTools={pinnedImageTools}
                  onTogglePinImageTool={handleTogglePinImageTool}
                />
              </div>
            )}
            {activeTool === "id-photo-suite" && (
              <div className="mt-6">
                <IdPhotoSuiteStudio
                  locale={locale}
                  activeIdPhotoTool={activeIdPhotoTool}
                  onSelectIdPhotoTool={handleSelectIdPhotoTool}
                  onRunScan={(phase, label, onComplete) =>
                    runWithScanGate(phase, onComplete ?? (() => {}), label)
                  }
                  onNotify={(text, kind = "info") => setNotice({ kind, text })}
                  autoDownload={autoDownload}
                />
              </div>
            )}
            {activeTool === "office-suite" && (
              <div className="mt-6 print:hidden">
                <OfficeSuiteStudio
                  locale={locale}
                  activeOfficeTool={activeOfficeTool}
                  onSelectOfficeTool={handleSelectOfficeTool}
                  onRunScan={(phase, label, onComplete) =>
                    runWithScanGate(phase, onComplete ?? (() => {}), label)
                  }
                  onNotify={(text, kind = "info") => setNotice({ kind, text })}
                  autoDownload={autoDownload}
                />
              </div>
            )}
            {activeTool === "media" && (
              <div className="mt-6 print:hidden">
                <MediaStudio
                  locale={locale}
                  onNotify={(text, kind = "info") => setNotice({ kind, text })}
                  onRunScan={runWithScanGate}
                />
              </div>
            )}

            {/* Standard 2-Column Queue Workspace */}
            {!isStandalone && (
              <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 print:hidden">
                <div className="min-w-0 space-y-5 lg:col-span-7 xl:col-span-8">
                  <DropZone tool={activeTool} compact={currentItems.length > 0} onFilesAdded={handleFilesAdded} t={t} />

                  <SmartInsightsBar
                    suggestions={smartSuggestions}
                    onApply={handleApplySuggestion}
                    onDismiss={handleDismissSuggestion}
                    t={t}
                  />

                  <AnimatePresence initial={false}>
                    {hasPptxInQueue && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-4 py-3 text-xs leading-relaxed text-amber-800 dark:text-amber-300"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <p>{t.notices.pptxAdvisory}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <FileQueue
                    items={currentItems}
                    selectedId={selectedItem?.id ?? null}
                    onSelect={(id) => setSelectedIds((prev) => ({ ...prev, [activeTool]: id }))}
                    onReorder={handleReorder}
                    onMoveToFirst={handleMoveToFirst}
                    onRemove={handleRemove}
                    onClearAll={handleClearAll}
                    onSort={handleSort}
                    showLayoutAction={activeTool === "pdf" && uxMode === "pro"}
                    onEditFileLayout={(id) => {
                      setSelectedIds((prev) => ({ ...prev, pdf: id }));
                      setLayoutScope("file");
                      if (window.innerWidth < 1024) setMobileDrawerOpen(true);
                    }}
                    disabled={isProcessing}
                    t={t}
                  />
                </div>

                <aside aria-label={t.sidebar.aria} className="hidden lg:block surface-luxury rounded-2xl p-5 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24">
                  {renderSettingsContent()}
                  {renderPrimaryAction()}
                </aside>
              </div>
            )}

            {/* Shared Status Notice */}
            <AnimatePresence initial={false}>
              {notice && (
                <motion.div
                  key={notice.text}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  role="status"
                  aria-live="polite"
                  className={`mt-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                    notice.kind === "success"
                      ? "border-emerald-600/25 bg-emerald-500/[0.06] text-emerald-800 dark:text-emerald-300"
                      : notice.kind === "error"
                      ? "border-red-600/25 bg-red-500/[0.06] text-red-800 dark:text-red-300"
                      : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {notice.kind === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <p>{notice.text}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          <div className="print:hidden">
            <HistoryPanel
              entries={history}
              onClearHistory={handleClearHistory}
              onRedownload={(entry) =>
                runWithScanGate(
                  "download",
                  () => triggerDownload(entry.blobUrl, entry.fileName),
                  entry.fileName
                )
              }
              t={t}
            />
            <SeoContentSection
              onSelectTool={handleSelectTool}
              onSelectPdfSuiteTool={handleSelectPdfSuiteTool}
              onSelectImageSuiteTool={handleSelectImageSuiteTool}
              onSelectIdPhotoTool={handleSelectIdPhotoTool}
              onSelectOfficeTool={handleSelectOfficeTool}
              locale={locale}
              t={t}
            />
          </div>
        </main>

        <footer className="border-t border-[var(--border-hairline)] bg-[var(--canvas)] print:hidden">
          <div className="mx-auto max-w-[1220px] px-4 pt-8 pb-24 sm:px-6 lg:px-8 lg:pb-10">
            <DeveloperFooterCard t={t} />
            <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-[var(--border-hairline)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2.5">
                <NagaFileLogo size={20} />
                <span className="font-display font-semibold text-[var(--ink)]">{SITE_NAME}</span>
                <span aria-hidden="true">·</span>
                <span>{t.footer.privacy}</span>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                {(["pdf", "merge-split", "media", "qr"] as ToolId[]).map((id) => (
                  <a key={id} href={`#${id}`} onClick={() => handleSelectTool(id)} className="hover:text-[var(--ink)] transition-colors whitespace-nowrap">
                    {t.tools[id].shortLabel}
                  </a>
                ))}
                <a href="#maswali" className="hover:text-[var(--ink)] transition-colors whitespace-nowrap">{t.nav.faq}</a>
              </div>
            </div>
          </div>
        </footer>

        {!isStandalone && (
          <div className="surface-glass fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-hairline)] px-4 py-2.5 lg:hidden print:hidden">
            <div className="mx-auto flex max-w-[640px] items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label={t.sidebar.mobileOpenSettings}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.sidebar.mobileOpenSettings}</span>
              </button>

              {isProcessing ? (
                <button
                  type="button"
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--ink)]"
                >
                  <ProgressRing percent={progressPct} size={18} strokeWidth={2.2} />
                  <span className="font-mono tabular-nums">{progressPct}%</span>
                  <span>{t.sidebar.cancel}</span>
                </button>
              ) : (
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  disabled={runnableCount === 0}
                  onClick={handleRunConversion}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 text-xs sm:text-sm font-medium text-[var(--canvas)] whitespace-nowrap truncate disabled:opacity-35"
                >
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{primaryCtaLabel}</span>
                </motion.button>
              )}
            </div>
          </div>
        )}

        <AnimatePresence>
          {mobileDrawerOpen && !isStandalone && (
            <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t.sidebar.aria}>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileDrawerOpen(false)}
                className="absolute inset-0 bg-black/45 backdrop-blur-xs"
              />
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={SHEET_SPRING}
                className="absolute inset-x-0 bottom-0 flex max-h-[84dvh] flex-col rounded-t-2xl border-t border-[var(--border-hairline)] bg-[var(--surface)] shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5">
                  <span className="font-display text-sm font-semibold text-[var(--ink)]">{t.sidebar.mobileOpenSettings}</span>
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label={t.sidebar.mobileCloseSettings}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="overflow-y-auto px-5 py-5">
                  {renderSettingsContent()}
                  {renderPrimaryAction()}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
