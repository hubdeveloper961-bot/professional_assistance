/**
 * Multi-Page Grid Photo Print Planner engine (100% browser-native).
 * Supports 1x2, 2x2, 2x3, 3x3, 3x4, and custom rows x cols across
 * A4, Letter, Legal, 4R, 6R, or custom mm sizes with overflow pages,
 * per-cell alignment, borders/gutters, captions, page reordering,
 * PNG/ZIP export, and exact-scale multi-page PDF export.
 */

export type GridPresetId = "1x2" | "2x2" | "2x3" | "3x3" | "3x4" | "custom";
export type GridPaperId = "a4" | "letter" | "legal" | "4r" | "6r" | "custom";
export type GridOrientation = "portrait" | "landscape";
export type GridFitMode = "cover" | "contain";

export interface GridPhotoItem {
  id: string;
  file: File;
  name: string;
  previewUrl: string;
  caption: string;
  fit: GridFitMode;
  alignX: number; // 0 to 1
  alignY: number; // 0 to 1
}

export interface GridPaperSpec {
  id: Exclude<GridPaperId, "custom">;
  label: string;
  widthMm: number;
  heightMm: number;
}

export const GRID_PAPER_SPECS: Record<Exclude<GridPaperId, "custom">, GridPaperSpec> = {
  a4: { id: "a4", label: "A4 (210 × 297 mm)", widthMm: 210, heightMm: 297 },
  letter: { id: "letter", label: "Letter (215.9 × 279.4 mm)", widthMm: 215.9, heightMm: 279.4 },
  legal: { id: "legal", label: "Legal (215.9 × 355.6 mm)", widthMm: 215.9, heightMm: 355.6 },
  "4r": { id: "4r", label: "4R (101.6 × 152.4 mm)", widthMm: 101.6, heightMm: 152.4 },
  "6r": { id: "6r", label: "6R (152.4 × 203.2 mm)", widthMm: 152.4, heightMm: 203.2 },
};

export interface GridPlannerOptions {
  preset: GridPresetId;
  rows: number;
  cols: number;
  paper: GridPaperId;
  customWidthMm: number;
  customHeightMm: number;
  orientation: GridOrientation;
  marginMm: number;
  gutterMm: number;
  borderWidthMm: number;
  borderColor: string;
  backgroundColor: string;
  showCaptions: boolean;
  captionStyle: "filename" | "custom";
  showCutMarks: boolean;
  showPageNumbers: boolean;
  dpi: 150 | 300;
}

export const DEFAULT_GRID_OPTIONS: GridPlannerOptions = {
  preset: "2x2",
  rows: 2,
  cols: 2,
  paper: "a4",
  customWidthMm: 210,
  customHeightMm: 297,
  orientation: "portrait",
  marginMm: 10,
  gutterMm: 5,
  borderWidthMm: 0.4,
  borderColor: "#d4d4d8",
  backgroundColor: "#ffffff",
  showCaptions: true,
  captionStyle: "filename",
  showCutMarks: false,
  showPageNumbers: true,
  dpi: 150,
};

export function presetToGridDims(preset: Exclude<GridPresetId, "custom">): {
  rows: number;
  cols: number;
} {
  switch (preset) {
    case "1x2":
      return { rows: 2, cols: 1 };
    case "2x2":
      return { rows: 2, cols: 2 };
    case "2x3":
      return { rows: 3, cols: 2 };
    case "3x3":
      return { rows: 3, cols: 3 };
    case "3x4":
      return { rows: 4, cols: 3 };
  }
}

export function getGridPaperDimsMm(opts: GridPlannerOptions): {
  widthMm: number;
  heightMm: number;
} {
  let w =
    opts.paper === "custom"
      ? Math.max(60, Math.min(600, opts.customWidthMm || 210))
      : GRID_PAPER_SPECS[opts.paper].widthMm;
  let h =
    opts.paper === "custom"
      ? Math.max(60, Math.min(600, opts.customHeightMm || 297))
      : GRID_PAPER_SPECS[opts.paper].heightMm;

  if (opts.orientation === "landscape" && h > w) {
    [w, h] = [h, w];
  } else if (opts.orientation === "portrait" && w > h) {
    [w, h] = [h, w];
  }
  return { widthMm: w, heightMm: h };
}

