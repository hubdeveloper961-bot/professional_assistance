"use client";

import {
  Briefcase,
  Camera,
  Code2,
  FileSpreadsheet,
  FileText,
  Film,
  FolderArchive,
  GitBranch,
  GraduationCap,
  Image as ImageIcon,
  Palette,
  QrCode,
  Type,
} from "lucide-react";
import type { StudioSlug } from "@/data/tools";

export function StudioIcon({
  slug,
  className = "h-5 w-5",
}: {
  slug: StudioSlug;
  className?: string;
}) {
  switch (slug) {
    case "pdf":
      return <FileText className={className} aria-hidden="true" />;
    case "image":
      return <ImageIcon className={className} aria-hidden="true" />;
    case "passport":
      return <Camera className={className} aria-hidden="true" />;
    case "media":
      return <Film className={className} aria-hidden="true" />;
    case "docs":
      return <FileSpreadsheet className={className} aria-hidden="true" />;
    case "design":
      return <Palette className={className} aria-hidden="true" />;
    case "qr":
      return <QrCode className={className} aria-hidden="true" />;
    case "dev":
      return <Code2 className={className} aria-hidden="true" />;
    case "files":
      return <FolderArchive className={className} aria-hidden="true" />;
    case "text":
      return <Type className={className} aria-hidden="true" />;
    case "business":
      return <Briefcase className={className} aria-hidden="true" />;
    case "education":
      return <GraduationCap className={className} aria-hidden="true" />;
    case "diagrams":
      return <GitBranch className={className} aria-hidden="true" />;
  }
}
