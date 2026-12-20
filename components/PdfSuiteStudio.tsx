"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDownToLine,
  CheckCircle2,
  ChevronDown,
  Eraser,
  FilePlus2,
  FileText,
  Lock,
  Pin,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { MultiDownloadMode, UxMode } from "@/lib/types";
import type { ScanGatePhase } from "./ScanGateOverlay";
import {
  PDF_SUITE_GROUPS,
  PDF_SUITE_MAP,
  getPdfSuiteToolsByGroup,
  type PdfSuiteGroupId,
  type PdfSuiteToolId,
} from "@/lib/pdfSuiteCatalog";
import {
  DEFAULT_PDF_SUITE_OPTIONS,
  executePdfSuiteTool,
  inspectPdfFormFields,
  inspectPdfMetadata,
  type AcroFormFieldInfo,
  type DiffLine,
  type PdfSuiteOptions,
  type PdfSuiteOutputFile,
} from "@/lib/pdfSuiteEngine";
import { getPdfPageCount } from "@/lib/pdfTools";
import { bundleFilesAsZip } from "@/lib/zipHelper";
import { formatBytes, sanitizeFileName, stripExtension, triggerDownload } from "@/lib/utils";

interface PdfSuiteStudioProps {
  locale: Locale;
  uxMode: UxMode;
  autoDownload: boolean;
  multiDownloadMode: MultiDownloadMode;
  activePdfTool: PdfSuiteToolId;
  onSelectPdfTool: (id: PdfSuiteToolId) => void;
  onRunScan: (phase: ScanGatePhase, label?: string, onComplete?: () => void) => void;
  onNotify: (message: string, kind?: "info" | "success" | "error") => void;
  pinnedPdfTools?: PdfSuiteToolId[];
  onTogglePinPdfTool?: (id: PdfSuiteToolId) => void;
}

interface ExportLogEntry {
  id: string;
  toolLabel: string;
  fileName: string;
  size: number;
  url: string;
  createdAt: number;
}

const STUDIO_COPY: Record<
  Locale,
  {
    suiteHeading: string;
    suiteLead: string;
    toolCountSuffix: string;
    uploadTitle: string;
    uploadTwoHint: string;
    uploadMultiHint: string;
    uploadSingleHint: string;
    addFilesBtn: string;
    clearBtn: string;
    runBtn: string;
    processing: string;
    pinLabel: string;
    unpinLabel: string;
    pagesLabel: (n: number) => string;
    fileALabel: string;
    fileBLabel: string;
    simpleHint: string;
    proTitle: string;
    recentExports: string;
    downloadAgain: string;
    signatureDraw: string;
    signatureType: string;
    signatureClear: string;
    signaturePlaceholder: string;
    signatureApplyTyped: string;
    noFormsFound: string;
    diffTitle: string;
    tablePreviewTitle: string;
    textPreviewTitle: string;
    moveUp: string;
    moveDown: string;
    remove: string;
    copyText: string;
    copied: string;
    localPrivacy: string;
  }
> = {
  en: {
    suiteHeading: "Complete PDF Management Suite",
    suiteLead: "All 45 PDF tools grouped cleanly. Everything runs locally inside your browser.",
    toolCountSuffix: "tools",
    uploadTitle: "Drop files here or click to browse",
    uploadTwoHint: "Upload 2 PDF files (Original A and Revised B) to compare.",
    uploadMultiHint: "You can select multiple files and reorder them below.",
    uploadSingleHint: "Single file mode — select your document to begin.",
    addFilesBtn: "Add files",
    clearBtn: "Clear",
    runBtn: "Run & Download",
    processing: "Working…",
    pinLabel: "Pin tool",
    unpinLabel: "Pinned",
    pagesLabel: (n) => `${n} page${n === 1 ? "" : "s"}`,
    fileALabel: "Original (A)",
    fileBLabel: "Revised (B)",
    simpleHint: "Simple Mode ready — click Run & Download with smart defaults, or switch to Pro Controls for fine adjustments.",
    proTitle: "Tool Options",
    recentExports: "Recent PDF Suite exports",
    downloadAgain: "Download",
    signatureDraw: "Draw signature",
    signatureType: "Typed signature",
    signatureClear: "Clear",
    signaturePlaceholder: "Type your full name",
    signatureApplyTyped: "Use typed signature",
    noFormsFound: "No interactive AcroForm fields detected in this PDF. You can still flatten or re-save it.",
    diffTitle: "Comparison preview",
    tablePreviewTitle: "Detected table preview",
    textPreviewTitle: "Extracted text preview",
    moveUp: "Move up",
    moveDown: "Move down",
    remove: "Remove",
    copyText: "Copy text",
    copied: "Copied",
    localPrivacy: "Processed strictly in browser",
  },
  sw: {
    suiteHeading: "Kifurushi Kamili cha Usimamizi wa PDF",
    suiteLead: "Zana zote 45 za PDF zimepangwa kwa usafi. Kila kitu kinafanyika ndani ya kivinjari chako.",
    toolCountSuffix: "zana",
    uploadTitle: "Buruta faili hapa au bonyeza kuchagua",
    uploadTwoHint: "Pakia faili 2 za PDF (Asili A na Mpya B) ili kuzilinganisha.",
    uploadMultiHint: "Unaweza kuchagua faili nyingi na kuzipanga upya hapa chini.",
    uploadSingleHint: "Chagua faili moja ili kuanza.",
    addFilesBtn: "Ongeza faili",
    clearBtn: "Futa",
    runBtn: "Tekeleza & Pakua",
    processing: "Inachakata…",
    pinLabel: "Bandika",
    unpinLabel: "Imebandikwa",
    pagesLabel: (n) => `kurasa ${n}`,
    fileALabel: "Asili (A)",
    fileBLabel: "Mpya (B)",
    simpleHint: "Hali Rahisi iko tayari — bonyeza Tekeleza & Pakua, au badili kwenda Pro kwa mipangilio ya kina.",
    proTitle: "Mipangilio ya zana",
    recentExports: "Faili zilizotengenezwa hivi karibuni",
    downloadAgain: "Pakua",
    signatureDraw: "Chora saini",
    signatureType: "Andika saini",
    signatureClear: "Futa",
    signaturePlaceholder: "Andika jina lako kamili",
    signatureApplyTyped: "Tumia saini hii",
    noFormsFound: "Hakuna sehemu za fomu (AcroForm) zilizopatikana kwenye PDF hii.",
    diffTitle: "Hakikisho la ulinganisho",
    tablePreviewTitle: "Hakikisho la jedwali",
    textPreviewTitle: "Maandishi yaliyotolewa",
    moveUp: "Peleka juu",
    moveDown: "Peleka chini",
    remove: "Ondoa",
    copyText: "Nakili",
    copied: "Imenakiliwa",
    localPrivacy: "Inachakatwa ndani ya kivinjari pekee",
  },
  fr: {
    suiteHeading: "Suite complète de gestion PDF",
    suiteLead: "Les 45 outils PDF organisés clairement. Exécution 100 % locale dans votre navigateur.",
    toolCountSuffix: "outils",
    uploadTitle: "Déposez vos fichiers ici ou cliquez pour parcourir",
    uploadTwoHint: "Importez 2 PDF (Original A et Révisé B) pour comparer.",
    uploadMultiHint: "Vous pouvez sélectionner plusieurs fichiers et les réorganiser.",
    uploadSingleHint: "Sélectionnez un fichier pour commencer.",
    addFilesBtn: "Ajouter",
    clearBtn: "Effacer",
    runBtn: "Exécuter & Télécharger",
    processing: "Traitement…",
    pinLabel: "Épingler",
    unpinLabel: "Épinglé",
    pagesLabel: (n) => `${n} page${n === 1 ? "" : "s"}`,
    fileALabel: "Original (A)",
    fileBLabel: "Révisé (B)",
    simpleHint: "Mode Simple prêt — cliquez sur Exécuter & Télécharger, ou passez en mode Pro pour affiner.",
    proTitle: "Options de l'outil",
    recentExports: "Exports récents",
    downloadAgain: "Télécharger",
    signatureDraw: "Dessiner",
    signatureType: "Saisir",
    signatureClear: "Effacer",
    signaturePlaceholder: "Saisissez votre nom complet",
    signatureApplyTyped: "Appliquer la signature",
    noFormsFound: "Aucun champ AcroForm interactif détecté dans ce PDF.",
    diffTitle: "Aperçu des différences",
    tablePreviewTitle: "Aperçu du tableau",
    textPreviewTitle: "Texte extrait",
    moveUp: "Monter",
    moveDown: "Descendre",
    remove: "Supprimer",
    copyText: "Copier",
    copied: "Copié",
    localPrivacy: "Traitement local privé",
  },
};

