"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Download,
  FileText,
  Printer,
  RotateCcw,
  RotateCw,
  Upload,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import {
  DEFAULT_PASSPORT_OPTIONS,
  PRINT_SHEET_SPECS,
  canvasToBlob,
  computePassportSheetLayout,
  exportPassportSheetPdf,
  getPassportTargetDims,
  renderPassportSheetCanvas,
  renderPassportTileCanvas,
  type CustomUnit,
  type PassportOptions,
  type PassportPresetId,
  type PrintDpi,
  type PrintSheetId,
  type SheetCopyCount,
} from "@/lib/passportStudio";
import { formatBytes, sanitizeFileName, stripExtension, triggerDownload } from "@/lib/utils";
import { ProgressRing } from "./ProgressRing";
import type { ScanGatePhase } from "./HolographicScanGate";

interface PassportStudioProps {
  locale: Locale;
  autoDownload: boolean;
  onNotify: (msg: string, kind?: "success" | "error" | "info") => void;
  onRunScan?: (phase: ScanGatePhase, action: () => void, label?: string) => void;
}

const COPY: Record<
  Locale,
  {
    uploadTitle: string;
    uploadSub: string;
    changePhoto: string;
    viewCrop: string;
    viewSheet: string;
    presetLabel: string;
    eu35x45: string;
    us2x2: string;
    sq51x51: string;
    custom: string;
    unitLabel: string;
    width: string;
    height: string;
    dragHint: string;
    zoom: string;
    straighten: string;
    rotate90: string;
    polishSection: string;
    brightness: string;
    contrast: string;
    bgColor: string;
    bgTint: string;
    showGuide: string;
    showSafeFrame: string;
    sheetSection: string;
    paperSize: string;
    singleOnly: string;
    copies: string;
    copiesAuto: string;
    gap: string;
    dpi: string;
    cutMarks: string;
    format: string;
    printNow: string;
    downloadTile: string;
    downloadSheet: string;
    downloadPdf: string;
    reset: string;
    emptySheet: string;
    capacityNote: (shown: number, max: number) => string;
    doneTile: (size: string) => string;
    doneSheet: (count: number, size: string) => string;
    donePdf: (count: number, size: string) => string;
  }
