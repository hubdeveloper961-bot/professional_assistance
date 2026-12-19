"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Download, Moon, RotateCcw, Upload } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import {
  DEFAULT_ENHANCE_OPTIONS,
  ENHANCE_PRESETS,
  enhanceImageToBlob,
  processImageDataNightEnhance,
  type DocRescueMode,
  type EnhancePresetId,
  type NightEnhanceOptions,
} from "@/lib/imageEnhance";
import { formatBytes, sanitizeFileName, stripExtension, triggerDownload } from "@/lib/utils";
import { ProgressRing } from "./ProgressRing";
import type { ScanGatePhase } from "./HolographicScanGate";

interface NightEnhanceStudioProps {
  locale: Locale;
  onNotify: (msg: string, kind?: "success" | "error" | "info") => void;
  onRunScan?: (phase: ScanGatePhase, action: () => void, label?: string) => void;
}

const COPY: Record<
  Locale,
  {
    uploadTitle: string;
    uploadSub: string;
    changePhoto: string;
    before: string;
    after: string;
    splitAria: string;
    presetsLabel: string;
    presetNight: string;
    presetDeep: string;
    presetDoc: string;
    presetOcr: string;
    reset: string;
    exposure: string;
    shadows: string;
    gamma: string;
    denoise: string;
    sharpen: string;
    warmth: string;
    saturation: string;
    docSection: string;
    docOff: string;
    docScan: string;
    docBw: string;
    docThreshold: string;
    docContrast: string;
    format: string;
    exportBtn: string;
    working: string;
    done: (size: string) => string;
  }
> = {
  sw: {
    uploadTitle: "Pakia picha ya usiku au maandishi hafifu",
    uploadSub: "JPG, PNG, au WEBP — inaboreshwa moja kwa moja kwenye kivinjari.",
    changePhoto: "Badili picha",
    before: "Kabla",
    after: "Baada",
    splitAria: "Sogeza kulinganisha kabla na baada",
    presetsLabel: "Malengo ya haraka",
    presetNight: "Picha Usiku",
    presetDeep: "Giza Kali",
    presetDoc: "Okoa Maandishi",
    presetOcr: "OCR Nyeusi/Nyeupe",
    reset: "Rudisha",
    exposure: "Mwangaza (EV)",
    shadows: "Fufua vivuli",
    gamma: "Gamma",
    denoise: "Ondoa chenga (Denoise)",
    sharpen: "Ukali wa kingo",
    warmth: "Joto la rangi",
    saturation: "Rangi",
    docSection: "Okoa Hati & Maandishi (OCR-Ready)",
    docOff: "Hapana",
    docScan: "Scan Safi",
    docBw: "B&W OCR",
    docThreshold: "Kiwango cha wino",
    docContrast: "Tofauti ya maandishi",
    format: "Muundo wa kupakua",
    exportBtn: "Boresha na pakua",
    working: "Inaboresha…",
    done: (size) => `Picha iliyoboreshwa imepakuliwa (${size}).`,
  },
  en: {
    uploadTitle: "Upload a dark photo or faint night document",
    uploadSub: "JPG, PNG, or WEBP — enhanced 100% locally in your browser.",
    changePhoto: "Change photo",
    before: "Before",
    after: "After",
    splitAria: "Drag to compare before and after",
    presetsLabel: "Quick recovery presets",
    presetNight: "Night Photo",
    presetDeep: "Deep Dark",
    presetDoc: "Text Rescue",
    presetOcr: "OCR Crisp B&W",
    reset: "Reset",
    exposure: "Exposure lift (EV)",
    shadows: "Shadow recovery",
    gamma: "Gamma lift",
    denoise: "Luminance denoise",
    sharpen: "Edge sharpening",
    warmth: "Color warmth",
    saturation: "Saturation",
    docSection: "Document & Text Rescue (OCR-Ready)",
    docOff: "Off",
    docScan: "Clean Scan",
    docBw: "OCR B&W",
    docThreshold: "Ink threshold",
    docContrast: "Text contrast",
    format: "Output format",
    exportBtn: "Enhance & download",
    working: "Enhancing…",
    done: (size) => `Enhanced image downloaded (${size}).`,
  },
  fr: {
    uploadTitle: "Importer une photo sombre ou un texte de nuit",
    uploadSub: "JPG, PNG ou WEBP — amélioration 100% locale dans le navigateur.",
    changePhoto: "Changer la photo",
    before: "Avant",
    after: "Après",
    splitAria: "Glisser pour comparer avant et après",
    presetsLabel: "Préréglages rapides",
    presetNight: "Photo Nuit",
    presetDeep: "Nuit Profonde",
    presetDoc: "Sauver Texte",
    presetOcr: "OCR N&B Net",
    reset: "Réinit.",
    exposure: "Exposition (EV)",
    shadows: "Ombres",
    gamma: "Gamma",
    denoise: "Réduction du bruit",
    sharpen: "Netteté des bords",
    warmth: "Température",
    saturation: "Saturation",
    docSection: "Sauvetage Document & Texte (OCR)",
    docOff: "Désactivé",
    docScan: "Scan Net",
    docBw: "OCR N&B",
    docThreshold: "Seuil d'encre",
    docContrast: "Contraste texte",
    format: "Format d'export",
    exportBtn: "Améliorer et télécharger",
    working: "Amélioration…",
    done: (size) => `Image améliorée téléchargée (${size}).`,
  },
};