const TOOL_PHASE: Record<PdfSuiteGroupId, ScanGatePhase> = {
  "core-office": "convert",
  "convert-formats": "convert",
  "organize-layout": "queue",
  "security-optimize": "compress",
  "edit-intelligence": "ocr",
};

export function PdfSuiteStudio({
  locale,
  uxMode,
  autoDownload,
  multiDownloadMode,
  activePdfTool,
  onSelectPdfTool,
  onRunScan,
  onNotify,
  pinnedPdfTools = [],
  onTogglePinPdfTool,
}: PdfSuiteStudioProps) {
  const copy = STUDIO_COPY[locale];
  const tool = PDF_SUITE_MAP[activePdfTool];
  const activeGroup: PdfSuiteGroupId = tool.group;

  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [opts, setOpts] = useState<PdfSuiteOptions>(DEFAULT_PDF_SUITE_OPTIONS);
  const [isBusy, setIsBusy] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [resultNote, setResultNote] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [showMoreOpts, setShowMoreOpts] = useState(false);
  const [compressPreset, setCompressPreset] = useState<"extreme" | "balanced" | "lossless">("balanced");
  const [lastComparison, setLastComparison] = useState<{
    originalBytes: number;
    outputBytes: number;
    fileName: string;
    url: string;
    warning?: string;
    methodLabel: string;
  } | null>(null);
  const [diffLines, setDiffLines] = useState<DiffLine[] | null>(null);
  const [tablePreview, setTablePreview] = useState<string[][] | null>(null);
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState(false);
  const [formFields, setFormFields] = useState<AcroFormFieldInfo[] | null>(null);
  const [exportsLog, setExportsLog] = useState<ExportLogEntry[]>([]);
  const [typedSig, setTypedSig] = useState("");
  const [sigMode, setSigMode] = useState<"draw" | "type">("draw");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const createdUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const groupTools = useMemo(() => getPdfSuiteToolsByGroup(activeGroup), [activeGroup]);
  const isPinned = pinnedPdfTools.includes(activePdfTool);

  const patchOpts = useCallback(<K extends keyof PdfSuiteOptions>(key: K, value: PdfSuiteOptions[K]) => {
    setOpts((prev) => ({ ...prev, [key]: value }));
  }, []);

  // Reset tool-transient previews when switching tool
  const handleSwitchTool = useCallback(
    (nextId: PdfSuiteToolId) => {
      if (nextId === activePdfTool) return;
      onSelectPdfTool(nextId);
      setResultNote(null);
      setErrorBanner(null);
      setLastComparison(null);
      setDiffLines(null);
      setTablePreview(null);
      setExtractedText(null);
      setFormFields(null);
      setProgressLabel("");
    },
    [activePdfTool, onSelectPdfTool]
  );

  // Inspect first file when uploaded or when switching to metadata / fill-forms
  useEffect(() => {
    const first = files[0];
    if (!first) return;
    const isPdf = first.name.toLowerCase().endsWith(".pdf") || first.type === "application/pdf";
    if (!isPdf) return;

    let cancelled = false;
    getPdfPageCount(first)
      .then((count) => {
        if (!cancelled) setPageCount(count);
      })
      .catch(() => {
        if (!cancelled) setPageCount(null);
      });

    if (activePdfTool === "metadata-pdf") {
      inspectPdfMetadata(first)
        .then((meta) => {
          if (cancelled) return;
          setOpts((prev) => ({
            ...prev,
            metaTitle: meta.title,
            metaAuthor: meta.author,
            metaSubject: meta.subject,
            metaKeywords: meta.keywords,
            metaCreator: meta.creator || "NagaFile",
            metaProducer: meta.producer || "NagaFile",
          }));
        })
        .catch(() => {});
    }

    if (activePdfTool === "fill-forms-pdf") {
      inspectPdfFormFields(first)
        .then((fields) => {
          if (cancelled) return;
          setFormFields(fields);
          const initialValues: Record<string, string | boolean> = {};
          fields.forEach((f) => {
            initialValues[f.name] = f.kind === "checkbox" ? Boolean(f.checked) : f.value;
          });
          setOpts((prev) => ({ ...prev, formValues: initialValues }));
        })
        .catch(() => {
          if (!cancelled) setFormFields([]);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [files, activePdfTool]);

  const acceptFiles = useCallback(
    (incoming: FileList | File[]) => {
      const list = Array.from(incoming);
      if (list.length === 0) return;

      onRunScan("upload", tool.scanTexts[locale], () => {
        setFiles((prev) => {
          if (tool.requiresTwoFiles) {
            return [...prev, ...list].slice(-2);
          }
          if (tool.multiple) {
            return [...prev, ...list];
          }
          return [list[0]];
        });
        setResultNote(null);
        setDiffLines(null);
        setTablePreview(null);
        setExtractedText(null);
      });
    },
    [locale, onRunScan, tool.multiple, tool.requiresTwoFiles, tool.scanTexts]
  );

  const moveFile = (index: number, delta: -1 | 1) => {
    setFiles((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removeFile = (index: number) => {
    setFiles((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length === 0) {
        setPageCount(null);
        setFormFields(null);
      }
      return next;
    });
  };

  // Signature pad helpers
  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawingRef.current = true;
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = "#09090b";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(((e.clientX - rect.left) / rect.width) * canvas.width, ((e.clientY - rect.top) / rect.height) * canvas.height);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(((e.clientX - rect.left) / rect.width) * canvas.width, ((e.clientY - rect.top) / rect.height) * canvas.height);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    patchOpts("signatureDataUrl", canvas.toDataURL("image/png"));
  };

  const clearSignature = () => {
    const canvas = sigCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    patchOpts("signatureDataUrl", null);
  };

  const applyTypedSignature = () => {
    if (!typedSig.trim()) return;
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 140;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#09090b";
    ctx.font = "italic 600 48px Georgia, serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(typedSig.trim(), canvas.width / 2, canvas.height / 2);
    patchOpts("signatureDataUrl", canvas.toDataURL("image/png"));
    onNotify("Signature ready.");
  };

  const deliverOutputs = useCallback(
    async (outputs: PdfSuiteOutputFile[], originalTotalBytes?: number) => {
      if (outputs.length === 0) return;

      const stampEntry = (fileName: string, blob: Blob) => {
        const url = URL.createObjectURL(blob);
        createdUrlsRef.current.push(url);
        setExportsLog((prev) =>
          [
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              toolLabel: tool.labels[locale],
              fileName,
              size: blob.size,
              url,
              createdAt: Date.now(),
            },
            ...prev,
          ].slice(0, 8)
        );
        return url;
      };

      if (outputs.length === 1) {
        const out = outputs[0];
        const url = stampEntry(out.name, out.blob);
        if (typeof originalTotalBytes === "number" && originalTotalBytes > 0) {
          setLastComparison({
            originalBytes: originalTotalBytes,
            outputBytes: out.blob.size,
            fileName: out.name,
            url,
            methodLabel:
              activePdfTool === "compress-pdf"
                ? compressPreset === "extreme"
                  ? "Small File"
                  : compressPreset === "lossless"
                  ? "Lossless"
                  : "Balanced"
                : tool.labels[locale],
          });
        }
        if (autoDownload) {
          triggerDownload(url, out.name);
        }
        return;
      }

      if (multiDownloadMode === "zip") {
        const zipBlob = await bundleFilesAsZip(outputs.map((o) => ({ name: o.name, blob: o.blob })));
        const zipName = `${sanitizeFileName(stripExtension(files[0]?.name || "nagafile"))}-${activePdfTool}.zip`;
        const url = stampEntry(zipName, zipBlob);
        if (autoDownload) {
          triggerDownload(url, zipName);
        }
      } else {
        const urls = outputs.map((o) => ({ name: o.name, url: stampEntry(o.name, o.blob) }));
        if (autoDownload) {
          urls.forEach((u, idx) => {
            window.setTimeout(() => triggerDownload(u.url, u.name), idx * 260);
          });
        }
      }
    },
    [activePdfTool, autoDownload, compressPreset, files, locale, multiDownloadMode, tool.labels]
  );

  const handleExecute = () => {
    if (files.length === 0 || isBusy) return;
    if (tool.requiresTwoFiles && files.length < 2) {
      const msg = copy.uploadTwoHint;
      setErrorBanner(msg);
      onNotify(msg, "error");
      return;
    }

    const totalInputBytes = files.reduce((sum, f) => sum + f.size, 0);
    const phase = TOOL_PHASE[activeGroup];
    setErrorBanner(null);
    setResultNote(null);
    setLastComparison(null);

    onRunScan(phase, tool.scanTexts[locale], async () => {
      setIsBusy(true);
      setProgressLabel(tool.scanTexts[locale]);
      try {
        if (activePdfTool === "compress-pdf") {
          const { compressPdf } = await import("@/src/lib/pdf/compressPdf");
          const res = await compressPdf(files[0], {
            preset: compressPreset,
            dpiScale: showMoreOpts ? opts.dpiScale : undefined,
            jpegQuality: showMoreOpts ? opts.imageQuality : undefined,
            stripMetadata: true,
            onProgress: (_pct, lbl) => setProgressLabel(lbl),
          });
          const outName = `${sanitizeFileName(stripExtension(files[0].name))}-compressed.pdf`;
          const url = URL.createObjectURL(res.blob);
          createdUrlsRef.current.push(url);
          setExportsLog((prev) =>
            [
              {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                toolLabel: tool.labels[locale],
                fileName: outName,
                size: res.blob.size,
                url,
                createdAt: Date.now(),
              },
              ...prev,
            ].slice(0, 8)
          );
          setLastComparison({
            originalBytes: res.originalBytes,
            outputBytes: res.compressedBytes,
            fileName: outName,
            url,
            warning: res.warning,
            methodLabel:
              res.methodUsed === "raster-compressed"
                ? "Compressed Pages"
                : res.methodUsed === "lossless-optimized"
                ? "Lossless Cleanup"
                : "Already Optimal",
          });
          setResultNote(res.note);
          onNotify(res.note, "success");
          if (autoDownload) {
            triggerDownload(url, outName);
          }
          return;
        }

        const result = await executePdfSuiteTool(activePdfTool, files, opts, (lbl) =>
          setProgressLabel(lbl)
        );
        setResultNote(result.note);
        setDiffLines(result.diffLines ?? null);
        setTablePreview(result.tablePreview ?? null);
        setExtractedText(result.extractedText ?? null);
        onNotify(result.note, "success");
        await deliverOutputs(result.files, totalInputBytes);
      } catch (err) {
        if (err instanceof Error && err.message === "CANCELLED") {
          setResultNote("Compression cancelled.");
          return;
        }
        const message = err instanceof Error ? err.message : "Operation failed. Please check the file and try again.";
        setErrorBanner(message);
        onNotify(message, "error");
        throw err;
      } finally {
        setIsBusy(false);
        setProgressLabel("");
      }
    });
  };

  // Determine which contextual option panels to render
  const showPageRange = [
    "split-pdf",
    "rotate-pdf",
    "crop-pdf",
    "delete-pdf-pages",
    "extract-pdf-pages",
    "duplicate-pdf-pages",
  ].includes(activePdfTool);

  const showCompression = ["compress-pdf", "pdf-to-jpg", "pdf-to-png", "pdf-to-pptx", "flatten-pdf", "redact-pdf"].includes(activePdfTool);
  const showOcrLang = ["ocr-pdf", "searchable-pdf"].includes(activePdfTool);

  return (
    <div className="space-y-6">
      {/* Studio Heading */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[var(--ink)]">
            {copy.suiteHeading}
          </h2>
          <p className="mt-1 text-xs sm:text-[13px] text-[var(--ink-secondary)]">
            {copy.suiteLead}
          </p>
        </div>
        <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
          45 {copy.toolCountSuffix} · {copy.localPrivacy}
        </span>
      </div>

      {/* Zero-scroll 5 sub-group tabs */}
      <div
        role="tablist"
        aria-label="PDF Suite categories"
        className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/80 p-1.5 sm:flex sm:flex-wrap"
      >
        {PDF_SUITE_GROUPS.map((group) => {
          const isActive = group.id === activeGroup;
          const count = getPdfSuiteToolsByGroup(group.id).length;
          return (
            <button
              key={group.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                const firstTool = getPdfSuiteToolsByGroup(group.id)[0];
                if (firstTool) handleSwitchTool(firstTool.id);
              }}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                isActive
                  ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-[0_1px_3px_rgba(0,0,0,0.06)]"
                  : "border border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              <span className="truncate">{group.shortLabels[locale]}</span>
              <span className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Wrapped tools grid inside selected sub-group (zero horizontal scroll) */}
      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
        {groupTools.map((item) => {
          const isActive = item.id === activePdfTool;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSwitchTool(item.id)}
              className={`inline-flex h-9 items-center justify-center rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                isActive
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              }`}
            >
              <span className="truncate">{item.labels[locale]}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tool Workspace Card */}
      <div className="surface-luxury rounded-2xl p-5 sm:p-6 space-y-5">
        {/* Standardized 3-Step Flow Indicator */}
        <ol
          aria-label="Tool steps"
          className="grid grid-cols-3 gap-2 border-b border-[var(--border-hairline)] pb-4 text-xs"
        >
          {[
            { num: "1", label: "Upload file", done: files.length > 0 },
            { num: "2", label: "Edit / Preset", done: files.length > 0 },
            { num: "3", label: "Preview & Export", done: Boolean(lastComparison || resultNote) },
          ].map((step) => (
            <li
              key={step.num}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-2 ${
                step.done
                  ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                  : "bg-[var(--surface-subtle)]/70 text-[var(--ink-secondary)]"
              }`}
            >
              <span className="font-mono text-[11px] font-semibold tabular-nums">{step.num}.</span>
              <span className="truncate font-medium">{step.label}</span>
            </li>
          ))}
        </ol>

        {errorBanner && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-semibold">Action could not complete</p>
              <p className="leading-relaxed break-words">{errorBanner}</p>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="shrink-0 text-[11px] font-medium underline underline-offset-2"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg font-semibold tracking-tight text-[var(--ink)]">
                {tool.labels[locale]}
              </h3>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                {tool.accept.split(",").filter((a) => a.startsWith(".")).join(" · ").toUpperCase() || "PDF"}
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-[13px] text-[var(--ink-secondary)] leading-relaxed">
              {tool.summaries[locale]}
            </p>
            {tool.fidelityNote && (
              <p className="mt-1.5 text-[11px] text-[var(--ink-muted)] leading-relaxed">
                {tool.fidelityNote[locale]}
              </p>
            )}
          </div>

          {onTogglePinPdfTool && (
            <button
              type="button"
              onClick={() => onTogglePinPdfTool(activePdfTool)}
              aria-pressed={isPinned}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] whitespace-nowrap hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            >
              <Pin className={`h-3 w-3 ${isPinned ? "fill-current text-[var(--ink)]" : ""}`} aria-hidden="true" />
              <span>{isPinned ? copy.unpinLabel : copy.pinLabel}</span>
            </button>
          )}
        </div>

        {/* Upload Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            acceptFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`flex flex-col items-center justify-center rounded-xl border border-dashed px-5 py-8 text-center cursor-pointer transition-colors ${
            isDragging
              ? "border-[var(--ink)] bg-[var(--surface-subtle)]"
              : "border-[var(--border-strong)] bg-[var(--surface-subtle)]/40 hover:bg-[var(--surface-subtle)]/80"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={tool.accept}
            multiple={Boolean(tool.multiple || tool.requiresTwoFiles)}
            onChange={(e) => {
              if (e.target.files) acceptFiles(e.target.files);
              e.target.value = "";
            }}
            className="sr-only"
          />
          <Upload className="h-5 w-5 text-[var(--ink-secondary)]" aria-hidden="true" />
          <p className="mt-2.5 text-sm font-medium text-[var(--ink)]">{copy.uploadTitle}</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            {tool.requiresTwoFiles
              ? copy.uploadTwoHint
              : tool.multiple
              ? copy.uploadMultiHint
              : copy.uploadSingleHint}
          </p>
        </div>

        {/* Selected File List */}
        {files.length > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
              <span className="font-mono tabular-nums">
                {files.length} file{files.length === 1 ? "" : "s"}
                {pageCount !== null ? ` · ${copy.pagesLabel(pageCount)}` : ""}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  <FilePlus2 className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.addFilesBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFiles([]);
                    setPageCount(null);
                    setFormFields(null);
                    setResultNote(null);
                    setDiffLines(null);
                    setTablePreview(null);
                    setExtractedText(null);
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.clearBtn}</span>
                </button>
              </div>
            </div>

            <ul className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)]">
              {files.map((f, idx) => (
                <li key={`${f.name}-${idx}`} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                  <div className="min-w-0 flex items-center gap-2.5">
                    <FileText className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--ink)] truncate">
                        {tool.requiresTwoFiles && (
                          <span className="mr-1.5 font-mono text-[10px] text-[var(--ink-muted)]">
                            {idx === 0 ? copy.fileALabel : copy.fileBLabel}
                          </span>
                        )}
                        {f.name}
                      </p>
                      <p className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                        {formatBytes(f.size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {files.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => moveFile(idx, -1)}
                          disabled={idx === 0}
                          aria-label={copy.moveUp}
                          className="h-7 px-2 rounded border border-[var(--border-hairline)] text-[11px] text-[var(--ink-secondary)] disabled:opacity-35"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => moveFile(idx, 1)}
                          disabled={idx === files.length - 1}
                          aria-label={copy.moveDown}
                          className="h-7 px-2 rounded border border-[var(--border-hairline)] text-[11px] text-[var(--ink-secondary)] disabled:opacity-35"
                        >
                          ↓
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      aria-label={copy.remove}
                      className="h-7 px-2 rounded border border-[var(--border-hairline)] text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    >
                      ×
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Tool-Specific Controls (Required inputs always shown; extra tuning shown in Pro mode) */}
        <div className="space-y-4 border-t border-[var(--border-hairline)] pt-4">
          {uxMode === "simple" &&
            !["protect-pdf", "unlock-pdf", "redact-pdf", "sign-pdf", "fill-forms-pdf", "annotate-pdf", "highlight-pdf", "metadata-pdf"].includes(activePdfTool) && (
              <p className="text-xs text-[var(--ink-muted)]">{copy.simpleHint}</p>
            )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Page Range */}
            {showPageRange && (uxMode === "pro" || activePdfTool === "split-pdf" || activePdfTool === "delete-pdf-pages" || activePdfTool === "extract-pdf-pages") && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">
                  Page range {pageCount ? `(1–${pageCount})` : ""}
                </span>
                <input
                  type="text"
                  value={opts.pageRange}
                  onChange={(e) => patchOpts("pageRange", e.target.value)}
                  placeholder="e.g. 1-3, 5"
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                />
              </label>
            )}

            {/* Extract burst option */}
            {activePdfTool === "extract-pdf-pages" && (
              <label className="flex items-center gap-2 self-end h-9 text-xs text-[var(--ink-secondary)]">
                <input
                  type="checkbox"
                  checked={opts.extractBurst}
                  onChange={(e) => patchOpts("extractBurst", e.target.checked)}
                />
                <span>Export each extracted page as separate PDF</span>
              </label>
            )}

            {/* Rotation */}
            {activePdfTool === "rotate-pdf" && (
              <div className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">Rotation angle</span>
                <div className="flex gap-1.5">
                  {([90, 180, 270] as const).map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => patchOpts("rotationDeg", deg)}
                      className={`h-9 flex-1 rounded-lg border text-xs font-medium ${
                        opts.rotationDeg === deg
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                          : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Crop Margins */}
            {activePdfTool === "crop-pdf" && (
              <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    ["cropMarginTopPt", "Top (pt)"],
                    ["cropMarginRightPt", "Right (pt)"],
                    ["cropMarginBottomPt", "Bottom (pt)"],
                    ["cropMarginLeftPt", "Left (pt)"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="space-y-1 text-xs">
                    <span className="font-medium text-[var(--ink-secondary)]">{label}</span>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={opts[key]}
                      onChange={(e) => patchOpts(key, Number(e.target.value) || 0)}
                      className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] tabular-nums"
                    />
                  </label>
                ))}
              </div>
            )}

            {/* Reorder custom sequence */}
            {activePdfTool === "reorder-pdf-pages" && (
              <label className="sm:col-span-2 space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">
                  New page order (leave empty to reverse all pages)
                </span>
                <input
                  type="text"
                  value={opts.pageOrderText}
                  onChange={(e) => patchOpts("pageOrderText", e.target.value)}
                  placeholder="e.g. 3, 1, 2, 4"
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                />
              </label>
            )}

            {/* Duplicate count */}
            {activePdfTool === "duplicate-pdf-pages" && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">Copies per selected page</span>
                <select
                  value={opts.duplicateCount}
                  onChange={(e) => patchOpts("duplicateCount", Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                >
                  {[2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}× copies
                    </option>
                  ))}
                </select>
              </label>
            )}

            {/* Page Numbers */}
            {activePdfTool === "page-numbers-pdf" && (
              <>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Position</span>
                  <select
                    value={opts.pageNumberPosition}
                    onChange={(e) =>
                      patchOpts("pageNumberPosition", e.target.value as PdfSuiteOptions["pageNumberPosition"])
                    }
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                  >
                    <option value="bottom-center">Bottom center</option>
                    <option value="bottom-right">Bottom right</option>
                    <option value="top-right">Top right</option>
                  </select>
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Start at number</span>
                  <input
                    type="number"
                    min={1}
                    value={opts.pageNumberStart}
                    onChange={(e) => patchOpts("pageNumberStart", Number(e.target.value) || 1)}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)] tabular-nums"
                  />
                </label>
              </>
            )}

            {/* Page Size */}
            {activePdfTool === "page-size-pdf" && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">Target page size</span>
                <select
                  value={opts.targetPageSize}
                  onChange={(e) =>
                    patchOpts("targetPageSize", e.target.value as PdfSuiteOptions["targetPageSize"])
                  }
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                >
                  <option value="a4">A4 (210 × 297 mm)</option>
                  <option value="letter">US Letter (8.5 × 11 in)</option>
                  <option value="legal">US Legal (8.5 × 14 in)</option>
                  <option value="a5">A5 (148 × 210 mm)</option>
                  <option value="tabloid">Tabloid (11 × 17 in)</option>
                </select>
              </label>
            )}

            {/* Compression Presets & Collapsible More Options */}
            {activePdfTool === "compress-pdf" && (
              <div className="sm:col-span-2 space-y-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      { id: "extreme", title: "Small File", sub: "Best for WhatsApp & Email" },
                      { id: "balanced", title: "Balanced", sub: "Recommended quality & size" },
                      { id: "lossless", title: "Lossless", sub: "Keep selectable vector text" },
                    ] as const
                  ).map((p) => {
                    const active = compressPreset === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setCompressPreset(p.id);
                          patchOpts("compressionMode", p.id === "lossless" ? "lossless" : "balanced");
                          patchOpts("imageQuality", p.id === "extreme" ? 0.45 : p.id === "lossless" ? 0.9 : 0.68);
                          patchOpts("dpiScale", p.id === "extreme" ? 1.0 : 1.35);
                        }}
                        className={`flex flex-col items-start gap-0.5 rounded-xl border p-3 text-start transition-colors ${
                          active
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                            : "border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 text-[var(--ink)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        <span className="text-xs font-semibold">{p.title}</span>
                        <span className={`text-[11px] ${active ? "text-[var(--canvas)]/75" : "text-[var(--ink-muted)]"}`}>
                          {p.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setShowMoreOpts((v) => !v)}
                  aria-expanded={showMoreOpts}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showMoreOpts ? "rotate-180" : ""}`} aria-hidden="true" />
                  <span>More options</span>
                </button>
              </div>
            )}

            {showCompression && (activePdfTool !== "compress-pdf" || showMoreOpts) && (
              <>
                {activePdfTool === "flatten-pdf" && (
                  <label className="flex items-center gap-2 self-end h-9 text-xs text-[var(--ink-secondary)]">
                    <input
                      type="checkbox"
                      checked={opts.flattenRasterize}
                      onChange={(e) => patchOpts("flattenRasterize", e.target.checked)}
                    />
                    <span>Rasterize pages (permanent visual lock)</span>
                  </label>
                )}
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">
                    Render scale · <span className="font-mono tabular-nums">{opts.dpiScale.toFixed(1)}×</span>
                  </span>
                  <input
                    type="range"
                    min={0.8}
                    max={2.2}
                    step={0.1}
                    value={opts.dpiScale}
                    onChange={(e) => patchOpts("dpiScale", Number(e.target.value))}
                    className="range-luxury"
                  />
                </label>
                {(activePdfTool === "compress-pdf" || activePdfTool === "pdf-to-jpg") && (
                  <label className="space-y-1.5 text-xs">
                    <span className="font-medium text-[var(--ink)]">
                      Image quality · <span className="font-mono tabular-nums">{Math.round(opts.imageQuality * 100)}%</span>
                    </span>
                    <input
                      type="range"
                      min={0.3}
                      max={0.95}
                      step={0.05}
                      value={opts.imageQuality}
                      onChange={(e) => patchOpts("imageQuality", Number(e.target.value))}
                      className="range-luxury"
                    />
                  </label>
                )}
              </>
            )}

            {/* Protect / Unlock Password */}
            {(activePdfTool === "protect-pdf" || activePdfTool === "unlock-pdf") && (
              <label className="sm:col-span-2 space-y-1.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)]">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {activePdfTool === "protect-pdf"
                      ? "Password for AES-256-GCM vault (min 4 characters)"
                      : "Vault password (leave blank if stripping owner-only PDF flags)"}
                  </span>
                </span>
                <input
                  type="password"
                  value={opts.password}
                  onChange={(e) => patchOpts("password", e.target.value)}
                  placeholder="Enter password"
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                />
              </label>
            )}

            {/* Redact terms */}
            {activePdfTool === "redact-pdf" && (
              <label className="sm:col-span-2 space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">
                  Sensitive words, emails, or numbers to redact (comma or newline separated)
                </span>
                <textarea
                  rows={2}
                  value={opts.redactTerms}
                  onChange={(e) => patchOpts("redactTerms", e.target.value)}
                  placeholder="e.g. john@example.com, 123-456-7890, Confidential"
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] p-3 text-xs text-[var(--ink)]"
                />
              </label>
            )}

            {/* Metadata editor */}
            {activePdfTool === "metadata-pdf" && (
              <div className="sm:col-span-2 space-y-3">
                <label className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                  <input
                    type="checkbox"
                    checked={opts.metaWipe}
                    onChange={(e) => patchOpts("metaWipe", e.target.checked)}
                  />
                  <span>Wipe all metadata fields for maximum privacy</span>
                </label>
                {!opts.metaWipe && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        ["metaTitle", "Title"],
                        ["metaAuthor", "Author"],
                        ["metaSubject", "Subject"],
                        ["metaKeywords", "Keywords (comma separated)"],
                        ["metaCreator", "Creator"],
                        ["metaProducer", "Producer"],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="space-y-1 text-xs">
                        <span className="font-medium text-[var(--ink-secondary)]">{label}</span>
                        <input
                          type="text"
                          value={opts[key]}
                          onChange={(e) => patchOpts(key, e.target.value)}
                          className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Watermark */}
            {activePdfTool === "watermark-pdf" && (
              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Watermark type</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => patchOpts("watermarkKind", "text")}
                      className={`h-9 flex-1 rounded-lg border text-xs font-medium ${
                        opts.watermarkKind === "text"
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                          : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      Text
                    </button>
                    <button
                      type="button"
                      onClick={() => patchOpts("watermarkKind", "logo")}
                      className={`h-9 flex-1 rounded-lg border text-xs font-medium ${
                        opts.watermarkKind === "logo"
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                          : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      NagaFile Mark
                    </button>
                  </div>
                </div>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Position</span>
                  <select
                    value={opts.watermarkPosition}
                    onChange={(e) =>
                      patchOpts("watermarkPosition", e.target.value as PdfSuiteOptions["watermarkPosition"])
                    }
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                  >
                    <option value="center">Center</option>
                    <option value="tiled">Tiled</option>
                    <option value="bottom-right">Bottom right</option>
                    <option value="bottom-left">Bottom left</option>
                    <option value="top-right">Top right</option>
                    <option value="top-left">Top left</option>
                  </select>
                </label>
                {opts.watermarkKind === "text" && (
                  <label className="sm:col-span-2 space-y-1.5 text-xs">
                    <span className="font-medium text-[var(--ink)]">Watermark text</span>
                    <input
                      type="text"
                      value={opts.watermarkText}
                      onChange={(e) => patchOpts("watermarkText", e.target.value)}
                      className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                    />
                  </label>
                )}
                {uxMode === "pro" && (
                  <>
                    <label className="space-y-1 text-xs">
                      <span className="font-medium text-[var(--ink)]">
                        Opacity · {Math.round(opts.watermarkOpacity * 100)}%
                      </span>
                      <input
                        type="range"
                        min={0.08}
                        max={0.9}
                        step={0.02}
                        value={opts.watermarkOpacity}
                        onChange={(e) => patchOpts("watermarkOpacity", Number(e.target.value))}
                        className="w-full accent-[var(--ink)]"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="font-medium text-[var(--ink)]">Size · {opts.watermarkSize}%</span>
                      <input
                        type="range"
                        min={10}
                        max={50}
                        value={opts.watermarkSize}
                        onChange={(e) => patchOpts("watermarkSize", Number(e.target.value))}
                        className="w-full accent-[var(--ink)]"
                      />
                    </label>
                  </>
                )}
              </div>
            )}

            {/* Header & Footer */}
            {activePdfTool === "header-footer-pdf" && (
              <>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Header text (optional)</span>
                  <input
                    type="text"
                    value={opts.headerText}
                    onChange={(e) => patchOpts("headerText", e.target.value)}
                    placeholder="e.g. Company Confidential"
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">
                    Footer text (supports {"{page}"} and {"{total}"})
                  </span>
                  <input
                    type="text"
                    value={opts.footerText}
                    onChange={(e) => patchOpts("footerText", e.target.value)}
                    placeholder="Page {page} of {total}"
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                  />
                </label>
              </>
            )}

            {/* OCR language */}
            {showOcrLang && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">OCR language</span>
                <select
                  value={opts.ocrLang}
                  onChange={(e) => patchOpts("ocrLang", e.target.value as "eng" | "swa" | "fra")}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                >
                  <option value="eng">English (eng)</option>
                  <option value="swa">Kiswahili (swa)</option>
                  <option value="fra">Français (fra)</option>
                </select>
              </label>
            )}

            {/* Sign PDF */}
            {activePdfTool === "sign-pdf" && (
              <div className="sm:col-span-2 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSigMode("draw")}
                    className={`h-8 rounded-lg border px-3 text-xs font-medium ${
                      sigMode === "draw"
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                        : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {copy.signatureDraw}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSigMode("type")}
                    className={`h-8 rounded-lg border px-3 text-xs font-medium ${
                      sigMode === "type"
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                        : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {copy.signatureType}
                  </button>
                  <button
                    type="button"
                    onClick={clearSignature}
                    className="ml-auto inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs text-[var(--ink-secondary)]"
                  >
                    <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.signatureClear}</span>
                  </button>
                </div>

                {sigMode === "draw" ? (
                  <canvas
                    ref={sigCanvasRef}
                    width={520}
                    height={140}
                    onPointerDown={startDraw}
                    onPointerMove={moveDraw}
                    onPointerUp={endDraw}
                    onPointerLeave={endDraw}
                    className="w-full h-32 rounded-xl border border-[var(--border-strong)] bg-white touch-none cursor-crosshair"
                  />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={typedSig}
                      onChange={(e) => setTypedSig(e.target.value)}
                      placeholder={copy.signaturePlaceholder}
                      className="h-9 flex-1 min-w-[200px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                    />
                    <button
                      type="button"
                      onClick={applyTypedSignature}
                      className="h-9 rounded-lg border border-[var(--ink)] bg-[var(--ink)] px-3 text-xs font-medium text-[var(--canvas)] whitespace-nowrap"
                    >
                      {copy.signatureApplyTyped}
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[var(--ink)]">Apply to pages</span>
                    <select
                      value={opts.signaturePages}
                      onChange={(e) =>
                        patchOpts("signaturePages", e.target.value as PdfSuiteOptions["signaturePages"])
                      }
                      className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                    >
                      <option value="last">Last page</option>
                      <option value="first">First page</option>
                      <option value="all">All pages</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[var(--ink)]">Position</span>
                    <select
                      value={opts.signaturePosition}
                      onChange={(e) =>
                        patchOpts("signaturePosition", e.target.value as PdfSuiteOptions["signaturePosition"])
                      }
                      className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                    >
                      <option value="bottom-right">Bottom right</option>
                      <option value="bottom-center">Bottom center</option>
                      <option value="bottom-left">Bottom left</option>
                    </select>
                  </label>
                </div>
              </div>
            )}

            {/* Fill PDF Forms */}
            {activePdfTool === "fill-forms-pdf" && formFields !== null && (
              <div className="sm:col-span-2 space-y-2.5">
                {formFields.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">{copy.noFormsFound}</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {formFields.map((field) => (
                      <label key={field.name} className="space-y-1 text-xs">
                        <span className="font-medium text-[var(--ink)]">{field.name}</span>
                        {field.kind === "checkbox" ? (
                          <div className="flex items-center gap-2 h-9">
                            <input
                              type="checkbox"
                              checked={Boolean(opts.formValues[field.name])}
                              onChange={(e) =>
                                patchOpts("formValues", { ...opts.formValues, [field.name]: e.target.checked })
                              }
                            />
                            <span className="text-[var(--ink-secondary)]">Checked</span>
                          </div>
                        ) : field.options && field.options.length > 0 ? (
                          <select
                            value={String(opts.formValues[field.name] ?? "")}
                            onChange={(e) =>
                              patchOpts("formValues", { ...opts.formValues, [field.name]: e.target.value })
                            }
                            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                          >
                            <option value="">Select…</option>
                            {field.options.map((o) => (
                              <option key={o} value={o}>
                                {o}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={String(opts.formValues[field.name] ?? "")}
                            onChange={(e) =>
                              patchOpts("formValues", { ...opts.formValues, [field.name]: e.target.value })
                            }
                            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                          />
                        )}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Annotate PDF */}
            {activePdfTool === "annotate-pdf" && (
              <>
                <label className="sm:col-span-2 space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Note / comment text</span>
                  <textarea
                    rows={2}
                    value={opts.annotationText}
                    onChange={(e) => patchOpts("annotationText", e.target.value)}
                    placeholder="Write review note to stamp onto the page…"
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] p-3 text-xs text-[var(--ink)]"
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Target page</span>
                  <input
                    type="number"
                    min={1}
                    max={pageCount || 999}
                    value={opts.annotationPage}
                    onChange={(e) => patchOpts("annotationPage", Number(e.target.value) || 1)}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)] tabular-nums"
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Note color</span>
                  <input
                    type="color"
                    value={opts.annotationColor}
                    onChange={(e) => patchOpts("annotationColor", e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-1"
                  />
                </label>
              </>
            )}

            {/* Highlight PDF */}
            {activePdfTool === "highlight-pdf" && (
              <>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Word or phrase to highlight</span>
                  <input
                    type="text"
                    value={opts.highlightTerm}
                    onChange={(e) => patchOpts("highlightTerm", e.target.value)}
                    placeholder="e.g. Approved"
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Highlight color</span>
                  <input
                    type="color"
                    value={opts.highlightColor}
                    onChange={(e) => patchOpts("highlightColor", e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-1"
                  />
                </label>
              </>
            )}
          </div>
        </div>

        {/* Before vs After Size Comparison Result Card */}
        {lastComparison && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/[0.06] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Ready · {lastComparison.methodLabel}</span>
              </div>
              <button
                type="button"
                onClick={() => triggerDownload(lastComparison.url, lastComparison.fileName)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3 text-xs font-semibold text-[var(--canvas)] hover:opacity-90 whitespace-nowrap"
              >
                <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.downloadAgain}</span>
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 border-t border-emerald-500/20 pt-3 text-center text-xs">
              <div>
                <p className="text-[var(--ink-muted)]">Before</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-[var(--ink)]">
                  {formatBytes(lastComparison.originalBytes)}
                </p>
              </div>
              <div>
                <p className="text-[var(--ink-muted)]">After</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-[var(--ink)]">
                  {formatBytes(lastComparison.outputBytes)}
                </p>
              </div>
              <div>
                <p className="text-[var(--ink-muted)]">Change</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {lastComparison.outputBytes < lastComparison.originalBytes
                    ? `-${Math.round(
                        ((lastComparison.originalBytes - lastComparison.outputBytes) /
                          lastComparison.originalBytes) *
                          100
                      )}%`
                    : "0%"}
                </p>
              </div>
            </div>
            {lastComparison.warning && (
              <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-200">
                {lastComparison.warning}
              </p>
            )}
          </div>
        )}

        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
          <div className="text-xs text-[var(--ink-secondary)] min-w-0">
            {isBusy ? (
              <span className="font-mono text-[11px]">{progressLabel || copy.processing}</span>
            ) : resultNote ? (
              <span>{resultNote}</span>
            ) : null}
          </div>

          <button
            type="button"
            disabled={files.length === 0 || isBusy || (tool.requiresTwoFiles && files.length < 2)}
            onClick={handleExecute}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-5 text-sm font-medium text-[var(--canvas)] whitespace-nowrap transition-opacity disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
          >
            {isBusy ? (
              <RotateCcw className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isBusy ? copy.processing : copy.runBtn}</span>
          </button>
        </div>

        {/* Live Compare Diff Preview */}
        {diffLines && diffLines.length > 0 && (
          <div className="rounded-xl border border-[var(--border-hairline)] overflow-hidden">
            <div className="bg-[var(--surface-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--ink)]">
              {copy.diffTitle}
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-hairline)] font-mono text-[11px]">
              {diffLines.slice(0, 120).map((line, i) => (
                <div
                  key={i}
                  className={`px-3.5 py-1.5 whitespace-pre-wrap break-words ${
                    line.kind === "added"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : line.kind === "removed"
                      ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  {line.kind === "added" ? "+ " : line.kind === "removed" ? "- " : "  "}
                  {line.text}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Table Preview */}
        {tablePreview && tablePreview.length > 0 && (
          <div className="rounded-xl border border-[var(--border-hairline)] overflow-hidden">
            <div className="bg-[var(--surface-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--ink)]">
              {copy.tablePreviewTitle}
            </div>
            <div className="max-h-64 overflow-y-auto divide-y divide-[var(--border-hairline)] text-xs">
              {tablePreview.map((row, ri) => (
                <div key={ri} className="grid gap-2 px-3.5 py-2" style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(row.length, 1), 6)}, minmax(0, 1fr))` }}>
                  {row.slice(0, 6).map((cell, ci) => (
                    <span key={ci} className="truncate text-[var(--ink-secondary)]">
                      {cell}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Extracted Text / OCR / Markdown Preview */}
        {extractedText && (
          <div className="rounded-xl border border-[var(--border-hairline)] overflow-hidden">
            <div className="flex items-center justify-between bg-[var(--surface-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--ink)]">
              <span>{copy.textPreviewTitle}</span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(extractedText);
                    setCopiedText(true);
                    window.setTimeout(() => setCopiedText(false), 1600);
                  } catch {}
                }}
                className="text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                {copiedText ? copy.copied : copy.copyText}
              </button>
            </div>
            <pre className="max-h-64 overflow-y-auto p-3.5 text-xs whitespace-pre-wrap font-mono text-[var(--ink-secondary)]">
              {extractedText}
            </pre>
          </div>
        )}
      </div>

      {/* Mini Recent Exports Log */}
      {exportsLog.length > 0 && (
        <div className="surface-luxury rounded-2xl p-4 sm:p-5 space-y-2.5">
          <h4 className="text-xs font-medium text-[var(--ink-muted)]">{copy.recentExports}</h4>
          <ul className="divide-y divide-[var(--border-hairline)]">
            {exportsLog.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-[var(--ink)] truncate">{entry.fileName}</p>
                  <p className="text-[11px] text-[var(--ink-muted)] font-mono tabular-nums">
                    {entry.toolLabel} · {formatBytes(entry.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => triggerDownload(entry.url, entry.fileName)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--ink)] whitespace-nowrap hover:border-[var(--border-strong)]"
                >
                  <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.downloadAgain}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