> = {
  sw: {
    uploadTitle: "Pakia picha ya pasipoti",
    uploadSub: "JPG, PNG, au WEBP — inachakatwa ndani ya kivinjari pekee.",
    changePhoto: "Badili picha",
    viewCrop: "Kukata & Uso",
    viewSheet: "Karatasi ya Print",
    presetLabel: "Kipimo cha pasipoti",
    eu35x45: "35×45 mm",
    us2x2: "2×2 in",
    sq51x51: "51×51 mm",
    custom: "Maalum",
    unitLabel: "Kipimo",
    width: "Upana",
    height: "Urefu",
    dragHint: "Buruta picha kupanga kichwa na macho kwenye mistari.",
    zoom: "Kuza (Zoom)",
    straighten: "Nyoosha pembe",
    rotate90: "Zungusha 90°",
    polishSection: "Mwangaza & Mandhari",
    brightness: "Mwangaza",
    contrast: "Tofauti (Contrast)",
    bgColor: "Rangi ya nyuma",
    bgTint: "Mng'ao wa pembeni (Tint)",
    showGuide: "Mwongozo wa kichwa & macho",
    showSafeFrame: "Fremu salama ya pembeni",
    sheetSection: "Mipangilio ya Kuchapisha",
    paperSize: "Saizi ya karatasi",
    singleOnly: "Picha moja tu",
    copies: "Idadi ya nakala",
    copiesAuto: "Jaza ukurasa",
    gap: "Nafasi kati (Gap)",
    dpi: "Ubora wa DPI",
    cutMarks: "Alama za kukata",
    format: "Muundo wa picha",
    printNow: "Chapisha (Print)",
    downloadTile: "Pakua picha 1",
    downloadSheet: "Pakua karatasi",
    downloadPdf: "Pakua PDF (1:1)",
    reset: "Rudisha",
    emptySheet: "Pakia picha kuona hakikisho la karatasi ya kuchapisha.",
    capacityNote: (shown, max) => `Nakala ${shown} (upeo wa karatasi: ${max})`,
    doneTile: (size) => `Picha ya pasipoti tayari (${size}).`,
    doneSheet: (count, size) => `Karatasi yenye nakala ${count} tayari (${size}).`,
    donePdf: (count, size) => `PDF ya kuchapisha yenye nakala ${count} tayari (${size}).`,
  },
  en: {
    uploadTitle: "Upload a portrait photo",
    uploadSub: "JPG, PNG, or WEBP — processed locally in your browser.",
    changePhoto: "Change photo",
    viewCrop: "Crop & Align",
    viewSheet: "Print Sheet",
    presetLabel: "Passport preset",
    eu35x45: "35×45 mm",
    us2x2: "2×2 in",
    sq51x51: "51×51 mm",
    custom: "Custom",
    unitLabel: "Unit",
    width: "Width",
    height: "Height",
    dragHint: "Drag directly on the photo to align head and eyes.",
    zoom: "Zoom",
    straighten: "Straighten angle",
    rotate90: "Rotate 90°",
    polishSection: "Lighting & Background Polish",
    brightness: "Brightness",
    contrast: "Contrast",
    bgColor: "Background color",
    bgTint: "Edge tint polish",
    showGuide: "Head & eye alignment guide",
    showSafeFrame: "Safe edge framing guide",
    sheetSection: "Print-Ready Sheet",
    paperSize: "Paper size",
    singleOnly: "Single photo only",
    copies: "Copies",
    copiesAuto: "Auto fill",
    gap: "Spacing / gap",
    dpi: "Print DPI",
    cutMarks: "Crop & cut marks",
    format: "Image format",
    printNow: "Print sheet",
    downloadTile: "Download single",
    downloadSheet: "Download sheet",
    downloadPdf: "Download PDF (1:1)",
    reset: "Reset",
    emptySheet: "Upload a photo to preview your print-ready sheet.",
    capacityNote: (shown, max) => `${shown} copies on sheet (max ${max})`,
    doneTile: (size) => `Passport photo ready (${size}).`,
    doneSheet: (count, size) => `Print sheet with ${count} copies ready (${size}).`,
    donePdf: (count, size) => `1:1 Print PDF with ${count} copies ready (${size}).`,
  },
  fr: {
    uploadTitle: "Importer un portrait",
    uploadSub: "JPG, PNG ou WEBP — traitement local dans le navigateur.",
    changePhoto: "Changer la photo",
    viewCrop: "Recadrer",
    viewSheet: "Planche",
    presetLabel: "Format passeport",
    eu35x45: "35×45 mm",
    us2x2: "2×2 in",
    sq51x51: "51×51 mm",
    custom: "Perso",
    unitLabel: "Unité",
    width: "Largeur",
    height: "Hauteur",
    dragHint: "Faites glisser la photo pour aligner la tête et les yeux.",
    zoom: "Zoom",
    straighten: "Redresser",
    rotate90: "Pivoter 90°",
    polishSection: "Lumière & Fond",
    brightness: "Luminosité",
    contrast: "Contraste",
    bgColor: "Couleur du fond",
    bgTint: "Voile de bord",
    showGuide: "Repères tête & yeux",
    showSafeFrame: "Cadre de marge de sécurité",
    sheetSection: "Planche d'impression",
    paperSize: "Format papier",
    singleOnly: "Photo unique",
    copies: "Copies",
    copiesAuto: "Auto",
    gap: "Espacement",
    dpi: "Résolution DPI",
    cutMarks: "Traits de coupe",
    format: "Format image",
    printNow: "Imprimer",
    downloadTile: "Télécharger 1 photo",
    downloadSheet: "Télécharger planche",
    downloadPdf: "Télécharger PDF (1:1)",
    reset: "Réinit.",
    emptySheet: "Importez une photo pour voir la planche d'impression.",
    capacityNote: (shown, max) => `${shown} copies sur la planche (max ${max})`,
    doneTile: (size) => `Photo passeport prête (${size}).`,
    doneSheet: (count, size) => `Planche de ${count} copies prête (${size}).`,
    donePdf: (count, size) => `PDF d'impression (${count} copies) prêt (${size}).`,
  },
};

