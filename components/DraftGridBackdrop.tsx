"use client";

/**
 * Architectural Draft Grid + Subtle Moving Luxury Ambient Glow (warm / gold / emerald).
 * Works cleanly in both Light and Dark modes, respects prefers-reduced-motion,
 * uses strictly GPU-composited transform/opacity layers, and never intercepts clicks.
 */
export function DraftGridBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden"
    >
      {/* Gentle warm / gold / emerald drifting ambient glow layers */}
      <div className="nf-glow-warm absolute -top-40 -start-24 h-[520px] w-[680px] rounded-full blur-3xl" />
      <div className="nf-glow-gold absolute top-[10%] end-[2%] h-[460px] w-[600px] rounded-full blur-3xl" />
      <div className="nf-glow-emerald absolute top-[44%] start-[26%] h-[440px] w-[620px] rounded-full blur-3xl" />

      {/* Crisp architectural draft grid (major + minor hairlines) */}
      <div className="nf-draft-grid absolute inset-0" />

      {/* Precision crosshair ticks at major draft intersections */}
      <div className="nf-draft-ticks absolute inset-0" />

      {/* Delicate horizontal drafting horizon rule */}
      <div
        className="absolute inset-x-0 top-14 sm:top-16 h-px opacity-60 dark:opacity-40"
        style={{
          background:
            "linear-gradient(90deg, transparent 5%, rgba(217,164,65,0.34) 30%, rgba(16,185,129,0.28) 65%, transparent 95%)",
        }}
      />
    </div>
  );
}
