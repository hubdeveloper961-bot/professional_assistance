"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileArchive,
  RotateCcw,
  SlidersHorizontal,
  Upload,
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
import { SITE_NAME } from "@/lib/seo";
import { TRANSLATIONS, type Locale } from "@/lib/i18n";
import { EXTRA_COPY } from "@/lib/toolCopy";
import {
  DEFAULT_BRAND_CONFIG,
  clearBrandConfig,
  loadBrandConfig,
  saveBrandConfig,
  syncDocumentFavicon,
  type BrandConfig,
} from "@/lib/brand";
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
  applyWatermarkToPdf,
  getPdfPageCount,
  mergePdfFiles,
  pdfToImageBlobs,
  splitPdfByRanges,
  type WatermarkOptions,
  type WatermarkPosition,
} from "@/lib/pdfTools";
import {
  applyWatermarkToImage,
  cropAndResizeImage,
  type CropOptions,
  type CropPresetId,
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
import { BrandLogoModal } from "./BrandLogoModal";
import { QrStudio } from "./QrStudio";
import { CropPreview } from "./CropPreview";

const TOOL_ORDER: ToolId[] = [
  "pdf",
  "picha",
  "banana",
  "merge-split",
  "pdf-images",
  "crop",
  "watermark",
  "qr",
];
const TAB_SPRING = { type: "spring" as const, stiffness: 500, damping: 38, mass: 0.7 };
const SHEET_SPRING = { type: "spring" as const, stiffness: 380, damping: 36, mass: 0.85 };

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
}

