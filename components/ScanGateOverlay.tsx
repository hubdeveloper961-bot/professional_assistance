"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FastForward, ShieldCheck } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { NagaFileLogo } from "./NagaFileLogo";

export type ScanGatePhase = "upload" | "download";

interface ScanGateOverlayProps {
  open: boolean;
  phase: ScanGatePhase;
  label?: string;
  durationMs?: number;
  locale: Locale;
  onComplete: () => void;
  onSkip: () => void;
}

const SCAN_COPY: Record<
  Locale,
  {
    uploadTitle: string;
    uploadSub: string;
    downloadTitle: string;
    downloadSub: string;
    localBadge: string;
    skip: string;
  }
> = {
  sw: {
    uploadTitle: "Inakagua faili ndani ya kifaa",
    uploadSub: "Inatambua aina, vipimo na mpangilio bora bila kupakia kwenye seva.",
    downloadTitle: "Inaandaa na kufungua upakuaji",
    downloadSub: "Inahakiki muundo na ubora wa mwisho kabla ya kuhifadhi kwenye kifaa.",
    localBadge: "Uchakataji wa ndani · Faragha kamili",
    skip: "Ruka ukaguzi",
  },
  en: {
    uploadTitle: "Scanning files locally",
    uploadSub: "Checking formats, dimensions, and smart routing on your device.",
    downloadTitle: "Preparing secure export",
    downloadSub: "Verifying final integrity and layout before unlocking download.",
    localBadge: "Local browser processing · Zero upload",
    skip: "Skip scan",
  },
  fr: {
    uploadTitle: "Analyse locale des fichiers",
    uploadSub: "Vérification des formats, dimensions et réglages sur votre appareil.",
    downloadTitle: "Préparation de l'export sécurisé",
    downloadSub: "Contrôle final de l'intégrité avant le téléchargement.",
    localBadge: "Traitement local · Sans envoi serveur",
    skip: "Passer l'analyse",
  },
};

/**
 * Luxury Holographic Upload / Download Scan Gate Overlay.
 * Runs a smooth 60fps timed sweep (~1.6s) and unlocks automatically,
 * with a crisp 1-click "Skip scan" action for power users.
 */
export function ScanGateOverlay({
  open,
  phase,
  label,
  durationMs = 1550,
  locale,
  onComplete,
  onSkip,
}: ScanGateOverlayProps) {
  const copy = SCAN_COPY[locale];
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!open) return;

    const start = performance.now();
    let rafId = 0;
    let done = false;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setProgress(pct);
      if (elapsed >= durationMs) {
        if (!done) {
          done = true;
          onComplete();
        }
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      done = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [open, durationMs, onComplete]);

  const title = phase === "upload" ? copy.uploadTitle : copy.downloadTitle;
  const subtitle = label || (phase === "upload" ? copy.uploadSub : copy.downloadSub);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key={`scan-gate-${phase}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm print:hidden"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            {/* Holographic scan viewport */}
            <div className="relative h-28 w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] flex items-center justify-center">
              <div className="holo-grid absolute inset-0 opacity-90" />

              {/* Animated prism scan beam (compositor-only transform) */}
              <div
                aria-hidden="true"
                className="holo-scan-beam pointer-events-none absolute inset-x-0 top-0 h-10"
                style={{
                  background:
                    "linear-gradient(180deg, transparent 0%, rgba(120,150,235,0.22) 60%, rgba(95,205,205,0.42) 96%, rgba(255,255,255,0.85) 100%)",
                }}
              />

              {/* Subtle reticle corner marks */}
              <span className="absolute top-2.5 left-2.5 h-3 w-3 border-t border-l border-[var(--ink)]/35" />
              <span className="absolute top-2.5 right-2.5 h-3 w-3 border-t border-r border-[var(--ink)]/35" />
              <span className="absolute bottom-2.5 left-2.5 h-3 w-3 border-b border-l border-[var(--ink)]/35" />
              <span className="absolute bottom-2.5 right-2.5 h-3 w-3 border-b border-r border-[var(--ink)]/35" />

              <div className="relative z-10 flex flex-col items-center gap-2">
                <NagaFileLogo size={40} />
                <span className="font-mono text-[11px] font-medium tabular-nums text-[var(--ink)]">
                  {progress}%
                </span>
              </div>
            </div>

            {/* Status prose */}
            <div className="mt-4 text-center">
              <h2 className="font-display text-base font-semibold tracking-tight text-[var(--ink)]">
                {title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {subtitle}
              </p>
            </div>

            {/* Thin progress bar */}
            <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div
                className="h-full origin-left bg-[var(--ink)] transition-transform duration-75 ease-linear"
                style={{ transform: `scaleX(${Math.max(0.02, progress / 100)})` }}
              />
            </div>

            {/* Footer: privacy line + Skip scan button */}
            <div className="mt-4 flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex min-w-0 items-center gap-1.5 text-[var(--ink-muted)] truncate">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{copy.localBadge}</span>
              </span>

              <button
                type="button"
                onClick={onSkip}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] whitespace-nowrap"
              >
                <FastForward className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{copy.skip}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
