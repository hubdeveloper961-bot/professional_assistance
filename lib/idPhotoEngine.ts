import { computeSmartAlphaMask } from "./bgRemover";

export type IdUnit = "mm" | "cm" | "in" | "px";
export type SheetPaperId = "a4" | "4r" | "5r" | "6r";
export type BrushMode = "erase" | "restore";

export const SHEET_PAPERS: Record<SheetPaperId, { label: string; widthMm: number; heightMm: number }> = {
  a4: { label: "A4 (210 × 297 mm)", widthMm: 210, heightMm: 297 },
  "4r": { label: "4R (102 × 152 mm)", widthMm: 102, heightMm: 152 },
  "5r": { label: "5R (127 × 178 mm)", widthMm: 127, heightMm: 178 },
  "6r": { label: "6R (152 × 203 mm)", widthMm: 152, heightMm: 203 },
};

export const ID_BG_SWATCHES: Array<{ color: string; label: string }> = [
  { color: "#ffffff", label: "White" },
  { color: "#e8f2fc", label: "Ice Blue" },
  { color: "#dbeafe", label: "Light Blue" },
  { color: "#e5e7eb", label: "Light Gray" },
  { color: "#f1f5f9", label: "Studio Off-White" },
  { color: "#0b4f8a", label: "Deep Blue" },
];

export function unitToMm(value: number, unit: IdUnit, dpi: number): number {
  if (!Number.isFinite(value) || value <= 0) return 35;
  switch (unit) {
    case "mm":
      return value;
    case "cm":
      return value * 10;
    case "in":
      return value * 25.4;
    case "px":
      return (value / Math.max(72, dpi)) * 25.4;
  }
}

export function mmToUnit(mm: number, unit: IdUnit, dpi: number): number {
  switch (unit) {
    case "mm":
      return Math.round(mm * 10) / 10;
    case "cm":
      return Math.round((mm / 10) * 100) / 100;
    case "in":
      return Math.round((mm / 25.4) * 100) / 100;
    case "px":
      return Math.round((mm / 25.4) * Math.max(72, dpi));
  }
}

export function mmToPx(mm: number, dpi: number): number {
  return Math.max(16, Math.round((mm / 25.4) * Math.max(72, dpi)));
}

export function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image."));
    img.src = url;
  });
}

export interface CropTransform {
  zoom: number; // 1.0 - 3.0
  offsetX: number; // -100 to 100 (% of slack)
  offsetY: number; // -100 to 100 (% of slack)
}

export interface BaseFrameData {
  canvas: HTMLCanvasElement;
  imageData: ImageData;
  width: number;
  height: number;
}

/**
 * Renders the cropped portrait frame into an exact DPI pixel canvas so the
 * deterministic flood-fill mask and manual touch-up brush operate 1:1 on the output.
 */
export function buildCroppedBaseFrame(
  img: HTMLImageElement,
  targetWidthMm: number,
  targetHeightMm: number,
  dpi: number,
  crop: CropTransform,
  maxPreviewDim?: number
): BaseFrameData {
  let width = mmToPx(targetWidthMm, dpi);
  let height = mmToPx(targetHeightMm, dpi);

  if (maxPreviewDim && (width > maxPreviewDim || height > maxPreviewDim)) {
    const scale = maxPreviewDim / Math.max(width, height);
    width = Math.max(64, Math.round(width * scale));
    height = Math.max(64, Math.round(height * scale));
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  const coverScale = Math.max(width / natW, height / natH);
  const drawW = natW * coverScale * Math.max(1, crop.zoom);
  const drawH = natH * coverScale * Math.max(1, crop.zoom);

  const maxPanX = Math.max(0, (drawW - width) / 2);
  const maxPanY = Math.max(0, (drawH - height) / 2);
  const dx = (width - drawW) / 2 + (crop.offsetX / 100) * (maxPanX + width * 0.25);
  const dy = (height - drawH) / 2 + (crop.offsetY / 100) * (maxPanY + height * 0.25);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, dx, dy, drawW, drawH);

  const imageData = ctx.getImageData(0, 0, width, height);
  return { canvas, imageData, width, height };
}

export function buildAutoBgMask(frame: BaseFrameData, tolerance: number): Uint8Array {
  return computeSmartAlphaMask(frame.imageData, tolerance);
}

export function paintBrushStroke(
  mask: Uint8Array,
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number,
  mode: BrushMode
): void {
  const r = Math.max(2, Math.round(radius));
  const rSq = r * r;
  const minX = Math.max(0, Math.floor(cx - r));
  const maxX = Math.min(width - 1, Math.ceil(cx + r));
  const minY = Math.max(0, Math.floor(cy - r));
  const maxY = Math.min(height - 1, Math.ceil(cy + r));
  const targetVal = mode === "erase" ? 0 : 255;

  for (let y = minY; y <= maxY; y++) {
    const dy = y - cy;
    const row = y * width;
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      if (dx * dx + dy * dy <= rSq) {
        mask[row + x] = targetVal;
      }
    }
  }
}

