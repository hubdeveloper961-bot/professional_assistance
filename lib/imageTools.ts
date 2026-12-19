import { drawLockedLogoSquare, loadLockedBrandImage } from "./brand";
import type { WatermarkOptions } from "./pdfTools";

export type CropPresetId =
  | "passport"
  | "us-passport"
  | "square-50"
  | "square"
  | "story"
  | "landscape"
  | "web-og"
  | "free";

export type PhotoSheetId = "none" | "a4" | "letter" | "4r" | "6r";

export interface CropPreset {
  id: Exclude<CropPresetId, "free">;
  width: number;
  height: number;
  aspect: number;
  isPassport?: boolean;
}

export const CROP_PRESETS: Record<Exclude<CropPresetId, "free">, CropPreset> = {
  passport: { id: "passport", width: 413, height: 531, aspect: 35 / 45, isPassport: true }, // 35x45mm @ 300dpi
  "us-passport": { id: "us-passport", width: 600, height: 600, aspect: 1, isPassport: true }, // 2x2 in @ 300dpi
  "square-50": { id: "square-50", width: 591, height: 591, aspect: 1, isPassport: true }, // 50x50mm @ 300dpi
  square: { id: "square", width: 1080, height: 1080, aspect: 1 },
  story: { id: "story", width: 1080, height: 1920, aspect: 9 / 16 },
  landscape: { id: "landscape", width: 1280, height: 720, aspect: 16 / 9 },
  "web-og": { id: "web-og", width: 1200, height: 630, aspect: 1200 / 630 },
};

export interface PhotoSheetSpec {
  id: Exclude<PhotoSheetId, "none">;
  label: string;
  widthPx: number;
  heightPx: number;
}

// 300 DPI sheet dimensions
export const PHOTO_SHEET_SPECS: Record<Exclude<PhotoSheetId, "none">, PhotoSheetSpec> = {
  a4: { id: "a4", label: "A4 (210×297mm)", widthPx: 2480, heightPx: 3508 },
  letter: { id: "letter", label: "Letter (8.5×11 in)", widthPx: 2550, heightPx: 3300 },
  "4r": { id: "4r", label: "4R (4×6 in)", widthPx: 1800, heightPx: 1200 },
  "6r": { id: "6r", label: "6R (6×8 in)", widthPx: 2400, heightPx: 1800 },
};

export interface CropOptions {
  preset: CropPresetId;
  customWidth: number;
  customHeight: number;
  zoom: number;
  panX: number;
  panY: number;
  format: "jpeg" | "png" | "webp";
  quality: number;
  backgroundColor: string;
  sheet: PhotoSheetId;
  cutMarks: boolean;
  showGuide: boolean;
}

