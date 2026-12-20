import type { Metadata } from "next";
import { AboutContent } from "@/components/AboutContent";

export const metadata: Metadata = {
  title: "About & Creator",
  description:
    "Meet the creator behind NagaFile and learn why every tool is built to run 100% locally, privately, and free forever in your browser.",
  alternates: {
    canonical: "https://nagafile.vercel.app/about",
  },
};

export default function AboutPage() {
  return <AboutContent />;
}
