"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Download,
  ImagePlus,
  LayoutGrid,
  MessageSquareText,
  Quote,
  Smile,
  Smartphone,
  Trash2,
  Zap,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { formatBytes, triggerDownload } from "@/lib/utils";
import {
  STATUS_GRADIENTS,
  WHATSAPP_COMPRESS_PRESETS,
  canvasToCreativeBlob,
  compressForWhatsApp,
  loadImageElement,
  renderCollageCanvas,
  renderMemeCanvas,
  renderQuotePosterCanvas,
  renderStatusCanvas,
  renderStickerCanvas,
  type BadgePreset,
  type CollageLayoutId,
  type CreativeAlign,
  type CreativeExportFormat,
  type MemeFontStyle,
  type PosterAspectId,
  type StatusBackdropMode,
  type StatusGradientId,
} from "@/lib/creativeEngine";
import { NagaFileLogo } from "./NagaFileLogo";
import type { ScanGatePhase } from "./HolographicScanGate";

type CreativeTabId = "meme" | "sticker" | "status" | "wa-compress" | "quote" | "collage";

interface CreativeStudioProps {
  locale: Locale;
  autoDownload: boolean;
  onBeforeDownload?: (runDownload: () => void, label?: string) => void;
  onRunScan?: (phase: ScanGatePhase, action: () => void, label?: string) => void;
  onNotify: (text: string, kind?: "info" | "success" | "error") => void;
}

const STUDIO_COPY: Record<
  Locale,
  {
    tabs: Record<CreativeTabId, string>;
    uploadSingle: string;
    uploadHint: string;
    uploadCollage: string;
    changePhoto: string;
    topText: string;
    bottomText: string;
    fontStyle: string;
    fontSize: string;
    stroke: string;
    shadow: string;
    uppercase: string;
    align: string;
    zoom: string;
    panX: string;
    panY: string;
    border: string;
    mask: string;
    backdrop: string;
    blur: string;
    gradient: string;
    solid: string;
    transparent: string;
    fitContain: string;
    fitCover: string;
    padding: string;
    caption: string;
    quoteLabel: string;
    authorLabel: string;
    aspect: string;
    layout: string;
    gap: string;
    radius: string;
    badgeLabel: string;
    badgeCustomPlaceholder: string;
    includeNagaMark: string;
    exportFormat: string;
    download: string;
    presetFast: string;
    presetHd: string;
    presetStatus: string;
    originalSize: string;
    compressedSize: string;
    saved: string;
    needPhoto: string;
    exportedMsg: string;
  }
