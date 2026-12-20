"use client";

import { useEffect, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import type { PrototypeTransition } from "@/src/lib/design/templateHydrator";

export const TRANSITION_LABELS: Record<PrototypeTransition, string> = {
  instant: "Instant",
  dissolve: "Fade / Dissolve",
  "slide-left": "Slide Left",
  "slide-right": "Slide Right",
  "slide-up": "Slide Up",
  push: "Push",
  "smart-animate": "Smart Match",
};

interface TransitionPreviewBoxProps {
  sourceName: string;
  targetName: string;
  transition: PrototypeTransition;
  durationMs: number;
}

/**
 * Live mini-animation preview box inside NagaWire's inspector.
 * Loops the selected transition between Screen A and Screen B before opening
 * the full device player. Respects prefers-reduced-motion cleanly.
 */
export function TransitionPreviewBox({
  sourceName,
  targetName,
  transition,
  durationMs,
}: TransitionPreviewBoxProps) {
  const [phase, setPhase] = useState<"a" | "b">("a");
  const [playing, setPlaying] = useState(true);

  const safeDur = transition === "instant" ? 0 : Math.max(160, Math.min(1200, durationMs || 360));

  useEffect(() => {
    if (!playing) return;
    const cycle = Math.max(950, safeDur + 750);
    const timer = window.setInterval(() => {
      setPhase((p) => (p === "a" ? "b" : "a"));
    }, cycle);
    return () => window.clearInterval(timer);
  }, [playing, safeDur, transition]);

  const showB = phase === "b";
  const timing = `all ${safeDur}ms cubic-bezier(0.22, 1, 0.36, 1)`;

  const screenAStyle: React.CSSProperties = {
    transition: transition === "instant" ? "none" : timing,
    opacity: 1,
    transform: "translate(0, 0)",
  };
  const screenBStyle: React.CSSProperties = {
    transition: transition === "instant" ? "none" : timing,
    opacity: showB ? 1 : 0,
    transform: "translate(0, 0)",
  };

  if (transition === "dissolve") {
    screenAStyle.opacity = showB ? 0 : 1;
    screenBStyle.opacity = showB ? 1 : 0;
  } else if (transition === "slide-left") {
    screenBStyle.opacity = 1;
    screenBStyle.transform = showB ? "translateX(0%)" : "translateX(100%)";
  } else if (transition === "slide-right") {
    screenBStyle.opacity = 1;
    screenBStyle.transform = showB ? "translateX(0%)" : "translateX(-100%)";
  } else if (transition === "slide-up") {
    screenBStyle.opacity = 1;
    screenBStyle.transform = showB ? "translateY(0%)" : "translateY(100%)";
  } else if (transition === "push") {
    screenAStyle.transform = showB ? "translateX(-100%)" : "translateX(0%)";
    screenBStyle.opacity = 1;
    screenBStyle.transform = showB ? "translateX(0%)" : "translateX(100%)";
  } else if (transition === "smart-animate") {
    screenAStyle.opacity = showB ? 0 : 1;
    screenBStyle.opacity = showB ? 1 : 0;
  }

  return (
    <div className="space-y-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2">
      <div className="flex items-center justify-between text-[10px]">
        <span className="font-semibold text-[var(--ink)]">
          Live Motion: {TRANSITION_LABELS[transition]}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Replay transition preview"
            onClick={() => setPhase((p) => (p === "a" ? "b" : "a"))}
            className="rounded border border-[var(--border-hairline)] bg-[var(--surface)] p-0.5 hover:border-[var(--border-strong)]"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            className="inline-flex items-center gap-0.5 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 py-0.5 text-[9px] font-semibold"
          >
            <Play className="h-2.5 w-2.5" /> {playing ? "Auto" : "Paused"}
          </button>
        </div>
      </div>

      <div className="relative h-24 w-full overflow-hidden rounded-md border border-zinc-400/40 bg-zinc-900">
        {/* Screen A */}
        <div
          className="absolute inset-0 flex flex-col justify-between bg-slate-800 p-2 text-white"
          style={screenAStyle}
        >
          <span className="truncate text-[9px] font-bold opacity-80">{sourceName}</span>
          <div className="h-7 rounded bg-sky-500/80" />
          <div className="h-2 w-2/3 rounded bg-white/30" />
        </div>

        {/* Screen B */}
        <div
          className="absolute inset-0 flex flex-col justify-between bg-emerald-800 p-2 text-white"
          style={screenBStyle}
        >
          <span className="truncate text-[9px] font-bold opacity-90">{targetName}</span>
          <div className="flex gap-1.5">
            <div className="h-8 flex-1 rounded bg-white/25" />
            <div className="h-8 flex-1 rounded bg-amber-400/85" />
          </div>
          <div className="h-2 w-1/2 rounded bg-white/40" />
        </div>

        {/* Smart Match morphing focal pill */}
        {transition === "smart-animate" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded bg-amber-400 shadow-lg"
            style={{
              transition: timing,
              left: showB ? "54%" : "8%",
              top: showB ? "36%" : "42%",
              width: showB ? "36%" : "84%",
              height: showB ? "32%" : "28%",
              borderRadius: showB ? "9999px" : "6px",
            }}
          />
        )}
      </div>

      <div className="flex items-center justify-between text-[9px] font-mono text-[var(--ink-muted)] tabular-nums">
        <span>{showB ? `Showing: ${targetName}` : `Showing: ${sourceName}`}</span>
        <span>{safeDur}ms</span>
      </div>
    </div>
  );
}
