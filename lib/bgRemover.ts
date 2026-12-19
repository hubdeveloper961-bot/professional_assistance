export type BgReplaceMode = "transparent" | "solid" | "gradient" | "image";

export interface BgCompositeOptions {
  mode: BgReplaceMode;
  solidColor: string;
  gradientFrom: string;
  gradientTo: string;
  bgImageUrl: string | null;
}

/**
 * Samples the outer border pixels of an image to estimate the dominant backdrop color,
 * then runs an iterative edge-seeded flood-fill with soft feathering to cut out the background.
 * Returns a full-resolution RGBA mask array (Uint8Array of length width * height, 0=removed, 255=kept).
 */
export function computeSmartAlphaMask(
  imageData: ImageData,
  tolerance = 36
): Uint8Array {
  const { width, height, data } = imageData;
  const total = width * height;
  const mask = new Uint8Array(total);
  mask.fill(255);

  // Sample border pixels (top, bottom, left, right)
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  const stepX = Math.max(1, Math.floor(width / 40));
  const stepY = Math.max(1, Math.floor(height / 40));

  for (let x = 0; x < width; x += stepX) {
    const t = (0 * width + x) * 4;
    const b = ((height - 1) * width + x) * 4;
    sumR += data[t] + data[b];
    sumG += data[t + 1] + data[b + 1];
    sumB += data[t + 2] + data[b + 2];
    count += 2;
  }
  for (let y = 0; y < height; y += stepY) {
    const l = (y * width + 0) * 4;
    const r = (y * width + (width - 1)) * 4;
    sumR += data[l] + data[r];
    sumG += data[l + 1] + data[r + 1];
    sumB += data[l + 2] + data[r + 2];
    count += 2;
  }

  const bgR = count > 0 ? sumR / count : 255;
  const bgG = count > 0 ? sumG / count : 255;
  const bgB = count > 0 ? sumB / count : 255;

  const hardThresh = tolerance * tolerance * 3;
  const softThresh = (tolerance + 18) * (tolerance + 18) * 3;

  const distSq = (idx4: number): number => {
    const dr = data[idx4] - bgR;
    const dg = data[idx4 + 1] - bgG;
    const db = data[idx4 + 2] - bgB;
    return dr * dr + dg * dg + db * db;
  };

  // Iterative BFS from all 4 image edges
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryPush = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const pos = y * width + x;
    if (visited[pos]) return;
    visited[pos] = 1;
    const d = distSq(pos * 4);
    if (d <= hardThresh) {
      mask[pos] = 0;
      queue[tail++] = pos;
    } else if (d <= softThresh) {
      // Soft feather transition at boundary
      const alpha = Math.round(((d - hardThresh) / Math.max(1, softThresh - hardThresh)) * 255);
      mask[pos] = Math.max(0, Math.min(255, alpha));
    }
  };

  for (let x = 0; x < width; x++) {
    tryPush(x, 0);
    tryPush(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    tryPush(0, y);
    tryPush(width - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    const x = pos % width;
    const y = (pos - x) / width;
    if (x > 0) tryPush(x - 1, y);
    if (x < width - 1) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y < height - 1) tryPush(x, y + 1);
  }

  return mask;
}

export async function renderBgCompositeBlob(
  sourceCanvas: HTMLCanvasElement,
  mask: Uint8Array,
  originalImageData: ImageData,
  bg: BgCompositeOptions,
  format: "png" | "jpeg" | "webp" = "png"
): Promise<Blob> {
  const width = sourceCanvas.width;
  const height = sourceCanvas.height;

  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  // Draw chosen background first
  if (bg.mode === "solid") {
    ctx.fillStyle = bg.solidColor || "#ffffff";
    ctx.fillRect(0, 0, width, height);
  } else if (bg.mode === "gradient") {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, bg.gradientFrom || "#f4f4f5");
    grad.addColorStop(1, bg.gradientTo || "#27272a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (bg.mode === "image" && bg.bgImageUrl) {
    try {
      const bgImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("BG_LOAD_ERROR"));
        el.src = bg.bgImageUrl!;
      });
      const scale = Math.max(width / bgImg.naturalWidth, height / bgImg.naturalHeight);
      const dw = bgImg.naturalWidth * scale;
      const dh = bgImg.naturalHeight * scale;
      ctx.drawImage(bgImg, (width - dw) / 2, (height - dh) / 2, dw, dh);
    } catch {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }
  } else if (format === "jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }

  // Draw masked foreground via offscreen canvas
  const fg = document.createElement("canvas");
  fg.width = width;
  fg.height = height;
  const fgCtx = fg.getContext("2d");
  if (fgCtx) {
    const copy = new Uint8ClampedArray(originalImageData.data);
    for (let i = 0; i < mask.length; i++) {
      copy[i * 4 + 3] = Math.round((copy[i * 4 + 3] * mask[i]) / 255);
    }
    fgCtx.putImageData(new ImageData(copy, width, height), 0, 0);
    ctx.drawImage(fg, 0, 0);
  }

  const mime =
    format === "jpeg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";
  return new Promise<Blob>((resolve, reject) => {
    out.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Failed to export background-edited image."));
      },
      mime,
      mime === "image/png" ? undefined : 0.92
    );
  });
}