> = {
  sw: {
    tabs: {
      meme: "Meme Studio",
      sticker: "Stika 512",
      status: "Status 9:16",
      "wa-compress": "WA Banana",
      quote: "Nukuu / Poster",
      collage: "Collage 2–4",
    },
    uploadSingle: "Chagua picha ya kuanza",
    uploadHint: "JPG · PNG · WEBP — huchakatwa ndani ya kifaa chako pekee.",
    uploadCollage: "Ongeza picha (2 hadi 4)",
    changePhoto: "Badili picha",
    topText: "Maandishi ya juu",
    bottomText: "Maandishi ya chini",
    fontStyle: "Mtindo wa herufi",
    fontSize: "Ukubwa",
    stroke: "Mpaka",
    shadow: "Kivuli",
    uppercase: "HERUFI KUBWA",
    align: "Mpangilio",
    zoom: "Zoom",
    panX: "Mlalo (X)",
    panY: "Wima (Y)",
    border: "Mpaka wa stika",
    mask: "Umbo",
    backdrop: "Mandhari ya nyuma",
    blur: "Ukungu",
    gradient: "Gradient",
    solid: "Rangi moja",
    transparent: "Uwazi",
    fitContain: "Toshea",
    fitCover: "Jaza",
    padding: "Nafasi ya pembeni",
    caption: "Maelezo mafupi (hiari)",
    quoteLabel: "Nukuu au ujumbe mkuu",
    authorLabel: "Mwandishi / Chanzo",
    aspect: "Uwiano",
    layout: "Mpangilio wa picha",
    gap: "Nafasi kati",
    radius: "Mzunguko wa kona",
    badgeLabel: "Muhuri / Lebo",
    badgeCustomPlaceholder: "Mf. OFA MAALUM",
    includeNagaMark: "Weka alama rasmi ya NagaFile",
    exportFormat: "Muundo wa kuhifadhi",
    download: "Pakua kazi",
    presetFast: "Haraka (~150KB)",
    presetHd: "HD (~600KB)",
    presetStatus: "Status (~900KB)",
    originalSize: "Asili",
    compressedSize: "Mpya",
    saved: "Imeokolewa",
    needPhoto: "Pakia picha kwanza ili kuhamisha.",
    exportedMsg: "Faili la ubunifu limekamilika na kupakuliwa.",
  },
  en: {
    tabs: {
      meme: "Meme Studio",
      sticker: "Sticker 512",
      status: "Status 9:16",
      "wa-compress": "WA Compress",
      quote: "Quote / Poster",
      collage: "Collage 2–4",
    },
    uploadSingle: "Choose a photo to start",
    uploadHint: "JPG · PNG · WEBP — processed 100% locally in your browser.",
    uploadCollage: "Add photos (2 to 4)",
    changePhoto: "Change photo",
    topText: "Top caption",
    bottomText: "Bottom caption",
    fontStyle: "Font style",
    fontSize: "Font size",
    stroke: "Outline",
    shadow: "Shadow",
    uppercase: "ALL CAPS",
    align: "Alignment",
    zoom: "Zoom",
    panX: "Pan X",
    panY: "Pan Y",
    border: "Sticker border",
    mask: "Mask shape",
    backdrop: "Backdrop",
    blur: "Blur",
    gradient: "Gradient",
    solid: "Solid",
    transparent: "Transparent",
    fitContain: "Fit",
    fitCover: "Fill",
    padding: "Frame padding",
    caption: "Optional caption",
    quoteLabel: "Headline quote",
    authorLabel: "Author / Attribution",
    aspect: "Aspect ratio",
    layout: "Strip layout",
    gap: "Gap",
    radius: "Corner radius",
    badgeLabel: "Stamp / Badge",
    badgeCustomPlaceholder: "e.g. LIMITED",
    includeNagaMark: "Include locked NagaFile mark",
    exportFormat: "Export format",
    download: "Download export",
    presetFast: "Fast (~150KB)",
    presetHd: "HD (~600KB)",
    presetStatus: "Status (~900KB)",
    originalSize: "Original",
    compressedSize: "Compressed",
    saved: "Saved",
    needPhoto: "Upload a photo first to export.",
    exportedMsg: "Creative export ready.",
  },
  fr: {
    tabs: {
      meme: "Studio Mème",
      sticker: "Sticker 512",
      status: "Statut 9:16",
      "wa-compress": "WA Compresser",
      quote: "Citation / Affiche",
      collage: "Collage 2–4",
    },
    uploadSingle: "Choisissez une photo",
    uploadHint: "JPG · PNG · WEBP — traité localement dans votre navigateur.",
    uploadCollage: "Ajouter des photos (2 à 4)",
    changePhoto: "Changer la photo",
    topText: "Texte du haut",
    bottomText: "Texte du bas",
    fontStyle: "Style de police",
    fontSize: "Taille",
    stroke: "Contour",
    shadow: "Ombre",
    uppercase: "MAJUSCULES",
    align: "Alignement",
    zoom: "Zoom",
    panX: "Décalage X",
    panY: "Décalage Y",
    border: "Bordure sticker",
    mask: "Forme",
    backdrop: "Arrière-plan",
    blur: "Flou",
    gradient: "Dégradé",
    solid: "Uni",
    transparent: "Transparent",
    fitContain: "Ajuster",
    fitCover: "Remplir",
    padding: "Marge",
    caption: "Légende (optionnel)",
    quoteLabel: "Citation principale",
    authorLabel: "Auteur / Source",
    aspect: "Format",
    layout: "Disposition",
    gap: "Espacement",
    radius: "Arrondi",
    badgeLabel: "Tampon / Badge",
    badgeCustomPlaceholder: "ex. OFFICIEL",
    includeNagaMark: "Inclure la marque NagaFile",
    exportFormat: "Format d'export",
    download: "Télécharger",
    presetFast: "Rapide (~150Ko)",
    presetHd: "HD (~600Ko)",
    presetStatus: "Statut (~900Ko)",
    originalSize: "Original",
    compressedSize: "Optimisé",
    saved: "Économisé",
    needPhoto: "Importez d'abord une photo.",
    exportedMsg: "Export créatif prêt.",
  },
};

const GRADIENT_IDS: StatusGradientId[] = ["obsidian", "prism", "linen", "emerald", "dusk"];
const BADGE_PRESETS: BadgePreset[] = ["none", "NEW", "SALE", "OFFICIAL", "LIMITED", "custom"];

