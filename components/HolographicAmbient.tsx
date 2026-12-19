"use client";

interface HolographicAmbientProps {
  enabled: boolean;
}

/**
 * Low-contrast editorial holographic ambient background.
 * Uses strictly GPU-composited transform/opacity layers, delicate micro-grid,
 * and automatic prefers-reduced-motion respect. Hidden when Calm mode is active
 * or during printing.
 */
export function HolographicAmbient({ enabled }: HolographicAmbientProps) {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden"
    >
      {/* Subtle architectural micro-grid fading downward */}
      <div className="holo-grid absolute inset-x-0 top-0 h-[560px]" />

      {/* Low-contrast iridescent prism wash (editorial restraint, never neon) */}
      <div className="holo-orb-a absolute -top-44 left-[6%] h-[480px] w-[620px] rounded-full blur-3xl" />
      <div className="holo-orb-b absolute -top-24 right-[4%] h-[420px] w-[540px] rounded-full blur-3xl" />

      {/* Delicate refraction horizon hairline */}
      <div
        className="absolute inset-x-0 top-16 h-px opacity-50 dark:opacity-35"
        style={{
          background:
            "linear-gradient(90deg, transparent 8%, rgba(120,145,220,0.28) 38%, rgba(95,190,195,0.26) 62%, transparent 92%)",
        }}
      />
    </div>
  );
}