async function renderCroppedCanvas(file: File, opts: CropOptions): Promise<HTMLCanvasElement> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not read image: ${file.name}`));
      el.src = objectUrl;
    });

    const outW =
      opts.preset === "free"
        ? Math.max(64, Math.min(4096, opts.customWidth || img.naturalWidth))
        : CROP_PRESETS[opts.preset].width;
    const outH =
      opts.preset === "free"
        ? Math.max(64, Math.min(4096, opts.customHeight || img.naturalHeight))
        : CROP_PRESETS[opts.preset].height;

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");

    if (opts.format === "jpeg" || opts.sheet !== "none") {
      ctx.fillStyle = opts.backgroundColor || "#ffffff";
      ctx.fillRect(0, 0, outW, outH);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const coverScale = Math.max(outW / img.naturalWidth, outH / img.naturalHeight);
    const zoom = Math.max(1, Math.min(3, opts.zoom || 1));
    const drawW = img.naturalWidth * coverScale * zoom;
    const drawH = img.naturalHeight * coverScale * zoom;

    const maxPanX = Math.max(0, drawW - outW);
    const maxPanY = Math.max(0, drawH - outH);
    const dx = -maxPanX * Math.max(0, Math.min(1, opts.panX));
    const dy = -maxPanY * Math.max(0, Math.min(1, opts.panY));

    ctx.drawImage(img, dx, dy, drawW, drawH);
    return canvas;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function cropAndResizeImage(file: File, opts: CropOptions): Promise<Blob> {
  if (opts.sheet !== "none") {
    return generatePassportSheetBlob(file, opts, opts.sheet, opts.cutMarks);
  }

  const canvas = await renderCroppedCanvas(file, opts);
  const mime =
    opts.format === "png" ? "image/png" : opts.format === "webp" ? "image/webp" : "image/jpeg";

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Failed to export cropped image."));
      },
      mime,
      mime === "image/png" ? undefined : Math.max(0.15, Math.min(1, opts.quality))
    );
  });
}

/**
 * Generates a print-ready tiled photo sheet (A4, Letter, 4R, 6R) at 300 DPI
 * with optional crisp corner cut marks around every passport/ID tile.
 */
export async function generatePassportSheetBlob(
  file: File,
  opts: CropOptions,
  sheetId: Exclude<PhotoSheetId, "none">,
  cutMarks = true
): Promise<Blob> {
  const tile = await renderCroppedCanvas(file, opts);
  const spec = PHOTO_SHEET_SPECS[sheetId];
  const sheetCanvas = document.createElement("canvas");
  sheetCanvas.width = spec.widthPx;
  sheetCanvas.height = spec.heightPx;
  const ctx = sheetCanvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, spec.widthPx, spec.heightPx);

  const margin = sheetId === "4r" || sheetId === "6r" ? 48 : 96;
  const gap = 36;
  const tileW = tile.width;
  const tileH = tile.height;

  const cols = Math.max(1, Math.floor((spec.widthPx - margin * 2 + gap) / (tileW + gap)));
  const rows = Math.max(1, Math.floor((spec.heightPx - margin * 2 + gap) / (tileH + gap)));

  const gridW = cols * tileW + (cols - 1) * gap;
  const gridH = rows * tileH + (rows - 1) * gap;
  const startX = Math.round((spec.widthPx - gridW) / 2);
  const startY = Math.round((spec.heightPx - gridH) / 2);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * (tileW + gap);
      const y = startY + r * (tileH + gap);
      ctx.drawImage(tile, x, y);

      if (cutMarks) {
        ctx.save();
        ctx.strokeStyle = "#71717a";
        ctx.lineWidth = 2;
        const tick = 16;
        // Top-left
        ctx.beginPath();
        ctx.moveTo(x - 10, y);
        ctx.lineTo(x + tick - 10, y);
        ctx.moveTo(x, y - 10);
        ctx.lineTo(x, y + tick - 10);
        // Top-right
        ctx.moveTo(x + tileW + 10, y);
        ctx.lineTo(x + tileW - tick + 10, y);
        ctx.moveTo(x + tileW, y - 10);
        ctx.lineTo(x + tileW, y + tick - 10);
        // Bottom-left
        ctx.moveTo(x - 10, y + tileH);
        ctx.lineTo(x + tick - 10, y + tileH);
        ctx.moveTo(x, y + tileH + 10);
        ctx.lineTo(x, y + tileH - tick + 10);
        // Bottom-right
        ctx.moveTo(x + tileW + 10, y + tileH);
        ctx.lineTo(x + tileW - tick + 10, y + tileH);
        ctx.moveTo(x + tileW, y + tileH + 10);
        ctx.lineTo(x + tileW, y + tileH - tick + 10);
        ctx.stroke();

        // Thin inner border for scissors precision
        ctx.strokeStyle = "rgba(113,113,122,0.35)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, tileW, tileH);
        ctx.restore();
      }
    }
  }

  const mime = opts.format === "png" ? "image/png" : opts.format === "webp" ? "image/webp" : "image/jpeg";
  return new Promise<Blob>((resolve, reject) => {
    sheetCanvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Failed to export passport sheet."));
      },
      mime,
      mime === "image/png" ? undefined : 0.94
    );
  });
}

/** Stamps clean text or locked static NagaFile logo watermark on an image File/Blob */
export async function applyWatermarkToImage(
  source: File | Blob,
  opts: WatermarkOptions,
  outputFormat: "jpeg" | "png" | "webp" = "png"
): Promise<Blob> {
  const objectUrl = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image for watermark."));
      el.src = objectUrl;
    });

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");

    ctx.drawImage(img, 0, 0, w, h);
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, opts.opacity));

    const pad = Math.round(Math.min(w, h) * 0.04);

    if (opts.kind === "logo") {
      try {
        const logoImg = await loadLockedBrandImage();
        const targetW = Math.max(24, Math.round(w * (opts.sizePercent / 100)));
        const targetH = targetW;

        if (opts.position === "tiled") {
          const cols = 3;
          const rows = 3;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const x = Math.round(((c + 0.5) / cols) * w - targetW * 0.35);
              const y = Math.round(((r + 0.5) / rows) * h - targetH * 0.35);
              drawLockedLogoSquare(
                ctx,
                logoImg,
                x,
                y,
                Math.round(targetW * 0.7),
                0.2
              );
            }
          }
        } else {
          let x = w - targetW - pad;
          let y = h - targetH - pad;
          if (opts.position === "bottom-left") {
            x = pad;
            y = h - targetH - pad;
          } else if (opts.position === "top-left") {
            x = pad;
            y = pad;
          } else if (opts.position === "top-right") {
            x = w - targetW - pad;
            y = pad;
          } else if (opts.position === "center") {
            x = Math.round((w - targetW) / 2);
            y = Math.round((h - targetH) / 2);
          }
          drawLockedLogoSquare(ctx, logoImg, x, y, targetW, 0.2);
        }
      } catch {
        // Leave original image untouched if static logo fails to decode
      }
    } else if (opts.kind === "text" && opts.text.trim()) {
      const label = opts.text.trim();
      const fontSize = Math.max(14, Math.round((w * opts.sizePercent) / 340));
      ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = opts.color || "#09090b";
      ctx.textBaseline = "middle";

      if (opts.position === "tiled") {
        const cols = 3;
        const rows = 3;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cx = ((c + 0.5) / cols) * w;
            const cy = ((r + 0.5) / rows) * h;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate((-24 * Math.PI) / 180);
            ctx.textAlign = "center";
            ctx.fillText(label, 0, 0);
            ctx.restore();
          }
        }
      } else {
        let x = w - pad;
        let y = h - pad - fontSize * 0.4;
        ctx.textAlign = "right";
        if (opts.position === "bottom-left") {
          x = pad;
          ctx.textAlign = "left";
        } else if (opts.position === "top-left") {
          x = pad;
          y = pad + fontSize * 0.5;
          ctx.textAlign = "left";
        } else if (opts.position === "top-right") {
          x = w - pad;
          y = pad + fontSize * 0.5;
          ctx.textAlign = "right";
        } else if (opts.position === "center") {
          x = w / 2;
          y = h / 2;
          ctx.textAlign = "center";
        }
        ctx.fillText(label, x, y);
      }
    }

    ctx.restore();

    const mime =
      outputFormat === "jpeg"
        ? "image/jpeg"
        : outputFormat === "webp"
        ? "image/webp"
        : "image/png";

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error("Failed to export watermarked image."));
        },
        mime,
        mime === "image/png" ? undefined : 0.92
      );
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
