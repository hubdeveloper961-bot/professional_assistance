import type { SupportedFileKind, ToolId } from "./types";

export function createUid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 100 || idx === 0 ? Math.round(val) : val.toFixed(1)} ${units[idx]}`;
}

export function getExtension(filename: string): string {
  const parts = filename.toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() || "" : "";
}

export function stripExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx > 0 ? filename.slice(0, idx) : filename;
}

export function sanitizeFileName(name: string, fallback = "nagafile-document"): string {
  const cleaned = name
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || fallback;
}

export function applyBatchRenamePattern(
  pattern: string,
  originalName: string,
  index: number,
  newExt: string
): string {
  const trimmed = pattern.trim();
  const base = stripExtension(originalName);
  if (!trimmed) {
    return `${sanitizeFileName(base)}.${newExt}`;
  }
  const num = String(index + 1);
  const padded = num.padStart(3, "0");
  const renamed = trimmed
    .replace(/\{name\}/gi, base)
    .replace(/\{001\}/g, padded)
    .replace(/\{n\}/gi, num);
  return `${sanitizeFileName(renamed)}.${newExt}`;
}

export function detectFileKind(file: File): SupportedFileKind {
  const ext = getExtension(file.name);
  const mime = (file.type || "").toLowerCase();

  if (mime.startsWith("image/") || ["jpg", "jpeg", "png", "webp", "gif", "bmp"].includes(ext)) {
    return "image";
  }
  if (mime.startsWith("video/") || ["mp4", "webm", "mov", "mkv", "avi", "m4v"].includes(ext)) {
    return "video";
  }
  if (mime.startsWith("audio/") || ["mp3", "wav", "ogg", "m4a", "aac", "flac"].includes(ext)) {
    return "audio";
  }
  if (
    ext === "docx" ||
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "docx";
  }
  if (
    ext === "pptx" ||
    mime === "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  ) {
    return "pptx";
  }
  if (ext === "pdf" || mime === "application/pdf") {
    return "pdf";
  }
  if (ext === "html" || ext === "htm" || mime === "text/html") {
    return "html";
  }
  if (ext === "txt" || ext === "md" || mime.startsWith("text/")) {
    return "txt";
  }
  return "other";
}

export function isFileAcceptedForTool(kind: SupportedFileKind, tool: ToolId): boolean {
  if (tool === "pdf") {
    return ["image", "docx", "pptx", "txt", "html"].includes(kind);
  }
  if (
    tool === "picha" ||
    tool === "crop" ||
    tool === "ocr" ||
    tool === "bg" ||
    tool === "enhance" ||
    tool === "print-grid" ||
    tool === "creative"
  ) {
    return kind === "image";
  }
  if (tool === "banana" || tool === "watermark") {
    return kind === "image" || kind === "pdf";
  }
  if (tool === "merge-split" || tool === "pdf-images") {
    return kind === "pdf";
  }
  if (tool === "media") {
    return kind === "video" || kind === "audio";
  }
  return false;
}

export function getAcceptString(tool: ToolId): string {
  if (tool === "pdf") {
    return ".jpg,.jpeg,.png,.webp,.docx,.pptx,.txt,.html,.htm,image/jpeg,image/png,image/webp,text/plain,text/html,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation";
  }
  if (
    tool === "picha" ||
    tool === "crop" ||
    tool === "ocr" ||
    tool === "bg" ||
    tool === "enhance" ||
    tool === "print-grid"
  ) {
    return ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";
  }
  if (tool === "merge-split" || tool === "pdf-images") {
    return ".pdf,application/pdf";
  }
  if (tool === "media") {
    return "video/*,audio/*,.mp4,.webm,.mov,.mp3,.wav,.ogg,.m4a,.aac";
  }
  return ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf";
}

export function triggerDownload(url: string, fileName: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    document.body.removeChild(link);
  }, 150);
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

export function calcSavedPercent(originalBytes: number, outputBytes: number): number {
  if (originalBytes <= 0) return 0;
  return Math.round(((originalBytes - outputBytes) / originalBytes) * 100);
}

export function loadImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Imeshindikana kusoma vipimo vya picha."));
    img.src = url;
  });
}

export function nextTick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export function resolveLayout(
  globalLayout: import("./types").LayoutConfig,
  item?: import("./types").QueueItem | null
): import("./types").LayoutConfig {
  if (!item?.layoutOverride) return globalLayout;
  return { ...globalLayout, ...item.layoutOverride };
}

export function formatTimeShort(ts: number, localeTag = "sw-TZ"): string {
  try {
    return new Intl.DateTimeFormat(localeTag, {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
}
