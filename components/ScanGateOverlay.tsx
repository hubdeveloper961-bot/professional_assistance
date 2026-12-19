"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minimize2, ShieldCheck } from "lucide-react";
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
  /** Determinate progress (0–100). When null/undefined, renders a smooth indeterminate sweep. */
  progress?: number | null;
  /** High-resolution timestamp (performance.now() or Date.now()) when the real process began. */
  startedAt?: number;
  /** True while an actual asynchronous job is running end-to-end. */
  isLive?: boolean;
  locale: Locale;
  onComplete: () => void;
  /** Safely hides the overlay while letting the underlying process finish and auto-download. */
  onSkip: () => void;
}

interface StageCopy {
  title: string;
  sub: string;
}

const SCAN_COMMON: Record<
  Locale,
  {
    localBadge: string;
    runInBg: string;
    hideOverlay: string;
    workingHint: string;
    elapsedLabel: string;
    longMessages: [string, string, string, string];
  }
> = {
  en: {
    localBadge: "Local browser processing · Zero upload",
    runInBg: "Run in background",
    hideOverlay: "Hide overlay",
    workingHint: "Auto-download stays active when finished.",
    elapsedLabel: "Elapsed",
    longMessages: [
      "May take a while, please wait...",
      "Scanning dense layers...",
      "Optimizing output quality...",
      "Finalizing package...",
    ],
  },
  sw: {
    localBadge: "Uchakataji wa ndani · Faragha kamili",
    runInBg: "Endelea nyuma",
    hideOverlay: "Ficha skrini",
    workingHint: "Upakuaji wa moja kwa moja utafanyika ikikamilika.",
    elapsedLabel: "Muda",
    longMessages: [
      "Inaweza kuchukua muda kidogo, tafadhali subiri...",
      "Inakagua tabaka nzito za faili...",
      "Inaboresha ubora wa matokeo...",
      "Inakamilisha kifurushi chako...",
    ],
  },
  fr: {
    localBadge: "Traitement local · Sans envoi serveur",
    runInBg: "Exécuter en arrière-plan",
    hideOverlay: "Masquer",
    workingHint: "Le téléchargement automatique reste actif à la fin.",
    elapsedLabel: "Écoulé",
    longMessages: [
      "Cela peut prendre un moment, veuillez patienter...",
      "Analyse des couches denses...",
      "Optimisation de la qualité de sortie...",
      "Finalisation du paquet...",
    ],
  },
};

