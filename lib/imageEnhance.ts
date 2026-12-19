/**
 * High-tech Image & Night / Low-Light Recovery engine (100% browser-native).
 * Includes exposure lift, soft-knee shadow recovery, gamma curve,
 * edge-preserving luminance/chroma denoise, unsharp mask sharpening,
 * white balance tint, and Bradley-Roth integral-image Document/Text Rescue
 * for faint low-light receipts, notes, and OCR-ready scans.
 */

export type EnhancePresetId =
  | "custom"
  | "night-photo"
  | "deep-dark"
  | "doc-rescue"
  | "ocr-bw";

export type DocRescueMode = "off" | "scan" | "ocr-bw";

export interface NightEnhanceOptions {
  preset: EnhancePresetId;
  exposureEv: number; // -0.5 to 2.5
  shadows: number; // 0 to 100
  gamma: number; // 0.6 to 2.2 (higher lifts shadows/midtones)
  denoise: number; // 0 to 100
  sharpen: number; // 0 to 100
  saturation: number; // 0 to 1.8
  warmth: number; // -40 to 40
  docMode: DocRescueMode;
  docThreshold: number; // 0.05 to 0.35 sensitivity
  docContrast: number; // 1.0 to 2.4
}

export const DEFAULT_ENHANCE_OPTIONS: NightEnhanceOptions = {
  preset: "night-photo",
  exposureEv: 0.65,
  shadows: 52,
  gamma: 1.28,
  denoise: 28,
  sharpen: 30,
  saturation: 1.08,
  warmth: 0,
  docMode: "off",
  docThreshold: 0.14,
  docContrast: 1.5,
};

export const ENHANCE_PRESETS: Record<
  Exclude<EnhancePresetId, "custom">,
  Partial<NightEnhanceOptions>
> = {
  "night-photo": {
    exposureEv: 0.65,
    shadows: 52,
    gamma: 1.28,
    denoise: 28,
    sharpen: 30,
    saturation: 1.08,
    warmth: 4,
    docMode: "off",
  },
  "deep-dark": {
    exposureEv: 1.35,
    shadows: 82,
    gamma: 1.62,
    denoise: 54,
    sharpen: 38,
    saturation: 1.12,
    warmth: 6,
    docMode: "off",
  },
  "doc-rescue": {
    exposureEv: 0.45,
    shadows: 40,
    gamma: 1.18,
    denoise: 22,
    sharpen: 50,
    saturation: 0.9,
    warmth: 0,
    docMode: "scan",
    docThreshold: 0.14,
    docContrast: 1.65,
  },
  "ocr-bw": {
    exposureEv: 0.35,
    shadows: 35,
    gamma: 1.15,
    denoise: 18,
    sharpen: 55,
    saturation: 0,
    warmth: 0,
    docMode: "ocr-bw",
    docThreshold: 0.13,
    docContrast: 1.9,
  },
};

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Applies fast edge-preserving 3x3 bilateral-style denoise.
 * Smooths dark/flat low-light speckles while keeping crisp text & silhouette edges.
 */
function applyEdgePreservingDenoise(
  src: Uint8ClampedArray<ArrayBuffer>,
  w: number,
  h: number,
  strength: number
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(src.length);
  const t = Math.max(0, Math.min(1, strength / 100));
  const sigmaColor = 10 + t * 44;
  const invTwoSigmaSq = 1 / (2 * sigmaColor * sigmaColor);
  const blend = 0.25 + t * 0.72;

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r0 = src[idx];
      const g0 = src[idx + 1];
      const b0 = src[idx + 2];
      const l0 = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;

      let sumR = r0;
      let sumG = g0;
      let sumB = b0;
      let sumW = 1;

      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(w - 1, x + 1);

      for (let ny = y0; ny <= y1; ny++) {
        for (let nx = x0; nx <= x1; nx++) {
          if (nx === x && ny === y) continue;
          const nIdx = (ny * w + nx) * 4;
          const rn = src[nIdx];
          const gn = src[nIdx + 1];
          const bn = src[nIdx + 2];
          const ln = 0.299 * rn + 0.587 * gn + 0.114 * bn;
          const diff = ln - l0;
          const wt = Math.exp(-(diff * diff) * invTwoSigmaSq);
          sumR += rn * wt;
          sumG += gn * wt;
          sumB += bn * wt;
          sumW += wt;
        }
      }

      const avgR = sumR / sumW;
      const avgG = sumG / sumW;
      const avgB = sumB / sumW;

      out[idx] = clamp255(r0 + (avgR - r0) * blend);
      out[idx + 1] = clamp255(g0 + (avgG - g0) * blend);
      out[idx + 2] = clamp255(b0 + (avgB - b0) * blend);
      out[idx + 3] = src[idx + 3];
    }
  }
  return out;
}

/**
 * Unsharp-mask edge sharpening pass.
 */
function applyUnsharpMask(
  src: Uint8ClampedArray<ArrayBuffer>,
  w: number,
  h: number,
  amountPercent: number
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(src.length);
  const amount = (Math.max(0, Math.min(100, amountPercent)) / 100) * 1.45;

  for (let y = 0; y < h; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(w - 1, x + 1);
      const i = (y * w + x) * 4;
      const iL = (y * w + xm) * 4;
      const iR = (y * w + xp) * 4;
      const iU = (ym * w + x) * 4;
      const iD = (yp * w + x) * 4;

      for (let c = 0; c < 3; c++) {
        const center = src[i + c];
        const blur = (src[iL + c] + src[iR + c] + src[iU + c] + src[iD + c] + center) * 0.2;
        out[i + c] = clamp255(center + (center - blur) * amount);
      }
      out[i + 3] = src[i + 3];
    }
  }
  return out;
}

