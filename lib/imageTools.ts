import { loadBrandImage } from "./brand";
import type { WatermarkOptions } from "./pdfTools";

export type CropPresetId = "free" | "passport" | "square" | "story" | "landscape" | "web-og";

export interface CropPreset {
  id: CropPresetId;
  width: number;
  height: number;
  aspect: number; // w / h
}

export const CROP_PRESETS: Record<Exclude<CropPresetId, "free">, CropPreset> = {
  passport: { id: "passport", width: 413, height: 531, aspect: 35 / 45 }, // 35x45mm @ 300dpi
  square: { id: "square", width: 1080, height: 1080, aspect: 1 },
  story: { id: "story", width: 1080, height: 1920, aspect: 9 / 16 },
  landscape: { id: "landscape", width: 1280, height: 720, aspect: 16 / 9 },
  "web-og": { id: "web-og", width: 1200, height: 630, aspect: 1200 / 630 },
};

export interface CropOptions {
  preset: CropPresetId;
  customWidth: number;
  customHeight: number;
  zoom: number; // 1.0 to 3.0
  panX: number; // 0 to 1 (0.5 centered)
  panY: number; // 0 to 1 (0.5 centered)
  format: "jpeg" | "png" | "webp";
  quality: number;
  backgroundColor: string;
}

export async function cropAndResizeImage(file: File, opts: CropOptions): Promise<Blob> {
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

    const mime =
      opts.format === "png" ? "image/png" : opts.format === "webp" ? "image/webp" : "image/jpeg";
    if (mime === "image/jpeg") {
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

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error("Failed to export cropped image."));
        },
        mime,
        mime === "image/png" ? undefined : Math.max(0.15, Math.min(1, opts.quality))
      );
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Stamps a clean text or logo watermark on an image File/Blob */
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

    if (opts.kind === "logo" && opts.logoSrc) {
      try {
        const logoImg = await loadBrandImage(opts.logoSrc);
        const aspect = logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0
          ? logoImg.naturalWidth / logoImg.naturalHeight
          : 1;
        const targetW = Math.max(24, Math.round(w * (opts.sizePercent / 100)));
        const targetH = Math.max(12, Math.round(targetW / aspect));

        if (opts.position === "tiled") {
          const cols = 3;
          const rows = 3;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const x = Math.round(((c + 0.5) / cols) * w - targetW * 0.35);
              const y = Math.round(((r + 0.5) / rows) * h - targetH * 0.35);
              ctx.drawImage(logoImg, x, y, targetW * 0.7, targetH * 0.7);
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
          ctx.drawImage(logoImg, x, y, targetW, targetH);
        }
      } catch {
        // Leave original image untouched if logo fails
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