export function NagaFileWorkspace() {
  const [activeTool, setActiveTool] = useState<ToolId>("pdf");
  const [locale, setLocale] = useState<Locale>("sw");
  const [isDark, setIsDark] = useState(false);
  const [uxMode, setUxMode] = useState<UxMode>("simple");
  const [brand, setBrand] = useState<BrandConfig>(DEFAULT_BRAND_CONFIG);
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [dismissedSuggestions, setDismissedSuggestions] = useState<Set<string>>(new Set());

  const t = TRANSLATIONS[locale];
  const extra = EXTRA_COPY[locale];

  const [queues, setQueues] = useState<Record<ToolId, QueueItem[]>>({
    pdf: [],
    picha: [],
    banana: [],
    "merge-split": [],
    "pdf-images": [],
    crop: [],
    watermark: [],
    qr: [],
  });
  const [selectedIds, setSelectedIds] = useState<Record<ToolId, string | null>>({
    pdf: null,
    picha: null,
    banana: null,
    "merge-split": null,
    "pdf-images": null,
    crop: null,
    watermark: null,
    qr: null,
  });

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
  const [compressOptions, setCompressOptions] = useState<CompressToolOptions>({
    imageQuality: 0.68,
    maxDimension: 1600,
    outputFormat: "jpeg",
    pdfMode: "balanced",
    pdfDpiScale: 1.2,
    preset: "email",
    targetBytes: null,
  });

  const [mergeSplitMode, setMergeSplitMode] = useState<"merge" | "split">("merge");
  const [splitRange, setSplitRange] = useState("");
  const [splitTotalPages, setSplitTotalPages] = useState<number | null>(null);

  const [pdfImgFormat, setPdfImgFormat] = useState<"jpeg" | "png">("jpeg");
  const [pdfImgScale, setPdfImgScale] = useState<number>(1.6);

  const [cropOptions, setCropOptions] = useState<CropOptions>({
    preset: "square",
    customWidth: 1080,
    customHeight: 1080,
    zoom: 1,
    panX: 0.5,
    panY: 0.5,
    format: "jpeg",
    quality: 0.9,
    backgroundColor: "#ffffff",
  });

  const [watermarkOptions, setWatermarkOptions] = useState<WatermarkOptions>({
    kind: "text",
    text: "© NagaFile",
    logoSrc: null,
    position: "bottom-right",
    opacity: 0.35,
    sizePercent: 18,
    color: "#09090b",
  });
  const wmLogoInputRef = useRef<HTMLInputElement | null>(null);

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
      if (TOOL_ORDER.includes(hash as ToolId)) {
        setActiveTool(hash as ToolId);
      }
    };

    const rafId = window.requestAnimationFrame(() => {
      setIsDark(document.documentElement.classList.contains("dark"));
      setBrand(loadBrandConfig());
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

  useEffect(() => {
    syncDocumentFavicon(brand.logoSrc);
  }, [brand.logoSrc]);

  // Auto-detect total pages of the active PDF in Merge & Split mode
  const mergeSplitFirstFile = queues["merge-split"][0]?.file ?? null;
  useEffect(() => {
    let cancelled = false;
    if (!mergeSplitFirstFile) {
      const raf = window.requestAnimationFrame(() => setSplitTotalPages(null));
      return () => window.cancelAnimationFrame(raf);
    }
    getPdfPageCount(mergeSplitFirstFile)
      .then((count) => {
        if (!cancelled) setSplitTotalPages(count);
      })
      .catch(() => {
        if (!cancelled) setSplitTotalPages(null);
      });
    return () => {
      cancelled = true;
    };
  }, [mergeSplitFirstFile]);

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
    if (window.location.hash !== `#${tool}`) {
      window.history.replaceState(null, "", `#${tool}`);
    }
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

  const handleUpdateBrand = useCallback(
    (next: BrandConfig) => {
      setBrand(next);
      saveBrandConfig(next);
      setNotice({ kind: "success", text: extra.brand.saved });
    },
    [extra.brand.saved]
  );

  const handleResetBrand = useCallback(() => {
    setBrand(DEFAULT_BRAND_CONFIG);
    clearBrandConfig();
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
    setCropOptions({
      preset: "square",
      customWidth: 1080,
      customHeight: 1080,
      zoom: 1,
      panX: 0.5,
      panY: 0.5,
      format: "jpeg",
      quality: 0.9,
      backgroundColor: "#ffffff",
    });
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

  // Smart diagnostics & live compression estimate
  const smartSuggestions = useMemo(() => {
    const all = analyzeQueueDiagnostics(currentItems, activeTool, globalLayout);
    const filtered = all.filter((s) => !dismissedSuggestions.has(s.id));
    if (uxMode === "simple") {
      // Keep only critical file-health warnings visible in Simple Mode
      return filtered.filter((s) => s.id === "corrupt" || s.id === "duplicates");
    }
    return filtered;
  }, [currentItems, activeTool, globalLayout, dismissedSuggestions, uxMode]);

  const compressionEstimate = useMemo(() => {
    if (activeTool !== "banana" || currentItems.length === 0) return null;
    return estimateCompressedTotalBytes(currentItems, compressOptions);
  }, [activeTool, currentItems, compressOptions]);

  // Smart file ingestion with automatic tool routing!
  const handleFilesAdded = useCallback(
    async (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;

      let targetTool: ToolId = activeTool;
      let autoRouted = false;

      // Check if incoming files don't match active tool and can be smartly auto-routed
      const kinds = incoming.map((f) => detectFileKind(f));
      const matchesActive = kinds.some((k) => isFileAcceptedForTool(k, activeTool));
      if (!matchesActive) {
        if (kinds.some((k) => ["docx", "pptx", "txt", "html"].includes(k))) {
          targetTool = "pdf";
          autoRouted = true;
        } else if (kinds.some((k) => k === "pdf")) {
          targetTool = "banana";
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
          setNotice({
            kind: "info",
            text: t.smart.autoRouted(t.tools[targetTool].shortLabel),
          });
        } else if (rejected.length > 0) {
          setNotice({
            kind: "info",
            text: t.notices.someRejected(acceptedItems.length, rejected.length),
          });
        } else {
          setNotice(null);
        }

        // Probe image dimensions & flag corrupt/unreadable images asynchronously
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
                      ? {
                          ...row,
                          isCorrupt: true,
                          status: "error",
                          errorMessage: t.smart.corruptFileTag,
                        }
                      : row
                  ),
                }));
              });
          }
        }
      } else if (rejected.length > 0) {
        setNotice({
          kind: "error",
          text: t.notices.allRejected(t.tools[activeTool].acceptedHint),
        });
      }
    },
    [activeTool, t]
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
      handleReorder(index, 0);
    },
    [handleReorder]
  );

  const handleRemove = useCallback(
    (id: string) => {
      setQueues((prev) => {
        const target = prev[activeTool].find((i) => i.id === id);
        if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
        const nextList = prev[activeTool].filter((i) => i.id !== id);
        setSelectedIds((selPrev) => ({
          ...selPrev,
          [activeTool]:
            selPrev[activeTool] === id ? nextList[0]?.id ?? null : selPrev[activeTool],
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

  // Move current tool's compatible items cleanly to another tool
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
        setNotice({
          kind: "success",
          text: t.command.feedback({ summaryKey: "convertImage", summaryValue: "WEBP" }),
        });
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
        triggerDownload(blobUrl, fileName);
      }
    },
    [activeTool, autoDownload, t.tools]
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

  const handleRunConversion = async () => {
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
      const maybeBrandStampPdf = async (blob: Blob): Promise<Blob> => {
        if (!brand.watermarkExports || !brand.logoSrc) return blob;
        try {
          return await applyWatermarkToPdf(blob, {
            kind: "logo",
            text: "",
            logoSrc: brand.logoSrc,
            position: "bottom-right",
            opacity: brand.watermarkOpacity,
            sizePercent: 14,
            color: "#09090b",
          });
        } catch {
          return blob;
        }
      };

      const maybeBrandStampImage = async (blob: Blob, fmt: ImageOutputFormat): Promise<Blob> => {
        if (!brand.watermarkExports || !brand.logoSrc) return blob;
        try {
          return await applyWatermarkToImage(
            blob,
            {
              kind: "logo",
              text: "",
              logoSrc: brand.logoSrc,
              position: "bottom-right",
              opacity: brand.watermarkOpacity,
              sizePercent: 14,
              color: "#09090b",
            },
            fmt
          );
        } catch {
          return blob;
        }
      };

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
          const blob = await maybeBrandStampPdf(rawBlob);
          const outName = `${sanitizeFileName(pdfOptions.outputName, "nagafile-document")}.pdf`;
          const note = hasPptxNote ? t.notices.pptxNoteMerged : undefined;
          await recordAndMaybeDownload(blob, outName, totalOrigBytes, runnable.length, note);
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
            const blob = await maybeBrandStampPdf(rawBlob);
            const outName = `${sanitizeFileName(stripExtension(item.name))}.pdf`;
            updateRowStatus("pdf", item.id, { status: "done", resultSize: blob.size });
            outputs.push({
              name: outName,
              blob,
              orig: item.size,
              note: hasPptxNote ? t.notices.pptxNoteShort : undefined,
            });
            await nextTick();
          }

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
            const zipName = `${sanitizeFileName(pdfOptions.outputName, "nagafile-pdf")}.zip`;
            await recordAndMaybeDownload(zipBlob, zipName, totalOrigBytes, outputs.length);
          } else {
            for (const out of outputs) {
              await recordAndMaybeDownload(out.blob, out.name, out.orig, 1, out.note, false);
              await new Promise((r) => window.setTimeout(r, 180));
            }
          }

          setProgressPct(100);
          setNotice({
            kind: "success",
            text: t.notices.pdfSeparateDone(outputs.length, autoDownload),
          });
        }
      } else if (tool === "picha") {
        const outputs: Array<{ name: string; blob: Blob; orig: number }> = [];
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
          const stamped = await maybeBrandStampImage(result.blob, imageOptions.format);
          const outExt = imageOptions.format === "jpeg" ? "jpg" : imageOptions.format;
          const outName = `${sanitizeFileName(stripExtension(item.name))}.${outExt}`;
          updateRowStatus("picha", item.id, { status: "done", resultSize: stamped.size });
          outputs.push({ name: outName, blob: stamped, orig: item.size });
          await nextTick();
        }

        if (outputs.length === 1) {
          await recordAndMaybeDownload(outputs[0].blob, outputs[0].name, outputs[0].orig, 1);
        } else if (multiDownloadMode === "zip") {
          setProgressText(t.notices.zipping);
          setProgressPct(94);
          const zipBlob = await bundleFilesAsZip(outputs);
          const zipName = `nagafile-images-${imageOptions.format}.zip`;
          await recordAndMaybeDownload(zipBlob, zipName, totalOrigBytes, outputs.length);
        } else {
          for (const out of outputs) {
            await recordAndMaybeDownload(out.blob, out.name, out.orig, 1, undefined, false);
            await new Promise((r) => window.setTimeout(r, 180));
          }
        }

        setProgressPct(100);
        setNotice({
          kind: "success",
          text: t.notices.imageDone(outputs.length, imageOptions.format.toUpperCase(), autoDownload),
        });
      } else if (tool === "merge-split") {
        if (mergeSplitMode === "merge") {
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
          const outName = "nagafile-merged.pdf";
          await recordAndMaybeDownload(merged, outName, totalOrigBytes, runnable.length);
          setQueues((prev) => ({
            ...prev,
            "merge-split": prev["merge-split"].map((r) => (r.isCorrupt ? r : { ...r, status: "done" })),
          }));
          setProgressPct(100);
          setNotice({ kind: "success", text: extra.mergeSplit.mergeDone(formatBytes(merged.size)) });
        } else {
          const target = runnable[0];
          setProgressText(t.notices.convertingItem(target.name));
          setProgressPct(45);
          const { blob, extractedCount, totalPages } = await splitPdfByRanges(
            target.file,
            splitRange
          );
          const outName = `${sanitizeFileName(stripExtension(target.name))}-split.pdf`;
          await recordAndMaybeDownload(blob, outName, target.size, 1);
          updateRowStatus("merge-split", target.id, { status: "done", resultSize: blob.size });
          setProgressPct(100);
          setNotice({
            kind: "success",
            text: extra.mergeSplit.splitDone(extractedCount, totalPages),
          });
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
            allOutputs.push({ name: p.name, blob: p.blob, orig: Math.round(item.size / Math.max(1, pages.length)) });
          }
          updateRowStatus("pdf-images", item.id, { status: "done" });
        }
        if (allOutputs.length === 1) {
          await recordAndMaybeDownload(allOutputs[0].blob, allOutputs[0].name, totalOrigBytes, 1);
        } else if (multiDownloadMode === "zip") {
          setProgressText(t.notices.zipping);
          setProgressPct(94);
          const zipBlob = await bundleFilesAsZip(allOutputs);
          await recordAndMaybeDownload(zipBlob, "nagafile-pdf-pages.zip", totalOrigBytes, allOutputs.length);
        } else {
          for (const out of allOutputs) {
            await recordAndMaybeDownload(out.blob, out.name, out.orig, 1, undefined, false);
            await new Promise((r) => window.setTimeout(r, 180));
          }
        }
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
          const outName = `${sanitizeFileName(stripExtension(item.name))}-${cropOptions.preset}.${outExt}`;
          updateRowStatus("crop", item.id, { status: "done", resultSize: blob.size });
          outputs.push({ name: outName, blob, orig: item.size });
          await nextTick();
        }
        if (outputs.length === 1) {
          await recordAndMaybeDownload(outputs[0].blob, outputs[0].name, outputs[0].orig, 1);
        } else if (multiDownloadMode === "zip") {
          setProgressText(t.notices.zipping);
          setProgressPct(94);
          const zipBlob = await bundleFilesAsZip(outputs);
          await recordAndMaybeDownload(zipBlob, "nagafile-cropped.zip", totalOrigBytes, outputs.length);
        } else {
          for (const out of outputs) {
            await recordAndMaybeDownload(out.blob, out.name, out.orig, 1, undefined, false);
            await new Promise((r) => window.setTimeout(r, 180));
          }
        }
        setProgressPct(100);
        setNotice({ kind: "success", text: extra.crop.done(outputs.length) });
      } else if (tool === "watermark") {
        const resolvedLogo = watermarkOptions.logoSrc || brand.logoSrc;
        const effectiveWm: WatermarkOptions = {
          ...watermarkOptions,
          logoSrc: resolvedLogo,
        };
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
            outBlob = await applyWatermarkToPdf(item.file, effectiveWm);
            outExt = "pdf";
          } else {
            const fmt: "jpeg" | "png" | "webp" =
              item.ext === "jpg" || item.ext === "jpeg"
                ? "jpeg"
                : item.ext === "webp"
                ? "webp"
                : "png";
            outBlob = await applyWatermarkToImage(item.file, effectiveWm, fmt);
            outExt = fmt === "jpeg" ? "jpg" : fmt;
          }
          const outName = `${sanitizeFileName(stripExtension(item.name))}-stamped.${outExt}`;
          updateRowStatus("watermark", item.id, { status: "done", resultSize: outBlob.size });
          outputs.push({ name: outName, blob: outBlob, orig: item.size });
          await nextTick();
        }
        if (outputs.length === 1) {
          await recordAndMaybeDownload(outputs[0].blob, outputs[0].name, outputs[0].orig, 1);
        } else if (multiDownloadMode === "zip") {
          setProgressText(t.notices.zipping);
          setProgressPct(94);
          const zipBlob = await bundleFilesAsZip(outputs);
          await recordAndMaybeDownload(zipBlob, "nagafile-watermarked.zip", totalOrigBytes, outputs.length);
        } else {
          for (const out of outputs) {
            await recordAndMaybeDownload(out.blob, out.name, out.orig, 1, undefined, false);
            await new Promise((r) => window.setTimeout(r, 180));
          }
        }
        setProgressPct(100);
        setNotice({ kind: "success", text: extra.watermark.done(outputs.length) });
      } else {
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
            const outName = `${sanitizeFileName(stripExtension(item.name))}-compressed.pdf`;
            updateRowStatus("banana", item.id, { status: "done", resultSize: res.blob.size });
            outputs.push({ name: outName, blob: res.blob, orig: item.size, note: res.note });
            totalOutBytes += res.blob.size;
          } else {
            let targetFmt: ImageOutputFormat = "jpeg";
            if (compressOptions.outputFormat === "original") {
              if (item.ext === "png") targetFmt = "png";
              else if (item.ext === "webp") targetFmt = "webp";
              else targetFmt = "jpeg";
            } else {
              targetFmt = compressOptions.outputFormat;
            }

            let res = await transformImageFile(item.file, {
              format: targetFmt,
              quality: compressOptions.imageQuality,
              maxDimension: compressOptions.maxDimension || undefined,
              backgroundColor: "#ffffff",
            });

            // Real iterative target-size compression when user requested e.g. "under 500KB"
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
                if (attempt.blob.size < res.blob.size) {
                  res = attempt;
                }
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
            const outName = `${sanitizeFileName(stripExtension(item.name))}-compressed.${outExt}`;

            updateRowStatus("banana", item.id, { status: "done", resultSize: finalBlob.size });
            outputs.push({
              name: outName,
              blob: finalBlob,
              orig: item.size,
              note: keepOrig ? t.notices.keepOriginalNote : undefined,
            });
            totalOutBytes += finalBlob.size;
          }
          await nextTick();
        }

        const totalSavedPct = calcSavedPercent(totalOrigBytes, totalOutBytes);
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
          await recordAndMaybeDownload(zipBlob, "nagafile-compressed.zip", totalOrigBytes, outputs.length);
        } else {
          for (const out of outputs) {
            await recordAndMaybeDownload(out.blob, out.name, out.orig, 1, out.note, false);
            await new Promise((r) => window.setTimeout(r, 180));
          }
        }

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
      if (msg === "CANCELLED") {
        setNotice({ kind: "info", text: t.notices.cancelled });
      } else {
        setNotice({ kind: "error", text: msg });
      }
    } finally {
      setIsProcessing(false);
      setProgressText("");
    }
  };

  // Natural-language quick command execution
  const handleQuickCommand = useCallback(
    (raw: string) => {
      const action = parseQuickCommand(raw);

      if (action.removeDuplicates) {
        handleRemoveMany(findDuplicateIds(currentItems));
      }
      if (action.removeCorrupt) {
        handleRemoveMany(findCorruptIds(currentItems));
      }
      if (action.sortMode) {
        handleSort(action.sortMode);
      }
      if (action.pdfExportMode) {
        setPdfOptions((p) => ({ ...p, exportMode: action.pdfExportMode! }));
      }
      if (action.layoutPatch) {
        setGlobalLayout((p) => ({ ...p, ...action.layoutPatch }));
      }
      if (action.imageFormat) {
        setImageOptions((p) => ({ ...p, format: action.imageFormat! }));
      }
      if (action.compressPatch) {
        setCompressOptions((p) => ({ ...p, ...action.compressPatch }));
      }
      if (action.switchTool && action.switchTool !== activeTool) {
        const compatible = currentItems.filter((i) => isFileAcceptedForTool(i.kind, action.switchTool!));
        if (compatible.length > 0) {
          moveQueueItemsToTool(action.switchTool);
        } else {
          handleSelectTool(action.switchTool);
        }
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
      ? mergeSplitMode === "merge"
        ? extra.mergeSplit.ctaMerge
        : extra.mergeSplit.ctaSplit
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
              <button
                type="button"
                onClick={() => setPdfOptions((p) => ({ ...p, exportMode: "merge" }))}
                className={smallOptBtn(pdfOptions.exportMode === "merge")}
              >
                <span className="truncate">{t.sidebar.mergeOnePdf}</span>
              </button>
              <button
                type="button"
                onClick={() => setPdfOptions((p) => ({ ...p, exportMode: "separate" }))}
                className={smallOptBtn(pdfOptions.exportMode === "separate")}
              >
                <span className="truncate">{t.sidebar.separatePdfs}</span>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="pdf-output-name"
              className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
            >
              {t.sidebar.outputName}
            </label>
            <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 transition-colors focus-within:border-[var(--ink)] focus-within:ring-2 focus-within:ring-[var(--ink)]/15">
              <input
                id="pdf-output-name"
                type="text"
                value={pdfOptions.outputName}
                onChange={(e) =>
                  setPdfOptions((p) => ({ ...p, outputName: e.target.value }))
                }
                className="h-9 flex-1 min-w-0 bg-transparent text-xs text-[var(--ink)] outline-none"
                placeholder={t.sidebar.outputPlaceholder}
              />
              <span className="font-mono text-xs text-[var(--ink-muted)] shrink-0">
                {pdfOptions.exportMode === "separate" &&
                currentItems.length > 1 &&
                multiDownloadMode === "zip"
                  ? ".zip"
                  : ".pdf"}
              </span>
            </div>
          </div>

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
                onBackgroundColorChange={(color) =>
                  setPdfOptions((p) => ({ ...p, backgroundColor: color }))
                }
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
                  { v: "jpeg", label: "JPG / JPEG" },
                  { v: "png", label: "PNG" },
                ] as Array<{ v: ImageOutputFormat; label: string }>
              ).map(({ v, label }) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setImageOptions((p) => ({ ...p, format: v }))}
                  className={smallOptBtn(imageOptions.format === v)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {imageOptions.format !== "png" && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="img-quality"
                  className="text-xs font-medium text-[var(--ink-secondary)]"
                >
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
                onChange={(e) =>
                  setImageOptions((p) => ({ ...p, quality: Number(e.target.value) }))
                }
                className="range-luxury"
              />
            </div>
          )}

          {imageOptions.format === "jpeg" && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">
                {t.sidebar.flattenColor}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {["#ffffff", "#f4f4f5", "#09090b"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={c}
                    onClick={() => setImageOptions((p) => ({ ...p, backgroundColor: c }))}
                    className={`h-6 w-6 rounded-full border transition-transform ${
                      imageOptions.backgroundColor === c
                        ? "border-[var(--ink)] scale-110 ring-2 ring-[var(--ink)]/20"
                        : "border-[var(--border-strong)] hover:scale-105"
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          )}

          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            {t.sidebar.imageHelp}
          </p>
        </div>
      )}

      {activeTool === "banana" && (
        <div className="space-y-5">
          {/* Smart Compression Target Presets */}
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
                  onClick={() =>
                    setCompressOptions((p) => ({ ...p, ...COMPRESSION_PRESETS[preset.id] }))
                  }
                  className={smallOptBtn(compressOptions.preset === preset.id)}
                >
                  <span className="truncate">{preset.label}</span>
                </button>
              ))}
            </div>

            {compressOptions.targetBytes && compressOptions.targetBytes > 0 && (
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs">
                <span className="font-mono text-[var(--ink)] tabular-nums">
                  {t.smart.targetActive(formatBytes(compressOptions.targetBytes))}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCompressOptions((p) => ({ ...p, targetBytes: null }))
                  }
                  className="text-[var(--ink-muted)] hover:text-[var(--ink)] underline underline-offset-2"
                >
                  {t.smart.clearTarget}
                </button>
              </div>
            )}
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
                  onClick={() =>
                    setCompressOptions((p) => ({ ...p, outputFormat: v, preset: "custom" }))
                  }
                  className={smallOptBtn(compressOptions.outputFormat === v)}
                >
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="compress-quality"
                className="text-xs font-medium text-[var(--ink-secondary)]"
              >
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
                setCompressOptions((p) => ({
                  ...p,
                  imageQuality: Number(e.target.value),
                  preset: "custom",
                  targetBytes: null,
                }))
              }
              className="range-luxury"
            />
          </div>

          <div>
            <label
              htmlFor="max-dimension"
              className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
            >
              {t.sidebar.maxDimension}
            </label>
            <select
              id="max-dimension"
              value={compressOptions.maxDimension}
              onChange={(e) =>
                setCompressOptions((p) => ({
                  ...p,
                  maxDimension: Number(e.target.value),
                  preset: "custom",
                }))
              }
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <option value={0}>{t.sidebar.keepOriginalDims}</option>
              <option value={2560}>{t.sidebar.maxPx(2560, "2K")}</option>
              <option value={1920}>{t.sidebar.maxPx(1920, "Full HD")}</option>
              <option value={1600}>{t.sidebar.maxPx(1600, "Email")}</option>
              <option value={1280}>{t.sidebar.maxPx(1280, "Web")}</option>
              <option value={800}>{t.sidebar.maxPx(800, "Small")}</option>
            </select>
          </div>

          <div className="h-px bg-[var(--border-hairline)]" />

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {t.sidebar.pdfCompressMode}
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              <button
                type="button"
                onClick={() =>
                  setCompressOptions((p) => ({ ...p, pdfMode: "balanced", preset: "custom" }))
                }
                className={smallOptBtn(compressOptions.pdfMode === "balanced")}
              >
                <span className="truncate">{t.sidebar.pdfBalanced}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setCompressOptions((p) => ({ ...p, pdfMode: "lossless", preset: "custom" }))
                }
                className={smallOptBtn(compressOptions.pdfMode === "lossless")}
              >
                <span className="truncate">{t.sidebar.pdfLossless}</span>
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--ink-muted)]">
              {t.sidebar.pdfCompressNote}
            </p>
          </div>

          {/* Live Pre-Export Estimate */}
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
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              <button
                type="button"
                onClick={() => setMergeSplitMode("merge")}
                className={smallOptBtn(mergeSplitMode === "merge")}
              >
                <span className="truncate">{extra.mergeSplit.merge}</span>
              </button>
              <button
                type="button"
                onClick={() => setMergeSplitMode("split")}
                className={smallOptBtn(mergeSplitMode === "split")}
              >
                <span className="truncate">{extra.mergeSplit.split}</span>
              </button>
            </div>
          </div>

          {mergeSplitMode === "split" && (
            <div>
              <label
                htmlFor="split-range-input"
                className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
              >
                {extra.mergeSplit.rangeLabel}
              </label>
              <input
                id="split-range-input"
                type="text"
                value={splitRange}
                onChange={(e) => setSplitRange(e.target.value)}
                placeholder={extra.mergeSplit.rangePlaceholder}
                className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15"
              />
              <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                {extra.mergeSplit.rangeHint(splitTotalPages)}
              </p>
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
              <button
                type="button"
                onClick={() => setPdfImgFormat("jpeg")}
                className={smallOptBtn(pdfImgFormat === "jpeg")}
              >
                JPG
              </button>
              <button
                type="button"
                onClick={() => setPdfImgFormat("png")}
                className={smallOptBtn(pdfImgFormat === "png")}
              >
                PNG
              </button>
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
                <button
                  key={v}
                  type="button"
                  onClick={() => setPdfImgScale(v)}
                  className={smallOptBtn(pdfImgScale === v)}
                >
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
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {extra.crop.widthLabel}
                </label>
                <input
                  type="number"
                  min={64}
                  max={4096}
                  value={cropOptions.customWidth}
                  onChange={(e) =>
                    setCropOptions((prev) => ({
                      ...prev,
                      customWidth: Math.max(64, Math.min(4096, Number(e.target.value) || 1080)),
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {extra.crop.heightLabel}
                </label>
                <input
                  type="number"
                  min={64}
                  max={4096}
                  value={cropOptions.customHeight}
                  onChange={(e) =>
                    setCropOptions((prev) => ({
                      ...prev,
                      customHeight: Math.max(64, Math.min(4096, Number(e.target.value) || 1080)),
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                />
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-[var(--ink-secondary)]">{extra.crop.zoom}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {cropOptions.zoom.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={cropOptions.zoom}
                onChange={(e) =>
                  setCropOptions((prev) => ({ ...prev, zoom: Number(e.target.value) }))
                }
                className="range-luxury"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{extra.crop.panX}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {Math.round(cropOptions.panX * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={cropOptions.panX}
                  onChange={(e) =>
                    setCropOptions((prev) => ({ ...prev, panX: Number(e.target.value) }))
                  }
                  className="range-luxury"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{extra.crop.panY}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {Math.round(cropOptions.panY * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={cropOptions.panY}
                  onChange={(e) =>
                    setCropOptions((prev) => ({ ...prev, panY: Number(e.target.value) }))
                  }
                  className="range-luxury"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.crop.formatLabel}
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              {(["jpeg", "webp", "png"] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setCropOptions((prev) => ({ ...prev, format: fmt }))}
                  className={smallOptBtn(cropOptions.format === fmt)}
                >
                  {fmt === "jpeg" ? "JPG" : fmt.toUpperCase()}
                </button>
              ))}
            </div>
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
              <button
                type="button"
                onClick={() => setWatermarkOptions((prev) => ({ ...prev, kind: "text" }))}
                className={smallOptBtn(watermarkOptions.kind === "text")}
              >
                {extra.watermark.kindText}
              </button>
              <button
                type="button"
                onClick={() => setWatermarkOptions((prev) => ({ ...prev, kind: "logo" }))}
                className={smallOptBtn(watermarkOptions.kind === "logo")}
              >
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
                  onChange={(e) =>
                    setWatermarkOptions((prev) => ({ ...prev, text: e.target.value }))
                  }
                  placeholder={extra.watermark.textPlaceholder}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  {extra.watermark.colorLabel}
                </span>
                <div className="flex items-center gap-2">
                  {["#09090b", "#64748b", "#b91c1c", "#ffffff"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={c}
                      onClick={() => setWatermarkOptions((prev) => ({ ...prev, color: c }))}
                      className={`h-6 w-6 rounded-full border transition-transform ${
                        watermarkOptions.color === c
                          ? "border-[var(--ink)] scale-110 ring-2 ring-[var(--ink)]/20"
                          : "border-[var(--border-strong)] hover:scale-105"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <input
                ref={wmLogoInputRef}
                type="file"
                accept=".png,.svg,.webp,image/png,image/svg+xml,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === "string") {
                        setWatermarkOptions((prev) => ({ ...prev, logoSrc: reader.result as string }));
                      }
                    };
                    reader.readAsDataURL(f);
                  }
                  e.target.value = "";
                }}
              />
              {watermarkOptions.logoSrc || brand.logoSrc ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={(watermarkOptions.logoSrc || brand.logoSrc) as string}
                    alt="Watermark logo"
                    className="h-9 w-9 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] object-contain p-0.5"
                  />
                  <button
                    type="button"
                    onClick={() => wmLogoInputRef.current?.click()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)]"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{extra.watermark.uploadLogo}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/50 p-3 text-center">
                  <p className="text-xs text-[var(--ink-muted)]">{extra.watermark.logoMissing}</p>
                  <div className="flex justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setBrandModalOpen(true)}
                      className="inline-flex h-8 items-center rounded-lg bg-[var(--ink)] px-3 text-xs font-medium text-[var(--canvas)]"
                    >
                      {extra.watermark.useBrandLogo}
                    </button>
                    <button
                      type="button"
                      onClick={() => wmLogoInputRef.current?.click()}
                      className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)]"
                    >
                      {extra.watermark.uploadLogo}
                    </button>
                  </div>
                </div>
              )}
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
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{extra.watermark.opacityLabel}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {Math.round(watermarkOptions.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.08}
                max={1}
                step={0.02}
                value={watermarkOptions.opacity}
                onChange={(e) =>
                  setWatermarkOptions((prev) => ({ ...prev, opacity: Number(e.target.value) }))
                }
                className="range-luxury"
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{extra.watermark.sizeLabel}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {watermarkOptions.sizePercent}%
                </span>
              </div>
              <input
                type="range"
                min={8}
                max={48}
                step={1}
                value={watermarkOptions.sizePercent}
                onChange={(e) =>
                  setWatermarkOptions((prev) => ({ ...prev, sizePercent: Number(e.target.value) }))
                }
                className="range-luxury"
              />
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
            <span className="font-mono text-[var(--ink-muted)] tabular-nums shrink-0">
              {progressPct}%
            </span>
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
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors"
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
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-5 text-sm font-medium text-[var(--canvas)] shadow-[0_8px_20px_-10px_rgba(9,9,11,0.35)] dark:shadow-none transition-opacity hover:opacity-92 disabled:opacity-35 disabled:cursor-not-allowed disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{primaryCtaLabel}</span>
        </motion.button>
      )}
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col overflow-x-clip">
        <TopBar
          activeTool={activeTool}
          onSelectTool={handleSelectTool}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          locale={locale}
          onSelectLocale={handleSelectLocale}
          brandLogoSrc={brand.logoSrc}
          onOpenBrandModal={() => setBrandModalOpen(true)}
          brandOpenAria={extra.brand.openAria}
          t={t}
        />

        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 pt-9 pb-28 sm:px-6 lg:px-8 lg:pt-14 lg:pb-20">
          {/* Editorial Hero Header */}
          <section className="max-w-2xl min-h-[126px] sm:min-h-[138px]">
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
                <h1 className="mt-2.5 font-display text-[clamp(1.9rem,4vw,3.15rem)] font-semibold leading-[1.07] tracking-[-0.03em] text-[var(--ink)] text-balance">
                  {activeMeta.heading}
                </h1>
                <p className="mt-3 text-[15px] sm:text-base leading-relaxed text-[var(--ink-secondary)]">
                  {activeMeta.subtitle}
                </p>
              </motion.div>
            </AnimatePresence>
          </section>

          {/* Workspace Toolbar */}
          <section id="zana" aria-label={t.toolbar.sectionAria} className="mt-8 scroll-mt-20">
            <div className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="tablist"
                aria-label={t.toolbar.toolTabsAria}
                className="no-scrollbar inline-flex w-full sm:w-auto items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/90 p-1 overflow-x-auto"
              >
                {TOOL_ORDER.map((id) => {
                  const active = activeTool === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectTool(id)}
                      className={`relative inline-flex h-9 flex-1 sm:flex-initial items-center justify-center rounded-lg px-3.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                        active
                          ? "text-[var(--ink)]"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="activeToolTabBg"
                          transition={TAB_SPRING}
                          className="absolute inset-0 rounded-[7px] bg-[var(--surface)] border border-[var(--border-hairline)] shadow-[0_1px_3px_rgba(0,0,0,0.06)]"
                        />
                      )}
                      <span className="relative z-10">{t.tools[id].shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                {/* Simple / Pro Mode Switcher */}
                <div
                  role="group"
                  aria-label="Workspace mode"
                  className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5 shrink-0"
                >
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

                {activeTool !== "qr" && (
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
                        onChange={(e) =>
                          handleMultiDownloadChange(e.target.value as MultiDownloadMode)
                        }
                        className="bg-transparent text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] rounded"
                      >
                        <option value="zip" className="bg-[var(--surface)] text-[var(--ink)]">
                          {t.toolbar.multiZip}
                        </option>
                        <option value="sequential" className="bg-[var(--surface)] text-[var(--ink)]">
                          {t.toolbar.multiSeq}
                        </option>
                      </select>
                    </div>
                  </>
                )}

                {activeTool !== "qr" && currentItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleStartFresh}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{extra.resetFresh}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Plain 1-line beginner-friendly guidance */}
            <p className="mt-4 text-xs sm:text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              {extra.simpleGuide[activeTool]}
            </p>

            {/* Pro Mode: Smart Command / Natural-Language Quick Bar */}
            {uxMode === "pro" && activeTool !== "qr" && (
              <div className="mt-4">
                <CommandBar onExecute={handleQuickCommand} t={t} />
              </div>
            )}

            {/* Standalone QR Studio OR 2-Column File Workspace */}
            {activeTool === "qr" ? (
              <div className="mt-6">
                <QrStudio
                  brandLogoSrc={brand.logoSrc}
                  extra={extra}
                  onNotify={(msg) => setNotice({ kind: "success", text: msg })}
                />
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
                      className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-600/25 bg-emerald-500/[0.06] px-4 py-3 text-xs leading-relaxed text-emerald-800 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <p>{notice.text}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                <div className="min-w-0 space-y-5 lg:col-span-7 xl:col-span-8">
                  <DropZone
                    tool={activeTool}
                    compact={currentItems.length > 0}
                    onFilesAdded={handleFilesAdded}
                    t={t}
                  />

                  {activeTool === "crop" && (
                    <CropPreview item={selectedItem} options={cropOptions} extra={extra} />
                  )}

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
                        transition={{ duration: 0.2 }}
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
                    onSelect={(id) =>
                      setSelectedIds((prev) => ({ ...prev, [activeTool]: id }))
                    }
                    onReorder={handleReorder}
                    onMoveToFirst={handleMoveToFirst}
                    onRemove={handleRemove}
                    onClearAll={handleClearAll}
                    onSort={handleSort}
                    showLayoutAction={activeTool === "pdf" && uxMode === "pro"}
                    onEditFileLayout={(id) => {
                      setSelectedIds((prev) => ({ ...prev, pdf: id }));
                      setLayoutScope("file");
                      if (window.innerWidth < 1024) {
                        setMobileDrawerOpen(true);
                      }
                    }}
                    disabled={isProcessing}
                    t={t}
                  />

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
                        className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs leading-relaxed ${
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
                </div>

                {/* Desktop Sticky Settings Panel */}
                <aside
                  aria-label={t.sidebar.aria}
                  className="hidden lg:block surface-luxury rounded-2xl p-5 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24"
                >
                  {renderSettingsContent()}
                  {renderPrimaryAction()}
                </aside>
              </div>
            )}
          </section>

          <HistoryPanel entries={history} onClearHistory={handleClearHistory} t={t} />
          <SeoContentSection onSelectTool={handleSelectTool} t={t} />
        </main>

        <footer className="border-t border-[var(--border-hairline)] bg-[var(--canvas)]">
          <div className="mx-auto flex max-w-[1220px] flex-col items-start justify-between gap-4 px-4 pt-8 pb-24 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:px-6 lg:px-8 lg:pb-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-semibold text-[var(--ink)]">
                {SITE_NAME}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t.footer.privacy}</span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              {(["pdf", "merge-split", "qr"] as ToolId[]).map((id) => (
                <a
                  key={id}
                  href={`#${id}`}
                  onClick={() => handleSelectTool(id)}
                  className="hover:text-[var(--ink)] transition-colors"
                >
                  {t.tools[id].shortLabel}
                </a>
              ))}
              <a href="#maswali" className="hover:text-[var(--ink)] transition-colors">
                {t.nav.faq}
              </a>
            </div>
          </div>
        </footer>

        {/* Compact Sticky Mobile Action Bar (< lg only, hidden on standalone QR Studio) */}
        {activeTool !== "qr" && (
        <div className="surface-glass fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-hairline)] px-4 py-2.5 lg:hidden">
          <div className="mx-auto flex max-w-[640px] items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label={t.sidebar.mobileOpenSettings}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] whitespace-nowrap shrink-0 active:scale-[0.97] transition-transform"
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
                className="inline-flex h-11 flex-1 items-center justify-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--ink)] whitespace-nowrap"
              >
                <ProgressRing percent={progressPct} size={18} strokeWidth={2.2} />
                <span className="font-mono tabular-nums">{progressPct}%</span>
                <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                <span>{t.sidebar.cancel}</span>
              </button>
            ) : (
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                disabled={runnableCount === 0}
                onClick={handleRunConversion}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 text-xs sm:text-sm font-medium text-[var(--canvas)] whitespace-nowrap truncate disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{primaryCtaLabel}</span>
              </motion.button>
            )}
          </div>
        </div>
        )}

        {/* Mobile Bottom Sheet Settings Drawer */}
        <AnimatePresence>
          {mobileDrawerOpen && activeTool !== "qr" && (
            <div
              className="fixed inset-0 z-50 lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label={t.sidebar.aria}
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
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
                  <span className="font-display text-sm font-semibold text-[var(--ink)]">
                    {t.sidebar.mobileOpenSettings}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label={t.sidebar.mobileCloseSettings}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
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

        {/* Custom Brand Logo Modal */}
        <BrandLogoModal
          open={brandModalOpen}
          onClose={() => setBrandModalOpen(false)}
          brand={brand}
          onUpdateBrand={handleUpdateBrand}
          onResetBrand={handleResetBrand}
          extra={extra}
        />
      </div>
    </MotionConfig>
  );
}
