"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine,
  FilePlus2,
  Pin,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import type { MultiDownloadMode, UxMode } from "@/lib/types";
import type { ScanGatePhase } from "./ScanGateOverlay";
import {
  IMAGE_SUITE_GROUPS,
  IMAGE_SUITE_MAP,
  getImageSuiteToolsByGroup,
  type ImageSuiteGroupId,
  type ImageSuiteToolId,
} from "@/lib/imageSuiteCatalog";
import {
  DEFAULT_IMAGE_SUITE_OPTIONS,
  executeImageSuiteTool,
  inspectImageMetadata,
  type CropRatioPreset,
  type DuplicateGroup,
  type FilterPreset,
  type ImageMetadataReport,
  type ImageOutputFmt,
  type ImageSuiteOptions,
  type ImageSuiteOutputFile,
} from "@/lib/imageSuiteEngine";
import { bundleFilesAsZip } from "@/lib/zipHelper";
import { formatBytes, sanitizeFileName, stripExtension, triggerDownload } from "@/lib/utils";

interface ImageSuiteStudioProps {
  locale: Locale;
  uxMode: UxMode;
  autoDownload: boolean;
  multiDownloadMode: MultiDownloadMode;
  activeImageTool: ImageSuiteToolId;
  onSelectImageTool: (id: ImageSuiteToolId) => void;
  onRunScan: (phase: ScanGatePhase, label?: string, onComplete?: () => void) => void;
  onNotify: (message: string, kind?: "info" | "success" | "error") => void;
  pinnedImageTools?: ImageSuiteToolId[];
  onTogglePinImageTool?: (id: ImageSuiteToolId) => void;
}

interface ExportLogEntry {
  id: string;
  toolLabel: string;
  fileName: string;
  size: number;
  url: string;
}

const STUDIO_COPY: Record<
  Locale,
  {
    suiteHeading: string;
    suiteLead: string;
    toolsSuffix: string;
    localPrivacy: string;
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
    simpleHint: string;
    recentExports: string;
    downloadAgain: string;
    copy: string;
    copied: string;
    base64InputLabel: string;
    base64Placeholder: string;
    base64OutputLabel: string;
    metadataTitle: string;
    duplicatesTitle: string;
    noDuplicates: string;
    compareTitle: string;
    compareHeatmap: string;
    fileALabel: string;
    fileBLabel: string;
  }
> = {
  en: {
    suiteHeading: "Complete Image Studio",
    suiteLead: "All 40 image tools organized cleanly. Zero server uploads — runs right in your browser.",
    toolsSuffix: "tools",
    localPrivacy: "Processed strictly in browser",
    uploadTitle: "Drop images here or click to browse",
    uploadTwoHint: "Upload 2 images (Original A and Revised B) to compare side by side.",
    uploadMultiHint: "Upload one or multiple images and reorder them below.",
    uploadSingleHint: "Single image mode — select a file to get started.",
    addFilesBtn: "Add images",
    clearBtn: "Clear",
    runBtn: "Run & Download",
    processing: "Working…",
    pinLabel: "Pin tool",
    unpinLabel: "Pinned",
    simpleHint: "Simple Mode ready — click Run & Download with smart defaults, or switch to Pro Controls for fine adjustments.",
    recentExports: "Recent Image Studio exports",
    downloadAgain: "Download",
    copy: "Copy",
    copied: "Copied",
    base64InputLabel: "Paste Base64 string or data URI",
    base64Placeholder: "data:image/png;base64,iVBORw0KGgo...",
    base64OutputLabel: "Encoded Base64 output",
    metadataTitle: "File & EXIF Metadata",
    duplicatesTitle: "Similar / duplicate clusters",
    noDuplicates: "No visually similar duplicates detected.",
    compareTitle: "Interactive before / after comparison",
    compareHeatmap: "Pixel difference heatmap",
    fileALabel: "Image A",
    fileBLabel: "Image B",
  },
  sw: {
    suiteHeading: "Studio Kamili ya Picha",
    suiteLead: "Zana zote 40 za picha zimepangwa kwa usafi. Kila kitu kinafanyika ndani ya kivinjari chako.",
    toolsSuffix: "zana",
    localPrivacy: "Inachakatwa ndani ya kivinjari pekee",
    uploadTitle: "Buruta picha hapa au bonyeza kuchagua",
    uploadTwoHint: "Pakia picha 2 (A na B) ili kuzilinganisha.",
    uploadMultiHint: "Pakia picha moja au nyingi na uzipange upya hapa chini.",
    uploadSingleHint: "Chagua picha moja ili kuanza.",
    addFilesBtn: "Ongeza picha",
    clearBtn: "Futa",
    runBtn: "Tekeleza & Pakua",
    processing: "Inachakata…",
    pinLabel: "Bandika",
    unpinLabel: "Imebandikwa",
    simpleHint: "Hali Rahisi iko tayari — bonyeza Tekeleza & Pakua, au badili kwenda Pro kwa mipangilio ya kina.",
    recentExports: "Picha zilizotengenezwa hivi karibuni",
    downloadAgain: "Pakua",
    copy: "Nakili",
    copied: "Imenakiliwa",
    base64InputLabel: "Bandika msimbo wa Base64",
    base64Placeholder: "data:image/png;base64,iVBORw0KGgo...",
    base64OutputLabel: "Msimbo wa Base64",
    metadataTitle: "Taarifa za Faili & EXIF",
    duplicatesTitle: "Picha zinazofanana / pacha",
    noDuplicates: "Hakuna picha pacha zilizopatikana.",
    compareTitle: "Linganisha kabla / baada",
    compareHeatmap: "Ramani ya tofauti za piksel",
    fileALabel: "Picha A",
    fileBLabel: "Picha B",
  },
  fr: {
    suiteHeading: "Studio photo complet",
    suiteLead: "Les 40 outils d'image classés clairement. Traitement 100 % local dans votre navigateur.",
    toolsSuffix: "outils",
    localPrivacy: "Traitement local privé",
    uploadTitle: "Déposez vos images ici ou cliquez pour parcourir",
    uploadTwoHint: "Importez 2 images (A et B) pour les comparer.",
    uploadMultiHint: "Importez une ou plusieurs images et réorganisez-les.",
    uploadSingleHint: "Sélectionnez une image pour commencer.",
    addFilesBtn: "Ajouter",
    clearBtn: "Effacer",
    runBtn: "Exécuter & Télécharger",
    processing: "Traitement…",
    pinLabel: "Épingler",
    unpinLabel: "Épinglé",
    simpleHint: "Mode Simple prêt — cliquez sur Exécuter & Télécharger, ou passez en mode Pro pour affiner.",
    recentExports: "Exports récents",
    downloadAgain: "Télécharger",
    copy: "Copier",
    copied: "Copié",
    base64InputLabel: "Collez la chaîne Base64 ou data URI",
    base64Placeholder: "data:image/png;base64,iVBORw0KGgo...",
    base64OutputLabel: "Sortie Base64",
    metadataTitle: "Métadonnées & EXIF",
    duplicatesTitle: "Groupes de doublons similaires",
    noDuplicates: "Aucun doublon visuel détecté.",
    compareTitle: "Comparaison interactive avant / après",
    compareHeatmap: "Carte des différences",
    fileALabel: "Image A",
    fileBLabel: "Image B",
  },
};

