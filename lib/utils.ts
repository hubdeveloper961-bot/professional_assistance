import type {
  LayoutConfig,
  QueueItem,
  SupportedFileKind,
  ToolId,
} from "./types";

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 100 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function calcSavedPercent(original: number, output: number): number {
  if (original <= 0) return 0;
  return Math.round(((original - output) / original) * 100);
}

export function getExtension(filename: string): string {
  const parts = filename.split(".");
  return parts.length > 1 ? parts.pop()!.toLowerCase() : "";
}

export function stripExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx > 0 ? filename.slice(0, idx) : filename;
}

export function sanitizeFileName(name: string, fallback = "nagafile-export"): string {
  const cleaned = name
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 120);
  return cleaned || fallback;
}

export function detectFileKind(file: File): SupportedFileKind {
  const ext = getExtension(file.name);
  const type = file.type.toLowerCase();

  if (
    type.startsWith("image/") ||
    ["jpg", "jpeg", "png", "webp"].includes(ext)
  ) {
    if (["jpg", "jpeg", "png", "webp"].includes(ext) || /image\/(jpeg|jpg|png|webp)/.test(type)) {
      return "image";
    }
  }
  if (ext === "pdf" || type === "application/pdf") return "pdf";
  if (
    ext === "docx" ||
    type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "docx";
  }
  if (
    ext === "pptx" ||
    type === "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  ) {
    return "pptx";
  }
  if (ext === "txt" || type === "text/plain") return "txt";
  if (ext === "html" || ext === "htm" || type === "text/html") return "html";
  return "other";
}

export function isFileAcceptedForTool(kind: SupportedFileKind, tool: ToolId): boolean {
  if (tool === "pdf") {
    return ["image", "docx", "pptx", "txt", "html"].includes(kind);
  }
  if (tool === "picha" || tool === "crop") {
    return kind === "image";
  }
  if (tool === "banana" || tool === "watermark") {
    return kind === "image" || kind === "pdf";
  }
  if (tool === "merge-split" || tool === "pdf-images") {
    return kind === "pdf";
  }
  return false;
}

export function getAcceptString(tool: ToolId): string {
  if (tool === "pdf") {
    return ".jpg,.jpeg,.png,.webp,.docx,.pptx,.txt,.html,.htm,image/jpeg,image/png,image/webp,text/plain,text/html,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation";
  }
  if (tool === "picha" || tool === "crop") {
    return ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";
  }
  if (tool === "merge-split" || tool === "pdf-images") {
    return ".pdf,application/pdf";
  }
  return ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf";
}

export function kindLabelSwahili(kind: SupportedFileKind, ext: string): string {
  switch (kind) {
    case "image":
      return `Picha (${ext.toUpperCase() || "IMG"})`;
    case "docx":
      return "Word (.docx)";
    case "pptx":
      return "PowerPoint (.pptx)";
    case "txt":
      return "Maandishi (.txt)";
    case "html":
      return "HTML (.html)";
    case "pdf":
      return "PDF";
    default:
      return ext.toUpperCase() || "Faili";
  }
}

export function resolveLayout(globalLayout: LayoutConfig, item?: QueueItem | null): LayoutConfig {
  if (!item?.layoutOverride) return globalLayout;
  return {
    ...globalLayout,
    ...item.layoutOverride,
  };
}

export function triggerDownload(blobOrUrl: Blob | string, filename: string): void {
  const isBlob = typeof blobOrUrl !== "string";
  const url = isBlob ? URL.createObjectURL(blobOrUrl) : blobOrUrl;
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (isBlob) {
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
}

/** Yields control to the browser event loop so animations and buttons stay responsive */
export function nextTick(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 0);
  });
}

export function loadImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Imeshindwa kusoma vipimo vya picha."));
    img.src = url;
  });
}

export function formatTimeShort(timestamp: number, intlLocale = "sw-TZ"): string {
  try {
    return new Intl.DateTimeFormat(intlLocale, {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    const d = new Date(timestamp);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
}

export function createUid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function mimeToExtension(mime: string): string {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "application/pdf":
      return "pdf";
    case "application/zip":
      return "zip";
    default:
      return "bin";
  }
}