export function compositePortraitCanvas(
  frame: BaseFrameData,
  mask: Uint8Array | null,
  bgColor: string,
  enableBgReplace: boolean
): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = frame.width;
  out.height = frame.height;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  if (!enableBgReplace || !mask) {
    ctx.drawImage(frame.canvas, 0, 0);
    return out;
  }

  ctx.fillStyle = bgColor || "#ffffff";
  ctx.fillRect(0, 0, frame.width, frame.height);

  const fg = document.createElement("canvas");
  fg.width = frame.width;
  fg.height = frame.height;
  const fgCtx = fg.getContext("2d");
  if (fgCtx) {
    const copy = new Uint8ClampedArray(frame.imageData.data);
    for (let i = 0; i < mask.length; i++) {
      copy[i * 4 + 3] = Math.round((copy[i * 4 + 3] * mask[i]) / 255);
    }
    fgCtx.putImageData(new ImageData(copy, frame.width, frame.height), 0, 0);
    ctx.drawImage(fg, 0, 0);
  }
  return out;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: "png" | "jpeg" = "jpeg",
  quality = 0.94
): Promise<Blob> {
  const mime = format === "png" ? "image/png" : "image/jpeg";
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Export failed."));
      },
      mime,
      mime === "image/png" ? undefined : quality
    );
  });
}

export interface SheetLayoutOptions {
  paper: SheetPaperId;
  photoWidthMm: number;
  photoHeightMm: number;
  copies: number; // 1 - 32
  spacingMm: number;
  marginMm: number;
  cutMarks: boolean;
  borderLine: boolean;
  dpi: number;
}

export interface SheetGridMetrics {
  cols: number;
  rows: number;
  placed: number;
  maxCapacity: number;
  paperWidthMm: number;
  paperHeightMm: number;
  startXmm: number;
  startYmm: number;
}

export function computeSheetGrid(opts: SheetLayoutOptions): SheetGridMetrics {
  const paper = SHEET_PAPERS[opts.paper];
  const usableW = Math.max(10, paper.widthMm - opts.marginMm * 2);
  const usableH = Math.max(10, paper.heightMm - opts.marginMm * 2);
  const stepX = opts.photoWidthMm + opts.spacingMm;
  const stepY = opts.photoHeightMm + opts.spacingMm;

  const cols = Math.max(1, Math.floor((usableW + opts.spacingMm) / Math.max(1, stepX)));
  const rows = Math.max(1, Math.floor((usableH + opts.spacingMm) / Math.max(1, stepY)));
  const maxCapacity = cols * rows;
  const placed = Math.max(1, Math.min(opts.copies, maxCapacity));

  const usedCols = Math.min(cols, placed);
  const usedRows = Math.ceil(placed / cols);
  const blockW = usedCols * opts.photoWidthMm + (usedCols - 1) * opts.spacingMm;
  const blockH = usedRows * opts.photoHeightMm + (usedRows - 1) * opts.spacingMm;
  const startXmm = Math.max(opts.marginMm, (paper.widthMm - blockW) / 2);
  const startYmm = Math.max(opts.marginMm, (paper.heightMm - blockH) / 2);

  return {
    cols,
    rows,
    placed,
    maxCapacity,
    paperWidthMm: paper.widthMm,
    paperHeightMm: paper.heightMm,
    startXmm,
    startYmm,
  };
}

