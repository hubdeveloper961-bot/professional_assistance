import type { ImageOutputFormat } from "./types";

export interface ImageTransformOptions {
  format: ImageOutputFormat;
  quality: number; // 0.1 - 1.0
  maxDimension?: number; // 0 or undefined = preserve size
  backgroundColor?: string; // used for JPEG transparency flattening
  rotation?: 0 | 90 | 180 | 270;
}

export interface ImageTransformResult {
  blob: Blob;
  width: number;
  height: number;
  mimeType: string;
}

function getMimeType(format: ImageOutputFormat): string {
  if (format === "png") return "image/png";
  if (format === "webp") return "image/webp";
  return "image/jpeg";
}

function computeTargetDimensions(
  srcW: number,
  srcH: number,
  maxDimension?: number
): { width: number; height: number } {
  if (!maxDimension || maxDimension <= 0) {
    return { width: srcW, height: srcH };
  }
  const maxSide = Math.max(srcW, srcH);
  if (maxSide <= maxDimension) {
    return { width: srcW, height: srcH };
  }
  const ratio = maxDimension / maxSide;
  return {
    width: Math.max(1, Math.round(srcW * ratio)),
    height: Math.max(1, Math.round(srcH * ratio)),
  };
}

/**
 * Attempts off-main-thread image processing using an inline Blob Web Worker
 * backed by OffscreenCanvas + createImageBitmap. Falls back seamlessly if unsupported.
 */
async function processViaWorker(
  file: File,
  opts: ImageTransformOptions
): Promise<ImageTransformResult> {
  if (
    typeof Worker === "undefined" ||
    typeof OffscreenCanvas === "undefined" ||
    typeof createImageBitmap === "undefined"
  ) {
    throw new Error("WORKER_UNSUPPORTED");
  }

  const workerSource = `
    self.onmessage = async (event) => {
      const { file, mimeType, quality, maxDimension, backgroundColor, rotation } = event.data;
      try {
        const bitmap = await createImageBitmap(file);
        const srcW = bitmap.width;
        const srcH = bitmap.height;
        let targetW = srcW;
        let targetH = srcH;
        if (maxDimension && maxDimension > 0) {
          const maxSide = Math.max(srcW, srcH);
          if (maxSide > maxDimension) {
            const ratio = maxDimension / maxSide;
            targetW = Math.max(1, Math.round(srcW * ratio));
            targetH = Math.max(1, Math.round(srcH * ratio));
          }
        }

        const rot = rotation || 0;
        const swapped = rot === 90 || rot === 270;
        const canvasW = swapped ? targetH : targetW;
        const canvasH = swapped ? targetW : targetH;

        const canvas = new OffscreenCanvas(canvasW, canvasH);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('NO_2D_CTX');

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        if (mimeType === 'image/jpeg') {
          ctx.fillStyle = backgroundColor || '#ffffff';
          ctx.fillRect(0, 0, canvasW, canvasH);
        }

        ctx.save();
        ctx.translate(canvasW / 2, canvasH / 2);
        if (rot) ctx.rotate((rot * Math.PI) / 180);
        ctx.drawImage(bitmap, -targetW / 2, -targetH / 2, targetW, targetH);
        ctx.restore();
        bitmap.close();

        const blob = await canvas.convertToBlob({
          type: mimeType,
          quality: mimeType === 'image/png' ? undefined : quality,
        });
        self.postMessage({ ok: true, blob, width: canvasW, height: canvasH, mimeType });
      } catch (err) {
        self.postMessage({ ok: false, error: String(err && err.message ? err.message : err) });
      }
    };
  `;

  const mimeType = getMimeType(opts.format);
  const workerBlob = new Blob([workerSource], { type: "application/javascript" });
  const workerUrl = URL.createObjectURL(workerBlob);
  const worker = new Worker(workerUrl);

  try {
    return await new Promise<ImageTransformResult>((resolve, reject) => {
      worker.onmessage = (e) => {
        if (e.data?.ok && e.data.blob instanceof Blob) {
          resolve({
            blob: e.data.blob,
            width: e.data.width,
            height: e.data.height,
            mimeType: e.data.mimeType,
          });
        } else {
          reject(new Error(e.data?.error || "WORKER_FAILED"));
        }
      };
      worker.onerror = (err) => reject(new Error(err.message || "WORKER_ERROR"));
      worker.postMessage({
        file,
        mimeType,
        quality: Math.min(1, Math.max(0.1, opts.quality)),
        maxDimension: opts.maxDimension || 0,
        backgroundColor: opts.backgroundColor || "#ffffff",
        rotation: opts.rotation || 0,
      });
    });
  } finally {
    worker.terminate();
    URL.revokeObjectURL(workerUrl);
  }
}

