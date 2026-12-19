export type ToolId =
  | "pdf"
  | "office-suite"
  | "picha"
  | "image-suite"
  | "id-photo-suite"
  | "banana"
  | "merge-split"
  | "pdf-suite"
  | "pdf-images"
  | "ocr"
  | "bg"
  | "enhance"
  | "crop"
  | "print-grid"
  | "creative"
  | "watermark"
  | "media"
  | "qr";

export type UxMode = "simple" | "pro";

export type HorizontalAlign = "left" | "center" | "right";
export type VerticalAlign = "top" | "middle" | "bottom";
export type FitMode = "fit" | "fill" | "stretch" | "original";
export type PageOrientation = "portrait" | "landscape" | "auto";
export type PageSize = "a4" | "letter" | "auto";
export type RotationDeg = 0 | 90 | 180 | 270;

export type ImageOutputFormat = "jpeg" | "png" | "webp";
export type CompressOutputFormat = "original" | "webp" | "jpeg" | "png";
export type PdfExportMode = "merge" | "separate";
export type MultiDownloadMode = "zip" | "sequential";
export type PdfCompressMode = "balanced" | "lossless";

export interface LayoutConfig {
  horizontalAlign: HorizontalAlign;
  verticalAlign: VerticalAlign;
  fitMode: FitMode;
  orientation: PageOrientation;
  pageSize: PageSize;
  marginPt: number;
  rotation: RotationDeg;
}

export const DEFAULT_LAYOUT: LayoutConfig = {
  horizontalAlign: "center",
  verticalAlign: "middle",
  fitMode: "fit",
  orientation: "portrait",
  pageSize: "a4",
  marginPt: 24,
  rotation: 0,
};

export type SupportedFileKind =
  | "image"
  | "docx"
  | "pptx"
  | "txt"
  | "html"
  | "pdf"
  | "video"
  | "audio"
  | "other";

export interface QueueItem {
  id: string;
  file: File;
  name: string;
  ext: string;
  size: number;
  lastModified: number;
  kind: SupportedFileKind;
  previewUrl?: string;
  width?: number;
  height?: number;
  addedAt: number;
  /** Optional per-file override of global layout settings */
  layoutOverride?: Partial<LayoutConfig>;
  status?: "idle" | "processing" | "done" | "error";
  errorMessage?: string;
  resultSize?: number;
  isCorrupt?: boolean;
}

export interface HistoryEntry {
  id: string;
  tool: ToolId;
  title: string;
  fileName: string;
  mimeType: string;
  itemCount: number;
  originalBytes: number;
  outputBytes: number;
  savedPercent: number;
  createdAt: number;
  blobUrl: string;
  note?: string;
}

export interface PdfToolOptions {
  exportMode: PdfExportMode;
  outputName: string;
  backgroundColor: string;
}

export interface ImageToolOptions {
  format: ImageOutputFormat;
  quality: number; // 0.1 to 1.0
  backgroundColor: string; // used when flattening transparency to JPEG
}

export type CompressionPreset = "email" | "web" | "print" | "custom";

export interface CompressToolOptions {
  imageQuality: number; // 0.1 to 1.0
  maxDimension: number; // 0 = no limit
  outputFormat: CompressOutputFormat;
  pdfMode: PdfCompressMode;
  pdfDpiScale: number; // 1.0 to 2.0 for balanced raster re-compression
  preset?: CompressionPreset;
  targetBytes?: number | null;
}