const GROUP_PHASE: Record<ImageSuiteGroupId, ScanGatePhase> = {
  "format-converters": "convert",
  "size-geometry": "compress",
  "polish-cleanup": "enhance",
  "color-branding": "creative",
  "inspect-audit": "bg",
};

export function ImageSuiteStudio({
  locale,
  uxMode,
  autoDownload,
  multiDownloadMode,
  activeImageTool,
  onSelectImageTool,
  onRunScan,
  onNotify,
  pinnedImageTools = [],
  onTogglePinImageTool,
}: ImageSuiteStudioProps) {
  const copy = STUDIO_COPY[locale];
  const tool = IMAGE_SUITE_MAP[activeImageTool];
  const activeGroup: ImageSuiteGroupId = tool.group;

  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [opts, setOpts] = useState<ImageSuiteOptions>(DEFAULT_IMAGE_SUITE_OPTIONS);
  const [isBusy, setIsBusy] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [resultNote, setResultNote] = useState<string | null>(null);
  const [base64Text, setBase64Text] = useState<string | null>(null);
  const [copiedBase64, setCopiedBase64] = useState(false);
  const [metadata, setMetadata] = useState<ImageMetadataReport | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateGroup[] | null>(null);
  const [compareHeatmapUrl, setCompareHeatmapUrl] = useState<string | null>(null);
  const [compareDiffPct, setCompareDiffPct] = useState<number | null>(null);
  const [splitPos, setSplitPos] = useState(50);
  const [exportsLog, setExportsLog] = useState<ExportLogEntry[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const createdUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Build lightweight preview URLs for current files cleanly
  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    const timer = window.setTimeout(() => setPreviews(urls), 0);
    return () => {
      window.clearTimeout(timer);
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [files]);

  // Auto-inspect EXIF metadata when uploading to metadata viewer
  useEffect(() => {
    if (activeImageTool !== "image-metadata-viewer" || !files[0]) return;
    let cancelled = false;
    inspectImageMetadata(files[0])
      .then((m) => {
        if (!cancelled) setMetadata(m);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeImageTool, files]);

  const groupTools = useMemo(() => getImageSuiteToolsByGroup(activeGroup), [activeGroup]);
  const isPinned = pinnedImageTools.includes(activeImageTool);

  const patchOpts = useCallback(<K extends keyof ImageSuiteOptions>(key: K, value: ImageSuiteOptions[K]) => {
    setOpts((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleSwitchTool = useCallback(
    (nextId: ImageSuiteToolId) => {
      if (nextId === activeImageTool) return;
      onSelectImageTool(nextId);
      setResultNote(null);
      setBase64Text(null);
      setMetadata(null);
      setDuplicates(null);
      setCompareHeatmapUrl(null);
      setCompareDiffPct(null);
    },
    [activeImageTool, onSelectImageTool]
  );

  const acceptFiles = useCallback(
    (incoming: FileList | File[]) => {
      const list = Array.from(incoming);
      if (list.length === 0) return;
      onRunScan("upload", tool.scanTexts[locale], () => {
        setFiles((prev) => {
          if (tool.requiresTwoFiles) return [...prev, ...list].slice(-2);
          if (tool.multiple) return [...prev, ...list];
          return [list[0]];
        });
        setResultNote(null);
        setDuplicates(null);
        setCompareHeatmapUrl(null);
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
        setMetadata(null);
        setDuplicates(null);
        setCompareHeatmapUrl(null);
      }
      return next;
    });
  };

  const deliverOutputs = useCallback(
    async (outputs: ImageSuiteOutputFile[]) => {
      if (outputs.length === 0) return;
      const record = (fileName: string, blob: Blob) => {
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
            },
            ...prev,
          ].slice(0, 8)
        );
        return url;
      };

      if (outputs.length === 1) {
        const url = record(outputs[0].name, outputs[0].blob);
        if (autoDownload) {
          onRunScan("download", undefined, () => triggerDownload(url, outputs[0].name));
        }
        return;
      }

      if (multiDownloadMode === "zip") {
        const zipBlob = await bundleFilesAsZip(outputs.map((o) => ({ name: o.name, blob: o.blob })));
        const zipName = `${sanitizeFileName(stripExtension(files[0]?.name || "nagafile"))}-${activeImageTool}.zip`;
        const url = record(zipName, zipBlob);
        if (autoDownload) {
          onRunScan("download", undefined, () => triggerDownload(url, zipName));
        }
      } else {
        const list = outputs.map((o) => ({ name: o.name, url: record(o.name, o.blob) }));
        if (autoDownload) {
          onRunScan("download", undefined, () => {
            list.forEach((it, idx) => window.setTimeout(() => triggerDownload(it.url, it.name), idx * 240));
          });
        }
      }
    },
    [activeImageTool, autoDownload, files, locale, multiDownloadMode, onRunScan, tool.labels]
  );

  const handleExecute = () => {
    if (isBusy) return;
    if (!tool.noUploadRequired && files.length === 0) return;
    if (tool.requiresTwoFiles && files.length < 2) {
      onNotify(copy.uploadTwoHint, "error");
      return;
    }

    onRunScan(GROUP_PHASE[activeGroup], tool.scanTexts[locale], async () => {
      setIsBusy(true);
      setResultNote(null);
      setProgressLabel(tool.scanTexts[locale]);
      try {
        const res = await executeImageSuiteTool(activeImageTool, files, opts, (lbl) =>
          setProgressLabel(lbl)
        );
        setResultNote(res.note);
        setBase64Text(res.base64Text ?? null);
        if (res.metadata) setMetadata(res.metadata);
        if (res.duplicates) setDuplicates(res.duplicates);
        if (res.compareHeatmapUrl) setCompareHeatmapUrl(res.compareHeatmapUrl);
        if (typeof res.compareDiffPercent === "number") setCompareDiffPct(res.compareDiffPercent);
        onNotify(res.note, "success");
        await deliverOutputs(res.files);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Image operation failed.";
        setResultNote(msg);
        onNotify(msg, "error");
      } finally {
        setIsBusy(false);
        setProgressLabel("");
      }
    });
  };

  const canRun = tool.noUploadRequired
    ? opts.base64Input.trim().length > 0
    : tool.requiresTwoFiles
    ? files.length >= 2
    : files.length > 0;

  const showOutputFmt =
    [
      "image-converter",
      "avif-converter",
      "heic-converter",
      "svg-converter",
      "gif-converter",
      "base64-to-image",
      "image-compressor",
      "compress-target-kb",
      "exif-remover",
      "image-resizer",
      "image-cropper",
      "image-rotator",
      "image-flipper",
      "image-border-maker",
      "image-upscaler",
      "image-sharpening",
      "image-blur",
      "bg-changer",
      "image-pixelator",
      "photo-restoration",
      "image-filters",
      "brightness-adjust",
      "contrast-adjust",
      "saturation-adjust",
      "color-adjust",
      "grayscale-converter",
      "image-watermark",
    ].includes(activeImageTool);

  return (
    <div className="space-y-6">
      {/* Heading */}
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
          40 {copy.toolsSuffix} · {copy.localPrivacy}
        </span>
      </div>

      {/* Zero-scroll 5 sub-group tabs */}
      <div
        role="tablist"
        aria-label="Image Studio categories"
        className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/80 p-1.5 sm:flex sm:flex-wrap"
      >
        {IMAGE_SUITE_GROUPS.map((group) => {
          const isActive = group.id === activeGroup;
          const count = getImageSuiteToolsByGroup(group.id).length;
          return (
            <button
              key={group.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                const first = getImageSuiteToolsByGroup(group.id)[0];
                if (first) handleSwitchTool(first.id);
              }}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                isActive
                  ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-[0_1px_3px_rgba(0,0,0,0.06)]"
                  : "border border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              <span className="truncate">{group.shortLabels[locale]}</span>
              <span className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Wrapped tools grid inside selected sub-group */}
      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
        {groupTools.map((item) => {
          const isActive = item.id === activeImageTool;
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

      {/* Main Tool Workspace */}
      <div className="surface-luxury rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg font-semibold tracking-tight text-[var(--ink)]">
                {tool.labels[locale]}
              </h3>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                {tool.noUploadRequired
                  ? "TEXT / DATA URI"
                  : tool.accept.split(",").filter((a) => a.startsWith(".")).slice(0, 5).join(" · ").toUpperCase()}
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

          {onTogglePinImageTool && (
            <button
              type="button"
              onClick={() => onTogglePinImageTool(activeImageTool)}
              aria-pressed={isPinned}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] whitespace-nowrap hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            >
              <Pin className={`h-3 w-3 ${isPinned ? "fill-current text-[var(--ink)]" : ""}`} aria-hidden="true" />
              <span>{isPinned ? copy.unpinLabel : copy.pinLabel}</span>
            </button>
          )}
        </div>

        {/* Upload Zone OR Base64 Input */}
        {activeImageTool === "base64-to-image" ? (
          <label className="block space-y-1.5 text-xs">
            <span className="font-medium text-[var(--ink)]">{copy.base64InputLabel}</span>
            <textarea
              rows={5}
              value={opts.base64Input}
              onChange={(e) => patchOpts("base64Input", e.target.value)}
              placeholder={copy.base64Placeholder}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
            />
          </label>
        ) : (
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
        )}

        {/* Uploaded Files Strip with Thumbnails */}
        {files.length > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
              <span className="font-mono tabular-nums">
                {files.length} image{files.length === 1 ? "" : "s"}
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
                    setMetadata(null);
                    setDuplicates(null);
                    setCompareHeatmapUrl(null);
                    setResultNote(null);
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
                <li key={`${f.name}-${idx}`} className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs">
                  <div className="min-w-0 flex items-center gap-3">
                    {previews[idx] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previews[idx]}
                        alt={f.name}
                        className="h-10 w-10 rounded-md object-cover border border-[var(--border-hairline)] shrink-0"
                      />
                    )}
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
                          className="h-7 px-2 rounded border border-[var(--border-hairline)] text-[11px] disabled:opacity-35"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => moveFile(idx, 1)}
                          disabled={idx === files.length - 1}
                          className="h-7 px-2 rounded border border-[var(--border-hairline)] text-[11px] disabled:opacity-35"
                        >
                          ↓
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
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

        {/* Contextual Controls */}
        <div className="space-y-4 border-t border-[var(--border-hairline)] pt-4">
          {uxMode === "simple" && <p className="text-xs text-[var(--ink-muted)]">{copy.simpleHint}</p>}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Output format & quality */}
            {showOutputFmt && (uxMode === "pro" || ["image-converter", "avif-converter", "heic-converter", "svg-converter", "gif-converter", "base64-to-image"].includes(activeImageTool)) && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">Output format</span>
                <select
                  value={opts.outputFormat}
                  onChange={(e) => patchOpts("outputFormat", e.target.value as ImageOutputFmt)}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
                >
                  <option value="webp">WEBP (Recommended)</option>
                  <option value="jpeg">JPG / JPEG</option>
                  <option value="png">PNG (Lossless)</option>
                  <option value="avif">AVIF (Browser-dependent)</option>
                </select>
              </label>
            )}

            {showOutputFmt && uxMode === "pro" && opts.outputFormat !== "png" && activeImageTool !== "compress-target-kb" && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">
                  Quality · <span className="font-mono tabular-nums">{Math.round(opts.quality * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={opts.quality}
                  onChange={(e) => patchOpts("quality", Number(e.target.value))}
                  className="w-full accent-[var(--ink)]"
                />
              </label>
            )}

            {/* Target KB */}
            {activeImageTool === "compress-target-kb" && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">Target max size (KB)</span>
                <input
                  type="number"
                  min={15}
                  max={5000}
                  value={opts.targetKb}
                  onChange={(e) => patchOpts("targetKb", Number(e.target.value) || 100)}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)] tabular-nums"
                />
              </label>
            )}

            {/* Resize */}
            {activeImageTool === "image-resizer" && (
              <>
                <div className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Resize mode</span>
                  <div className="flex gap-1.5">
                    {(["percent", "dimensions"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => patchOpts("resizeMode", m)}
                        className={`h-9 flex-1 rounded-lg border text-xs font-medium capitalize ${
                          opts.resizeMode === m
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                            : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                {opts.resizeMode === "percent" ? (
                  <label className="space-y-1.5 text-xs">
                    <span className="font-medium text-[var(--ink)]">Scale · {opts.resizePercent}%</span>
                    <input
                      type="range"
                      min={10}
                      max={300}
                      step={5}
                      value={opts.resizePercent}
                      onChange={(e) => patchOpts("resizePercent", Number(e.target.value))}
                      className="w-full accent-[var(--ink)]"
                    />
                  </label>
                ) : (
                  <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <label className="space-y-1 text-xs">
                      <span className="font-medium text-[var(--ink)]">Width (px)</span>
                      <input
                        type="number"
                        min={16}
                        max={8000}
                        value={opts.resizeWidth}
                        onChange={(e) => patchOpts("resizeWidth", Number(e.target.value) || 800)}
                        className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs tabular-nums"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="font-medium text-[var(--ink)]">Height (px)</span>
                      <input
                        type="number"
                        min={16}
                        max={8000}
                        value={opts.resizeHeight}
                        disabled={opts.resizeLockAspect}
                        onChange={(e) => patchOpts("resizeHeight", Number(e.target.value) || 600)}
                        className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs tabular-nums disabled:opacity-50"
                      />
                    </label>
                    <label className="flex items-center gap-2 self-end h-9 text-xs text-[var(--ink-secondary)]">
                      <input
                        type="checkbox"
                        checked={opts.resizeLockAspect}
                        onChange={(e) => patchOpts("resizeLockAspect", e.target.checked)}
                      />
                      <span>Lock aspect ratio</span>
                    </label>
                  </div>
                )}
              </>
            )}

            {/* Cropper */}
            {activeImageTool === "image-cropper" && (
              <>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Aspect ratio</span>
                  <select
                    value={opts.cropRatio}
                    onChange={(e) => patchOpts("cropRatio", e.target.value as CropRatioPreset)}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs"
                  >
                    <option value="1:1">1:1 Square</option>
                    <option value="4:3">4:3 Standard</option>
                    <option value="16:9">16:9 Widescreen</option>
                    <option value="9:16">9:16 Story / Status</option>
                    <option value="3:2">3:2 Photo</option>
                  </select>
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Zoom · {opts.cropZoom.toFixed(1)}×</span>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.1}
                    value={opts.cropZoom}
                    onChange={(e) => patchOpts("cropZoom", Number(e.target.value))}
                    className="w-full accent-[var(--ink)]"
                  />
                </label>
              </>
            )}

            {/* Rotator */}
            {activeImageTool === "image-rotator" && (
              <div className="sm:col-span-2 space-y-2 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  {[90, 180, 270, -90].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => patchOpts("rotationDeg", deg)}
                      className={`h-9 rounded-lg border px-4 text-xs font-medium ${
                        opts.rotationDeg === deg
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                          : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
                {uxMode === "pro" && (
                  <label className="block space-y-1">
                    <span className="text-[var(--ink-secondary)]">Fine angle · {opts.rotationDeg}°</span>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={opts.rotationDeg}
                      onChange={(e) => patchOpts("rotationDeg", Number(e.target.value))}
                      className="w-full accent-[var(--ink)]"
                    />
                  </label>
                )}
              </div>
            )}

            {/* Flipper */}
            {activeImageTool === "image-flipper" && (
              <div className="sm:col-span-2 flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={opts.flipH} onChange={(e) => patchOpts("flipH", e.target.checked)} />
                  <span>Flip horizontally (mirror)</span>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={opts.flipV} onChange={(e) => patchOpts("flipV", e.target.checked)} />
                  <span>Flip vertically</span>
                </label>
              </div>
            )}

            {/* Border Maker */}
            {activeImageTool === "image-border-maker" && (
              <>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Border width · {opts.borderWidthPx}px</span>
                  <input
                    type="range"
                    min={4}
                    max={180}
                    value={opts.borderWidthPx}
                    onChange={(e) => patchOpts("borderWidthPx", Number(e.target.value))}
                    className="w-full accent-[var(--ink)]"
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Border color</span>
                  <input
                    type="color"
                    value={opts.borderColor}
                    onChange={(e) => patchOpts("borderColor", e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] px-1"
                  />
                </label>
              </>
            )}

            {/* Rounded Maker */}
            {activeImageTool === "rounded-image-maker" && (
              <>
                <label className="flex items-center gap-2 self-end h-9 text-xs text-[var(--ink-secondary)]">
                  <input
                    type="checkbox"
                    checked={opts.circleAvatar}
                    onChange={(e) => patchOpts("circleAvatar", e.target.checked)}
                  />
                  <span>Perfect circle avatar crop</span>
                </label>
                {!opts.circleAvatar && (
                  <label className="space-y-1.5 text-xs">
                    <span className="font-medium text-[var(--ink)]">Corner radius · {opts.cornerRadiusPercent}%</span>
                    <input
                      type="range"
                      min={2}
                      max={48}
                      value={opts.cornerRadiusPercent}
                      onChange={(e) => patchOpts("cornerRadiusPercent", Number(e.target.value))}
                      className="w-full accent-[var(--ink)]"
                    />
                  </label>
                )}
              </>
            )}

            {/* Upscaler */}
            {activeImageTool === "image-upscaler" && (
              <div className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">Scale factor</span>
                <div className="flex gap-1.5">
                  {([2, 4] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => patchOpts("upscaleFactor", f)}
                      className={`h-9 flex-1 rounded-lg border text-xs font-medium ${
                        opts.upscaleFactor === f
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                          : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {f}× Upscale
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sharpen / Blur / Pixelator */}
            {activeImageTool === "image-sharpening" && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">Sharpen strength · {opts.sharpenStrength}%</span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={opts.sharpenStrength}
                  onChange={(e) => patchOpts("sharpenStrength", Number(e.target.value))}
                  className="w-full accent-[var(--ink)]"
                />
              </label>
            )}
            {activeImageTool === "image-blur" && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">Blur radius · {opts.blurRadiusPx}px</span>
                <input
                  type="range"
                  min={1}
                  max={40}
                  value={opts.blurRadiusPx}
                  onChange={(e) => patchOpts("blurRadiusPx", Number(e.target.value))}
                  className="w-full accent-[var(--ink)]"
                />
              </label>
            )}
            {activeImageTool === "image-pixelator" && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">Pixel block size · {opts.pixelBlockSize}px</span>
                <input
                  type="range"
                  min={4}
                  max={56}
                  step={2}
                  value={opts.pixelBlockSize}
                  onChange={(e) => patchOpts("pixelBlockSize", Number(e.target.value))}
                  className="w-full accent-[var(--ink)]"
                />
              </label>
            )}

            {/* BG Remover / Changer */}
            {(activeImageTool === "image-bg-remover" || activeImageTool === "bg-changer") && (
              <>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Edge tolerance · {opts.bgTolerance}</span>
                  <input
                    type="range"
                    min={12}
                    max={80}
                    value={opts.bgTolerance}
                    onChange={(e) => patchOpts("bgTolerance", Number(e.target.value))}
                    className="w-full accent-[var(--ink)]"
                  />
                </label>
                {activeImageTool === "bg-changer" && (
                  <label className="space-y-1.5 text-xs">
                    <span className="font-medium text-[var(--ink)]">Replacement style</span>
                    <select
                      value={opts.bgReplaceMode}
                      onChange={(e) =>
                        patchOpts("bgReplaceMode", e.target.value as "transparent" | "solid" | "gradient")
                      }
                      className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs"
                    >
                      <option value="gradient">Luxury gradient</option>
                      <option value="solid">Solid studio color</option>
                      <option value="transparent">Transparent PNG</option>
                    </select>
                  </label>
                )}
              </>
            )}

            {/* Transparency Editor */}
            {activeImageTool === "image-transparency" && (
              <>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Opacity · {opts.opacityPercent}%</span>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={opts.opacityPercent}
                    onChange={(e) => patchOpts("opacityPercent", Number(e.target.value))}
                    className="w-full accent-[var(--ink)]"
                  />
                </label>
                <div className="flex items-center gap-3 self-end h-9 text-xs">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={opts.chromaKeyEnabled}
                      onChange={(e) => patchOpts("chromaKeyEnabled", e.target.checked)}
                    />
                    <span>Key out color</span>
                  </label>
                  {opts.chromaKeyEnabled && (
                    <input
                      type="color"
                      value={opts.chromaKeyColor}
                      onChange={(e) => patchOpts("chromaKeyColor", e.target.value)}
                      className="h-7 w-10 rounded border border-[var(--border-hairline)]"
                    />
                  )}
                </div>
              </>
            )}

            {/* Filters */}
            {activeImageTool === "image-filters" && (
              <div className="sm:col-span-2 flex flex-wrap gap-1.5">
                {(["vivid", "film", "noir", "warm", "cool", "fade", "sepia", "none"] as FilterPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => patchOpts("filterPreset", p)}
                    className={`h-8 rounded-lg border px-3 text-xs font-medium capitalize ${
                      opts.filterPreset === p
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                        : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}

            {/* Tone sliders */}
            {(activeImageTool === "brightness-adjust" || activeImageTool === "color-adjust") && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">Brightness · {opts.brightness}%</span>
                <input
                  type="range"
                  min={20}
                  max={200}
                  value={opts.brightness}
                  onChange={(e) => patchOpts("brightness", Number(e.target.value))}
                  className="w-full accent-[var(--ink)]"
                />
              </label>
            )}
            {(activeImageTool === "contrast-adjust" || activeImageTool === "grayscale-converter") && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">Contrast · {opts.contrast}%</span>
                <input
                  type="range"
                  min={30}
                  max={220}
                  value={opts.contrast}
                  onChange={(e) => patchOpts("contrast", Number(e.target.value))}
                  className="w-full accent-[var(--ink)]"
                />
              </label>
            )}
            {(activeImageTool === "saturation-adjust" || activeImageTool === "color-adjust") && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">Saturation · {opts.saturation}%</span>
                <input
                  type="range"
                  min={0}
                  max={220}
                  value={opts.saturation}
                  onChange={(e) => patchOpts("saturation", Number(e.target.value))}
                  className="w-full accent-[var(--ink)]"
                />
              </label>
            )}
            {activeImageTool === "color-adjust" && (
              <>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Hue shift · {opts.hueRotate}°</span>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={opts.hueRotate}
                    onChange={(e) => patchOpts("hueRotate", Number(e.target.value))}
                    className="w-full accent-[var(--ink)]"
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Warmth · {opts.warmth}</span>
                  <input
                    type="range"
                    min={-60}
                    max={60}
                    value={opts.warmth}
                    onChange={(e) => patchOpts("warmth", Number(e.target.value))}
                    className="w-full accent-[var(--ink)]"
                  />
                </label>
              </>
            )}

            {/* Watermark */}
            {activeImageTool === "image-watermark" && (
              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => patchOpts("watermarkKind", "text")}
                    className={`h-9 flex-1 rounded-lg border text-xs font-medium ${
                      opts.watermarkKind === "text"
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                        : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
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
                        : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    NagaFile Mark
                  </button>
                </div>
                <select
                  value={opts.watermarkPosition}
                  onChange={(e) =>
                    patchOpts("watermarkPosition", e.target.value as ImageSuiteOptions["watermarkPosition"])
                  }
                  className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs"
                >
                  <option value="bottom-right">Bottom right</option>
                  <option value="bottom-left">Bottom left</option>
                  <option value="top-right">Top right</option>
                  <option value="top-left">Top left</option>
                  <option value="center">Center</option>
                  <option value="tiled">Tiled</option>
                </select>
                {opts.watermarkKind === "text" && (
                  <input
                    type="text"
                    value={opts.watermarkText}
                    onChange={(e) => patchOpts("watermarkText", e.target.value)}
                    placeholder="Watermark text"
                    className="sm:col-span-2 h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs"
                  />
                )}
              </div>
            )}

            {/* Screenshot Editor */}
            {activeImageTool === "screenshot-editor" && (
              <>
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--ink)]">Backdrop padding · {opts.screenshotPadding}px</span>
                  <input
                    type="range"
                    min={20}
                    max={120}
                    value={opts.screenshotPadding}
                    onChange={(e) => patchOpts("screenshotPadding", Number(e.target.value))}
                    className="w-full accent-[var(--ink)]"
                  />
                </label>
                <label className="flex items-center gap-2 self-end h-9 text-xs text-[var(--ink-secondary)]">
                  <input
                    type="checkbox"
                    checked={opts.screenshotChrome}
                    onChange={(e) => patchOpts("screenshotChrome", e.target.checked)}
                  />
                  <span>Show window bar dots</span>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[var(--ink)]">Gradient start</span>
                  <input
                    type="color"
                    value={opts.screenshotGradFrom}
                    onChange={(e) => patchOpts("screenshotGradFrom", e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] px-1"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-[var(--ink)]">Gradient end</span>
                  <input
                    type="color"
                    value={opts.screenshotGradTo}
                    onChange={(e) => patchOpts("screenshotGradTo", e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] px-1"
                  />
                </label>
              </>
            )}

            {/* Duplicate sensitivity */}
            {activeImageTool === "duplicate-image-finder" && uxMode === "pro" && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">
                  Similarity tolerance (bits) · {opts.dupMaxDistance}
                </span>
                <input
                  type="range"
                  min={2}
                  max={18}
                  value={opts.dupMaxDistance}
                  onChange={(e) => patchOpts("dupMaxDistance", Number(e.target.value))}
                  className="w-full accent-[var(--ink)]"
                />
              </label>
            )}

            {/* GIF frame delay */}
            {activeImageTool === "gif-converter" && files.length > 1 && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[var(--ink)]">
                  Frame delay · {opts.gifFrameDelayMs}ms
                </span>
                <input
                  type="range"
                  min={150}
                  max={2000}
                  step={50}
                  value={opts.gifFrameDelayMs}
                  onChange={(e) => patchOpts("gifFrameDelayMs", Number(e.target.value))}
                  className="w-full accent-[var(--ink)]"
                />
              </label>
            )}
          </div>
        </div>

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
            disabled={!canRun || isBusy}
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

        {/* Base64 Output */}
        {base64Text && (
          <div className="rounded-xl border border-[var(--border-hairline)] overflow-hidden">
            <div className="flex items-center justify-between bg-[var(--surface-subtle)] px-3.5 py-2 text-xs font-medium">
              <span>{copy.base64OutputLabel}</span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(base64Text);
                    setCopiedBase64(true);
                    window.setTimeout(() => setCopiedBase64(false), 1600);
                  } catch {}
                }}
                className="text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                {copiedBase64 ? copy.copied : copy.copy}
              </button>
            </div>
            <textarea
              readOnly
              rows={4}
              value={base64Text}
              className="w-full p-3 font-mono text-[11px] bg-[var(--surface)] text-[var(--ink-secondary)] outline-none"
            />
          </div>
        )}

        {/* Metadata Table */}
        {metadata && (
          <div className="rounded-xl border border-[var(--border-hairline)] overflow-hidden">
            <div className="bg-[var(--surface-subtle)] px-3.5 py-2 text-xs font-medium">
              {copy.metadataTitle}
            </div>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5 p-3.5 text-xs">
              <div><dt className="text-[var(--ink-muted)]">Dimensions</dt><dd className="font-mono">{metadata.width} × {metadata.height}</dd></div>
              <div><dt className="text-[var(--ink-muted)]">Megapixels</dt><dd className="font-mono">{metadata.megapixels} MP</dd></div>
              <div><dt className="text-[var(--ink-muted)]">Aspect</dt><dd className="font-mono">{metadata.aspectRatio}</dd></div>
              <div><dt className="text-[var(--ink-muted)]">Size</dt><dd className="font-mono">{formatBytes(metadata.fileSize)}</dd></div>
              <div><dt className="text-[var(--ink-muted)]">EXIF</dt><dd className="font-mono">{metadata.hasExif ? "Present" : "None"}</dd></div>
              <div><dt className="text-[var(--ink-muted)]">GPS Tag</dt><dd className="font-mono">{metadata.hasGps ? "Present (Strip!)" : "None"}</dd></div>
              {metadata.make && <div><dt className="text-[var(--ink-muted)]">Make</dt><dd className="truncate">{metadata.make}</dd></div>}
              {metadata.model && <div><dt className="text-[var(--ink-muted)]">Model</dt><dd className="truncate">{metadata.model}</dd></div>}
              {metadata.dateTime && <div><dt className="text-[var(--ink-muted)]">Date</dt><dd className="font-mono truncate">{metadata.dateTime}</dd></div>}
            </dl>
          </div>
        )}

        {/* Duplicate Audit Results */}
        {duplicates !== null && (
          <div className="rounded-xl border border-[var(--border-hairline)] overflow-hidden">
            <div className="bg-[var(--surface-subtle)] px-3.5 py-2 text-xs font-medium">
              {copy.duplicatesTitle}
            </div>
            {duplicates.length === 0 ? (
              <p className="p-4 text-xs text-[var(--ink-muted)]">{copy.noDuplicates}</p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {duplicates.map((grp, gi) => (
                  <div key={gi} className="p-3.5 space-y-2">
                    <p className="text-xs font-medium text-[var(--ink)]">
                      Cluster {gi + 1} · {grp.similarity}% match
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {grp.items.map((it, ii) => (
                        <div key={ii} className="rounded-lg border border-[var(--border-hairline)] p-2 text-[11px]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={it.url} alt={it.name} className="h-20 w-full rounded object-cover" />
                          <p className="mt-1 truncate font-medium">{it.name}</p>
                          <p className="font-mono text-[10px] text-[var(--ink-muted)]">
                            {formatBytes(it.size)} · {it.similarity}%
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Interactive Split Comparison + Heatmap */}
        {activeImageTool === "image-comparison" && previews.length >= 2 && (
          <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[var(--ink)]">{copy.compareTitle}</span>
              {compareDiffPct !== null && (
                <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                  Δ {compareDiffPct}%
                </span>
              )}
            </div>
            <div className="relative h-64 sm:h-80 w-full overflow-hidden rounded-lg bg-black/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previews[1]} alt="Image B" className="absolute inset-0 h-full w-full object-contain" />
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previews[0]} alt="Image A" className="h-full w-full object-contain" />
              </div>
              <div
                className="pointer-events-none absolute inset-y-0 w-px bg-white shadow-[0_0_8px_rgba(0,0,0,0.6)]"
                style={{ left: `${splitPos}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={splitPos}
              onChange={(e) => setSplitPos(Number(e.target.value))}
              className="w-full accent-[var(--ink)]"
              aria-label="Comparison split slider"
            />
            {compareHeatmapUrl && (
              <div className="space-y-1.5 pt-2">
                <p className="text-[11px] font-medium text-[var(--ink-muted)]">{copy.compareHeatmap}</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={compareHeatmapUrl}
                  alt="Difference heatmap"
                  className="max-h-56 w-full rounded-lg border border-[var(--border-hairline)] object-contain bg-black"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Recent Exports */}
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
                  onClick={() => onRunScan("download", undefined, () => triggerDownload(entry.url, entry.fileName))}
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
