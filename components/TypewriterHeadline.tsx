"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useAppState } from "@/components/AppStateProvider";

type Phase = "holding" | "deleting" | "typing" | "waiting";

const TYPE_MS = 34;
const DELETE_MS = 18;
const HOLD_MS = 2700;
const WAIT_MS = 280;

function splitChars(str: string): string[] {
  return Array.from(str);
}

function renderStyledLine(text: string) {
  const token = "NagaFile";
  const idx = text.indexOf(token);
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const after = text.slice(idx + token.length);
  return (
    <>
      {before}
      <span className="nf-brand-gold-emerald">{token}</span>
      {after}
    </>
  );
}

export function TypewriterHeadline() {
  const { locale, t } = useAppState();
  const lines = useMemo(
    () => (t.heroTypewriter?.lines?.length ? t.heroTypewriter.lines : [t.heroTitle]),
    [t.heroTypewriter, t.heroTitle]
  );

  const [lineIndex, setLineIndex] = useState(0);
  const [charCount, setCharCount] = useState(() => splitChars(lines[0]).length);
  const [phase, setPhase] = useState<Phase>("holding");
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Detect prefers-reduced-motion cleanly on client
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    const raf = window.requestAnimationFrame(sync);
    mq.addEventListener("change", sync);
    return () => {
      window.cancelAnimationFrame(raf);
      mq.removeEventListener("change", sync);
    };
  }, []);

  // Reset cleanly to line 1 whenever locale changes
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setLineIndex(0);
      setCharCount(splitChars(lines[0]).length);
      setPhase("holding");
    });
    return () => window.cancelAnimationFrame(raf);
  }, [locale, lines]);

  const activeLine = lines[lineIndex] ?? lines[0];
  const activeChars = useMemo(() => splitChars(activeLine), [activeLine]);
  const isPaused = !isPlaying || isHovered || reducedMotion;

  useEffect(() => {
    if (isPaused || lines.length <= 1) return;

    let timer: number;
    if (phase === "holding") {
      timer = window.setTimeout(() => setPhase("deleting"), HOLD_MS);
    } else if (phase === "deleting") {
      if (charCount > 0) {
        timer = window.setTimeout(() => setCharCount((c) => Math.max(0, c - 1)), DELETE_MS);
      } else {
        timer = window.setTimeout(() => {
          setLineIndex((i) => (i + 1) % lines.length);
          setPhase("waiting");
        }, WAIT_MS);
      }
    } else if (phase === "waiting") {
      timer = window.setTimeout(() => setPhase("typing"), 120);
    } else {
      // typing
      if (charCount < activeChars.length) {
        timer = window.setTimeout(
          () => setCharCount((c) => Math.min(activeChars.length, c + 1)),
          TYPE_MS
        );
      } else {
        timer = window.setTimeout(() => setPhase("holding"), 40);
      }
    }

    return () => window.clearTimeout(timer);
  }, [phase, charCount, isPaused, lines.length, activeChars.length]);

  const displayedText = reducedMotion
    ? lines[0]
    : activeChars.slice(0, Math.min(charCount, activeChars.length)).join("");

  const paddedIndex = String((reducedMotion ? 0 : lineIndex) + 1).padStart(2, "0");
  const paddedTotal = String(lines.length).padStart(2, "0");

  return (
    <div
      className="space-y-3"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Screen-reader polite announcer (fires only on settled line change, never per keystroke) */}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {reducedMotion ? lines[0] : activeLine}
      </span>

      <h1 className="font-display nf-hero-title font-semibold text-[var(--ink)] relative mx-auto max-w-4xl">
        {/* Invisible sizer keeps headline height calm and prevents CLS across the 9 lines */}
        <span
          aria-hidden="true"
          className="flex min-h-[2.6em] sm:min-h-[2.35em] items-center justify-center"
        >
          <span>
            {renderStyledLine(displayedText)}
            {!reducedMotion && (
              <span
                className={`nf-type-cursor ${isPaused ? "nf-type-cursor-paused" : ""}`}
                aria-hidden="true"
              />
            )}
          </span>
        </span>
      </h1>

      {/* Minimalist champagne-gold & emerald control strip */}
      {!reducedMotion && lines.length > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-0.5">
          <span className="font-mono text-[11px] tabular-nums tracking-wider text-[var(--ink-muted)]">
            {paddedIndex} / {paddedTotal}
          </span>

          <div
            className="flex items-center gap-1"
            role="tablist"
            aria-label="Headline slides"
          >
            {lines.map((_, idx) => {
              const active = idx === lineIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`${idx + 1} / ${lines.length}`}
                  onClick={() => {
                    setLineIndex(idx);
                    setCharCount(splitChars(lines[idx]).length);
                    setPhase("holding");
                  }}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    active
                      ? "w-6 bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-500"
                      : "w-1.5 bg-[var(--border-strong)] hover:bg-[var(--ink-muted)]"
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-pressed={!isPlaying}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)]/85 px-2 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3 w-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>{isHovered ? t.heroTypewriter.paused : t.heroTypewriter.pause}</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>{t.heroTypewriter.play}</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
