"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Eraser, Paintbrush, RotateCcw, Upload } from "lucide-react";
import {
  computeSmartAlphaMask,
  renderBgCompositeBlob,
  type BgReplaceMode,
} from "@/lib/bgRemover";
import { sanitizeFileName, stripExtension, triggerDownload } from "@/lib/utils";
import type { Locale } from "@/lib/i18n";
import type { ScanGatePhase } from "./HolographicScanGate";

interface BackgroundStudioProps {
  locale: Locale;
  onNotify: (msg: string, kind?: "success" | "error" | "info") => void;
  onRunScan?: (phase: ScanGatePhase, action: () => void, label?: string) => void;
}

const BG_COPY: Record<
  Locale,
  {
    upload: string;
    uploadHint: string;
    tolerance: string;
    recompute: string;
    brushMode: string;
    erase: string;
    restore: string;
    brushSize: string;
    bgType: string;
    transparent: string;
    solid: string;
    gradient: string;
    image: string;
    pickBgImage: string;
    exportPng: string;
    exportJpg: string;
    done: string;
    empty: string;
    tip: string;
  }
> = {
  sw: {
    upload: "Pakia picha",
    uploadHint: "JPG · PNG · WEBP",
    tolerance: "Unyeti wa kukata",
    recompute: "Kata upya",
    brushMode: "Boresha kwa brashi",
    erase: "Futa",
    restore: "Rudisha",
    brushSize: "Ukubwa wa brashi",
    bgType: "Mandhari ya nyuma",
    transparent: "Uwazi",
    solid: "Rangi moja",
    gradient: "Gradient",
    image: "Picha",
    pickBgImage: "Chagua picha ya nyuma",
    exportPng: "Pakua PNG",
    exportJpg: "Pakua JPG",
    done: "Picha ya mandhari mpya imepakuliwa.",
    empty: "Pakia picha kuondoa au kubadilisha mandhari ya nyuma.",
    tip: "Buruta kwenye picha kufuta au kurudisha sehemu kwa usahihi.",
  },
  en: {
    upload: "Upload image",
    uploadHint: "JPG · PNG · WEBP",
    tolerance: "Edge sensitivity",
    recompute: "Auto-cut",
    brushMode: "Brush refinement",
    erase: "Erase",
    restore: "Restore",
    brushSize: "Brush size",
    bgType: "Background",
    transparent: "Transparent",
    solid: "Solid",
    gradient: "Gradient",
    image: "Image",
    pickBgImage: "Choose background image",
    exportPng: "Download PNG",
    exportJpg: "Download JPG",
    done: "Background-edited image downloaded.",
    empty: "Upload an image to remove or replace its background.",
    tip: "Paint directly on the canvas to erase or restore fine details.",
  },
  fr: {
    upload: "Importer une image",
    uploadHint: "JPG · PNG · WEBP",
    tolerance: "Sensibilité des bords",
    recompute: "Découpe auto",
    brushMode: "Retouche au pinceau",
    erase: "Effacer",
    restore: "Restaurer",
    brushSize: "Taille du pinceau",
    bgType: "Arrière-plan",
    transparent: "Transparent",
    solid: "Couleur unie",
    gradient: "Dégradé",
    image: "Image",
    pickBgImage: "Choisir un fond",
    exportPng: "Télécharger PNG",
    exportJpg: "Télécharger JPG",
    done: "Image modifiée téléchargée.",
    empty: "Importez une image pour supprimer ou remplacer son fond.",
    tip: "Peignez sur l'image pour effacer ou restaurer les détails.",
  },
};