export function NightEnhanceStudio({ locale, onNotify, onRunScan }: NightEnhanceStudioProps) {
  const c = COPY[locale];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const splitBoxRef = useRef<HTMLDivElement | null>(null);
  const baseImageDataRef = useRef<ImageData | null>(null);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);
  const [options, setOptions] = useState<NightEnhanceOptions>(DEFAULT_ENHANCE_OPTIONS);
  const [splitPct, setSplitPct] = useState(50);
  const [format, setFormat] = useState<"png" | "jpeg" | "webp">("png");
  const [busy, setBusy] = useState(false);

  const beforeUrlRef = useRef<string | null>(null);
  const afterUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (beforeUrlRef.current) URL.revokeObjectURL(beforeUrlRef.current);
      if (afterUrlRef.current) URL.revokeObjectURL(afterUrlRef.current);
    };
  }, []);

  // Load downscaled working copy for crisp interactive preview
  const handleFilePick = (file: File) => {
    if (beforeUrlRef.current) URL.revokeObjectURL(beforeUrlRef.current);
    const url = URL.createObjectURL(file);
    beforeUrlRef.current = url;
    setSourceFile(file);
    setBeforeUrl(url);
    setSplitPct(50);

    const img = new Image();
    img.onload = () => {
      const maxSide = 900;
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, w, h);
      baseImageDataRef.current = ctx.getImageData(0, 0, w, h);
      // Trigger initial enhanced render
      setOptions((prev) => ({ ...prev }));
    };
    img.src = url;
  };

  // Debounced live preview recomputation
  useEffect(() => {
    if (!baseImageDataRef.current || !sourceFile) return;
    const timer = window.setTimeout(() => {
      const base = baseImageDataRef.current;
      if (!base) return;
      const enhanced = processImageDataNightEnhance(base, options);
      const canvas = document.createElement("canvas");
      canvas.width = enhanced.width;
      canvas.height = enhanced.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.putImageData(enhanced, 0, 0);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        if (afterUrlRef.current) URL.revokeObjectURL(afterUrlRef.current);
        afterUrlRef.current = url;
        setAfterUrl(url);
      }, "image/png");
    }, 60);
    return () => window.clearTimeout(timer);
  }, [options, sourceFile]);

  const applyPreset = (id: Exclude<EnhancePresetId, "custom">) => {
    setOptions((prev) => ({ ...prev, preset: id, ...ENHANCE_PRESETS[id] }));
  };

  const resetAll = () => {
    setOptions({
      preset: "custom",
      exposureEv: 0,
      shadows: 0,
      gamma: 1,
      denoise: 0,
      sharpen: 0,
      saturation: 1,
      warmth: 0,
      docMode: "off",
      docThreshold: 0.14,
      docContrast: 1.5,
    });
  };

  const handleExport = async () => {
    if (!sourceFile || busy) return;
    setBusy(true);
    try {
      const blob = await enhanceImageToBlob(sourceFile, options, format, 0.94);
      const ext = format === "jpeg" ? "jpg" : format;
      const fileName = `${sanitizeFileName(stripExtension(sourceFile.name))}-${
        options.docMode !== "off" ? "doc-rescue" : "night-enhanced"
      }.${ext}`;
      const exec = () => {
        const url = URL.createObjectURL(blob);
        triggerDownload(url, fileName);
        window.setTimeout(() => URL.revokeObjectURL(url), 1800);
        onNotify(c.done(formatBytes(blob.size)), "success");
      };
      if (onRunScan) onRunScan("enhance", exec, fileName);
      else exec();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Enhancement failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleSplitPointer = (clientX: number) => {
    if (!splitBoxRef.current) return;
    const rect = splitBoxRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setSplitPct(Math.max(2, Math.min(98, pct)));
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

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* Left: Before / After Split Slider */}
      <div className="surface-luxury rounded-2xl p-4 sm:p-5 lg:col-span-7">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              if (onRunScan) onRunScan("enhance", () => handleFilePick(f), f.name);
              else handleFilePick(f);
            }
            e.target.value = "";
          }}
        />

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[var(--ink)]">
            {sourceFile ? sourceFile.name : c.presetsLabel}
          </span>
          {beforeUrl && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{c.changePhoto}</span>
            </button>
          )}
        </div>

        {!beforeUrl ? (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[340px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/40 px-6 py-12 text-center hover:border-[var(--ink)]"
          >
            <Moon className="mb-3 h-6 w-6 text-[var(--ink-secondary)]" aria-hidden="true" />
            <span className="text-sm font-medium text-[var(--ink)]">{c.uploadTitle}</span>
            <span className="mt-1.5 text-xs text-[var(--ink-muted)]">{c.uploadSub}</span>
          </button>
        ) : (
          <div className="space-y-3">
            <div
              ref={splitBoxRef}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                handleSplitPointer(e.clientX);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 1) handleSplitPointer(e.clientX);
              }}
              className="relative mx-auto flex max-h-[460px] w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--border-strong)] bg-black/95 touch-none select-none cursor-ew-resize"
            >
              {/* After (Full background layer) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={afterUrl || beforeUrl}
                alt={c.after}
                className="block max-h-[460px] w-full object-contain pointer-events-none"
                draggable={false}
              />

              {/* Before (Clipped overlay layer) */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={beforeUrl}
                  alt={c.before}
                  className="block h-full w-full object-contain"
                  draggable={false}
                />
              </div>

              {/* Split divider line */}
              <div
                className="pointer-events-none absolute inset-y-0 w-[2px] bg-white shadow-[0_0_8px_rgba(0,0,0,0.65)]"
                style={{ left: `${splitPct}%` }}
              >
                <div className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-zinc-900/90 text-[10px] font-medium text-white shadow-md">
                  ↔
                </div>
              </div>

              {/* Quiet corner labels */}
              <span className="pointer-events-none absolute top-3 left-3 rounded bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">
                {c.before}
              </span>
              <span className="pointer-events-none absolute top-3 right-3 rounded bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">
                {c.after}
              </span>
            </div>

            <input
              type="range"
              aria-label={c.splitAria}
              min={2}
              max={98}
              value={Math.round(splitPct)}
              onChange={(e) => setSplitPct(Number(e.target.value))}
              className="range-luxury"
            />
          </div>
        )}
      </div>

      {/* Right: Night Recovery & Document Rescue Controls */}
      <aside className="surface-luxury space-y-5 rounded-2xl p-5 lg:col-span-5 lg:sticky lg:top-20">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-medium text-[var(--ink-secondary)]">
              {c.presetsLabel}
            </label>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{c.reset}</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset("night-photo")}
              className={optBtn(options.preset === "night-photo")}
            >
              {c.presetNight}
            </button>
            <button
              type="button"
              onClick={() => applyPreset("deep-dark")}
              className={optBtn(options.preset === "deep-dark")}
            >
              {c.presetDeep}
            </button>
            <button
              type="button"
              onClick={() => applyPreset("doc-rescue")}
              className={optBtn(options.preset === "doc-rescue")}
            >
              {c.presetDoc}
            </button>
            <button
              type="button"
              onClick={() => applyPreset("ocr-bw")}
              className={optBtn(options.preset === "ocr-bw")}
            >
              {c.presetOcr}
            </button>
          </div>
        </div>

        {/* Low-Light Tone Controls */}
        <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
          <div>
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="text-[var(--ink-secondary)]">{c.exposure}</span>
              <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                {options.exposureEv >= 0 ? "+" : ""}
                {options.exposureEv.toFixed(2)} EV
              </span>
            </div>
            <input
              type="range"
              min={-0.5}
              max={2.4}
              step={0.05}
              value={options.exposureEv}
              onChange={(e) =>
                setOptions((p) => ({ ...p, preset: "custom", exposureEv: Number(e.target.value) }))
              }
              className="range-luxury"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="text-[var(--ink-secondary)]">{c.shadows}</span>
              <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                {options.shadows}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={options.shadows}
              onChange={(e) =>
                setOptions((p) => ({ ...p, preset: "custom", shadows: Number(e.target.value) }))
              }
              className="range-luxury"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="text-[var(--ink-secondary)]">{c.gamma}</span>
              <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                {options.gamma.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.6}
              max={2.2}
              step={0.02}
              value={options.gamma}
              onChange={(e) =>
                setOptions((p) => ({ ...p, preset: "custom", gamma: Number(e.target.value) }))
              }
              className="range-luxury"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{c.denoise}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {options.denoise}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={2}
                value={options.denoise}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, preset: "custom", denoise: Number(e.target.value) }))
                }
                className="range-luxury"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{c.sharpen}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {options.sharpen}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={2}
                value={options.sharpen}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, preset: "custom", sharpen: Number(e.target.value) }))
                }
                className="range-luxury"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{c.warmth}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {options.warmth}
                </span>
              </div>
              <input
                type="range"
                min={-40}
                max={40}
                step={1}
                value={options.warmth}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, preset: "custom", warmth: Number(e.target.value) }))
                }
                className="range-luxury"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{c.saturation}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {Math.round(options.saturation * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1.8}
                step={0.05}
                value={options.saturation}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, preset: "custom", saturation: Number(e.target.value) }))
                }
                className="range-luxury"
              />
            </div>
          </div>
        </div>

        {/* Document / Text Rescue */}
        <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
          <p className="text-xs font-medium text-[var(--ink)]">{c.docSection}</p>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
            {(
              [
                { id: "off", label: c.docOff },
                { id: "scan", label: c.docScan },
                { id: "ocr-bw", label: c.docBw },
              ] as Array<{ id: DocRescueMode; label: string }>
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setOptions((p) => ({ ...p, preset: "custom", docMode: m.id }))}
                className={segBtn(options.docMode === m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          {options.docMode === "ocr-bw" && (
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{c.docThreshold}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {Math.round(options.docThreshold * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.05}
                max={0.32}
                step={0.01}
                value={options.docThreshold}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, docThreshold: Number(e.target.value) }))
                }
                className="range-luxury"
              />
            </div>
          )}

          {options.docMode === "scan" && (
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-[var(--ink-secondary)]">{c.docContrast}</span>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {options.docContrast.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.05}
                value={options.docContrast}
                onChange={(e) =>
                  setOptions((p) => ({ ...p, docContrast: Number(e.target.value) }))
                }
                className="range-luxury"
              />
            </div>
          )}
        </div>

        {/* Format & Auto-Download */}
        <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
            {(["png", "jpeg", "webp"] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={segBtn(format === fmt)}
              >
                {fmt === "jpeg" ? "JPG" : fmt.toUpperCase()}
              </button>
            ))}
          </div>

          <motion.button
            whileTap={{ scale: 0.985 }}
            type="button"
            disabled={!sourceFile || busy}
            onClick={handleExport}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 text-sm font-medium text-[var(--canvas)] hover:opacity-92 disabled:opacity-35"
          >
            {busy ? (
              <>
                <ProgressRing percent={70} size={18} strokeWidth={2} />
                <span>{c.working}</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{c.exportBtn}</span>
              </>
            )}
          </motion.button>
        </div>
      </aside>
    </div>
  );
}