/**
 * O(W*H) integral-image local background illumination normalizer.
 * Rescues faint night-time document text, receipts, and whiteboards for OCR.
 */
function applyDocumentRescue(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  mode: "scan" | "ocr-bw",
  thresholdFrac: number,
  contrastBoost: number
) {
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    gray[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }

  // Summed area table (1-padded)
  const stride = w + 1;
  const sat = new Float64Array((w + 1) * (h + 1));
  for (let y = 1; y <= h; y++) {
    let rowSum = 0;
    const gRow = (y - 1) * w;
    const sRow = y * stride;
    const sPrev = (y - 1) * stride;
    for (let x = 1; x <= w; x++) {
      rowSum += gray[gRow + x - 1];
      sat[sRow + x] = sat[sPrev + x] + rowSum;
    }
  }

  const radius = Math.max(8, Math.round(Math.min(w, h) * 0.045));

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h - 1, y + radius);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);
      const count = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        sat[(y1 + 1) * stride + (x1 + 1)] -
        sat[y0 * stride + (x1 + 1)] -
        sat[(y1 + 1) * stride + x0] +
        sat[y0 * stride + x0];
      const localMean = Math.max(10, sum / count);
      const idx = y * w + x;
      const p = idx * 4;

      if (mode === "ocr-bw") {
        const isInk = gray[idx] < localMean * (1 - thresholdFrac);
        const v = isInk ? 12 : 252;
        data[p] = v;
        data[p + 1] = v;
        data[p + 2] = v;
      } else {
        // Illumination division keeps soft ink anti-aliasing while flattening dark shadows
        const normR = (data[p] / localMean) * 244;
        const normG = (data[p + 1] / localMean) * 244;
        const normB = (data[p + 2] / localMean) * 244;
        const whitePt = 250;
        const lift = (val: number) =>
          clamp255(whitePt - (whitePt - val) * contrastBoost);
        data[p] = lift(normR);
        data[p + 1] = lift(normG);
        data[p + 2] = lift(normB);
      }
    }
  }
}

export function processImageDataNightEnhance(
  input: ImageData,
  opts: NightEnhanceOptions
): ImageData {
  const { width: w, height: h } = input;
  let pixels: Uint8ClampedArray<ArrayBuffer> = new Uint8ClampedArray(input.data);

  // 1. Exposure, shadow recovery, gamma, saturation & warmth
  const expMul = Math.pow(2, opts.exposureEv);
  const shadowStrength = Math.max(0, Math.min(1, opts.shadows / 100));
  const invGamma = 1 / Math.max(0.45, Math.min(2.6, opts.gamma || 1));
  const sat = Math.max(0, Math.min(2, opts.saturation));
  const warmShift = (opts.warmth || 0) * 0.65;

  // Build 256-entry tone curve LUT for speed
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    let v = (i / 255) * expMul;
    // Soft highlight rolloff so bright lamps don't harshly clip
    if (v > 0.72) {
      v = 0.72 + (1 - Math.exp(-(v - 0.72) * 2.2)) * 0.28;
    }
    const n = Math.max(0, Math.min(1, v));
    // Soft-knee shadow lift strongest in deep shadows
    const shadowWeight = Math.pow(1 - n, 2.15);
    const lifted = Math.min(1, n + shadowWeight * shadowStrength * 0.44);
    const gammaOut = Math.pow(lifted, invGamma);
    lut[i] = clamp255(Math.round(gammaOut * 255));
  }

  for (let i = 0; i < pixels.length; i += 4) {
    let r = lut[pixels[i]] + warmShift;
    let g = lut[pixels[i + 1]];
    let b = lut[pixels[i + 2]] - warmShift * 0.85;

    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    r = luma + (r - luma) * sat;
    g = luma + (g - luma) * sat;
    b = luma + (b - luma) * sat;

    pixels[i] = clamp255(r);
    pixels[i + 1] = clamp255(g);
    pixels[i + 2] = clamp255(b);
  }

  // 2. Edge-preserving denoise
  if (opts.denoise > 1) {
    pixels = applyEdgePreservingDenoise(pixels, w, h, opts.denoise);
  }

  // 3. Document / Text rescue (adaptive local background normalization)
  if (opts.docMode !== "off") {
    applyDocumentRescue(pixels, w, h, opts.docMode, opts.docThreshold, opts.docContrast);
  }

  // 4. Edge sharpening
  if (opts.sharpen > 1) {
    pixels = applyUnsharpMask(pixels, w, h, opts.sharpen);
  }

  return new ImageData(pixels, w, h);
}

function loadImg(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read image."));
    img.src = url;
  });
}

export async function enhanceImageToBlob(
  file: File,
  opts: NightEnhanceOptions,
  format: "png" | "jpeg" | "webp" = "png",
  quality = 0.94,
  maxSide?: number
): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImg(url);
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    if (maxSide && Math.max(w, h) > maxSide) {
      const s = maxSide / Math.max(w, h);
      w = Math.max(1, Math.round(w * s));
      h = Math.max(1, Math.round(h * s));
    }

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");

    ctx.drawImage(img, 0, 0, w, h);
    const input = ctx.getImageData(0, 0, w, h);
    const enhanced = processImageDataNightEnhance(input, opts);
    ctx.putImageData(enhanced, 0, 0);

    const mime =
      format === "jpeg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Failed to encode enhanced image."))),
        mime,
        mime === "image/png" ? undefined : quality
      );
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