export function BackgroundStudio({ locale, onNotify, onRunScan }: BackgroundStudioProps) {
  const c = BG_COPY[locale];
  const fileRef = useRef<HTMLInputElement | null>(null);
  const bgFileRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const origImageDataRef = useRef<ImageData | null>(null);
  const maskRef = useRef<Uint8Array | null>(null);
  const drawingRef = useRef(false);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [tolerance, setTolerance] = useState(34);
  const [brushMode, setBrushMode] = useState<"erase" | "restore">("erase");
  const [brushSize, setBrushSize] = useState(28);
  const [bgMode, setBgMode] = useState<BgReplaceMode>("transparent");
  const [solidColor, setSolidColor] = useState("#ffffff");
  const [gradientFrom, setGradientFrom] = useState("#f4f4f5");
  const [gradientTo, setGradientTo] = useState("#27272a");
  const [bgImageUrl, setBgImageUrl] = useState<string | null>(null);
  const [maskVersion, setMaskVersion] = useState(0);

  const redrawPreview = () => {
    const canvas = canvasRef.current;
    const src = sourceCanvasRef.current;
    const orig = origImageDataRef.current;
    const mask = maskRef.current;
    if (!canvas || !src || !orig || !mask) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = src.width;
    canvas.height = src.height;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (bgMode === "solid") {
      ctx.fillStyle = solidColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (bgMode === "gradient") {
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, gradientFrom);
      grad.addColorStop(1, gradientTo);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (bgMode === "image" && bgImageUrl) {
      const img = new Image();
      img.onload = () => {
        const s = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
        const dw = img.naturalWidth * s;
        const dh = img.naturalHeight * s;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
        drawForeground(ctx, orig, mask);
      };
      img.src = bgImageUrl;
      return;
    }

    drawForeground(ctx, orig, mask);
  };

  const drawForeground = (
    ctx: CanvasRenderingContext2D,
    orig: ImageData,
    mask: Uint8Array
  ) => {
    const fg = document.createElement("canvas");
    fg.width = orig.width;
    fg.height = orig.height;
    const fgCtx = fg.getContext("2d");
    if (!fgCtx) return;
    const copy = new Uint8ClampedArray(orig.data);
    for (let i = 0; i < mask.length; i++) {
      copy[i * 4 + 3] = Math.round((copy[i * 4 + 3] * mask[i]) / 255);
    }
    fgCtx.putImageData(new ImageData(copy, orig.width, orig.height), 0, 0);
    ctx.drawImage(fg, 0, 0);
  };

  useEffect(() => {
    if (!sourceFile) return;
    const url = URL.createObjectURL(sourceFile);
    const img = new Image();
    img.onload = () => {
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const offCtx = off.getContext("2d");
      if (!offCtx) return;
      offCtx.drawImage(img, 0, 0, w, h);
      const data = offCtx.getImageData(0, 0, w, h);
      sourceCanvasRef.current = off;
      origImageDataRef.current = data;
      maskRef.current = computeSmartAlphaMask(data, tolerance);
      setMaskVersion((v) => v + 1);
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceFile]);

  useEffect(() => {
    redrawPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maskVersion, bgMode, solidColor, gradientFrom, gradientTo, bgImageUrl]);

  const handleAutoRecut = () => {
    const orig = origImageDataRef.current;
    if (!orig) return;
    maskRef.current = computeSmartAlphaMask(orig, tolerance);
    setMaskVersion((v) => v + 1);
  };

  const paintAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const mask = maskRef.current;
    if (!canvas || !mask) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.round(((clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.round(((clientY - rect.top) / rect.height) * canvas.height);
    const r = Math.max(4, brushSize);
    const rSq = r * r;
    const val = brushMode === "erase" ? 0 : 255;

    for (let dy = -r; dy <= r; dy++) {
      const py = y + dy;
      if (py < 0 || py >= canvas.height) continue;
      for (let dx = -r; dx <= r; dx++) {
        const px = x + dx;
        if (px < 0 || px >= canvas.width) continue;
        if (dx * dx + dy * dy <= rSq) {
          mask[py * canvas.width + px] = val;
        }
      }
    }
    redrawPreview();
  };

  const handleExport = async (format: "png" | "jpeg") => {
    const src = sourceCanvasRef.current;
    const orig = origImageDataRef.current;
    const mask = maskRef.current;
    if (!src || !orig || !mask || !sourceFile) return;

    const blob = await renderBgCompositeBlob(
      src,
      mask,
      orig,
      { mode: bgMode, solidColor, gradientFrom, gradientTo, bgImageUrl },
      format
    );
    const ext = format === "jpeg" ? "jpg" : "png";
    const fileName = `${sanitizeFileName(stripExtension(sourceFile.name))}-bg.${ext}`;
    const exec = () => {
      const url = URL.createObjectURL(blob);
      triggerDownload(url, fileName);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotify(c.done, "success");
    };
    if (onRunScan) onRunScan("bg", exec, fileName);
    else exec();
  };

  const optBtn = (active: boolean) =>
    `inline-flex h-8 min-w-0 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* Canvas Stage */}
      <div className="surface-luxury rounded-2xl p-4 sm:p-5 lg:col-span-7 xl:col-span-8">
        <input
          ref={fileRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              const apply = () => setSourceFile(f);
              if (onRunScan) onRunScan("bg", apply, f.name);
              else apply();
            }
            e.target.value = "";
          }}
        />
        {sourceFile ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-medium text-[var(--ink)]">{sourceFile.name}</span>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{c.upload}</span>
              </button>
            </div>
            <div className="transparency-grid flex items-center justify-center overflow-hidden rounded-xl border border-[var(--border-hairline)] p-3">
              <canvas
                ref={canvasRef}
                onPointerDown={(e) => {
                  drawingRef.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  paintAt(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (drawingRef.current) paintAt(e.clientX, e.clientY);
                }}
                onPointerUp={() => {
                  drawingRef.current = false;
                }}
                className="max-h-[420px] w-auto max-w-full cursor-crosshair rounded touch-none"
              />
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">{c.tip}</p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex min-h-[260px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)]/40 px-6 py-10 text-center transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-subtle)]/70"
          >
            <Upload className="mb-3 h-6 w-6 text-[var(--ink-secondary)]" aria-hidden="true" />
            <span className="text-sm font-medium text-[var(--ink)]">{c.upload}</span>
            <span className="mt-1 text-xs text-[var(--ink-muted)]">{c.empty}</span>
            <span className="mt-2 font-mono text-[11px] text-[var(--ink-muted)]">{c.uploadHint}</span>
          </button>
        )}
      </div>

      {/* Controls */}
      <aside className="surface-luxury space-y-5 rounded-2xl p-5 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--ink-secondary)]">{c.tolerance}</span>
            <span className="font-mono text-[var(--ink-muted)] tabular-nums">{tolerance}</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={8}
              max={85}
              value={tolerance}
              onChange={(e) => setTolerance(Number(e.target.value))}
              className="range-luxury flex-1"
            />
            <button
              type="button"
              disabled={!sourceFile}
              onClick={handleAutoRecut}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] disabled:opacity-40 whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{c.recompute}</span>
            </button>
          </div>
        </div>

        <div className="h-px bg-[var(--border-hairline)]" />

        <div className="space-y-3">
          <span className="block text-xs font-medium text-[var(--ink-secondary)]">
            {c.brushMode}
          </span>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
            <button
              type="button"
              onClick={() => setBrushMode("erase")}
              className={`${optBtn(brushMode === "erase")} gap-1.5`}
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{c.erase}</span>
            </button>
            <button
              type="button"
              onClick={() => setBrushMode("restore")}
              className={`${optBtn(brushMode === "restore")} gap-1.5`}
            >
              <Paintbrush className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{c.restore}</span>
            </button>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="text-[var(--ink-secondary)]">{c.brushSize}</span>
              <span className="font-mono text-[var(--ink-muted)] tabular-nums">{brushSize}px</span>
            </div>
            <input
              type="range"
              min={6}
              max={80}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="range-luxury"
            />
          </div>
        </div>

        <div className="h-px bg-[var(--border-hairline)]" />

        <div className="space-y-3">
          <span className="block text-xs font-medium text-[var(--ink-secondary)]">{c.bgType}</span>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
            {(
              [
                { id: "transparent", label: c.transparent },
                { id: "solid", label: c.solid },
                { id: "gradient", label: c.gradient },
                { id: "image", label: c.image },
              ] as Array<{ id: BgReplaceMode; label: string }>
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setBgMode(m.id)}
                className={optBtn(bgMode === m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          {bgMode === "solid" && (
            <div className="flex items-center gap-2">
              {["#ffffff", "#09090b", "#2563eb", "#059669", "#f4f4f5"].map((col) => (
                <button
                  key={col}
                  type="button"
                  aria-label={col}
                  onClick={() => setSolidColor(col)}
                  className={`h-6 w-6 rounded-full border ${
                    solidColor === col
                      ? "border-[var(--ink)] ring-2 ring-[var(--ink)]/25"
                      : "border-[var(--border-strong)]"
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
              <input
                type="color"
                value={solidColor}
                onChange={(e) => setSolidColor(e.target.value)}
                className="h-6 w-6 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent"
              />
            </div>
          )}

          {bgMode === "gradient" && (
            <div className="flex items-center gap-3 text-xs">
              <input
                type="color"
                value={gradientFrom}
                onChange={(e) => setGradientFrom(e.target.value)}
                className="h-7 w-10 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent"
              />
              <span className="text-[var(--ink-muted)]">→</span>
              <input
                type="color"
                value={gradientTo}
                onChange={(e) => setGradientTo(e.target.value)}
                className="h-7 w-10 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent"
              />
            </div>
          )}

          {bgMode === "image" && (
            <div>
              <input
                ref={bgFileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === "string") {
                        const url = reader.result;
                        if (onRunScan) onRunScan("bg", () => setBgImageUrl(url), f.name);
                        else setBgImageUrl(url);
                      }
                    };
                    reader.readAsDataURL(f);
                  }
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => bgFileRef.current?.click()}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--border-strong)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{c.pickBgImage}</span>
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
          <button
            type="button"
            disabled={!sourceFile}
            onClick={() => handleExport("png")}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 text-sm font-medium text-[var(--canvas)] hover:opacity-92 disabled:opacity-35"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{c.exportPng}</span>
          </button>
          <button
            type="button"
            disabled={!sourceFile}
            onClick={() => handleExport("jpeg")}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] disabled:opacity-35"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{c.exportJpg}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
