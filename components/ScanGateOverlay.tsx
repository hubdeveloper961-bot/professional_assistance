"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FastForward, ShieldCheck } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { NagaFileLogo } from "./NagaFileLogo";

export type ScanGatePhase =
  | "upload"
  | "video"
  | "audio"
  | "queue"
  | "convert"
  | "compress"
  | "ocr"
  | "bg"
  | "enhance"
  | "passport"
  | "grid"
  | "creative"
  | "qr"
  | "print"
  | "download";

export interface HolographicScanGateProps {
  open: boolean;
  phase: ScanGatePhase;
  label?: string;
  durationMs?: number;
  locale: Locale;
  onComplete: () => void;
  onSkip: () => void;
}

interface StageCopy {
  title: string;
  sub: string;
}

const SCAN_COMMON: Record<Locale, { localBadge: string; skip: string }> = {
  en: {
    localBadge: "Local browser processing · Zero upload",
    skip: "Skip scan",
  },
  sw: {
    localBadge: "Uchakataji wa ndani · Faragha kamili",
    skip: "Ruka ukaguzi",
  },
  fr: {
    localBadge: "Traitement local · Sans envoi serveur",
    skip: "Passer l'analyse",
  },
};

const STAGE_COPY: Record<Locale, Record<ScanGatePhase, StageCopy>> = {
  en: {
    upload: {
      title: "Scanning files locally",
      sub: "Checking formats, dimensions, and smart routing on your device.",
    },
    video: {
      title: "Scanning video stream",
      sub: "Inspecting resolution, frame rate, and codec readiness locally.",
    },
    audio: {
      title: "Scanning audio track",
      sub: "Analyzing waveform levels, noise floor, and channel profile.",
    },
    queue: {
      title: "Verifying queue order",
      sub: "Confirming sequence, layout overrides, and file integrity.",
    },
    convert: {
      title: "Verifying layout & conversion",
      sub: "Preparing page geometry, fonts, and embedded assets locally.",
    },
    compress: {
      title: "Optimizing target size",
      sub: "Balancing crisp visual clarity against your compression target.",
    },
    ocr: {
      title: "Scanning document text",
      sub: "Preparing image contrast and language pack for recognition.",
    },
    bg: {
      title: "Analyzing edge contours",
      sub: "Mapping foreground separation and backdrop layer locally.",
    },
    enhance: {
      title: "Calibrating low-light recovery",
      sub: "Balancing shadows, noise reduction, and text legibility.",
    },
    passport: {
      title: "Verifying passport framing",
      sub: "Checking exact millimeter ratio, DPI density, and cut marks.",
    },
    grid: {
      title: "Verifying print grid layout",
      sub: "Aligning cells, margins, captions, and page overflow.",
    },
    creative: {
      title: "Rendering creative canvas",
      sub: "Composing typography, layers, frames, and export resolution.",
    },
    qr: {
      title: "Generating scannable QR",
      sub: "Verifying payload structure and error correction matrix.",
    },
    print: {
      title: "Preparing print sheet",
      sub: "Locking DPI, margins, and crisp cut guides for printing.",
    },
    download: {
      title: "Preparing export",
      sub: "Verifying final integrity and unlocking instant download.",
    },
  },
  sw: {
    upload: {
      title: "Inakagua faili ndani ya kifaa",
      sub: "Inatambua aina, vipimo na mpangilio bora bila kupakia kwenye seva.",
    },
    video: {
      title: "Inakagua mkondo wa video",
      sub: "Inahakiki ukubwa wa picha, fremu, na codec ndani ya kivinjari.",
    },
    audio: {
      title: "Inakagua sauti",
      sub: "Inachambua mawimbi ya sauti, kelele za nyuma, na ubora.",
    },
    queue: {
      title: "Inahakiki mpangilio wa orodha",
      sub: "Inathibitisha mfuatano wa faili na mipangilio ya kila ukurasa.",
    },
    convert: {
      title: "Inahakiki muundo na ugeuzaji",
      sub: "Inaandaa mpangilio wa kurasa, fonti, na vipengele ndani ya kifaa.",
    },
    compress: {
      title: "Inaboresha ukubwa wa faili",
      sub: "Inasawazisha ubora wa muonekano na lengo lako la ubanaji.",
    },
    ocr: {
      title: "Inakagua maandishi ya hati",
      sub: "Inaandaa mwanga wa picha na pakiti ya lugha kwa OCR.",
    },
    bg: {
      title: "Inatambua kingo za picha",
      sub: "Inatenga mbele na mandhari ya nyuma moja kwa moja kwenye kivinjari.",
    },
    enhance: {
      title: "Inarekebisha mwanga hafifu",
      sub: "Inasawazisha vivuli, chenga, na uwazi wa maandishi.",
    },
    passport: {
      title: "Inahakiki vipimo vya pasipoti",
      sub: "Inakagua uwiano wa mm, DPI, na alama za kukata.",
    },
    grid: {
      title: "Inahakiki mpangilio wa gridi",
      sub: "Inapanga seli, pambizo, maelezo, na kurasa nyingi.",
    },
    creative: {
      title: "Inaunda ubunifu wa mwisho",
      sub: "Inakusanya maandishi, tabaka, fremu, na ubora wa kupakua.",
    },
    qr: {
      title: "Inatengeneza QR Code",
      sub: "Inahakiki data na kiwango cha kurekebisha makosa kwa usomaji mzuri.",
    },
    print: {
      title: "Inaandaa karatasi ya kuchapa",
      sub: "Inafunga DPI, pambizo, na mistari ya kukata kwa print safi.",
    },
    download: {
      title: "Inaandaa upakuaji",
      sub: "Inahakiki muundo na ubora wa mwisho kabla ya kuhifadhi.",
    },
  },
  fr: {
    upload: {
      title: "Analyse locale des fichiers",
      sub: "Vérification des formats, dimensions et réglages sur votre appareil.",
    },
    video: {
      title: "Analyse du flux vidéo",
      sub: "Contrôle de la résolution, de la cadence et du codec en local.",
    },
    audio: {
      title: "Analyse de la piste audio",
      sub: "Mesure du niveau sonore, du bruit de fond et de la dynamique.",
    },
    queue: {
      title: "Vérification de l'ordre",
      sub: "Validation de la séquence, des mises en page et de l'intégrité.",
    },
    convert: {
      title: "Vérification de la conversion",
      sub: "Préparation des pages, polices et médias dans le navigateur.",
    },
    compress: {
      title: "Optimisation de la taille",
      sub: "Équilibre entre netteté visuelle et cible de compression.",
    },
    ocr: {
      title: "Analyse du texte",
      sub: "Préparation du contraste et du module de langue OCR.",
    },
    bg: {
      title: "Détection des contours",
      sub: "Séparation du sujet et de l'arrière-plan en local.",
    },
    enhance: {
      title: "Calibration basse lumière",
      sub: "Équilibrage des ombres, réduction du bruit et netteté du texte.",
    },
    passport: {
      title: "Vérification du cadrage passeport",
      sub: "Contrôle des dimensions mm, du DPI et des repères de coupe.",
    },
    grid: {
      title: "Vérification de la grille",
      sub: "Alignement des cases, marges, légendes et sauts de page.",
    },
    creative: {
      title: "Rendu du visuel créatif",
      sub: "Assemblage de la typographie, des calques et du format d'export.",
    },
    qr: {
      title: "Génération du QR Code",
      sub: "Vérification du contenu et de la correction d'erreurs.",
    },
    print: {
      title: "Préparation de l'impression",
      sub: "Réglage DPI, marges et repères de découpe haute précision.",
    },
    download: {
      title: "Préparation de l'export",
      sub: "Contrôle final de l'intégrité avant le téléchargement.",
    },
  },
};

