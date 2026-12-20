import { Suspense } from "react";
import type { Metadata } from "next";
import { StudioRouter } from "@/components/studios/StudioRouter";

export const metadata: Metadata = {
  title: "NagaWire — Flow & Multi-Device Prototype Studio",
  description:
    "100% browser-local screen-to-screen flow wiring, .nagawire import/export sovereignty, Figma-compatible JSON/SVG fallback import, live motion preview, and exact hardware device shells.",
  alternates: {
    canonical: "https://nagafile.vercel.app/studio/design/wire",
  },
};

export default function NagaWirePage() {
  return (
    <Suspense fallback={<div className="nf-container py-10 text-sm text-[var(--ink-muted)]">Loading NagaWire...</div>}>
      <StudioRouter slug="design" initialDesignWorkspace="wire" />
    </Suspense>
  );
}
