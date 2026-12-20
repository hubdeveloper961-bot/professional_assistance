import type { Metadata } from "next";
import { CeoSpotlight101 } from "@/components/CeoSpotlight101";

export const metadata: Metadata = {
  title: "CEO & 101 Facts — Nickson H. Saidi",
  description:
    "Meet Nickson H. Saidi, CEO, Founder & Lead Architect of NagaFile in Dar es Salaam, Tanzania. Instantly search 101 facts about leadership, privacy, formats, languages, and contact.",
  alternates: {
    canonical: "https://nagafile.vercel.app/ceo",
  },
};

export default function CeoPage() {
  return (
    <div className="nf-container py-6 sm:py-10 space-y-6">
      <CeoSpotlight101 variant="full" />
    </div>
  );
}
