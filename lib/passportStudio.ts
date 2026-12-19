/**
 * Passport Photo & Print Sheet Studio engine (100% browser-native).
 * Supports exact mm/in/px dimensions, DPI scaling (150/300), rotation,
 * brightness/contrast/background-tint polish, copy count sheets, cut marks,
 * PNG/JPG export, and true-to-scale PDF export via jsPDF.
 */

export type PassportPresetId = "eu-35x45" | "us-2x2" | "sq-51x51" | "custom";
export type CustomUnit = "mm" | "px";
export type PrintSheetId = "none" | "a4" | "letter" | "4r" | "6r";
export type PrintDpi = 150 | 300;
export type SheetCopyCount = "auto" | 4 | 6 | 8 | 12;

export interface PassportPresetSpec {
  id: Exclude<PassportPresetId, "custom">;
  widthMm: number;
  heightMm: number;
  labelKey: "eu35x45" | "us2x2" | "sq51x51";
}

export const PASSPORT_PRESETS: Record<Exclude<PassportPresetId, "custom">, PassportPresetSpec> = {
  "eu-35x45": { id: "eu-35x45", widthMm: 35, heightMm: 45, labelKey: "eu35x45" },
  "us-2x2": { id: "us-2x2", widthMm: 50.8, heightMm: 50.8, labelKey: "us2x2" },
  "sq-51x51": { id: "sq-51x51", widthMm: 51, heightMm: 51, labelKey: "sq51x51" },
};

export interface PrintSheetSpec {
  id: Exclude<PrintSheetId, "none">;
  label: string;
  widthMm: number;
  heightMm: number;
  marginMm: number;
}

export const PRINT_SHEET_SPECS: Record<Exclude<PrintSheetId, "none">, PrintSheetSpec> = {
  a4: { id: "a4", label: "A4 (210 × 297 mm)", widthMm: 210, heightMm: 297, marginMm: 8 },
  letter: { id: "letter", label: "Letter (8.5 × 11 in)", widthMm: 215.9, heightMm: 279.4, marginMm: 8 },
  "4r": { id: "4r", label: "4R (4 × 6 in)", widthMm: 152.4, heightMm: 101.6, marginMm: 4 },
  "6r": { id: "6r", label: "6R (6 × 8 in)", widthMm: 203.2, heightMm: 152.4, marginMm: 5 },
};

export interface PassportOptions {
  preset: PassportPresetId;
  customUnit: CustomUnit;
  customWidth: number; // mm or px
  customHeight: number; // mm or px
  dpi: PrintDpi;
  zoom: number; // 1.0 to 3.5
  panX: number; // 0 to 1
  panY: number; // 0 to 1
  rotationDeg: number; // -45 to 45 + multiples of 90
  baseQuarterTurn: 0 | 90 | 180 | 270;
  brightness: number; // 0.6 to 1.6
  contrast: number; // 0.6 to 1.6
  bgColor: string;
  bgTintStrength: number; // 0 to 0.45 gentle edge/studio tint wash
  showGuide: boolean;
  showSafeFrame: boolean;
  sheet: PrintSheetId;
  copyCount: SheetCopyCount;
  gapMm: number; // 0 to 12 mm
  cutMarks: boolean;
  format: "png" | "jpeg";
  quality: number; // 0.5 to 1
}

export const DEFAULT_PASSPORT_OPTIONS: PassportOptions = {
  preset: "eu-35x45",
  customUnit: "mm",
  customWidth: 35,
  customHeight: 45,
  dpi: 300,
  zoom: 1,
  panX: 0.5,
  panY: 0.45,
  rotationDeg: 0,
  baseQuarterTurn: 0,
  brightness: 1.02,
  contrast: 1.04,
  bgColor: "#ffffff",
  bgTintStrength: 0,
  showGuide: true,
  showSafeFrame: true,
  sheet: "4r",
  copyCount: 6,
  gapMm: 3,
  cutMarks: true,
  format: "png",
  quality: 0.95,
};

export function mmToPx(mm: number, dpi: PrintDpi): number {
  return Math.max(1, Math.round((mm / 25.4) * dpi));
}