export function renderPrintSheetCanvas(
  portraitCanvas: HTMLCanvasElement,
  opts: SheetLayoutOptions,
  renderDpi = 150
): { canvas: HTMLCanvasElement; metrics: SheetGridMetrics } {
  const metrics = computeSheetGrid(opts);
  const canvasW = mmToPx(metrics.paperWidthMm, renderDpi);
  const canvasH = mmToPx(metrics.paperHeightMm, renderDpi);
  const pxPerMm = canvasW / metrics.paperWidthMm;

  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvasW, canvasH);

  const cellW = opts.photoWidthMm * pxPerMm;
  const cellH = opts.photoHeightMm * pxPerMm;
  const tickLen = Math.max(6, 3 * pxPerMm);
  const tickGap = Math.max(2, 0.8 * pxPerMm);

  for (let i = 0; i < metrics.placed; i++) {
    const col = i % metrics.cols;
    const row = Math.floor(i / metrics.cols);
    const xMm = metrics.startXmm + col * (opts.photoWidthMm + opts.spacingMm);
    const yMm = metrics.startYmm + row * (opts.photoHeightMm + opts.spacingMm);
    const x = xMm * pxPerMm;
    const y = yMm * pxPerMm;

    ctx.drawImage(portraitCanvas, x, y, cellW, cellH);

    if (opts.borderLine) {
      ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
      ctx.lineWidth = Math.max(1, 0.2 * pxPerMm);
      ctx.strokeRect(x, y, cellW, cellH);
    }

    if (opts.cutMarks) {
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = Math.max(1, 0.25 * pxPerMm);
      ctx.beginPath();
      // Top-left
      ctx.moveTo(x - tickGap - tickLen, y);
      ctx.lineTo(x - tickGap, y);
      ctx.moveTo(x, y - tickGap - tickLen);
      ctx.lineTo(x, y - tickGap);
      // Top-right
      ctx.moveTo(x + cellW + tickGap, y);
      ctx.lineTo(x + cellW + tickGap + tickLen, y);
      ctx.moveTo(x + cellW, y - tickGap - tickLen);
      ctx.lineTo(x + cellW, y - tickGap);
      // Bottom-left
      ctx.moveTo(x - tickGap - tickLen, y + cellH);
      ctx.lineTo(x - tickGap, y + cellH);
      ctx.moveTo(x, y + cellH + tickGap);
      ctx.lineTo(x, y + cellH + tickGap + tickLen);
      // Bottom-right
      ctx.moveTo(x + cellW + tickGap, y + cellH);
      ctx.lineTo(x + cellW + tickGap + tickLen, y + cellH);
      ctx.moveTo(x + cellW, y + cellH + tickGap);
      ctx.lineTo(x + cellW, y + cellH + tickGap + tickLen);
      ctx.stroke();
    }
  }

  return { canvas, metrics };
}

export async function exportPrintSheetPdf(
  portraitCanvas: HTMLCanvasElement,
  opts: SheetLayoutOptions
): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const metrics = computeSheetGrid(opts);
  const doc = new jsPDF({
    orientation: metrics.paperWidthMm > metrics.paperHeightMm ? "landscape" : "portrait",
    unit: "mm",
    format: [metrics.paperWidthMm, metrics.paperHeightMm],
    compress: true,
  });

  const dataUrl = portraitCanvas.toDataURL("image/jpeg", 0.94);

  for (let i = 0; i < metrics.placed; i++) {
    const col = i % metrics.cols;
    const row = Math.floor(i / metrics.cols);
    const x = metrics.startXmm + col * (opts.photoWidthMm + opts.spacingMm);
    const y = metrics.startYmm + row * (opts.photoHeightMm + opts.spacingMm);

    doc.addImage(dataUrl, "JPEG", x, y, opts.photoWidthMm, opts.photoHeightMm, "id-photo", "FAST");

    if (opts.borderLine) {
      doc.setDrawColor(160, 168, 178);
      doc.setLineWidth(0.18);
      doc.rect(x, y, opts.photoWidthMm, opts.photoHeightMm);
    }

    if (opts.cutMarks) {
      doc.setDrawColor(51, 65, 85);
      doc.setLineWidth(0.2);
      const t = 2.6;
      const g = 0.7;
      // TL
      doc.line(x - g - t, y, x - g, y);
      doc.line(x, y - g - t, x, y - g);
      // TR
      doc.line(x + opts.photoWidthMm + g, y, x + opts.photoWidthMm + g + t, y);
      doc.line(x + opts.photoWidthMm, y - g - t, x + opts.photoWidthMm, y - g);
      // BL
      doc.line(x - g - t, y + opts.photoHeightMm, x - g, y + opts.photoHeightMm);
      doc.line(x, y + opts.photoHeightMm + g, x, y + opts.photoHeightMm + g + t);
      // BR
      doc.line(x + opts.photoWidthMm + g, y + opts.photoHeightMm, x + opts.photoWidthMm + g + t, y + opts.photoHeightMm);
      doc.line(x + opts.photoWidthMm, y + opts.photoHeightMm + g, x + opts.photoWidthMm, y + opts.photoHeightMm + g + t);
    }
  }

  return doc.output("blob");
}

export type QualityStatus = "pass" | "warn" | "fail";

export interface QualityMetric {
  key: "dpi" | "resolution" | "aspect" | "brightness" | "sharpness";
  valueLabel: string;
  targetLabel: string;
  status: QualityStatus;
}

export interface PhotoQualityReport {
  naturalWidth: number;
  naturalHeight: number;
  effectiveDpiX: number;
  effectiveDpiY: number;
  effectiveDpi: number;
  aspectMatchPct: number;
  meanLuminance: number; // 0-255
  laplacianVariance: number;
  overall: QualityStatus;
  metrics: QualityMetric[];
}

/**
 * Purely mathematical photo quality inspection — zero AI/ML.
 * Checks pixel resolution, print DPI, aspect ratio match, mean luminance, and Laplacian blur variance.
 */