const STAGE_COPY: Record<Locale, Record<ScanGatePhase, StageCopy>> = {
  en: {
    upload: {
      title: "Scanning files locally",
      sub: "Checking formats, dimensions, and smart routing on your device.",
    },
    video: {
      title: "Processing video stream",
      sub: "Inspecting resolution, frame rate, and encoding frames locally.",
    },
    audio: {
      title: "Processing audio track",
      sub: "Analyzing waveform levels, noise floor, and vocal chain locally.",
    },
    queue: {
      title: "Merging & verifying queue",
      sub: "Confirming sequence, layout overrides, and document integrity.",
    },
    convert: {
      title: "Converting files locally",
      sub: "Rendering page geometry, fonts, and embedded assets on your device.",
    },
    compress: {
      title: "Optimizing target size",
      sub: "Balancing crisp visual clarity against your compression target.",
    },
    ocr: {
      title: "Recognizing document text (OCR)",
      sub: "Reading text layers locally with your selected language pack.",
    },
    bg: {
      title: "Processing background cutout",
      sub: "Mapping foreground separation and backdrop composite locally.",
    },
    enhance: {
      title: "Enhancing low-light image",
      sub: "Balancing shadows, noise reduction, and text legibility.",
    },
    passport: {
      title: "Preparing passport & ID photo",
      sub: "Checking exact millimeter ratio, DPI density, and cut marks.",
    },
    grid: {
      title: "Building print grid layout",
      sub: "Aligning cells, margins, captions, and multi-page output.",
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
      title: "Inachakata video",
      sub: "Inahakiki ukubwa wa picha, fremu, na codec ndani ya kivinjari.",
    },
    audio: {
      title: "Inachakata sauti",
      sub: "Inachambua mawimbi ya sauti, kelele za nyuma, na ubora.",
    },
    queue: {
      title: "Inaunganisha na kuhakiki orodha",
      sub: "Inathibitisha mfuatano wa faili na mipangilio ya kila ukurasa.",
    },
    convert: {
      title: "Inageuza faili ndani ya kifaa",
      sub: "Inaandaa mpangilio wa kurasa, fonti, na vipengele ndani ya kivinjari.",
    },
    compress: {
      title: "Inaboresha ukubwa wa faili",
      sub: "Inasawazisha ubora wa muonekano na lengo lako la ubanaji.",
    },
    ocr: {
      title: "Inasoma maandishi (OCR)",
      sub: "Inatambua maandishi ndani ya picha kwa lugha uliyochagua.",
    },
    bg: {
      title: "Inachakata mandhari ya nyuma",
      sub: "Inatenga mbele na mandhari ya nyuma moja kwa moja kwenye kivinjari.",
    },
    enhance: {
      title: "Inarekebisha mwanga hafifu",
      sub: "Inasawazisha vivuli, chenga, na uwazi wa maandishi.",
    },
    passport: {
      title: "Inaandaa picha ya pasipoti",
      sub: "Inakagua uwiano wa mm, DPI, na alama za kukata.",
    },
    grid: {
      title: "Inaandaa mpangilio wa gridi",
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
      title: "Traitement du flux vidéo",
      sub: "Contrôle de la résolution, de la cadence et encodage local.",
    },
    audio: {
      title: "Traitement de la piste audio",
      sub: "Mesure du niveau sonore, du bruit de fond et de la dynamique.",
    },
    queue: {
      title: "Fusion & vérification",
      sub: "Validation de la séquence, des mises en page et de l'intégrité.",
    },
    convert: {
      title: "Conversion locale en cours",
      sub: "Préparation des pages, polices et médias dans le navigateur.",
    },
    compress: {
      title: "Optimisation de la taille",
      sub: "Équilibre entre netteté visuelle et cible de compression.",
    },
    ocr: {
      title: "Reconnaissance de texte (OCR)",
      sub: "Lecture locale du document avec le module de langue choisi.",
    },
    bg: {
      title: "Découpe de l'arrière-plan",
      sub: "Séparation du sujet et du fond directement dans le navigateur.",
    },
    enhance: {
      title: "Amélioration basse lumière",
      sub: "Équilibrage des ombres, réduction du bruit et netteté du texte.",
    },
    passport: {
      title: "Préparation photo passeport",
      sub: "Contrôle des dimensions mm, du DPI et des repères de coupe.",
    },
    grid: {
      title: "Mise en page de la grille",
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
  progress = null,
  startedAt,
  isLive = true,
  locale,
  onSkip,
}: HolographicScanGateProps) {
  const common = SCAN_COMMON[locale];
  const stage = STAGE_COPY[locale][phase] ?? STAGE_COPY[locale].upload;
  const [elapsedSec, setElapsedSec] = useState(0);

  // Live elapsed seconds clock driven by actual job start time
  useEffect(() => {
    if (!open) return;

    const origin = startedAt ?? Date.now();
    const interval = window.setInterval(() => {
      const diff = Math.max(0, (Date.now() - origin) / 1000);
      setElapsedSec(diff);
    }, 100);
    return () => {
      window.clearInterval(interval);
    };
  }, [open, startedAt, phase]);

  // Allow Escape key to safely minimize overlay to background without cancelling
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onSkip();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onSkip]);

  const shownElapsed = open ? elapsedSec : 0;

  // Rotate honest status messages automatically as elapsed duration grows
  let activeSubtitle = label || stage.sub;
  if (shownElapsed >= 30) {
    activeSubtitle = common.longMessages[3];
  } else if (shownElapsed >= 22) {
    activeSubtitle = common.longMessages[2];
  } else if (shownElapsed >= 14) {
    activeSubtitle = common.longMessages[1];
  } else if (shownElapsed >= 7.5) {
    activeSubtitle = common.longMessages[0];
  }

  const hasDeterminate = typeof progress === "number" && Number.isFinite(progress);
  const clampedPct = hasDeterminate
    ? Math.max(0, Math.min(100, Math.round(progress)))
    : null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="live-scan-gate-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          aria-label={stage.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/48 p-4 backdrop-blur-sm print:hidden"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            {/* Holographic scan viewport */}
            <div className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]">
              <div className="holo-grid absolute inset-0 opacity-90" />
              <div className="holo-ticks absolute inset-0 opacity-80" />

              {/* Crisp animated holographic scan beam (compositor-only transform) */}
              <div
                aria-hidden="true"
                className="holo-scan-beam pointer-events-none absolute inset-x-0 top-0 h-12"
                style={{
                  background:
                    "linear-gradient(180deg, transparent 0%, rgba(116,148,232,0.18) 54%, rgba(92,202,206,0.40) 92%, rgba(255,255,255,0.88) 100%)",
                }}
              />

              {/* Architectural reticle corner marks */}
              <span className="absolute top-2.5 left-2.5 h-3 w-3 border-t border-l border-[var(--ink)]/35" />
              <span className="absolute top-2.5 right-2.5 h-3 w-3 border-t border-r border-[var(--ink)]/35" />
              <span className="absolute bottom-2.5 left-2.5 h-3 w-3 border-b border-l border-[var(--ink)]/35" />
              <span className="absolute bottom-2.5 right-2.5 h-3 w-3 border-b border-r border-[var(--ink)]/35" />

              <div className="relative z-10 flex flex-col items-center gap-2">
                <NagaFileLogo size={42} />
                <div className="flex items-center gap-2 font-mono text-[11px] font-medium tabular-nums text-[var(--ink)]">
                  {clampedPct !== null ? <span>{clampedPct}%</span> : null}
                  {clampedPct !== null ? (
                    <span className="text-[var(--ink-muted)]" aria-hidden="true">
                      ·
                    </span>
                  ) : null}
                  <span className="text-[var(--ink-secondary)]">
                    {shownElapsed.toFixed(1)}s
                  </span>
                </div>
              </div>
            </div>

            {/* Stage copy + rotating long-job message */}
            <div className="mt-4 text-center">
              <h2 className="font-display text-base font-semibold tracking-tight text-[var(--ink)]">
                {stage.title}
              </h2>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={activeSubtitle}
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-1 min-h-[2.2rem] text-xs leading-relaxed text-[var(--ink-secondary)]"
                >
                  {activeSubtitle}
                </motion.p>
              </AnimatePresence>
              {label && activeSubtitle !== label && (
                <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--ink-muted)]">
                  {label}
                </p>
              )}
            </div>

            {/* Determinate progress bar OR smooth indeterminate holographic sweep */}
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              {clampedPct !== null ? (
                <div
                  className="h-full origin-left bg-[var(--ink)] transition-transform duration-150 ease-out"
                  style={{ transform: `scaleX(${Math.max(0.03, clampedPct / 100)})` }}
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="scan-indeterminate-bar h-full w-1/2 rounded-full bg-[var(--ink)]"
                />
              )}
            </div>

            {/* Elapsed metadata + Safe Run in Background control */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[var(--ink-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{common.localBadge}</span>
              </span>

              <button
                type="button"
                onClick={onSkip}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] whitespace-nowrap"
              >
                <Minimize2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{isLive ? common.runInBg : common.hideOverlay}</span>
              </button>
            </div>

            <p className="mt-2.5 text-center text-[10.5px] text-[var(--ink-muted)]">
              {common.workingHint}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { HolographicScanGate as ScanGateOverlay };
