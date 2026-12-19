"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Upload, X } from "lucide-react";
import type { BrandConfig } from "@/lib/brand";
import type { ExtraToolCopy } from "@/lib/toolCopy";

interface BrandLogoModalProps {
  open: boolean;
  onClose: () => void;
  brand: BrandConfig;
  onUpdateBrand: (next: BrandConfig) => void;
  onResetBrand: () => void;
  extra: ExtraToolCopy;
}

export function BrandLogoModal({
  open,
  onClose,
  brand,
  onUpdateBrand,
  onResetBrand,
  extra,
}: BrandLogoModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [pathInput, setPathInput] = useState(
    brand.logoSrc && !brand.logoSrc.startsWith("data:") ? brand.logoSrc : ""
  );
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File) => {
    setError(null);
    if (file.size > 1_500_000) {
      setError(extra.brand.tooLarge);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onUpdateBrand({ ...brand, logoSrc: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const applyPath = () => {
    setError(null);
    const trimmed = pathInput.trim();
    if (!trimmed) return;
    onUpdateBrand({ ...brand, logoSrc: trimmed });
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="brand-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] shadow-2xl overflow-hidden"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-5 py-4">
              <div>
                <h2
                  id="brand-modal-title"
                  className="font-display text-base font-semibold tracking-tight text-[var(--ink)]"
                >
                  {extra.brand.modalTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {extra.brand.modalSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={extra.brand.close}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {/* Live Preview */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-3">
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  {extra.brand.previewLabel}
                </span>
                <div className="flex items-center gap-2.5">
                  {brand.logoSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={brand.logoSrc}
                      alt="NagaFile custom logo"
                      className="h-7 w-7 rounded-md object-contain bg-[var(--surface)] border border-[var(--border-hairline)] p-0.5"
                    />
                  ) : (
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--ink)] text-[var(--canvas)] font-display text-xs font-bold">
                      N
                    </span>
                  )}
                  <span className="font-display text-sm font-semibold text-[var(--ink)]">
                    NagaFile
                  </span>
                </div>
              </div>

              {/* Upload button */}
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".png,.svg,.webp,image/png,image/svg+xml,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                    e.target.value = "";
                  }}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--canvas)] px-4 py-3.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>{extra.brand.uploadLabel}</span>
                </button>
                <p className="mt-1.5 text-center text-[11px] text-[var(--ink-muted)]">
                  {extra.brand.uploadHint}
                </p>
                {error && (
                  <p className="mt-1.5 text-center text-xs text-red-600 dark:text-red-400">
                    {error}
                  </p>
                )}
              </div>

              {/* Local path input */}
              <div>
                <label
                  htmlFor="brand-logo-path"
                  className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  {extra.brand.pathLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    id="brand-logo-path"
                    type="text"
                    value={pathInput}
                    onChange={(e) => setPathInput(e.target.value)}
                    placeholder={extra.brand.pathPlaceholder}
                    className="h-9 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 font-mono text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15"
                  />
                  <button
                    type="button"
                    onClick={applyPath}
                    className="inline-flex h-9 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0"
                  >
                    {extra.brand.applyPath}
                  </button>
                </div>
              </div>

              <div className="h-px bg-[var(--border-hairline)]" />

              {/* Optional export watermark toggle */}
              <div className="space-y-3">
                <label className="flex cursor-pointer items-start gap-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={brand.watermarkExports}
                    disabled={!brand.logoSrc}
                    onChange={(e) =>
                      onUpdateBrand({ ...brand, watermarkExports: e.target.checked })
                    }
                    className="mt-0.5 h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100 disabled:opacity-40"
                  />
                  <span>
                    <span className="block font-medium text-[var(--ink)]">
                      {extra.brand.watermarkToggle}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-[var(--ink-muted)]">
                      {extra.brand.watermarkHint}
                    </span>
                  </span>
                </label>

                {brand.watermarkExports && brand.logoSrc && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-[var(--ink-secondary)]">{extra.brand.opacity}</span>
                      <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                        {Math.round(brand.watermarkOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.08}
                      max={0.6}
                      step={0.02}
                      value={brand.watermarkOpacity}
                      onChange={(e) =>
                        onUpdateBrand({
                          ...brand,
                          watermarkOpacity: Number(e.target.value),
                        })
                      }
                      className="range-luxury"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  setPathInput("");
                  setError(null);
                  onResetBrand();
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{extra.brand.resetDefault}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 items-center rounded-lg bg-[var(--ink)] px-4 text-xs font-medium text-[var(--canvas)] hover:opacity-90"
              >
                {extra.brand.close}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