export function analyzePhotoQuality(
  img: HTMLImageElement,
  targetWidthMm: number,
  targetHeightMm: number,
  requestedDpi = 300
): PhotoQualityReport {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;

  const targetWidthIn = Math.max(0.2, targetWidthMm / 25.4);
  const targetHeightIn = Math.max(0.2, targetHeightMm / 25.4);
  const effectiveDpiX = Math.round(natW / targetWidthIn);
  const effectiveDpiY = Math.round(natH / targetHeightIn);
  const effectiveDpi = Math.min(effectiveDpiX, effectiveDpiY);

  const srcRatio = natW / Math.max(1, natH);
  const dstRatio = targetWidthMm / Math.max(1, targetHeightMm);
  const ratioDiff = Math.abs(srcRatio - dstRatio) / Math.max(srcRatio, dstRatio);
  const aspectMatchPct = Math.max(0, Math.round((1 - ratioDiff) * 100));

  // Sample onto a fixed 256px max side canvas for deterministic brightness & Laplacian variance
  const maxSide = 256;
  const scale = Math.min(1, maxSide / Math.max(natW, natH));
  const sw = Math.max(24, Math.round(natW * scale));
  const sh = Math.max(24, Math.round(natH * scale));
  const canvas = document.createElement("canvas");
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext("2d");
  let meanLuminance = 128;
  let laplacianVariance = 0;

  if (ctx) {
    ctx.drawImage(img, 0, 0, sw, sh);
    const { data } = ctx.getImageData(0, 0, sw, sh);
    const gray = new Float32Array(sw * sh);
    let lumSum = 0;
    for (let i = 0; i < sw * sh; i++) {
      const idx = i * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      gray[i] = lum;
      lumSum += lum;
    }
    meanLuminance = Math.round(lumSum / (sw * sh));

    // Discrete 3x3 Laplacian operator: [0, 1, 0; 1, -4, 1; 0, 1, 0]
    let lapSum = 0;
    let lapSqSum = 0;
    let count = 0;
    for (let y = 1; y < sh - 1; y++) {
      const row = y * sw;
      for (let x = 1; x < sw - 1; x++) {
        const val =
          gray[row - sw + x] +
          gray[row + sw + x] +
          gray[row + x - 1] +
          gray[row + x + 1] -
          4 * gray[row + x];
        lapSum += val;
        lapSqSum += val * val;
        count++;
      }
    }
    if (count > 0) {
      const mean = lapSum / count;
      laplacianVariance = Math.round(Math.max(0, lapSqSum / count - mean * mean));
    }
  }

  const reqPxW = mmToPx(targetWidthMm, requestedDpi);
  const reqPxH = mmToPx(targetHeightMm, requestedDpi);

  const dpiStatus: QualityStatus = effectiveDpi >= requestedDpi ? "pass" : effectiveDpi >= 150 ? "warn" : "fail";
  const resStatus: QualityStatus = natW >= reqPxW && natH >= reqPxH ? "pass" : natW >= reqPxW * 0.6 && natH >= reqPxH * 0.6 ? "warn" : "fail";
  const aspectStatus: QualityStatus = aspectMatchPct >= 88 ? "pass" : aspectMatchPct >= 70 ? "warn" : "fail";
  const brightStatus: QualityStatus = meanLuminance >= 85 && meanLuminance <= 220 ? "pass" : meanLuminance >= 55 && meanLuminance <= 240 ? "warn" : "fail";
  const sharpStatus: QualityStatus = laplacianVariance >= 140 ? "pass" : laplacianVariance >= 55 ? "warn" : "fail";

  const metrics: QualityMetric[] = [
    { key: "dpi", valueLabel: `${effectiveDpi} DPI`, targetLabel: `>= ${requestedDpi} DPI`, status: dpiStatus },
    { key: "resolution", valueLabel: `${natW} × ${natH} px`, targetLabel: `>= ${reqPxW} × ${reqPxH} px`, status: resStatus },
    { key: "aspect", valueLabel: `${aspectMatchPct}% match`, targetLabel: ">= 88%", status: aspectStatus },
    { key: "brightness", valueLabel: `${meanLuminance} / 255`, targetLabel: "85–220 avg lum", status: brightStatus },
    { key: "sharpness", valueLabel: `${laplacianVariance} var`, targetLabel: ">= 140 (Laplacian)", status: sharpStatus },
  ];

  const overall: QualityStatus = metrics.some((m) => m.status === "fail")
    ? "fail"
    : metrics.some((m) => m.status === "warn")
      ? "warn"
      : "pass";

  return {
    naturalWidth: natW,
    naturalHeight: natH,
    effectiveDpiX,
    effectiveDpiY,
    effectiveDpi,
    aspectMatchPct,
    meanLuminance,
    laplacianVariance,
    overall,
    metrics,
  };
}