export function pxToMm(px: number, dpi: PrintDpi): number {
  return (px / dpi) * 25.4;
}

export function getPassportTargetDims(opts: PassportOptions): {
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
} {
  if (opts.preset !== "custom") {
    const spec = PASSPORT_PRESETS[opts.preset];
    return {
      widthMm: spec.widthMm,
      heightMm: spec.heightMm,
      widthPx: mmToPx(spec.widthMm, opts.dpi),
      heightPx: mmToPx(spec.heightMm, opts.dpi),
    };
  }

  if (opts.customUnit === "mm") {
    const wMm = Math.max(10, Math.min(200, opts.customWidth || 35));
    const hMm = Math.max(10, Math.min(200, opts.customHeight || 45));
    return {
      widthMm: wMm,
      heightMm: hMm,
      widthPx: mmToPx(wMm, opts.dpi),
      heightPx: mmToPx(hMm, opts.dpi),
    };
  }

  const wPx = Math.max(64, Math.min(3000, Math.round(opts.customWidth || 413)));
  const hPx = Math.max(64, Math.min(3000, Math.round(opts.customHeight || 531)));
  return {
    widthMm: Math.round(pxToMm(wPx, opts.dpi) * 10) / 10,
    heightMm: Math.round(pxToMm(hPx, opts.dpi) * 10) / 10,
    widthPx: wPx,
    heightPx: hPx,
  };
}

export function loadImageEl(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image."));
    img.src = src;
  });
}

function drawPassportTileToCanvas(
  img: HTMLImageElement,
  outW: number,
  outH: number,
  opts: PassportOptions
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  // Background fill (important for transparent portraits & JPEG)
  ctx.fillStyle = opts.bgColor || "#ffffff";
  ctx.fillRect(0, 0, outW, outH);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.filter = `brightness(${opts.brightness}) contrast(${opts.contrast})`;

  const totalAngleRad = ((opts.baseQuarterTurn + opts.rotationDeg) * Math.PI) / 180;
  const quarterRotated = opts.baseQuarterTurn === 90 || opts.baseQuarterTurn === 270;
  const effW = quarterRotated ? img.naturalHeight : img.naturalWidth;
  const effH = quarterRotated ? img.naturalWidth : img.naturalHeight;

  const coverScale = Math.max(outW / effW, outH / effH);
  const zoom = Math.max(1, Math.min(3.5, opts.zoom || 1));
  // Slight scale padding when straightening so corners never show empty triangles
  const fineRad = (Math.abs(opts.rotationDeg) * Math.PI) / 180;
  const straightenBoost =
    fineRad > 0.001
      ? Math.max(1, Math.cos(fineRad) + Math.sin(fineRad) * Math.max(outW / outH, outH / outW) * 0.45)
      : 1;

  const drawW = img.naturalWidth * coverScale * zoom * straightenBoost;
  const drawH = img.naturalHeight * coverScale * zoom * straightenBoost;

  const visualW = effW * coverScale * zoom * straightenBoost;
  const visualH = effH * coverScale * zoom * straightenBoost;
  const maxPanX = Math.max(0, visualW - outW);
  const maxPanY = Math.max(0, visualH - outH);

  // panX=0.5 => centered; panX=0 => left edge aligned; panX=1 => right edge aligned
  const offsetX = (0.5 - Math.max(0, Math.min(1, opts.panX))) * maxPanX;
  const offsetY = (0.5 - Math.max(0, Math.min(1, opts.panY))) * maxPanY;

  ctx.translate(outW / 2 + offsetX, outH / 2 + offsetY);
  ctx.rotate(totalAngleRad);
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  // Optional gentle background-tint polish near outer studio edges
  if (opts.bgTintStrength > 0.005) {
    ctx.save();
    const grad = ctx.createRadialGradient(
      outW * 0.5,
      outH * 0.46,
      Math.min(outW, outH) * 0.3,
      outW * 0.5,
      outH * 0.5,
      Math.max(outW, outH) * 0.72
    );
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(1, opts.bgColor || "#ffffff");
    ctx.globalAlpha = Math.max(0, Math.min(0.45, opts.bgTintStrength));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, outW, outH);
    ctx.restore();
  }

  return canvas;
}