export function chunkItemsIntoPages(
  items: GridPhotoItem[],
  rows: number,
  cols: number
): GridPhotoItem[][] {
  const perPage = Math.max(1, rows * cols);
  if (items.length === 0) return [];
  const pages: GridPhotoItem[][] = [];
  for (let i = 0; i < items.length; i += perPage) {
    pages.push(items.slice(i, i + perPage));
  }
  return pages;
}

function loadImg(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load photo."));
    img.src = url;
  });
}

function mmToPx(mm: number, dpi: number): number {
  return Math.max(0, Math.round((mm / 25.4) * dpi));
}

export async function renderGridPageCanvas(
  pageItems: GridPhotoItem[],
  pageIndex: number,
  totalPages: number,
  opts: GridPlannerOptions,
  dpiOverride?: number
): Promise<HTMLCanvasElement> {
  const dpi = dpiOverride ?? opts.dpi;
  const { widthMm, heightMm } = getGridPaperDimsMm(opts);
  const pageW = Math.max(64, mmToPx(widthMm, dpi));
  const pageH = Math.max(64, mmToPx(heightMm, dpi));

  const canvas = document.createElement("canvas");
  canvas.width = pageW;
  canvas.height = pageH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  ctx.fillStyle = opts.backgroundColor || "#ffffff";
  ctx.fillRect(0, 0, pageW, pageH);

  const marginPx = mmToPx(Math.max(0, Math.min(30, opts.marginMm)), dpi);
  const gutterPx = mmToPx(Math.max(0, Math.min(20, opts.gutterMm)), dpi);
  const footerH = opts.showPageNumbers ? Math.max(14, mmToPx(6, dpi)) : 0;
  const rows = Math.max(1, Math.min(8, opts.rows));
  const cols = Math.max(1, Math.min(8, opts.cols));

  const contentW = Math.max(32, pageW - marginPx * 2);
  const contentH = Math.max(32, pageH - marginPx * 2 - footerH);

  const cellW = Math.floor((contentW - gutterPx * (cols - 1)) / cols);
  const cellH = Math.floor((contentH - gutterPx * (rows - 1)) / rows);
  const captionH = opts.showCaptions ? Math.max(14, Math.min(cellH * 0.18, mmToPx(6.5, dpi))) : 0;
  const borderPx = opts.borderWidthMm > 0 ? Math.max(1, mmToPx(opts.borderWidthMm, dpi)) : 0;

  for (let i = 0; i < pageItems.length && i < rows * cols; i++) {
    const item = pageItems[i];
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = marginPx + c * (cellW + gutterPx);
    const y = marginPx + r * (cellH + gutterPx);
    const imgBoxH = Math.max(16, cellH - captionH);

    // Subtle cell surface frame
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, cellW, imgBoxH);
    ctx.clip();

    try {
      const img = await loadImg(item.previewUrl);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      if (item.fit === "cover") {
        const s = Math.max(cellW / img.naturalWidth, imgBoxH / img.naturalHeight);
        const dw = img.naturalWidth * s;
        const dh = img.naturalHeight * s;
        const dx = x - Math.max(0, dw - cellW) * Math.max(0, Math.min(1, item.alignX));
        const dy = y - Math.max(0, dh - imgBoxH) * Math.max(0, Math.min(1, item.alignY));
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        const s = Math.min(cellW / img.naturalWidth, imgBoxH / img.naturalHeight);
        const dw = img.naturalWidth * s;
        const dh = img.naturalHeight * s;
        const dx = x + (cellW - dw) * Math.max(0, Math.min(1, item.alignX));
        const dy = y + (imgBoxH - dh) * Math.max(0, Math.min(1, item.alignY));
        ctx.drawImage(img, dx, dy, dw, dh);
      }
    } catch {
      ctx.fillStyle = "#f4f4f5";
      ctx.fillRect(x, y, cellW, imgBoxH);
    }
    ctx.restore();

    if (borderPx > 0) {
      ctx.save();
      ctx.strokeStyle = opts.borderColor || "#d4d4d8";
      ctx.lineWidth = borderPx;
      ctx.strokeRect(x + borderPx / 2, y + borderPx / 2, cellW - borderPx, imgBoxH - borderPx);
      ctx.restore();
    }

    if (opts.showCutMarks) {
      const tick = Math.max(6, mmToPx(2.4, dpi));
      ctx.save();
      ctx.strokeStyle = "#71717a";
      ctx.lineWidth = Math.max(1, dpi >= 250 ? 1.5 : 1);
      ctx.beginPath();
      // Corners
      ctx.moveTo(x - tick * 0.5, y);
      ctx.lineTo(x + tick * 0.5, y);
      ctx.moveTo(x, y - tick * 0.5);
      ctx.lineTo(x, y + tick * 0.5);

      ctx.moveTo(x + cellW + tick * 0.5, y);
      ctx.lineTo(x + cellW - tick * 0.5, y);
      ctx.moveTo(x + cellW, y - tick * 0.5);
      ctx.lineTo(x + cellW, y + tick * 0.5);

      ctx.moveTo(x - tick * 0.5, y + cellH);
      ctx.lineTo(x + tick * 0.5, y + cellH);
      ctx.moveTo(x, y + cellH + tick * 0.5);
      ctx.lineTo(x, y + cellH - tick * 0.5);

      ctx.moveTo(x + cellW + tick * 0.5, y + cellH);
      ctx.lineTo(x + cellW - tick * 0.5, y + cellH);
      ctx.moveTo(x + cellW, y + cellH + tick * 0.5);
      ctx.lineTo(x + cellW, y + cellH - tick * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    if (opts.showCaptions && captionH > 0) {
      const label =
        opts.captionStyle === "custom" && item.caption.trim()
          ? item.caption.trim()
          : item.name.replace(/\.[^.]+$/, "");
      const fontSize = Math.max(9, Math.min(24, Math.round(captionH * 0.52)));
      ctx.save();
      ctx.fillStyle = "#27272a";
      ctx.font = `500 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const maxTextW = cellW - 8;
      let text = label;
      while (text.length > 3 && ctx.measureText(text).width > maxTextW) {
        text = text.slice(0, -2) + "…";
      }
      ctx.fillText(text, x + cellW / 2, y + imgBoxH + captionH / 2);
      ctx.restore();
    }
  }

  if (opts.showPageNumbers) {
    const fontSize = Math.max(9, mmToPx(2.8, dpi));
    ctx.save();
    ctx.fillStyle = "#71717a";
    ctx.font = `500 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      `Page ${pageIndex + 1} / ${totalPages}`,
      pageW / 2,
      pageH - marginPx / 2 - footerH * 0.35
    );
    ctx.restore();
  }

  return canvas;
}

export async function exportGridPagesPdf(
  pages: GridPhotoItem[][],
  opts: GridPlannerOptions
): Promise<Blob> {
  const { jsPDF: JsPDF } = await import("jspdf");
  const { widthMm, heightMm } = getGridPaperDimsMm(opts);
  const orientation = widthMm >= heightMm ? "landscape" : "portrait";

  const pdf = new JsPDF({
    orientation,
    unit: "mm",
    format: [widthMm, heightMm],
    compress: true,
  });

  for (let i = 0; i < pages.length; i++) {
    if (i > 0) pdf.addPage([widthMm, heightMm], orientation);
    const canvas = await renderGridPageCanvas(pages[i], i, pages.length, opts, opts.dpi);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.93);
    pdf.addImage(dataUrl, "JPEG", 0, 0, widthMm, heightMm, undefined, "FAST");
  }

  return pdf.output("blob");
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error("Failed to export page PNG."));
    }, "image/png");
  });
}