export function HolographicScanGate({
  open,
  phase,
  label,
  durationMs = 1350,
  locale,
  onComplete,
  onSkip,
}: HolographicScanGateProps) {
  const common = SCAN_COMMON[locale];
  const stage = STAGE_COPY[locale][phase] ?? STAGE_COPY[locale].upload;
  const [progress, setProgress] = useState(0);
  const completedRef = useRef(false);

  useEffect(() => {
    if (!open) {
      completedRef.current = false;
      return;
    }

    completedRef.current = false;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setProgress(pct);
      if (elapsed >= durationMs) {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      completedRef.current = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [open, phase, label, durationMs, onComplete]);

  const title = stage.title;
  const subtitle = label || stage.sub;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key={`scan-gate-${phase}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm print:hidden"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            {/* Holographic scan viewport */}
            <div className="relative flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]">
              <div className="holo-grid absolute inset-0 opacity-90" />

              {/* Animated prism scan beam (compositor-only transform) */}
              <div
                aria-hidden="true"
                className="holo-scan-beam pointer-events-none absolute inset-x-0 top-0 h-11"
                style={{
                  background:
                    "linear-gradient(180deg, transparent 0%, rgba(120,150,235,0.20) 58%, rgba(95,205,205,0.42) 94%, rgba(255,255,255,0.88) 100%)",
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

            {/* Stage copy */}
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

            {/* Privacy note + Skip scan */}
            <div className="mt-4 flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[var(--ink-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{common.localBadge}</span>
              </span>

              <button
                type="button"
                onClick={() => {
                  if (!completedRef.current) {
                    completedRef.current = true;
                    onSkip();
                  }
                }}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] whitespace-nowrap"
              >
                <FastForward className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{common.skip}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { HolographicScanGate as ScanGateOverlay };