export interface SheetLayoutSummary {
  cols: number;
  rows: number;
  maxCapacity: number;
  renderedCopies: number;
  sheetWidthMm: number;
  sheetHeightMm: number;
  tileWidthMm: number;
  tileHeightMm: number;
}

export function computePassportSheetLayout(
  opts: PassportOptions,
  sheetId: Exclude<PrintSheetId, "none">
): SheetLayoutSummary {
  const sheet = PRINT_SHEET_SPECS[sheetId];
  const dims = getPassportTargetDims(opts);
  const gap = Math.max(0, Math.min(12, opts.gapMm));
  const availW = Math.max(10, sheet.widthMm - sheet.marginMm * 2);
  const availH = Math.max(10, sheet.heightMm - sheet.marginMm * 2);

  const cols = Math.max(1, Math.floor((availW + gap) / (dims.widthMm + gap)));
  const rows = Math.max(1, Math.floor((availH + gap) / (dims.heightMm + gap)));
  const maxCapacity = cols * rows;
  const renderedCopies =
    opts.copyCount === "auto" ? maxCapacity : Math.min(opts.copyCount, maxCapacity);

  return {
    cols,
    rows,
    maxCapacity,
    renderedCopies,
    sheetWidthMm: sheet.widthMm,
    sheetHeightMm: sheet.heightMm,
    tileWidthMm: dims.widthMm,
    tileHeightMm: dims.heightMm,
  };
}

export async function renderPassportTileCanvas(
  source: File | string,
  opts: PassportOptions,
  previewMaxSide?: number
): Promise<HTMLCanvasElement> {
  const url = typeof source === "string" ? source : URL.createObjectURL(source);
  try {
    const img = await loadImageEl(url);
    const dims = getPassportTargetDims(opts);
    let w = dims.widthPx;
    let h = dims.heightPx;
    if (previewMaxSide && Math.max(w, h) > previewMaxSide) {
      const s = previewMaxSide / Math.max(w, h);
      w = Math.max(1, Math.round(w * s));
      h = Math.max(1, Math.round(h * s));
    }
    return drawPassportTileToCanvas(img, w, h, opts);
  } finally {
    if (typeof source !== "string") URL.revokeObjectURL(url);
  }
}