const BG_SWATCHES = ["#ffffff", "#f1f5f9", "#e0f2fe", "#dbeafe", "#fef3c7", "#e5e7eb"];

export function PassportStudio({ locale, autoDownload, onNotify, onRunScan }: PassportStudioProps) {
  const c = COPY[locale];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cropCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sheetCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; startPanX: number; startPanY: number } | null>(null);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [options, setOptions] = useState<PassportOptions>(DEFAULT_PASSPORT_OPTIONS);
  const [activeView, setActiveView] = useState<"crop" | "sheet">("crop");
  const [busy, setBusy] = useState(false);
  const [printDataUrl, setPrintDataUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  const targetDims = useMemo(() => getPassportTargetDims(options), [options]);
  const sheetLayout = useMemo(() => {
    if (options.sheet === "none") return null;
    return computePassportSheetLayout(options, options.sheet);
  }, [options]);

  const handleFilePick = (file: File) => {
    const apply = () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      setSourceFile(file);
      setSourceUrl(URL.createObjectURL(file));
      setOptions((prev) => ({ ...prev, panX: 0.5, panY: 0.45, zoom: 1, rotationDeg: 0, baseQuarterTurn: 0 }));
    };
    if (onRunScan) onRunScan("passport", apply, file.name);
    else apply();
  };

  // Render live cropped preview canvas
  useEffect(() => {
    if (!sourceUrl) return;
    let cancelled = false;
    renderPassportTileCanvas(sourceUrl, options, 560)
      .then((rendered) => {
        if (cancelled || !cropCanvasRef.current) return;
        const target = cropCanvasRef.current;
        target.width = rendered.width;
        target.height = rendered.height;
        const ctx = target.getContext("2d");
        if (ctx) ctx.drawImage(rendered, 0, 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [sourceUrl, options]);

  // Render live print sheet preview canvas (capped preview DPI for instant 60fps feedback)
  useEffect(() => {
    if (!sourceUrl || options.sheet === "none") return;
    let cancelled = false;
    const sheetId = options.sheet;
    renderPassportSheetCanvas(sourceUrl, options, sheetId, 150)
      .then(({ canvas }) => {
        if (cancelled || !sheetCanvasRef.current) return;
        const target = sheetCanvasRef.current;
        const maxSide = 920;
        const scale = Math.min(1, maxSide / Math.max(canvas.width, canvas.height));
        target.width = Math.max(1, Math.round(canvas.width * scale));
        target.height = Math.max(1, Math.round(canvas.height * scale));
        const ctx = target.getContext("2d");
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(canvas, 0, 0, target.width, target.height);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [sourceUrl, options, activeView]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sourceUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      startPanX: options.panX,
      startPanY: options.panY,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - dragRef.current.x) / Math.max(120, rect.width);
    const dy = (e.clientY - dragRef.current.y) / Math.max(120, rect.height);
    const sensitivity = 1.15 / Math.max(1, options.zoom * 0.6);
    setOptions((prev) => ({
      ...prev,
      panX: Math.max(0, Math.min(1, dragRef.current!.startPanX - dx * sensitivity)),
      panY: Math.max(0, Math.min(1, dragRef.current!.startPanY - dy * sensitivity)),
    }));
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const triggerAuto = useCallback(
    (blob: Blob, name: string, phase: ScanGatePhase = "passport") => {
      if (!autoDownload) {
        // Explicit download action still proceeds so users never lose clicks
      }
      const exec = () => {
        const url = URL.createObjectURL(blob);
        triggerDownload(url, name);
        window.setTimeout(() => URL.revokeObjectURL(url), 1800);
      };
      if (onRunScan) onRunScan(phase, exec, name);
      else exec();
    },
    [autoDownload, onRunScan]
  );

  const handleDownloadTile = async () => {
    if (!sourceFile || !sourceUrl || busy) return;
    setBusy(true);
    try {
      const canvas = await renderPassportTileCanvas(sourceUrl, options);
      const blob = await canvasToBlob(canvas, options.format, options.quality);
      const ext = options.format === "jpeg" ? "jpg" : "png";
      triggerAuto(
        blob,
        `${sanitizeFileName(stripExtension(sourceFile.name))}-passport-${targetDims.widthMm}x${targetDims.heightMm}mm.${ext}`
      );
      onNotify(c.doneTile(formatBytes(blob.size)), "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Export failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadSheet = async () => {
    if (!sourceFile || !sourceUrl || options.sheet === "none" || busy) return;
    setBusy(true);
    try {
      const { canvas, layout } = await renderPassportSheetCanvas(
        sourceUrl,
        options,
        options.sheet,
        options.dpi
      );
      const blob = await canvasToBlob(canvas, options.format, options.quality);
      const ext = options.format === "jpeg" ? "jpg" : "png";
      triggerAuto(
        blob,
        `${sanitizeFileName(stripExtension(sourceFile.name))}-${options.sheet}-${layout.renderedCopies}x-${options.dpi}dpi.${ext}`
      );
      onNotify(c.doneSheet(layout.renderedCopies, formatBytes(blob.size)), "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Sheet export failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!sourceFile || !sourceUrl || options.sheet === "none" || busy) return;
    setBusy(true);
    try {
      const sheetId = options.sheet;
      const layout = computePassportSheetLayout(options, sheetId);
      const blob = await exportPassportSheetPdf(sourceUrl, options, sheetId);
      triggerAuto(
        blob,
        `${sanitizeFileName(stripExtension(sourceFile.name))}-passport-${sheetId}-${layout.renderedCopies}x.pdf`
      );
      onNotify(c.donePdf(layout.renderedCopies, formatBytes(blob.size)), "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "PDF export failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handlePrintNow = async () => {
    if (!sourceUrl || busy) return;
    setBusy(true);
    try {
      let dataUrl: string;
      if (options.sheet !== "none") {
        const { canvas } = await renderPassportSheetCanvas(
          sourceUrl,
          options,
          options.sheet,
          options.dpi
        );
        dataUrl = canvas.toDataURL("image/png");
      } else {
        const canvas = await renderPassportTileCanvas(sourceUrl, options);
        dataUrl = canvas.toDataURL("image/png");
      }
      const openPrint = () => {
        setPrintDataUrl(dataUrl);
        window.setTimeout(() => {
          window.print();
        }, 120);
      };
      if (onRunScan) onRunScan("print", openPrint, "Passport print sheet");
      else openPrint();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Print preview failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const optBtn = (active: boolean) =>
    `inline-flex h-8 min-w-0 items-center justify-center rounded-lg border px-2 text-xs font-medium whitespace-nowrap transition-colors ${
      active
        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
        : "border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
    }`;

  const segBtn = (active: boolean) =>
    `flex-1 inline-flex h-8 min-w-0 items-center justify-center rounded-md px-2 text-xs font-medium whitespace-nowrap transition-colors ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  const aspect = targetDims.widthPx / Math.max(1, targetDims.heightPx);
  const printPageWidthMm =
    options.sheet !== "none" ? PRINT_SHEET_SPECS[options.sheet].widthMm : targetDims.widthMm;
  const printPageHeightMm =
    options.sheet !== "none" ? PRINT_SHEET_SPECS[options.sheet].heightMm : targetDims.heightMm;

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 print:hidden">
        {/* Left: Interactive Crop & Live Print Sheet Stage */}
        <div className="space-y-4 lg:col-span-7">
          <div className="surface-luxury rounded-2xl p-4 sm:p-5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFilePick(f);
                e.target.value = "";
              }}
            />

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex w-full max-w-[260px] items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => setActiveView("crop")}
                  className={segBtn(activeView === "crop")}
                >
                  {c.viewCrop}
                </button>
                <button
                  type="button"
                  disabled={options.sheet === "none"}
                  onClick={() => setActiveView("sheet")}
                  className={`${segBtn(activeView === "sheet")} disabled:opacity-40`}
                >
                  {c.viewSheet}
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {targetDims.widthMm.toFixed(1).replace(/\.0$/, "")}×
                  {targetDims.heightMm.toFixed(1).replace(/\.0$/, "")} mm · {targetDims.widthPx}×
                  {targetDims.heightPx} px · {options.dpi} DPI
                </span>
                {sourceUrl && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{c.changePhoto}</span>
                  </button>
                )}
              </div>
            </div>

            {!sourceUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[340px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/40 px-6 py-12 text-center transition-colors hover:border-[var(--ink)]"
              >
                <Upload className="mb-3 h-6 w-6 text-[var(--ink-secondary)]" aria-hidden="true" />
                <span className="text-sm font-medium text-[var(--ink)]">{c.uploadTitle}</span>
                <span className="mt-1.5 text-xs text-[var(--ink-muted)]">{c.uploadSub}</span>
              </button>
            ) : activeView === "crop" ? (
              <div className="space-y-3">
                <div className="flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-5 sm:p-7">
                  <div
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                    className="relative w-full touch-none overflow-hidden rounded-md border border-[var(--border-strong)] shadow-sm cursor-grab active:cursor-grabbing"
                    style={{
                      aspectRatio: `${aspect}`,
                      maxHeight: "420px",
                      maxWidth: aspect >= 1 ? "420px" : `${Math.round(420 * aspect)}px`,
                    }}
                  >
                    <canvas
                      ref={cropCanvasRef}
                      className="block h-full w-full select-none pointer-events-none"
                    />

                    {/* Safe edge framing margin */}
                    {options.showSafeFrame && (
                      <div
                        className="pointer-events-none absolute inset-[6%] border border-dashed border-white/75"
                        aria-hidden="true"
                      />
                    )}

                    {/* Head / eye alignment biometric guides */}
                    {options.showGuide && (
                      <svg
                        viewBox="0 0 100 120"
                        className="pointer-events-none absolute inset-0 h-full w-full"
                        preserveAspectRatio="xMidYMid meet"
                        aria-hidden="true"
                      >
                        {/* Center vertical axis */}
                        <line
                          x1="50"
                          y1="4"
                          x2="50"
                          y2="116"
                          stroke="#ffffff"
                          strokeWidth="0.6"
                          strokeDasharray="2 3"
                          opacity="0.55"
                        />
                        {/* Crown / chin target lines */}
                        <line x1="20" y1="14" x2="80" y2="14" stroke="#38bdf8" strokeWidth="0.7" strokeDasharray="2 2" opacity="0.85" />
                        <line x1="20" y1="84" x2="80" y2="84" stroke="#38bdf8" strokeWidth="0.7" strokeDasharray="2 2" opacity="0.85" />
                        {/* Head oval */}
                        <ellipse
                          cx="50"
                          cy="48"
                          rx="23"
                          ry="31"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1.1"
                          strokeDasharray="3 2.5"
                          opacity="0.9"
                        />
                        {/* Eye alignment horizontal line */}
                        <line
                          x1="10"
                          y1="44"
                          x2="90"
                          y2="44"
                          stroke="#10b981"
                          strokeWidth="1"
                          strokeDasharray="2.5 2"
                          opacity="0.95"
                        />
                        {/* Shoulders curve */}
                        <path
                          d="M 8 120 Q 50 78 92 120"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1"
                          strokeDasharray="3 2.5"
                          opacity="0.65"
                        />
                      </svg>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                  <span>{c.dragHint}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setOptions((prev) => ({
                        ...prev,
                        zoom: 1,
                        panX: 0.5,
                        panY: 0.45,
                        rotationDeg: 0,
                        baseQuarterTurn: 0,
                        brightness: 1.02,
                        contrast: 1.04,
                        bgTintStrength: 0,
                      }))
                    }
                    className="inline-flex items-center gap-1 font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>{c.reset}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4 sm:p-6">
                  {options.sheet !== "none" ? (
                    <canvas
                      ref={sheetCanvasRef}
                      className="max-h-[460px] w-auto max-w-full rounded border border-[var(--border-strong)] bg-white shadow-sm"
                    />
                  ) : (
                    <p className="py-12 text-xs text-[var(--ink-muted)]">{c.emptySheet}</p>
                  )}
                </div>
                {sheetLayout && (
                  <p className="text-center font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                    {PRINT_SHEET_SPECS[options.sheet as Exclude<PrintSheetId, "none">].label} ·{" "}
                    {c.capacityNote(sheetLayout.renderedCopies, sheetLayout.maxCapacity)}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Complete Controls & Direct Print/Export */}
        <aside className="surface-luxury space-y-5 rounded-2xl p-5 lg:col-span-5 lg:sticky lg:top-20">
          {/* Presets */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {c.presetLabel}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "eu-35x45", label: c.eu35x45 },
                  { id: "us-2x2", label: c.us2x2 },
                  { id: "sq-51x51", label: c.sq51x51 },
                  { id: "custom", label: c.custom },
                ] as Array<{ id: PassportPresetId; label: string }>
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setOptions((prev) => ({ ...prev, preset: p.id }))}
                  className={optBtn(options.preset === p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {options.preset === "custom" && (
            <div className="space-y-2.5">
              <div className="inline-flex w-full items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                {(["mm", "px"] as CustomUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() =>
                      setOptions((prev) => ({
                        ...prev,
                        customUnit: u,
                        customWidth: u === "mm" ? 35 : 413,
                        customHeight: u === "mm" ? 45 : 531,
                      }))
                    }
                    className={segBtn(options.customUnit === u)}
                  >
                    {u.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                    {c.width} ({options.customUnit})
                  </label>
                  <input
                    type="number"
                    min={options.customUnit === "mm" ? 10 : 64}
                    max={options.customUnit === "mm" ? 200 : 3000}
                    value={options.customWidth}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, customWidth: Number(e.target.value) || 35 }))
                    }
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                    {c.height} ({options.customUnit})
                  </label>
                  <input
                    type="number"
                    min={options.customUnit === "mm" ? 10 : 64}
                    max={options.customUnit === "mm" ? 200 : 3000}
                    value={options.customHeight}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, customHeight: Number(e.target.value) || 45 }))
                    }
                    className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 font-mono text-xs text-[var(--ink)]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Framing: Zoom + Rotate */}
          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{c.zoom}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {options.zoom.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={3.2}
                step={0.02}
                value={options.zoom}
                onChange={(e) => setOptions((prev) => ({ ...prev, zoom: Number(e.target.value) }))}
                className="range-luxury"
              />
            </div>

            <div className="flex items-end gap-2.5">
              <div className="flex-1">
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.straighten}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {options.rotationDeg.toFixed(1)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={-25}
                  max={25}
                  step={0.5}
                  value={options.rotationDeg}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, rotationDeg: Number(e.target.value) }))
                  }
                  className="range-luxury"
                />
              </div>
              <button
                type="button"
                title={c.rotate90}
                onClick={() =>
                  setOptions((prev) => ({
                    ...prev,
                    baseQuarterTurn: (((prev.baseQuarterTurn + 90) % 360) as 0 | 90 | 180 | 270),
                  }))
                }
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] shrink-0"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>90°</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink-secondary)]">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={options.showGuide}
                  onChange={(e) => setOptions((prev) => ({ ...prev, showGuide: e.target.checked }))}
                  className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                />
                <span>{c.showGuide}</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={options.showSafeFrame}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, showSafeFrame: e.target.checked }))
                  }
                  className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                />
                <span>{c.showSafeFrame}</span>
              </label>
            </div>
          </div>

          {/* Lighting & Background Polish */}
          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
            <p className="text-xs font-medium text-[var(--ink)]">{c.polishSection}</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.brightness}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {Math.round(options.brightness * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.65}
                  max={1.55}
                  step={0.02}
                  value={options.brightness}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, brightness: Number(e.target.value) }))
                  }
                  className="range-luxury"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-[var(--ink-secondary)]">{c.contrast}</span>
                  <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                    {Math.round(options.contrast * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.65}
                  max={1.55}
                  step={0.02}
                  value={options.contrast}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, contrast: Number(e.target.value) }))
                  }
                  className="range-luxury"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[var(--ink-secondary)]">{c.bgColor}</span>
              <div className="flex items-center gap-1.5">
                {BG_SWATCHES.map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    aria-label={sw}
                    onClick={() => setOptions((prev) => ({ ...prev, bgColor: sw }))}
                    className={`h-5 w-5 rounded-full border transition-transform ${
                      options.bgColor.toLowerCase() === sw
                        ? "border-[var(--ink)] scale-110 ring-2 ring-[var(--ink)]/20"
                        : "border-[var(--border-strong)]"
                    }`}
                    style={{ backgroundColor: sw }}
                  />
                ))}
                <input
                  type="color"
                  aria-label={c.bgColor}
                  value={options.bgColor}
                  onChange={(e) => setOptions((prev) => ({ ...prev, bgColor: e.target.value }))}
                  className="h-6 w-6 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent p-0"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{c.bgTint}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {Math.round(options.bgTintStrength * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.42}
                step={0.02}
                value={options.bgTintStrength}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, bgTintStrength: Number(e.target.value) }))
                }
                className="range-luxury"
              />
            </div>
          </div>

          {/* Print Sheet Config */}
          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
            <p className="text-xs font-medium text-[var(--ink)]">{c.sheetSection}</p>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {c.paperSize}
                </label>
                <select
                  value={options.sheet}
                  onChange={(e) => {
                    const next = e.target.value as PrintSheetId;
                    setOptions((prev) => ({ ...prev, sheet: next }));
                    if (next === "none") setActiveView("crop");
                  }}
                  className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)]"
                >
                  <option value="none">{c.singleOnly}</option>
                  {Object.values(PRINT_SHEET_SPECS).map((spec) => (
                    <option key={spec.id} value={spec.id}>
                      {spec.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                  {c.dpi}
                </label>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                  {([150, 300] as PrintDpi[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setOptions((prev) => ({ ...prev, dpi: d }))}
                      className={segBtn(options.dpi === d)}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {options.sheet !== "none" && (
              <>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--ink-secondary)]">
                    {c.copies}
                  </label>
                  <div className="grid grid-cols-5 gap-1">
                    {(["auto", 4, 6, 8, 12] as SheetCopyCount[]).map((cnt) => (
                      <button
                        key={String(cnt)}
                        type="button"
                        onClick={() => {
                          setOptions((prev) => ({ ...prev, copyCount: cnt }));
                          if (sourceUrl) setActiveView("sheet");
                        }}
                        className={optBtn(options.copyCount === cnt)}
                      >
                        {cnt === "auto" ? c.copiesAuto : cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-[var(--ink-secondary)]">{c.gap}</span>
                      <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                        {options.gapMm} mm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.5}
                      value={options.gapMm}
                      onChange={(e) =>
                        setOptions((prev) => ({ ...prev, gapMm: Number(e.target.value) }))
                      }
                      className="range-luxury"
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--ink-secondary)]">
                      <input
                        type="checkbox"
                        checked={options.cutMarks}
                        onChange={(e) =>
                          setOptions((prev) => ({ ...prev, cutMarks: e.target.checked }))
                        }
                        className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                      />
                      <span>{c.cutMarks}</span>
                    </label>
                  </div>
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              {(["png", "jpeg"] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setOptions((prev) => ({ ...prev, format: fmt }))}
                  className={segBtn(options.format === fmt)}
                >
                  {fmt === "jpeg" ? "JPG" : "PNG"}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
            <motion.button
              whileTap={{ scale: 0.985 }}
              type="button"
              disabled={!sourceUrl || busy}
              onClick={handlePrintNow}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 text-sm font-medium text-[var(--canvas)] hover:opacity-92 disabled:opacity-35"
            >
              {busy ? (
                <ProgressRing percent={65} size={18} strokeWidth={2} />
              ) : (
                <Printer className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{c.printNow}</span>
            </motion.button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!sourceUrl || busy}
                onClick={handleDownloadTile}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] disabled:opacity-35 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="truncate">{c.downloadTile}</span>
              </button>
              <button
                type="button"
                disabled={!sourceUrl || options.sheet === "none" || busy}
                onClick={handleDownloadSheet}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] disabled:opacity-35 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="truncate">{c.downloadSheet}</span>
              </button>
            </div>

            {options.sheet !== "none" && (
              <button
                type="button"
                disabled={!sourceUrl || busy}
                onClick={handleDownloadPdf}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] disabled:opacity-35"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{c.downloadPdf}</span>
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Dedicated exact-scale print container shown ONLY during window.print() */}
      {printDataUrl && (
        <div
          className="nagafile-print-root hidden print:block"
          style={{
            width: `${printPageWidthMm}mm`,
            height: `${printPageHeightMm}mm`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={printDataUrl}
            alt="Passport print sheet"
            style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
          />
        </div>
      )}
    </>
  );
}
