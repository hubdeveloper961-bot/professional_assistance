import type { Metadata } from "next";
import { AllToolsDirectory } from "@/components/AllToolsDirectory";

export const metadata: Metadata = {
  title: "All Tools",
  description:
    "Browse all 12 NagaFile studios and client-side digital utilities in one searchable index.",
};

export default function AllToolsPage() {
  return <AllToolsDirectory />;
}