export async function renderPassportSheetCanvas(
  source: File | string,
  opts: PassportOptions,
  sheetId: Exclude<PrintSheetId, "none">,
  dpiOverride?: PrintDpi
): Promise<{ canvas: HTMLCanvasElement; layout: SheetLayoutSummary }> {
  const dpi = dpiOverride ?? opts.dpi;
  const effOpts = { ...opts, dpi };
  const sheet = PRINT_SHEET_SPECS[sheetId];
  const dims = getPassportTargetDims(effOpts);
  const layout = computePassportSheetLayout(effOpts, sheetId);

  const url = typeof source === "string" ? source : URL.createObjectURL(source);
  try {
    const img = await loadImageEl(url);
    const tile = drawPassportTileToCanvas(img, dims.widthPx, dims.heightPx, effOpts);

    const sheetW = mmToPx(sheet.widthMm, dpi);
    const sheetH = mmToPx(sheet.heightMm, dpi);
    const gapPx = mmToPx(Math.max(0, Math.min(12, opts.gapMm)), dpi);
    const tileW = dims.widthPx;
    const tileH = dims.heightPx;

    const canvas = document.createElement("canvas");
    canvas.width = sheetW;
    canvas.height = sheetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sheetW, sheetH);

    // Center the active grid neatly on the print sheet
    const count = layout.renderedCopies;
    const activeCols = Math.min(layout.cols, count);
    const activeRows = Math.ceil(count / layout.cols);

    const gridW = activeCols * tileW + Math.max(0, activeCols - 1) * gapPx;
    const gridH = activeRows * tileH + Math.max(0, activeRows - 1) * gapPx;
    const startX = Math.round((sheetW - gridW) / 2);
    const startY = Math.round((sheetH - gridH) / 2);

    const tickLen = Math.max(8, Math.round((3.2 / 25.4) * dpi));
    const tickOffset = Math.max(3, Math.round((1.2 / 25.4) * dpi));
    const strokeW = dpi >= 250 ? 2 : 1.25;

    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / layout.cols);
      const c = i % layout.cols;
      const x = startX + c * (tileW + gapPx);
      const y = startY + r * (tileH + gapPx);

      ctx.drawImage(tile, x, y, tileW, tileH);

      if (opts.cutMarks) {
        ctx.save();
        ctx.strokeStyle = "#52525b";
        ctx.lineWidth = strokeW;
        ctx.beginPath();
        // Top-left L tick
        ctx.moveTo(x - tickOffset - tickLen * 0.45, y);
        ctx.lineTo(x + tickLen * 0.55, y);
        ctx.moveTo(x, y - tickOffset - tickLen * 0.45);
        ctx.lineTo(x, y + tickLen * 0.55);
        // Top-right
        ctx.moveTo(x + tileW + tickOffset + tickLen * 0.45, y);
        ctx.lineTo(x + tileW - tickLen * 0.55, y);
        ctx.moveTo(x + tileW, y - tickOffset - tickLen * 0.45);
        ctx.lineTo(x + tileW, y + tickLen * 0.55);
        // Bottom-left
        ctx.moveTo(x - tickOffset - tickLen * 0.45, y + tileH);
        ctx.lineTo(x + tickLen * 0.55, y + tileH);
        ctx.moveTo(x, y + tileH + tickOffset + tickLen * 0.45);
        ctx.lineTo(x, y + tileH - tickLen * 0.55);
        // Bottom-right
        ctx.moveTo(x + tileW + tickOffset + tickLen * 0.45, y + tileH);
        ctx.lineTo(x + tileW - tickLen * 0.55, y + tileH);
        ctx.moveTo(x + tileW, y + tileH + tickOffset + tickLen * 0.45);
        ctx.lineTo(x + tileW, y + tileH - tickLen * 0.55);
        ctx.stroke();

        ctx.strokeStyle = "rgba(82,82,91,0.32)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, tileW, tileH);
        ctx.restore();
      }
    }

    // Quiet dimension footer note on sheets (helpful for photo print labs)
    const labelPx = Math.max(10, Math.round((2.4 / 25.4) * dpi));
    ctx.save();
    ctx.fillStyle = "#71717a";
    ctx.font = `500 ${labelPx}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(
      `NagaFile · ${dims.widthMm.toFixed(1).replace(/\.0$/, "")}×${dims.heightMm
        .toFixed(1)
        .replace(/\.0$/, "")} mm · ${count} copies · ${dpi} DPI · Print at 100% scale`,
      sheetW / 2,
      sheetH - Math.max(10, Math.round((2.6 / 25.4) * dpi))
    );
    ctx.restore();

    return { canvas, layout };
  } finally {
    if (typeof source !== "string") URL.revokeObjectURL(url);
  }
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: "png" | "jpeg",
  quality = 0.95
): Promise<Blob> {
  const mime = format === "png" ? "image/png" : "image/jpeg";
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Failed to encode image."));
      },
      mime,
      mime === "image/png" ? undefined : quality
    );
  });
}

export async function exportPassportSheetPdf(
  source: File | string,
  opts: PassportOptions,
  sheetId: Exclude<PrintSheetId, "none">
): Promise<Blob> {
  const { jsPDF: JsPDF } = await import("jspdf");
  const { canvas, layout } = await renderPassportSheetCanvas(source, opts, sheetId, opts.dpi);
  const orientation = layout.sheetWidthMm >= layout.sheetHeightMm ? "landscape" : "portrait";

  const pdf = new JsPDF({
    orientation,
    unit: "mm",
    format: [layout.sheetWidthMm, layout.sheetHeightMm],
    compress: true,
  });

  const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
  pdf.addImage(dataUrl, "JPEG", 0, 0, layout.sheetWidthMm, layout.sheetHeightMm, undefined, "FAST");
  return pdf.output("blob");
}