export function CreativeStudio({
  locale,
  autoDownload,
  onBeforeDownload,
  onRunScan,
  onNotify,
}: CreativeStudioProps) {
  const copy = STUDIO_COPY[locale];
  const [tab, setTab] = useState<CreativeTabId>("meme");

  // Source image(s)
  const [mainFile, setMainFile] = useState<File | null>(null);
  const [mainImage, setMainImage] = useState<HTMLImageElement | null>(null);
  const [collageFiles, setCollageFiles] = useState<Array<{ id: string; file: File; img: HTMLImageElement; url: string }>>([]);

  // Shared stamp + export options
  const [badgePreset, setBadgePreset] = useState<BadgePreset>("none");
  const [customBadgeText, setCustomBadgeText] = useState("");
  const [badgeColor, setBadgeColor] = useState("#09090b");
  const [includeNagaMark, setIncludeNagaMark] = useState(false);
  const [exportFormat, setExportFormat] = useState<CreativeExportFormat>("png");

  // Meme options
  const [topText, setTopText] = useState("WHEN IT WORKS");
  const [bottomText, setBottomText] = useState("ON THE FIRST TRY");
  const [fontStyle, setFontStyle] = useState<MemeFontStyle>("impact");
  const [fontScale, setFontScale] = useState(1);
  const [textColor, setTextColor] = useState("#ffffff");
  const [strokeEnabled, setStrokeEnabled] = useState(true);
  const [strokeWidth, setStrokeWidth] = useState(5);
  const [shadowEnabled, setShadowEnabled] = useState(true);
  const [align, setAlign] = useState<CreativeAlign>("center");
  const [uppercase, setUppercase] = useState(true);

  // Sticker options
  const [stickerZoom, setStickerZoom] = useState(1);
  const [stickerPanX, setStickerPanX] = useState(0.5);
  const [stickerPanY, setStickerPanY] = useState(0.5);
  const [stickerBorder, setStickerBorder] = useState(12);
  const [stickerBorderColor, setStickerBorderColor] = useState("#ffffff");
  const [stickerMask, setStickerMask] = useState<"rounded" | "circle" | "square">("rounded");
  const [stickerBackdrop, setStickerBackdrop] = useState<"transparent" | "solid">("transparent");

  // Status 9:16 options
  const [statusBackdrop, setStatusBackdrop] = useState<StatusBackdropMode>("blur");
  const [gradientId, setGradientId] = useState<StatusGradientId>("prism");
  const [solidColor, setSolidColor] = useState("#09090b");
  const [statusFit, setStatusFit] = useState<"contain" | "cover">("contain");
  const [statusPadding, setStatusPadding] = useState(6);
  const [statusCaption, setStatusCaption] = useState("");

  // Quote / Poster options
  const [quoteText, setQuoteText] = useState("Simplicity scales. Privacy stays yours.");
  const [quoteAuthor, setQuoteAuthor] = useState("NagaFile Studio");
  const [aspect, setAspect] = useState<PosterAspectId>("4:5");

  // Collage options
  const [collageLayout, setCollageLayout] = useState<CollageLayoutId>("2-side");
  const [collageGap, setCollageGap] = useState(16);
  const [collageRadius, setCollageRadius] = useState(18);
  const [collageBg, setCollageBg] = useState("#09090b");

  // WhatsApp Quick Compress options
  const [waPresetId, setWaPresetId] = useState<"fast" | "hd" | "status">("hd");
  const [waResult, setWaResult] = useState<{ blob: Blob; url: string; width: number; height: number } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const singleInputRef = useRef<HTMLInputElement | null>(null);
  const collageInputRef = useRef<HTMLInputElement | null>(null);
  const waUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      collageFiles.forEach((c) => URL.revokeObjectURL(c.url));
      if (waUrlRef.current) URL.revokeObjectURL(waUrlRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLoadMainFile = async (file?: File) => {
    if (!file) return;
    try {
      const img = await loadImageElement(file);
      const apply = () => {
        setMainFile(file);
        setMainImage(img);
      };
      if (onRunScan) onRunScan("creative", apply, file.name);
      else apply();
    } catch {
      onNotify(copy.needPhoto, "error");
    }
  };

  const handleLoadCollageFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList).slice(0, 4);
    const loaded: Array<{ id: string; file: File; img: HTMLImageElement; url: string }> = [];
    for (const f of incoming) {
      try {
        const img = await loadImageElement(f);
        loaded.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file: f,
          img,
          url: URL.createObjectURL(f),
        });
      } catch {
        // skip unreadable image
      }
    }
    if (loaded.length > 0) {
      const apply = () => setCollageFiles((prev) => [...prev, ...loaded].slice(0, 4));
      if (onRunScan) {
        onRunScan("creative", apply, `${loaded.length} photo${loaded.length === 1 ? "" : "s"}`);
      } else {
        apply();
      }
    }
  };

  const stampOpts = useMemo(
    () => ({
      badgePreset,
      customBadgeText,
      badgeColor,
      includeNagaMark,
    }),
    [badgePreset, customBadgeText, badgeColor, includeNagaMark]
  );

  // Compute live canvas renderer
  const buildCanvas = useCallback(async (): Promise<HTMLCanvasElement | null> => {
    if (tab === "quote") {
      return renderQuotePosterCanvas({
        quote: quoteText,
        author: quoteAuthor,
        gradientId,
        aspect,
        fontStyle,
        align,
        textColor: gradientId === "linen" ? "#09090b" : "#fafafa",
        fontScale,
        ...stampOpts,
      });
    }
    if (tab === "collage") {
      return renderCollageCanvas(
        collageFiles.map((c) => c.img),
        {
          layout: collageLayout,
          aspect,
          gapPx: collageGap,
          cornerRadius: collageRadius,
          bgColor: collageBg,
          ...stampOpts,
        }
      );
    }
    if (!mainImage) return null;
    if (tab === "meme") {
      return renderMemeCanvas(mainImage, {
        topText,
        bottomText,
        fontStyle,
        fontScale,
        textColor,
        strokeEnabled,
        strokeWidth,
        shadowEnabled,
        align,
        uppercase,
        ...stampOpts,
      });
    }
    if (tab === "sticker") {
      return renderStickerCanvas(mainImage, {
        zoom: stickerZoom,
        panX: stickerPanX,
        panY: stickerPanY,
        borderWidth: stickerBorder,
        borderColor: stickerBorderColor,
        maskShape: stickerMask,
        backdrop: stickerBackdrop,
        backdropColor: "#ffffff",
        ...stampOpts,
      });
    }
    if (tab === "status") {
      return renderStatusCanvas(mainImage, {
        backdropMode: statusBackdrop,
        gradientId,
        solidColor,
        fitMode: statusFit,
        paddingPct: statusPadding,
        caption: statusCaption,
        captionColor: "#fafafa",
        ...stampOpts,
      });
    }
    return null;
  }, [
    tab,
    quoteText,
    quoteAuthor,
    gradientId,
    aspect,
    fontStyle,
    align,
    fontScale,
    stampOpts,
    collageFiles,
    collageLayout,
    collageGap,
    collageRadius,
    collageBg,
    mainImage,
    topText,
    bottomText,
    textColor,
    strokeEnabled,
    strokeWidth,
    shadowEnabled,
    uppercase,
    stickerZoom,
    stickerPanX,
    stickerPanY,
    stickerBorder,
    stickerBorderColor,
    stickerMask,
    stickerBackdrop,
    statusBackdrop,
    solidColor,
    statusFit,
    statusPadding,
    statusCaption,
  ]);

  // Live preview render for canvas tabs
  useEffect(() => {
    if (tab === "wa-compress") return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const rendered = await buildCanvas();
        if (cancelled || !rendered || !previewCanvasRef.current) return;
        const target = previewCanvasRef.current;
        target.width = rendered.width;
        target.height = rendered.height;
        const ctx = target.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, target.width, target.height);
          ctx.drawImage(rendered, 0, 0);
        }
      } catch {
        // ignore transient render failures
      }
    }, 55);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [tab, buildCanvas]);

  // Live WhatsApp Quick Compress preview
  useEffect(() => {
    if (tab !== "wa-compress" || !mainFile) return;
    let cancelled = false;
    const preset =
      WHATSAPP_COMPRESS_PRESETS.find((p) => p.id === waPresetId) ||
      WHATSAPP_COMPRESS_PRESETS[1];
    const timer = window.setTimeout(async () => {
      try {
        const res = await compressForWhatsApp(mainFile, preset, includeNagaMark);
        if (cancelled) return;
        if (waUrlRef.current) URL.revokeObjectURL(waUrlRef.current);
        const url = URL.createObjectURL(res.blob);
        waUrlRef.current = url;
        setWaResult({ blob: res.blob, url, width: res.width, height: res.height });
      } catch {
        // ignore
      }
    }, 100);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [tab, mainFile, waPresetId, includeNagaMark]);

  const handleExport = async () => {
    if (isExporting) return;

    const triggerBlobDownload = (blob: Blob, fileName: string) => {
      const exec = () => {
        const url = URL.createObjectURL(blob);
        triggerDownload(url, fileName);
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        onNotify(copy.exportedMsg, "success");
      };
      if (onBeforeDownload && autoDownload) {
        onBeforeDownload(exec, fileName);
      } else {
        exec();
      }
    };

    setIsExporting(true);
    try {
      if (tab === "wa-compress") {
        if (!mainFile) {
          onNotify(copy.needPhoto, "error");
          return;
        }
        const preset =
          WHATSAPP_COMPRESS_PRESETS.find((p) => p.id === waPresetId) ||
          WHATSAPP_COMPRESS_PRESETS[1];
        const res = waResult
          ? { blob: waResult.blob, ext: "jpg" }
          : await compressForWhatsApp(mainFile, preset, includeNagaMark);
        triggerBlobDownload(res.blob, `nagafile-whatsapp-${waPresetId}.${res.ext}`);
        return;
      }

      if (tab !== "quote" && tab !== "collage" && !mainImage) {
        onNotify(copy.needPhoto, "error");
        return;
      }
      if (tab === "collage" && collageFiles.length === 0) {
        onNotify(copy.needPhoto, "error");
        return;
      }

      const canvas = await buildCanvas();
      if (!canvas) {
        onNotify(copy.needPhoto, "error");
        return;
      }

      const fmt: CreativeExportFormat =
        tab === "sticker" && exportFormat === "jpeg" ? "webp" : exportFormat;
      const ext = fmt === "jpeg" ? "jpg" : fmt;
      const blob = await canvasToCreativeBlob(canvas, fmt, 0.92);
      triggerBlobDownload(blob, `nagafile-${tab}.${ext}`);
    } finally {
      setIsExporting(false);
    }
  };

  const tabItems: Array<{ id: CreativeTabId; icon: React.ReactNode }> = [
    { id: "meme", icon: <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: "sticker", icon: <Smile className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: "status", icon: <Smartphone className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: "wa-compress", icon: <Zap className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: "quote", icon: <Quote className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: "collage", icon: <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" /> },
  ];

  const optBtn = (active: boolean) =>
    `inline-flex h-8 flex-1 items-center justify-center rounded-md px-2 text-xs font-medium whitespace-nowrap transition-colors ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  const needsSinglePhoto = tab === "meme" || tab === "sticker" || tab === "status" || tab === "wa-compress";
  const savedPct =
    mainFile && waResult && mainFile.size > 0
      ? Math.max(0, Math.round(((mainFile.size - waResult.blob.size) / mainFile.size) * 100))
      : 0;

  return (
    <div className="space-y-5">
      {/* Sub-tool switcher (wrapped grid on mobile, clean row on desktop) */}
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/90 p-1 sm:flex sm:flex-wrap sm:items-center">
        {tabItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                  : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
              }`}
            >
              {item.icon}
              <span>{copy.tabs[item.id]}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Live Preview Stage */}
        <div className="lg:col-span-7">
          <div className="surface-luxury overflow-hidden rounded-2xl p-4 sm:p-5">
            {needsSinglePhoto && !mainImage ? (
              <button
                type="button"
                onClick={() => singleInputRef.current?.click()}
                className="flex min-h-[300px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/60 p-8 text-center transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <ImagePlus className="h-7 w-7 text-[var(--ink-muted)]" aria-hidden="true" />
                <span className="font-display text-sm font-semibold text-[var(--ink)]">
                  {copy.uploadSingle}
                </span>
                <span className="text-xs text-[var(--ink-muted)]">{copy.uploadHint}</span>
              </button>
            ) : tab === "collage" && collageFiles.length === 0 ? (
              <button
                type="button"
                onClick={() => collageInputRef.current?.click()}
                className="flex min-h-[300px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/60 p-8 text-center transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <LayoutGrid className="h-7 w-7 text-[var(--ink-muted)]" aria-hidden="true" />
                <span className="font-display text-sm font-semibold text-[var(--ink)]">
                  {copy.uploadCollage}
                </span>
                <span className="text-xs text-[var(--ink-muted)]">{copy.uploadHint}</span>
              </button>
            ) : tab === "wa-compress" && waResult && mainFile ? (
              <div className="space-y-4">
                <div className="flex items-center justify-center overflow-hidden rounded-xl bg-[var(--surface-subtle)] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={waResult.url}
                    alt="WhatsApp compressed preview"
                    className="max-h-[420px] w-auto rounded-lg object-contain"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3 border-t border-[var(--border-hairline)] pt-3 text-center text-xs">
                  <div>
                    <p className="text-[var(--ink-muted)]">{copy.originalSize}</p>
                    <p className="mt-0.5 font-mono font-medium tabular-nums text-[var(--ink)]">
                      {formatBytes(mainFile.size)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--ink-muted)]">{copy.compressedSize}</p>
                    <p className="mt-0.5 font-mono font-medium tabular-nums text-[var(--ink)]">
                      {formatBytes(waResult.blob.size)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--ink-muted)]">{copy.saved}</p>
                    <p className="mt-0.5 font-mono font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                      -{savedPct}%
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className={`flex min-h-[280px] items-center justify-center overflow-hidden rounded-xl p-2 ${
                  tab === "sticker" && stickerBackdrop === "transparent"
                    ? "transparency-grid"
                    : "bg-[var(--surface-subtle)]"
                }`}
              >
                <canvas
                  ref={previewCanvasRef}
                  className="max-h-[500px] max-w-full w-auto h-auto rounded-lg shadow-md"
                />
              </div>
            )}

            {/* Quick change / add actions */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              {needsSinglePhoto && mainImage && (
                <button
                  type="button"
                  onClick={() => singleInputRef.current?.click()}
                  className="font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] underline underline-offset-4"
                >
                  {copy.changePhoto}
                </button>
              )}
              {tab === "collage" && collageFiles.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {collageFiles.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.url} alt="" className="h-7 w-7 rounded object-cover" />
                      <button
                        type="button"
                        aria-label="Remove"
                        onClick={() => {
                          URL.revokeObjectURL(c.url);
                          setCollageFiles((prev) => prev.filter((item) => item.id !== c.id));
                        }}
                        className="p-1 text-[var(--ink-muted)] hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                  {collageFiles.length < 4 && (
                    <button
                      type="button"
                      onClick={() => collageInputRef.current?.click()}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                    >
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>+</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <input
              ref={singleInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleLoadMainFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <input
              ref={collageInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleLoadCollageFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>
        </div>

        {/* Right: Context Controls */}
        <aside className="lg:col-span-5">
          <div className="surface-luxury rounded-2xl p-5 space-y-5">
            {tab === "meme" && (
              <>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                      {copy.topText}
                    </label>
                    <input
                      type="text"
                      value={topText}
                      onChange={(e) => setTopText(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">
                      {copy.bottomText}
                    </label>
                    <input
                      type="text"
                      value={bottomText}
                      onChange={(e) => setBottomText(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                    {copy.fontStyle}
                  </label>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                    {(["impact", "editorial", "display"] as MemeFontStyle[]).map((s) => (
                      <button key={s} type="button" onClick={() => setFontStyle(s)} className={optBtn(fontStyle === s)}>
                        {s === "impact" ? "Impact" : s === "editorial" ? "Serif" : "Display"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                    {copy.align}
                  </label>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                    {(["left", "center", "right"] as CreativeAlign[]).map((a) => (
                      <button key={a} type="button" onClick={() => setAlign(a)} className={optBtn(align === a)}>
                        {a === "left" ? "L" : a === "center" ? "C" : "R"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="text-[var(--ink-secondary)]">{copy.fontSize}</span>
                    <span className="font-mono tabular-nums text-[var(--ink-muted)]">{Math.round(fontScale * 100)}%</span>
                  </div>
                  <input type="range" min={0.6} max={1.5} step={0.05} value={fontScale} onChange={(e) => setFontScale(Number(e.target.value))} className="range-luxury" />
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink-secondary)]">
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input type="checkbox" checked={strokeEnabled} onChange={(e) => setStrokeEnabled(e.target.checked)} className="h-3.5 w-3.5 accent-zinc-900 dark:accent-zinc-100" />
                    <span>{copy.stroke}</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input type="checkbox" checked={shadowEnabled} onChange={(e) => setShadowEnabled(e.target.checked)} className="h-3.5 w-3.5 accent-zinc-900 dark:accent-zinc-100" />
                    <span>{copy.shadow}</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5">
                    <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} className="h-3.5 w-3.5 accent-zinc-900 dark:accent-zinc-100" />
                    <span>{copy.uppercase}</span>
                  </label>
                </div>

                {strokeEnabled && (
                  <div>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-[var(--ink-secondary)]">{copy.stroke}</span>
                      <span className="font-mono tabular-nums text-[var(--ink-muted)]">{strokeWidth}px</span>
                    </div>
                    <input type="range" min={1} max={10} step={1} value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="range-luxury" />
                  </div>
                )}

                <div className="flex items-center gap-2">
                  {["#ffffff", "#09090b", "#facc15", "#ef4444"].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setTextColor(hex)}
                      aria-label={hex}
                      className={`h-7 w-7 rounded-full border ${
                        textColor === hex ? "ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--surface)]" : "border-[var(--border-strong)]"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </>
            )}

            {tab === "sticker" && (
              <>
                <div className="space-y-3">
                  <div>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-[var(--ink-secondary)]">{copy.zoom}</span>
                      <span className="font-mono tabular-nums text-[var(--ink-muted)]">{stickerZoom.toFixed(2)}×</span>
                    </div>
                    <input type="range" min={1} max={2.5} step={0.05} value={stickerZoom} onChange={(e) => setStickerZoom(Number(e.target.value))} className="range-luxury" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="mb-1 block text-xs text-[var(--ink-secondary)]">{copy.panX}</span>
                      <input type="range" min={0} max={1} step={0.01} value={stickerPanX} onChange={(e) => setStickerPanX(Number(e.target.value))} className="range-luxury" />
                    </div>
                    <div>
                      <span className="mb-1 block text-xs text-[var(--ink-secondary)]">{copy.panY}</span>
                      <input type="range" min={0} max={1} step={0.01} value={stickerPanY} onChange={(e) => setStickerPanY(Number(e.target.value))} className="range-luxury" />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="text-[var(--ink-secondary)]">{copy.border}</span>
                    <span className="font-mono tabular-nums text-[var(--ink-muted)]">{stickerBorder}px</span>
                  </div>
                  <input type="range" min={0} max={28} step={1} value={stickerBorder} onChange={(e) => setStickerBorder(Number(e.target.value))} className="range-luxury" />
                  <div className="mt-2 flex items-center gap-2">
                    {["#ffffff", "#09090b", "#22c55e", "#facc15"].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setStickerBorderColor(hex)}
                        className={`h-6 w-6 rounded-full border ${stickerBorderColor === hex ? "ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--surface)]" : "border-[var(--border-strong)]"}`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">{copy.mask}</label>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                    {(["rounded", "circle", "square"] as const).map((m) => (
                      <button key={m} type="button" onClick={() => setStickerMask(m)} className={optBtn(stickerMask === m)}>
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">{copy.backdrop}</label>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                    <button type="button" onClick={() => setStickerBackdrop("transparent")} className={optBtn(stickerBackdrop === "transparent")}>
                      {copy.transparent}
                    </button>
                    <button type="button" onClick={() => setStickerBackdrop("solid")} className={optBtn(stickerBackdrop === "solid")}>
                      {copy.solid}
                    </button>
                  </div>
                </div>
              </>
            )}

            {tab === "status" && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">{copy.backdrop}</label>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                    <button type="button" onClick={() => setStatusBackdrop("blur")} className={optBtn(statusBackdrop === "blur")}>
                      {copy.blur}
                    </button>
                    <button type="button" onClick={() => setStatusBackdrop("gradient")} className={optBtn(statusBackdrop === "gradient")}>
                      {copy.gradient}
                    </button>
                    <button type="button" onClick={() => setStatusBackdrop("solid")} className={optBtn(statusBackdrop === "solid")}>
                      {copy.solid}
                    </button>
                  </div>
                </div>

                {statusBackdrop === "gradient" && (
                  <div className="flex flex-wrap gap-2">
                    {GRADIENT_IDS.map((gid) => (
                      <button
                        key={gid}
                        type="button"
                        onClick={() => setGradientId(gid)}
                        className={`h-8 w-12 rounded-lg border ${gradientId === gid ? "ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--surface)]" : "border-[var(--border-hairline)]"}`}
                        style={{
                          background: `linear-gradient(135deg, ${STATUS_GRADIENTS[gid][0]}, ${STATUS_GRADIENTS[gid][2]})`,
                        }}
                      />
                    ))}
                  </div>
                )}

                {statusBackdrop === "solid" && (
                  <div className="flex items-center gap-2">
                    {["#09090b", "#18181b", "#f4f4f5", "#1e293b", "#0f3a2e"].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setSolidColor(hex)}
                        className={`h-7 w-7 rounded-full border ${solidColor === hex ? "ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--surface)]" : "border-[var(--border-strong)]"}`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                  <button type="button" onClick={() => setStatusFit("contain")} className={optBtn(statusFit === "contain")}>
                    {copy.fitContain}
                  </button>
                  <button type="button" onClick={() => setStatusFit("cover")} className={optBtn(statusFit === "cover")}>
                    {copy.fitCover}
                  </button>
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="text-[var(--ink-secondary)]">{copy.padding}</span>
                    <span className="font-mono tabular-nums text-[var(--ink-muted)]">{statusPadding}%</span>
                  </div>
                  <input type="range" min={0} max={18} step={1} value={statusPadding} onChange={(e) => setStatusPadding(Number(e.target.value))} className="range-luxury" />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">{copy.caption}</label>
                  <input
                    type="text"
                    value={statusCaption}
                    onChange={(e) => setStatusCaption(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                  />
                </div>
              </>
            )}

            {tab === "wa-compress" && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2">
                  {(
                    [
                      { id: "fast", label: copy.presetFast },
                      { id: "hd", label: copy.presetHd },
                      { id: "status", label: copy.presetStatus },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setWaPresetId(p.id)}
                      className={`flex h-10 items-center justify-between rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                        waPresetId === p.id
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                          : "border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 text-[var(--ink)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <span>{p.label}</span>
                      <Zap className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === "quote" && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">{copy.quoteLabel}</label>
                  <textarea
                    rows={3}
                    value={quoteText}
                    onChange={(e) => setQuoteText(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] p-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]">{copy.authorLabel}</label>
                  <input
                    type="text"
                    value={quoteAuthor}
                    onChange={(e) => setQuoteAuthor(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {GRADIENT_IDS.map((gid) => (
                    <button
                      key={gid}
                      type="button"
                      onClick={() => setGradientId(gid)}
                      className={`h-8 w-12 rounded-lg border ${gradientId === gid ? "ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--surface)]" : "border-[var(--border-hairline)]"}`}
                      style={{
                        background: `linear-gradient(135deg, ${STATUS_GRADIENTS[gid][0]}, ${STATUS_GRADIENTS[gid][2]})`,
                      }}
                    />
                  ))}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">{copy.aspect}</label>
                  <div className="grid grid-cols-4 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                    {(["1:1", "4:5", "9:16", "16:9"] as PosterAspectId[]).map((a) => (
                      <button key={a} type="button" onClick={() => setAspect(a)} className={optBtn(aspect === a)}>
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === "collage" && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">{copy.layout}</label>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                    {(
                      [
                        { id: "2-side", label: "2 Side" },
                        { id: "2-stack", label: "2 Stack" },
                        { id: "3-hero", label: "3 Hero" },
                        { id: "4-grid", label: "4 Grid" },
                      ] as Array<{ id: CollageLayoutId; label: string }>
                    ).map((l) => (
                      <button key={l.id} type="button" onClick={() => setCollageLayout(l.id)} className={optBtn(collageLayout === l.id)}>
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">{copy.aspect}</label>
                  <div className="grid grid-cols-4 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                    {(["1:1", "4:5", "9:16", "16:9"] as PosterAspectId[]).map((a) => (
                      <button key={a} type="button" onClick={() => setAspect(a)} className={optBtn(aspect === a)}>
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-[var(--ink-secondary)]">{copy.gap}</span>
                      <span className="font-mono tabular-nums text-[var(--ink-muted)]">{collageGap}px</span>
                    </div>
                    <input type="range" min={0} max={44} step={2} value={collageGap} onChange={(e) => setCollageGap(Number(e.target.value))} className="range-luxury" />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-[var(--ink-secondary)]">{copy.radius}</span>
                      <span className="font-mono tabular-nums text-[var(--ink-muted)]">{collageRadius}px</span>
                    </div>
                    <input type="range" min={0} max={36} step={2} value={collageRadius} onChange={(e) => setCollageRadius(Number(e.target.value))} className="range-luxury" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {["#09090b", "#ffffff", "#e4e4e7", "#1e293b"].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCollageBg(hex)}
                      className={`h-7 w-7 rounded-full border ${collageBg === hex ? "ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--surface)]" : "border-[var(--border-strong)]"}`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </>
            )}

            {/* Shared Stamps / Badges & Locked NagaFile Mark */}
            <div className="border-t border-[var(--border-hairline)] pt-4 space-y-3">
              {tab !== "wa-compress" && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                    {copy.badgeLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                    {BADGE_PRESETS.map((b) => (
                      <button key={b} type="button" onClick={() => setBadgePreset(b)} className={optBtn(badgePreset === b)}>
                        {b === "none" ? "Off" : b === "custom" ? "Custom" : b}
                      </button>
                    ))}
                  </div>
                  {badgePreset === "custom" && (
                    <input
                      type="text"
                      value={customBadgeText}
                      onChange={(e) => setCustomBadgeText(e.target.value)}
                      placeholder={copy.badgeCustomPlaceholder}
                      className="mt-2 h-8 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                    />
                  )}
                  {badgePreset !== "none" && (
                    <div className="mt-2 flex items-center gap-2">
                      {["#09090b", "#fafafa", "#dc2626", "#059669"].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setBadgeColor(hex)}
                          className={`h-5 w-5 rounded-full border ${badgeColor === hex ? "ring-2 ring-[var(--ink)] ring-offset-1 ring-offset-[var(--surface)]" : "border-[var(--border-strong)]"}`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={includeNagaMark}
                  onChange={(e) => setIncludeNagaMark(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                />
                <NagaFileLogo size={18} />
                <span>{copy.includeNagaMark}</span>
              </label>

              {tab !== "wa-compress" && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                    {copy.exportFormat}
                  </label>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                    {(["png", "webp", "jpeg"] as CreativeExportFormat[]).map((f) => (
                      <button key={f} type="button" onClick={() => setExportFormat(f)} className={optBtn(exportFormat === f)}>
                        {f === "jpeg" ? "JPG" : f.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <motion.button
                whileTap={{ scale: 0.985 }}
                type="button"
                disabled={isExporting}
                onClick={handleExport}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-5 text-sm font-medium text-[var(--canvas)] transition-opacity hover:opacity-92 disabled:opacity-40"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.download}</span>
              </motion.button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
