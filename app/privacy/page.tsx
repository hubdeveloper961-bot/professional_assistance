import type { Metadata } from "next";
import { PrivacyContent } from "@/components/PrivacyContent";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "NagaFile runs 100% locally in your browser with zero file uploads, zero accounts, and zero trackers.",
  alternates: {
    canonical: "https://nagafile.vercel.app/privacy",
  },
};

export default function PrivacyPage() {
  return <PrivacyContent />;
}