async function processViaCanvas(
  file: File,
  opts: ImageTransformOptions
): Promise<ImageTransformResult> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Imeshindwa kusoma picha: ${file.name}`));
      el.src = objectUrl;
    });

    const { width: targetW, height: targetH } = computeTargetDimensions(
      img.naturalWidth,
      img.naturalHeight,
      opts.maxDimension
    );

    const rot = opts.rotation || 0;
    const swapped = rot === 90 || rot === 270;
    const canvasW = swapped ? targetH : targetW;
    const canvasH = swapped ? targetW : targetH;

    const canvas = document.createElement("canvas");
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Kivinjari hakiruhusu mchoro wa Canvas.");

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const mimeType = getMimeType(opts.format);
    if (mimeType === "image/jpeg") {
      ctx.fillStyle = opts.backgroundColor || "#ffffff";
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    ctx.save();
    ctx.translate(canvasW / 2, canvasH / 2);
    if (rot) ctx.rotate((rot * Math.PI) / 180);
    ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
    ctx.restore();

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error("Imeshindwa kuunda faili la picha."));
        },
        mimeType,
        mimeType === "image/png" ? undefined : Math.min(1, Math.max(0.1, opts.quality))
      );
    });

    return { blob, width: canvasW, height: canvasH, mimeType };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function transformImageFile(
  file: File,
  opts: ImageTransformOptions
): Promise<ImageTransformResult> {
  try {
    return await processViaWorker(file, opts);
  } catch {
    return await processViaCanvas(file, opts);
  }
}

/**
 * Helper to draw an image onto a canvas cropped/scaled/aligned/rotated according
 * to LayoutConfig for crisp PDF embedding (handles Fill/Crop, Fit, Stretch, Original).
 */
export async function renderImageToPageDataUrl(
  file: File,
  pageW: number,
  pageH: number,
  layout: {
    horizontalAlign: "left" | "center" | "right";
    verticalAlign: "top" | "middle" | "bottom";
    fitMode: "fit" | "fill" | "stretch" | "original";
    marginPt: number;
    rotation: 0 | 90 | 180 | 270;
  },
  backgroundColor = "#ffffff",
  dpiScale = 2.2
): Promise<{ dataUrl: string; format: "JPEG" | "PNG" }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Imeshindwa kusoma picha: ${file.name}`));
      el.src = objectUrl;
    });

    // Render rotated image to an offscreen buffer first
    const rot = layout.rotation || 0;
    const swapped = rot === 90 || rot === 270;
    const rotatedW = swapped ? img.naturalHeight : img.naturalWidth;
    const rotatedH = swapped ? img.naturalWidth : img.naturalHeight;

    const srcCanvas = document.createElement("canvas");
    srcCanvas.width = rotatedW;
    srcCanvas.height = rotatedH;
    const srcCtx = srcCanvas.getContext("2d");
    if (!srcCtx) throw new Error("Imeshindwa kuandaa picha.");

    srcCtx.save();
    srcCtx.translate(rotatedW / 2, rotatedH / 2);
    if (rot) srcCtx.rotate((rot * Math.PI) / 180);
    srcCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    srcCtx.restore();

    // Limit maximum canvas resolution so mobile browsers don't run out of memory
    const maxCanvasSide = 2800;
    const rawScale = Math.min(dpiScale, maxCanvasSide / Math.max(pageW, pageH));
    const scale = Math.max(1, rawScale);

    const outCanvas = document.createElement("canvas");
    outCanvas.width = Math.max(1, Math.round(pageW * scale));
    outCanvas.height = Math.max(1, Math.round(pageH * scale));
    const ctx = outCanvas.getContext("2d");
    if (!ctx) throw new Error("Imeshindwa kuunda ukurasa wa PDF.");

    ctx.fillStyle = backgroundColor || "#ffffff";
    ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const margin = Math.min(layout.marginPt, Math.min(pageW, pageH) * 0.42);
    const boxX = margin * scale;
    const boxY = margin * scale;
    const boxW = Math.max(1, (pageW - margin * 2) * scale);
    const boxH = Math.max(1, (pageH - margin * 2) * scale);

    ctx.save();
    ctx.beginPath();
    ctx.rect(boxX, boxY, boxW, boxH);
    ctx.clip();

    if (layout.fitMode === "stretch") {
      ctx.drawImage(srcCanvas, boxX, boxY, boxW, boxH);
    } else if (layout.fitMode === "fill") {
      const coverScale = Math.max(boxW / rotatedW, boxH / rotatedH);
      const drawW = rotatedW * coverScale;
      const drawH = rotatedH * coverScale;
      const dx =
        layout.horizontalAlign === "left"
          ? boxX
          : layout.horizontalAlign === "right"
          ? boxX + (boxW - drawW)
          : boxX + (boxW - drawW) / 2;
      const dy =
        layout.verticalAlign === "top"
          ? boxY
          : layout.verticalAlign === "bottom"
          ? boxY + (boxH - drawH)
          : boxY + (boxH - drawH) / 2;
      ctx.drawImage(srcCanvas, dx, dy, drawW, drawH);
    } else if (layout.fitMode === "original") {
      // 96 CSS px ≈ 72 pt → 0.75 pt per px
      const ptW = rotatedW * 0.75;
      const ptH = rotatedH * 0.75;
      const drawW = ptW * scale;
      const drawH = ptH * scale;
      const dx =
        layout.horizontalAlign === "left"
          ? boxX
          : layout.horizontalAlign === "right"
          ? boxX + (boxW - drawW)
          : boxX + (boxW - drawW) / 2;
      const dy =
        layout.verticalAlign === "top"
          ? boxY
          : layout.verticalAlign === "bottom"
          ? boxY + (boxH - drawH)
          : boxY + (boxH - drawH) / 2;
      ctx.drawImage(srcCanvas, dx, dy, drawW, drawH);
    } else {
      // fit (contain)
      const containScale = Math.min(boxW / rotatedW, boxH / rotatedH);
      const drawW = rotatedW * containScale;
      const drawH = rotatedH * containScale;
      const dx =
        layout.horizontalAlign === "left"
          ? boxX
          : layout.horizontalAlign === "right"
          ? boxX + (boxW - drawW)
          : boxX + (boxW - drawW) / 2;
      const dy =
        layout.verticalAlign === "top"
          ? boxY
          : layout.verticalAlign === "bottom"
          ? boxY + (boxH - drawH)
          : boxY + (boxH - drawH) / 2;
      ctx.drawImage(srcCanvas, dx, dy, drawW, drawH);
    }

    ctx.restore();

    const dataUrl = outCanvas.toDataURL("image/jpeg", 0.92);
    return { dataUrl, format: "JPEG" };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
