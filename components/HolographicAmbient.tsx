"use client";

interface HolographicAmbientProps {
  enabled: boolean;
}

/**
 * Executive architectural draft grid & slow fluid iridescent glow orbs.
 * Strictly GPU-composited transform/opacity layers at 60fps, subtle coordinate ticks,
 * automatic prefers-reduced-motion respect, and hidden in Calm mode or when printing.
 */
export function HolographicAmbient({ enabled }: HolographicAmbientProps) {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden"
    >
      {/* Fluid iridescent glow orbs drifting gently behind the architectural grid */}
      <div className="holo-orb-a absolute -top-44 left-[4%] h-[500px] w-[660px] rounded-full blur-3xl" />
      <div className="holo-orb-b absolute -top-24 right-[2%] h-[440px] w-[560px] rounded-full blur-3xl" />
      <div className="holo-orb-c absolute top-[28%] left-[32%] h-[420px] w-[580px] rounded-full blur-3xl" />

      {/* Ultra-fine architectural draft grid (major + minor hairlines) */}
      <div className="holo-grid absolute inset-x-0 top-0 h-[760px]" />

      {/* Subtle coordinate crosshair ticks at major draft intersections */}
      <div className="holo-ticks absolute inset-x-0 top-0 h-[720px]" />

      {/* Delicate refraction horizon hairline */}
      <div
        className="absolute inset-x-0 top-16 h-px opacity-55 dark:opacity-35"
        style={{
          background:
            "linear-gradient(90deg, transparent 6%, rgba(120,145,220,0.30) 36%, rgba(92,190,196,0.28) 64%, transparent 94%)",
        }}
      />
    </div>
  );
}
