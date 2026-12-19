"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileArchive,
  Loader2,
} from "lucide-react";
import type {
  CompressOutputFormat,
  CompressToolOptions,
  HistoryEntry,
  ImageOutputFormat,
  ImageToolOptions,
  LayoutConfig,
  MultiDownloadMode,
  PdfToolOptions,
  QueueItem,
  ToolId,
} from "@/lib/types";
import { DEFAULT_LAYOUT } from "@/lib/types";
import { SITE_NAME, TOOL_SEO } from "@/lib/seo";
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
import { bundleFilesAsZip } from "@/lib/zipHelper";
import { TopBar } from "./TopBar";
import { DropZone } from "./DropZone";
import { FileQueue, type SortMode } from "./FileQueue";
import { LayoutControls } from "./LayoutControls";
import { HistoryPanel } from "./HistoryPanel";
import { SeoContentSection } from "./SeoContentSection";

const TOOL_ORDER: ToolId[] = ["pdf", "picha", "banana"];

function updateDocumentSeo(tool: ToolId) {
  const meta = TOOL_SEO[tool];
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

  const canonicalUrl = `${window.location.origin}${window.location.pathname}#${meta.hash}`;
  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", canonicalUrl);
}

export function HatiSafiWorkspace() {
  const [activeTool, setActiveTool] = useState<ToolId>("pdf");
  const [isDark, setIsDark] = useState(false);

  // Per-tool queues so switching tabs never loses work
  const [queues, setQueues] = useState<Record<ToolId, QueueItem[]>>({
    pdf: [],
    picha: [],
    banana: [],
  });
  const [selectedIds, setSelectedIds] = useState<Record<ToolId, string | null>>({
    pdf: null,
    picha: null,
    banana: null,
  });

  // Layout controls (PDF tab)
  const [globalLayout, setGlobalLayout] = useState<LayoutConfig>(DEFAULT_LAYOUT);
  const [layoutScope, setLayoutScope] = useState<"global" | "file">("global");

  // Tool options
  const [pdfOptions, setPdfOptions] = useState<PdfToolOptions>({
    exportMode: "merge",
    outputName: "hati-hatisafi",
    backgroundColor: "#ffffff",
  });
  const [imageOptions, setImageOptions] = useState<ImageToolOptions>({
    format: "webp",
    quality: 0.88,
    backgroundColor: "#ffffff",
  });
  const [compressOptions, setCompressOptions] = useState<CompressToolOptions>({
    imageQuality: 0.72,
    maxDimension: 1920,
    outputFormat: "original",
    pdfMode: "balanced",
    pdfDpiScale: 1.35,
  });

  // Download preferences
  const [autoDownload, setAutoDownload] = useState(true);
  const [multiDownloadMode, setMultiDownloadMode] = useState<MultiDownloadMode>("zip");

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [notice, setNotice] = useState<{ kind: "info" | "success" | "error"; text: string } | null>(null);
  const cancelRef = useRef(false);

  // Session history (in-memory Blob URLs for instant manual re-download)
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const historyUrlsRef = useRef<string[]>([]);
  const previewUrlsRef = useRef<string[]>([]);

  // Initialize theme, hash route, and download preferences on mount
  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#/, "").toLowerCase();
      if (hash === "picha" || hash === "banana" || hash === "pdf") {
        setActiveTool(hash);
      }
    };

    const rafId = window.requestAnimationFrame(() => {
      setIsDark(document.documentElement.classList.contains("dark"));
      try {
        const savedAuto = localStorage.getItem("hatisafi-autodownload");
        if (savedAuto === "false") setAutoDownload(false);
        const savedMulti = localStorage.getItem("hatisafi-multidownload");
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

  // Update dynamic SEO meta whenever tool changes
  useEffect(() => {
    updateDocumentSeo(activeTool);
  }, [activeTool]);

  // Revoke object URLs on unmount to keep memory clean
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
        localStorage.setItem("hatisafi-theme", next ? "dark" : "light");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleSelectTool = useCallback((tool: ToolId) => {
    setActiveTool(tool);
    setNotice(null);
    if (window.location.hash !== `#${tool}`) {
      window.history.replaceState(null, "", `#${tool}`);
    }
  }, []);

  const handleToggleAutoDownload = useCallback((next: boolean) => {
    setAutoDownload(next);
    try {
      localStorage.setItem("hatisafi-autodownload", String(next));
    } catch {
      // ignore
    }
  }, []);

  const handleMultiDownloadChange = useCallback((mode: MultiDownloadMode) => {
    setMultiDownloadMode(mode);
    try {
      localStorage.setItem("hatisafi-multidownload", mode);
    } catch {
      // ignore
    }
  }, []);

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
  const activeMeta = TOOL_SEO[activeTool];

  // Add dropped/picked files
  const handleFilesAdded = useCallback(
    async (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;

      const rejected: string[] = [];
      const acceptedItems: QueueItem[] = [];

      for (const file of incoming) {
        const kind = detectFileKind(file);
        if (!isFileAcceptedForTool(kind, activeTool)) {
          rejected.push(file.name);
          continue;
        }
        const ext = getExtension(file.name);
        let previewUrl: string | undefined;
        if (kind === "image") {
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
          status: "idle",
        });
      }

      if (acceptedItems.length > 0) {
        setQueues((prev) => ({
          ...prev,
          [activeTool]: [...prev[activeTool], ...acceptedItems],
        }));
        setSelectedIds((prev) => ({
          ...prev,
          [activeTool]: prev[activeTool] ?? acceptedItems[0].id,
        }));
        setNotice(
          rejected.length > 0
            ? {
                kind: "info",
                text: `Faili ${acceptedItems.length} zimeongezwa. Faili ${rejected.length} haziungiwi mkono kwenye zana hii.`,
              }
            : null
        );

        // Read natural dimensions asynchronously so queue insertion feels instant
        for (const item of acceptedItems) {
          if (item.kind === "image" && item.previewUrl) {
            loadImageDimensions(item.previewUrl)
              .then(({ width, height }) => {
                setQueues((prev) => ({
                  ...prev,
                  [activeTool]: prev[activeTool].map((row) =>
                    row.id === item.id ? { ...row, width, height } : row
                  ),
                }));
              })
              .catch(() => {
                // Dimensions optional
              });
          }
        }
      } else if (rejected.length > 0) {
        setNotice({
          kind: "error",
          text: `Aina ya faili iliyochaguliwa haiungiwi mkono hapa. Miundo inayokubaliwa: ${TOOL_SEO[activeTool].acceptedHint}.`,
        });
      }
    },
    [activeTool]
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
        if (target?.previewUrl) {
          URL.revokeObjectURL(target.previewUrl);
        }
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

  const handleClearAll = useCallback(() => {
    setQueues((prev) => {
      prev[activeTool].forEach((it) => {
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      });
      return { ...prev, [activeTool]: [] };
    });
    setSelectedIds((prev) => ({ ...prev, [activeTool]: null }));
    setLayoutScope("global");
    setNotice(null);
  }, [activeTool]);

  const handleSort = useCallback(
    (mode: SortMode) => {
      setQueues((prev) => {
        const sorted = [...prev[activeTool]];
        switch (mode) {
          case "name-asc":
            sorted.sort((a, b) => a.name.localeCompare(b.name, "sw"));
            break;
          case "name-desc":
            sorted.sort((a, b) => b.name.localeCompare(a.name, "sw"));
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
    [activeTool]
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
        title: TOOL_SEO[activeTool].shortLabel,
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
    [activeTool, autoDownload]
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

  // Main execution handler across all 3 tools
  const handleRunConversion = async () => {
    if (currentItems.length === 0 || isProcessing) return;

    cancelRef.current = false;
    setIsProcessing(true);
    setProgressPct(4);
    setProgressText("Inaandaa faili...");
    setNotice(null);

    const tool = activeTool;
    const totalOrigBytes = currentItems.reduce((acc, i) => acc + i.size, 0);

    try {
      if (tool === "pdf") {
        if (pdfOptions.exportMode === "merge") {
          const { blob, hasPptxNote } = await convertItemsToPdf(
            currentItems,
            globalLayout,
            pdfOptions.backgroundColor,
            (curr, total, label) => {
              setProgressText(label);
              setProgressPct(Math.round((curr / total) * 92));
            },
            () => cancelRef.current
          );
          const outName = `${sanitizeFileName(pdfOptions.outputName, "hati-hatisafi")}.pdf`;
          const note = hasPptxNote
            ? "Slaid za PPTX zimegeuzwa kwa kivinjari; vipengele changamano vinaweza kuonekana vimerahisishwa."
            : undefined;
          await recordAndMaybeDownload(blob, outName, totalOrigBytes, currentItems.length, note);
          setQueues((prev) => ({
            ...prev,
            pdf: prev.pdf.map((r) => ({ ...r, status: "done" })),
          }));
          setProgressPct(100);
          setNotice({
            kind: "success",
            text: autoDownload
              ? `PDF imekamilika (${formatBytes(blob.size)}) na upakuaji umeanza.`
              : `PDF imekamilika (${formatBytes(blob.size)}). Bonyeza 'Pakua tena' kwenye historia.`,
          });
        } else {
          // Separate PDFs per file
          const outputs: Array<{ name: string; blob: Blob; orig: number; note?: string }> = [];
          for (let i = 0; i < currentItems.length; i++) {
            if (cancelRef.current) throw new Error("CANCELLED");
            const item = currentItems[i];
            updateRowStatus("pdf", item.id, { status: "processing", errorMessage: undefined });
            setProgressText(`Inageuza ${i + 1} / ${currentItems.length}: ${item.name}`);
            setProgressPct(Math.round((i / currentItems.length) * 88));

            const { blob, hasPptxNote } = await convertItemsToPdf(
              [item],
              globalLayout,
              pdfOptions.backgroundColor
            );
            const outName = `${sanitizeFileName(stripExtension(item.name))}.pdf`;
            updateRowStatus("pdf", item.id, { status: "done", resultSize: blob.size });
            outputs.push({
              name: outName,
              blob,
              orig: item.size,
              note: hasPptxNote ? "Slaid ya PPTX imerahisishwa kwa kivinjari." : undefined,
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
            setProgressText("Inafunga faili za ZIP...");
            setProgressPct(94);
            const zipBlob = await bundleFilesAsZip(outputs);
            const zipName = `${sanitizeFileName(pdfOptions.outputName, "hatisafi-pdf")}.zip`;
            await recordAndMaybeDownload(zipBlob, zipName, totalOrigBytes, outputs.length);
          } else {
            for (let i = 0; i < outputs.length; i++) {
              await recordAndMaybeDownload(
                outputs[i].blob,
                outputs[i].name,
                outputs[i].orig,
                1,
                outputs[i].note,
                false
              );
              await new Promise((r) => window.setTimeout(r, 180));
            }
          }

          setProgressPct(100);
          setNotice({
            kind: "success",
            text: `Faili ${outputs.length} za PDF zimekamilika${autoDownload ? " na upakuaji umeanza." : "."}`,
          });
        }
      } else if (tool === "picha") {
        const outputs: Array<{ name: string; blob: Blob; orig: number }> = [];
        for (let i = 0; i < currentItems.length; i++) {
          if (cancelRef.current) throw new Error("CANCELLED");
          const item = currentItems[i];
          updateRowStatus("picha", item.id, { status: "processing", errorMessage: undefined });
          setProgressText(`Inabadili ${i + 1} / ${currentItems.length}: ${item.name}`);
          setProgressPct(Math.round((i / currentItems.length) * 88));

          const result = await transformImageFile(item.file, {
            format: imageOptions.format,
            quality: imageOptions.quality,
            backgroundColor: imageOptions.backgroundColor,
          });
          const outExt = imageOptions.format === "jpeg" ? "jpg" : imageOptions.format;
          const outName = `${sanitizeFileName(stripExtension(item.name))}.${outExt}`;
          updateRowStatus("picha", item.id, { status: "done", resultSize: result.blob.size });
          outputs.push({ name: outName, blob: result.blob, orig: item.size });
          await nextTick();
        }

        if (outputs.length === 1) {
          await recordAndMaybeDownload(outputs[0].blob, outputs[0].name, outputs[0].orig, 1);
        } else if (multiDownloadMode === "zip") {
          setProgressText("Inatengeneza ZIP...");
          setProgressPct(94);
          const zipBlob = await bundleFilesAsZip(outputs);
          const zipName = `hatisafi-picha-${imageOptions.format}.zip`;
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
          text: `Picha ${outputs.length} zimebadilishwa kuwa ${imageOptions.format.toUpperCase()}${autoDownload ? " na upakuaji umeanza." : "."}`,
        });
      } else {
        // Compress images & PDFs
        const outputs: Array<{ name: string; blob: Blob; orig: number; note?: string }> = [];
        let totalOutBytes = 0;

        for (let i = 0; i < currentItems.length; i++) {
          if (cancelRef.current) throw new Error("CANCELLED");
          const item = currentItems[i];
          updateRowStatus("banana", item.id, { status: "processing", errorMessage: undefined });
          setProgressText(`Inabana ${i + 1} / ${currentItems.length}: ${item.name}`);
          setProgressPct(Math.round((i / currentItems.length) * 88));

          if (item.kind === "pdf") {
            const res = await compressPdfFile(item.file, compressOptions, (msg) =>
              setProgressText(msg)
            );
            const outName = `${sanitizeFileName(stripExtension(item.name))}-imebanwa.pdf`;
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

            const res = await transformImageFile(item.file, {
              format: targetFmt,
              quality: compressOptions.imageQuality,
              maxDimension: compressOptions.maxDimension || undefined,
              backgroundColor: "#ffffff",
            });

            // Keep original if user kept original format and compression wasn't smaller
            const keepOrig =
              compressOptions.outputFormat === "original" &&
              res.blob.size >= item.size &&
              compressOptions.maxDimension === 0;
            const finalBlob = keepOrig ? item.file : res.blob;
            const outExt = keepOrig ? item.ext || mimeToExtension(res.mimeType) : targetFmt === "jpeg" ? "jpg" : targetFmt;
            const outName = `${sanitizeFileName(stripExtension(item.name))}-imebanwa.${outExt}`;

            updateRowStatus("banana", item.id, { status: "done", resultSize: finalBlob.size });
            outputs.push({
              name: outName,
              blob: finalBlob,
              orig: item.size,
              note: keepOrig ? "Faili asili tayari lilikuwa dogo zaidi." : undefined,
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
          setProgressText("Inatengeneza ZIP...");
          setProgressPct(94);
          const zipBlob = await bundleFilesAsZip(outputs);
          await recordAndMaybeDownload(zipBlob, "hatisafi-zimebanwa.zip", totalOrigBytes, outputs.length);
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
              ? `Ubanaji umekamilika: ${formatBytes(totalOrigBytes)} → ${formatBytes(totalOutBytes)} (umeokoa ${totalSavedPct}%).`
              : `Ubanaji umekamilika (${formatBytes(totalOutBytes)}).`,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Hitilafu isiyotarajiwa imetokea.";
      if (msg === "CANCELLED") {
        setNotice({ kind: "info", text: "Uchakataji umesitishwa." });
      } else {
        setNotice({ kind: "error", text: msg });
      }
    } finally {
      setIsProcessing(false);
      setProgressText("");
    }
  };

  const handleClearHistory = useCallback(() => {
    historyUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    historyUrlsRef.current = [];
    setHistory([]);
  }, []);

  const segBtn = (active: boolean) =>
    `inline-flex h-9 items-center justify-center rounded-md px-3.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm border border-[var(--border-hairline)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  const smallOptBtn = (active: boolean) =>
    `flex-1 inline-flex h-8 items-center justify-center rounded-md px-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm border border-[var(--border-hairline)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar
        activeTool={activeTool}
        onSelectTool={handleSelectTool}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
      />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-10 pb-20 sm:px-6 lg:px-8 lg:pt-14">
        {/* Editorial Hero Header */}
        <section className="max-w-2xl">
          <p className="text-xs font-medium text-[var(--ink-muted)] tracking-wide">
            Inachakata ndani ya kivinjari · Faragha kamili · Bila matangazo
          </p>
          <h1 className="mt-2.5 font-display text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.08] tracking-tight text-[var(--ink)] text-balance">
            {activeMeta.heading}
          </h1>
          <p className="mt-3 text-[15px] sm:text-base leading-relaxed text-[var(--ink-secondary)]">
            {activeMeta.subtitle}
          </p>
        </section>

        {/* Workspace Toolbar: Tool Switcher + Auto-Download Control */}
        <section id="zana" aria-label="Eneo la kazi" className="mt-8 scroll-mt-20">
          <div className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="tablist"
              aria-label="Chagua zana"
              className="inline-flex w-full sm:w-auto items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1 overflow-x-auto"
            >
              {TOOL_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTool === id}
                  onClick={() => handleSelectTool(id)}
                  className={`${segBtn(activeTool === id)} flex-1 sm:flex-initial`}
                >
                  {TOOL_SEO[id].shortLabel}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--ink-secondary)] select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={autoDownload}
                  onChange={(e) => handleToggleAutoDownload(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                />
                <span>Pakua kiotomatiki</span>
              </label>

              <div className="flex items-center gap-1.5 text-[var(--ink-muted)]">
                <FileArchive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <select
                  aria-label="Namna ya kupakua faili nyingi"
                  value={multiDownloadMode}
                  onChange={(e) => handleMultiDownloadChange(e.target.value as MultiDownloadMode)}
                  className="bg-transparent text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] rounded"
                >
                  <option value="zip" className="bg-[var(--surface)] text-[var(--ink)]">
                    Nyingi: ZIP moja
                  </option>
                  <option value="sequential" className="bg-[var(--surface)] text-[var(--ink)]">
                    Nyingi: Moja moja
                  </option>
                </select>
              </div>
            </div>
          </div>

          {/* Primary 2-Column Workspace Split */}
          <div className="mt-7 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Left Column: DropZone + Queue */}
            <div className="space-y-5 lg:col-span-7 xl:col-span-8">
              <DropZone
                tool={activeTool}
                compact={currentItems.length > 0}
                onFilesAdded={handleFilesAdded}
              />

              {hasPptxInQueue && (
                <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] px-4 py-3 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>
                    Kumbuka: Faili za PowerPoint (.pptx) hubadilishwa ndani ya kivinjari
                    kwa kusoma maandishi na picha za kila slaidi. Chati changamano, SmartArt,
                    au uhuishaji vinaweza kuonekana vimerahisishwa.
                  </p>
                </div>
              )}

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
                showLayoutAction={activeTool === "pdf"}
                onEditFileLayout={(id) => {
                  setSelectedIds((prev) => ({ ...prev, pdf: id }));
                  setLayoutScope("file");
                }}
                disabled={isProcessing}
              />

              {notice && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs leading-relaxed ${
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
                </div>
              )}
            </div>

            {/* Right Column: Contextual Tool Settings + Primary Action */}
            <aside
              aria-label="Mipangilio ya zana"
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24"
            >
              {activeTool === "pdf" && (
                <div className="space-y-5">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                      Hali ya kuhamisha
                    </label>
                    <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                      <button
                        type="button"
                        onClick={() =>
                          setPdfOptions((p) => ({ ...p, exportMode: "merge" }))
                        }
                        className={smallOptBtn(pdfOptions.exportMode === "merge")}
                      >
                        Unganisha PDF moja
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPdfOptions((p) => ({ ...p, exportMode: "separate" }))
                        }
                        className={smallOptBtn(pdfOptions.exportMode === "separate")}
                      >
                        PDF tofauti
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="pdf-output-name"
                      className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Jina la faili la mwisho
                    </label>
                    <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 focus-within:ring-2 focus-within:ring-[var(--ink)]">
                      <input
                        id="pdf-output-name"
                        type="text"
                        value={pdfOptions.outputName}
                        onChange={(e) =>
                          setPdfOptions((p) => ({ ...p, outputName: e.target.value }))
                        }
                        className="h-9 flex-1 bg-transparent text-xs text-[var(--ink)] outline-none"
                        placeholder="hati-hatisafi"
                      />
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {pdfOptions.exportMode === "separate" && currentItems.length > 1 && multiDownloadMode === "zip"
                          ? ".zip"
                          : ".pdf"}
                      </span>
                    </div>
                  </div>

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
                  />
                </div>
              )}

              {activeTool === "picha" && (
                <div className="space-y-5">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                      Muundo mpya wa picha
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
                          Ubora wa picha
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
                        Rangi ya uwazi (PNG → JPG)
                      </span>
                      <div className="flex items-center gap-2">
                        {["#ffffff", "#f4f4f5", "#09090b"].map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-label={`Rangi ${c}`}
                            onClick={() =>
                              setImageOptions((p) => ({ ...p, backgroundColor: c }))
                            }
                            className={`h-6 w-6 rounded-full border ${
                              imageOptions.backgroundColor === c
                                ? "border-[var(--ink)] ring-2 ring-[var(--ink)]/20"
                                : "border-[var(--border-strong)]"
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                    Picha moja inapakuliwa moja kwa moja. Picha nyingi zinafungwa kwenye
                    faili moja la ZIP au zinapakuliwa moja baada ya nyingine kulingana na
                    chaguo lako.
                  </p>
                </div>
              )}

              {activeTool === "banana" && (
                <div className="space-y-5">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                      Muundo wa picha baada ya kubana
                    </label>
                    <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
                      {(
                        [
                          { v: "original", label: "Asili" },
                          { v: "webp", label: "WEBP" },
                          { v: "jpeg", label: "JPG" },
                          { v: "png", label: "PNG" },
                        ] as Array<{ v: CompressOutputFormat; label: string }>
                      ).map(({ v, label }) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() =>
                            setCompressOptions((p) => ({ ...p, outputFormat: v }))
                          }
                          className={smallOptBtn(compressOptions.outputFormat === v)}
                        >
                          {label}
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
                        Kiwango cha ubora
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
                      Upeo wa ukubwa wa picha (hiari)
                    </label>
                    <select
                      id="max-dimension"
                      value={compressOptions.maxDimension}
                      onChange={(e) =>
                        setCompressOptions((p) => ({
                          ...p,
                          maxDimension: Number(e.target.value),
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                    >
                      <option value={0}>Weka vipimo vya awali</option>
                      <option value={2560}>Upeo 2560 px (2K)</option>
                      <option value={1920}>Upeo 1920 px (Full HD)</option>
                      <option value={1280}>Upeo 1280 px (Wavuti)</option>
                      <option value={800}>Upeo 800 px (Ndogo)</option>
                    </select>
                  </div>

                  <div className="h-px bg-[var(--border-hairline)]" />

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                      Hali ya kubana PDF
                    </label>
                    <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                      <button
                        type="button"
                        onClick={() =>
                          setCompressOptions((p) => ({ ...p, pdfMode: "balanced" }))
                        }
                        className={smallOptBtn(compressOptions.pdfMode === "balanced")}
                      >
                        Wastani (Ndogo zaidi)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCompressOptions((p) => ({ ...p, pdfMode: "lossless" }))
                        }
                        className={smallOptBtn(compressOptions.pdfMode === "lossless")}
                      >
                        Ubora halisi
                      </button>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                      Mfumo huchagua faili ndogo zaidi kila wakati ili usipokee PDF kubwa
                      kuliko ya awali.
                    </p>
                  </div>
                </div>
              )}

              {/* Primary Action CTA & Progress */}
              <div className="mt-6 border-t border-[var(--border-hairline)] pt-5">
                {isProcessing ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 text-[var(--ink)] truncate">
                        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                        <span className="truncate">{progressText || "Inachakata…"}</span>
                      </span>
                      <span className="font-mono text-[var(--ink-muted)] tabular-nums shrink-0">
                        {progressPct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                      <div
                        className="h-full bg-[var(--ink)] transition-transform duration-150 origin-left"
                        style={{ transform: `scaleX(${Math.max(0.05, progressPct / 100)})` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        cancelRef.current = true;
                      }}
                      className="h-9 w-full rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors"
                    >
                      Sitisha
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={currentItems.length === 0}
                    onClick={handleRunConversion}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--ink)] px-5 text-sm font-medium text-[var(--canvas)] transition-opacity hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
                  >
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {activeTool === "pdf"
                        ? pdfOptions.exportMode === "merge"
                          ? "Geuza na pakua PDF"
                          : "Geuza PDF tofauti"
                        : activeTool === "picha"
                        ? `Badili kuwa ${imageOptions.format.toUpperCase()}`
                        : "Banana na pakua"}
                    </span>
                  </button>
                )}
              </div>
            </aside>
          </div>
        </section>

        {/* Session Conversion History with manual re-download */}
        <HistoryPanel entries={history} onClearHistory={handleClearHistory} />

        {/* Swahili SEO Editorial Content + FAQ */}
        <SeoContentSection onSelectTool={handleSelectTool} />
      </main>

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--canvas)]">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-semibold text-[var(--ink)]">
              {SITE_NAME}
            </span>
            <span aria-hidden="true">·</span>
            <span>Faili zako hazitoki kwenye kifaa chako.</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#pdf" onClick={() => handleSelectTool("pdf")} className="hover:text-[var(--ink)]">
              Geuza PDF
            </a>
            <a href="#picha" onClick={() => handleSelectTool("picha")} className="hover:text-[var(--ink)]">
              Badili Picha
            </a>
            <a href="#banana" onClick={() => handleSelectTool("banana")} className="hover:text-[var(--ink)]">
              Banana Faili
            </a>
            <a href="#maswali" className="hover:text-[var(--ink)]">
              Maswali
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
