import type { ImageSuiteToolId } from "./imageSuiteCatalog";
import { computeSmartAlphaMask, renderBgCompositeBlob } from "./bgRemover";
import { DEFAULT_ENHANCE_OPTIONS, enhanceImageToBlob } from "./imageEnhance";
import { applyWatermarkToImage } from "./imageTools";
import { formatBytes, nextTick, sanitizeFileName, stripExtension } from "./utils";

export interface ImageSuiteOutputFile {
  name: string;
  blob: Blob;
  mimeType: string;
  width?: number;
  height?: number;
}

export interface ImageMetadataReport {
  fileName: string;
  mimeType: string;
  fileSize: number;
  width: number;
  height: number;
  megapixels: string;
  aspectRatio: string;
  hasExif: boolean;
  hasGps: boolean;
  make?: string;
  model?: string;
  dateTime?: string;
  software?: string;
  orientation?: number;
}

export interface DuplicateGroup {
  primaryName: string;
  primarySize: number;
  similarity: number;
  items: Array<{ name: string; size: number; similarity: number; url: string }>;
}

export interface ImageSuiteResult {
  files: ImageSuiteOutputFile[];
  note: string;
  base64Text?: string;
  metadata?: ImageMetadataReport;
  duplicates?: DuplicateGroup[];
  compareDiffPercent?: number;
  compareHeatmapUrl?: string;
}

export type ImageOutputFmt = "jpeg" | "png" | "webp" | "avif";
export type FilterPreset = "none" | "vivid" | "film" | "noir" | "warm" | "cool" | "fade" | "sepia";
export type CropRatioPreset = "1:1" | "4:3" | "16:9" | "9:16" | "3:2";

export interface ImageSuiteOptions {
  outputFormat: ImageOutputFmt;
  quality: number; // 0.1 - 1.0
  bgFill: string; // used for PNG->JPG flatten & border
  targetKb: number;
  // Resize
  resizeWidth: number;
  resizeHeight: number;
  resizePercent: number;
  resizeLockAspect: boolean;
  resizeMode: "dimensions" | "percent";
  // Crop
  cropRatio: CropRatioPreset;
  cropZoom: number;
  cropPanX: number; // 0..1
  cropPanY: number; // 0..1
  // Rotate / Flip
  rotationDeg: number; // 90,180,270 or fine angle
  flipH: boolean;
  flipV: boolean;
  // Border & Rounded
  borderWidthPx: number;
  borderColor: string;
  cornerRadiusPercent: number; // 0..50
  circleAvatar: boolean;
  // Upscale / Polish
  upscaleFactor: 2 | 4;
  sharpenStrength: number; // 0..100
  blurRadiusPx: number; // 1..40
  pixelBlockSize: number; // 4..64
  bgTolerance: number; // 12..85
  bgReplaceMode: "transparent" | "solid" | "gradient";
  bgSolidColor: string;
  bgGradientFrom: string;
  bgGradientTo: string;
  opacityPercent: number; // 5..100
  chromaKeyEnabled: boolean;
  chromaKeyColor: string;
  chromaKeyTolerance: number;
  // Color & Filters
  filterPreset: FilterPreset;
  brightness: number; // 0..200 (%)
  contrast: number; // 0..200 (%)
  saturation: number; // 0..200 (%)
  hueRotate: number; // -180..180
  warmth: number; // -60..60
  // Watermark
  watermarkKind: "text" | "logo";
  watermarkText: string;
  watermarkPosition: "bottom-right" | "bottom-left" | "top-right" | "top-left" | "center" | "tiled";
  watermarkOpacity: number;
  watermarkSize: number;
  watermarkColor: string;
  // Screenshot Editor
  screenshotPadding: number;
  screenshotRadius: number;
  screenshotChrome: boolean;
  screenshotGradFrom: string;
  screenshotGradTo: string;
  // Base64 input
  base64Input: string;
  // GIF animation delay
  gifFrameDelayMs: number;
  // Duplicate similarity threshold (Hamming distance 0..20)
  dupMaxDistance: number;
}

export const DEFAULT_IMAGE_SUITE_OPTIONS: ImageSuiteOptions = {
  outputFormat: "webp",
  quality: 0.86,
  bgFill: "#ffffff",
  targetKb: 150,
  resizeWidth: 1280,
  resizeHeight: 720,
  resizePercent: 75,
  resizeLockAspect: true,
  resizeMode: "percent",
  cropRatio: "1:1",
  cropZoom: 1,
  cropPanX: 0.5,
  cropPanY: 0.5,
  rotationDeg: 90,
  flipH: true,
  flipV: false,
  borderWidthPx: 32,
  borderColor: "#ffffff",
  cornerRadiusPercent: 18,
  circleAvatar: false,
  upscaleFactor: 2,
  sharpenStrength: 45,
  blurRadiusPx: 10,
  pixelBlockSize: 16,
  bgTolerance: 36,
  bgReplaceMode: "gradient",
  bgSolidColor: "#ffffff",
  bgGradientFrom: "#e0e7ff",
  bgGradientTo: "#f5f3ff",
  opacityPercent: 75,
  chromaKeyEnabled: false,
  chromaKeyColor: "#00ff00",
  chromaKeyTolerance: 42,
  filterPreset: "vivid",
  brightness: 115,
  contrast: 122,
  saturation: 132,
  hueRotate: 0,
  warmth: 10,
  watermarkKind: "text",
  watermarkText: "© NagaFile",
  watermarkPosition: "bottom-right",
  watermarkOpacity: 0.45,
  watermarkSize: 18,
  watermarkColor: "#09090b",
  screenshotPadding: 56,
  screenshotRadius: 16,
  screenshotChrome: true,
  screenshotGradFrom: "#0f172a",
  screenshotGradTo: "#312e81",
  base64Input: "",
  gifFrameDelayMs: 650,
  dupMaxDistance: 8,
};

function fmtToMimeAndExt(fmt: ImageOutputFmt): { mime: string; ext: string } {
  switch (fmt) {
    case "jpeg":
      return { mime: "image/jpeg", ext: "jpg" };
    case "png":
      return { mime: "image/png", ext: "png" };
    case "avif":
      return { mime: "image/avif", ext: "avif" };
    default:
      return { mime: "image/webp", ext: "webp" };
  }
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode this image file."));
    img.src = src;
  });
}

async function fileToCanvas(file: File, maxSide = 0): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  const isHeic =
    /\.(heic|heif)$/i.test(file.name) ||
    file.type === "image/heic" ||
    file.type === "image/heif";

  let workingBlob: Blob = file;
  if (isHeic) {
    // Try native decode first; fall back to lazy-loaded heic2any on Chrome/Firefox
    try {
      const bmp = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      let w = bmp.width;
      let h = bmp.height;
      if (maxSide > 0 && Math.max(w, h) > maxSide) {
        const s = maxSide / Math.max(w, h);
        w = Math.max(1, Math.round(w * s));
        h = Math.max(1, Math.round(h * s));
      }
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");
      ctx.drawImage(bmp, 0, 0, w, h);
      bmp.close();
      return { canvas, width: w, height: h };
    } catch {
      const heic2anyMod = await import("heic2any");
      const converter = heic2anyMod.default;
      const converted = await converter({ blob: file, toType: "image/png" });
      workingBlob = Array.isArray(converted) ? converted[0] : converted;
    }
  }

  const url = URL.createObjectURL(workingBlob);
  try {
    const img = await loadHtmlImage(url);
    let w = img.naturalWidth || 1200;
    let h = img.naturalHeight || 900;
    if (maxSide > 0 && Math.max(w, h) > maxSide) {
      const s = maxSide / Math.max(w, h);
      w = Math.max(1, Math.round(w * s));
      h = Math.max(1, Math.round(h * s));
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    return { canvas, width: w, height: h };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function encodeCanvas(
  canvas: HTMLCanvasElement,
  requestedFmt: ImageOutputFmt,
  quality: number,
  flattenBg?: string
): Promise<{ blob: Blob; ext: string; mime: string; fallbackUsed: boolean }> {
  const { mime, ext } = fmtToMimeAndExt(requestedFmt);
  let targetCanvas = canvas;

  if (requestedFmt === "jpeg" && flattenBg) {
    const bgCanvas = document.createElement("canvas");
    bgCanvas.width = canvas.width;
    bgCanvas.height = canvas.height;
    const bctx = bgCanvas.getContext("2d");
    if (bctx) {
      bctx.fillStyle = flattenBg;
      bctx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);
      bctx.drawImage(canvas, 0, 0);
      targetCanvas = bgCanvas;
    }
  }

  const blob = await new Promise<Blob | null>((res) =>
    targetCanvas.toBlob(res, mime, mime === "image/png" ? undefined : quality)
  );

  if (blob && blob.type === mime) {
    return { blob, ext, mime, fallbackUsed: false };
  }

  // Graceful fallback (e.g. AVIF encoding unavailable in browser engine -> WEBP)
  if (requestedFmt === "avif") {
    const webpBlob = await new Promise<Blob | null>((res) =>
      targetCanvas.toBlob(res, "image/webp", quality)
    );
    if (webpBlob) {
      return { blob: webpBlob, ext: "webp", mime: "image/webp", fallbackUsed: true };
    }
  }

  if (blob) {
    const actualExt = blob.type === "image/jpeg" ? "jpg" : blob.type === "image/webp" ? "webp" : "png";
    return { blob, ext: actualExt, mime: blob.type, fallbackUsed: actualExt !== ext };
  }

  throw new Error("Failed to encode image in this browser.");
}

function applyUnsharpConvolution(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  if (amount <= 0) return;
  const imgData = ctx.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(imgData.data);
  const dst = imgData.data;
  const a = (amount / 100) * 1.4;
  const center = 1 + 4 * a;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const val =
          src[idx + c] * center -
          a * (src[idx - 4 + c] + src[idx + 4 + c] + src[idx - w * 4 + c] + src[idx + w * 4 + c]);
        dst[idx + c] = val < 0 ? 0 : val > 255 ? 255 : val;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

/** Greatest common divisor for readable aspect ratios */
function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** Lightweight JPEG APP1/EXIF reader via DataView (zero extra deps) */
export async function inspectImageMetadata(file: File): Promise<ImageMetadataReport> {
  const { width, height } = await fileToCanvas(file, 0).then((r) => {
    const dims = { width: r.width, height: r.height };
    r.canvas.width = 0;
    r.canvas.height = 0;
    return dims;
  });

  const g = gcd(width, height) || 1;
  const report: ImageMetadataReport = {
    fileName: file.name,
    mimeType: file.type || "unknown",
    fileSize: file.size,
    width,
    height,
    megapixels: ((width * height) / 1_000_000).toFixed(2),
    aspectRatio: `${Math.round(width / g)}:${Math.round(height / g)}`,
    hasExif: false,
    hasGps: false,
  };

  if (file.type.includes("jpeg") || /\.jpe?g$/i.test(file.name)) {
    try {
      const buf = await file.slice(0, 128 * 1024).arrayBuffer();
      const view = new DataView(buf);
      if (view.getUint16(0) === 0xffd8) {
        let offset = 2;
        while (offset + 4 < view.byteLength) {
          const marker = view.getUint16(offset);
          offset += 2;
          if (marker === 0xffda) break;
          const length = view.getUint16(offset);
          if (marker === 0xffe1 && length > 8) {
            const exifStr = String.fromCharCode(
              view.getUint8(offset + 2),
              view.getUint8(offset + 3),
              view.getUint8(offset + 4),
              view.getUint8(offset + 5)
            );
            if (exifStr === "Exif") {
              report.hasExif = true;
              const tiffStart = offset + 8;
              const little = view.getUint16(tiffStart) === 0x4949;
              const ifdOffset = view.getUint32(tiffStart + 4, little);
              const ifdStart = tiffStart + ifdOffset;
              if (ifdStart + 2 < view.byteLength) {
                const count = view.getUint16(ifdStart, little);
                const readAscii = (valOffset: number, len: number) => {
                  const start = len > 4 ? tiffStart + valOffset : valOffset;
                  let s = "";
                  for (let k = 0; k < Math.min(len, 48); k++) {
                    if (start + k >= view.byteLength) break;
                    const ch = view.getUint8(start + k);
                    if (ch === 0) break;
                    s += String.fromCharCode(ch);
                  }
                  return s.trim();
                };
                for (let i = 0; i < Math.min(count, 40); i++) {
                  const entry = ifdStart + 2 + i * 12;
                  if (entry + 12 > view.byteLength) break;
                  const tag = view.getUint16(entry, little);
                  const len = view.getUint32(entry + 4, little);
                  const valPos = len > 4 ? view.getUint32(entry + 8, little) : entry + 8;
                  if (tag === 0x010f) report.make = readAscii(valPos, len);
                  else if (tag === 0x0110) report.model = readAscii(valPos, len);
                  else if (tag === 0x0131) report.software = readAscii(valPos, len);
                  else if (tag === 0x0132) report.dateTime = readAscii(valPos, len);
                  else if (tag === 0x0112) report.orientation = view.getUint16(entry + 8, little);
                  else if (tag === 0x8825) report.hasGps = true;
                }
              }
            }
          }
          offset += length;
        }
      }
    } catch {
      // Ignore partial EXIF headers
    }
  }

  return report;
}

/** Perceptual 64-bit difference hash (dHash) for Duplicate Image Finder */
async function computeDHash(file: File): Promise<{ hash: bigint; url: string }> {
  const { canvas } = await fileToCanvas(file, 0);
  const url = canvas.toDataURL("image/jpeg", 0.55);

  const tiny = document.createElement("canvas");
  tiny.width = 9;
  tiny.height = 8;
  const tctx = tiny.getContext("2d");
  if (!tctx) return { hash: BigInt(0), url };
  tctx.drawImage(canvas, 0, 0, 9, 8);
  const data = tctx.getImageData(0, 0, 9, 8).data;
  canvas.width = 0;
  canvas.height = 0;

  let hash = BigInt(0);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const i1 = (y * 9 + x) * 4;
      const i2 = (y * 9 + (x + 1)) * 4;
      const l1 = data[i1] * 0.299 + data[i1 + 1] * 0.587 + data[i1 + 2] * 0.114;
      const l2 = data[i2] * 0.299 + data[i2 + 1] * 0.587 + data[i2 + 2] * 0.114;
      hash = (hash << BigInt(1)) | (l1 > l2 ? BigInt(1) : BigInt(0));
    }
  }
  return { hash, url };
}

function hammingDistance(a: bigint, b: bigint): number {
  let x = a ^ b;
  let dist = 0;
  const zero = BigInt(0);
  const one = BigInt(1);
  while (x > zero) {
    dist += Number(x & one);
    x >>= one;
  }
  return dist;
}

/** Pure-JS animated GIF89a encoder using 3-3-2 RGB global palette + LZW */
function encodeAnimatedGif(frames: HTMLCanvasElement[], delayMs: number): Blob {
  const width = frames[0].width;
  const height = frames[0].height;
  const bytes: number[] = [];
  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
  };
  const pushU16 = (v: number) => {
    bytes.push(v & 0xff, (v >> 8) & 0xff);
  };

  // Header + Logical Screen Descriptor (256-color 3-3-2 global color table)
  pushStr("GIF89a");
  pushU16(width);
  pushU16(height);
  bytes.push(0xf7, 0x00, 0x00); // GCT flag + 8-bit color + size 256

  for (let i = 0; i < 256; i++) {
    const r = ((i >> 5) & 0x7) * 36;
    const g = ((i >> 2) & 0x7) * 36;
    const b = (i & 0x3) * 85;
    bytes.push(r, g, b);
  }

  // NETSCAPE 2.0 loop forever block
  bytes.push(0x21, 0xff, 0x0b);
  pushStr("NETSCAPE2.0");
  bytes.push(0x03, 0x01, 0x00, 0x00, 0x00);

  const delayCs = Math.max(5, Math.round(delayMs / 10));

  for (const frame of frames) {
    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04, 0x00);
    pushU16(delayCs);
    bytes.push(0x00, 0x00);

    // Image Descriptor
    bytes.push(0x2c);
    pushU16(0);
    pushU16(0);
    pushU16(width);
    pushU16(height);
    bytes.push(0x00);

    // Map pixels to 3-3-2 palette
    const ctx = frame.getContext("2d")!;
    const rgba = ctx.getImageData(0, 0, width, height).data;
    const indices = new Uint8Array(width * height);
    for (let p = 0, q = 0; p < rgba.length; p += 4, q++) {
      const r = rgba[p] >> 5;
      const g = rgba[p + 1] >> 5;
      const b = rgba[p + 2] >> 6;
      indices[q] = (r << 5) | (g << 2) | b;
    }

    // Simple uncompressed LZW stream with frequent clear codes (universally valid GIF89a)
    const minCodeSize = 8;
    const clearCode = 256;
    const eoiCode = 257;
    bytes.push(minCodeSize);

    let bitBuf = 0;
    let bitCount = 0;
    const block: number[] = [];

    const writeBits = (code: number, size: number) => {
      bitBuf |= code << bitCount;
      bitCount += size;
      while (bitCount >= 8) {
        block.push(bitBuf & 0xff);
        bitBuf >>= 8;
        bitCount -= 8;
        if (block.length === 255) {
          bytes.push(255, ...block);
          block.length = 0;
        }
      }
    };

    writeBits(clearCode, 9);
    for (let i = 0; i < indices.length; i++) {
      writeBits(indices[i], 9);
      if ((i + 1) % 250 === 0) writeBits(clearCode, 9);
    }
    writeBits(eoiCode, 9);
    if (bitCount > 0) block.push(bitBuf & 0xff);
    if (block.length > 0) bytes.push(block.length, ...block);
    bytes.push(0x00); // Block terminator
  }

  bytes.push(0x3b); // GIF Trailer
  return new Blob([new Uint8Array(bytes)], { type: "image/gif" });
}

function getCssFilterForPreset(preset: FilterPreset): string {
  switch (preset) {
    case "vivid":
      return "contrast(1.12) saturate(1.32) brightness(1.04)";
    case "film":
      return "contrast(0.95) saturate(0.88) sepia(0.16) brightness(1.03)";
    case "noir":
      return "grayscale(1) contrast(1.35) brightness(0.98)";
    case "warm":
      return "sepia(0.22) saturate(1.18) brightness(1.05)";
    case "cool":
      return "hue-rotate(-14deg) saturate(1.08) contrast(1.04)";
    case "fade":
      return "contrast(0.84) brightness(1.08) saturate(0.8)";
    case "sepia":
      return "sepia(0.85) contrast(1.05)";
    default:
      return "none";
  }
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || "#00ff00").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** Main entry point executing any of the 40 Image Studio tools strictly client-side */
export async function executeImageSuiteTool(
  toolId: ImageSuiteToolId,
  files: File[],
  opts: ImageSuiteOptions,
  onProgress?: (label: string) => void
): Promise<ImageSuiteResult> {
  // Base64 -> Image requires no file upload
  if (toolId === "base64-to-image") {
    const raw = opts.base64Input.trim();
    if (!raw) throw new Error("Paste a Base64 string or data URI first.");
    const dataUrl = raw.startsWith("data:image/") ? raw : `data:image/png;base64,${raw.replace(/\s+/g, "")}`;
    const img = await loadHtmlImage(dataUrl);
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const enc = await encodeCanvas(canvas, opts.outputFormat, opts.quality, opts.bgFill);
    return {
      files: [{ name: `decoded-image.${enc.ext}`, blob: enc.blob, mimeType: enc.mime, width: canvas.width, height: canvas.height }],
      note: `Decoded Base64 into ${canvas.width}×${canvas.height} ${enc.ext.toUpperCase()}.`,
    };
  }

  if (files.length === 0) throw new Error("Upload at least one image first.");

  // Multi-file special audits
  if (toolId === "duplicate-image-finder") {
    const entries: Array<{ name: string; size: number; hash: bigint; url: string }> = [];
    for (let i = 0; i < files.length; i++) {
      onProgress?.(`Hashing ${i + 1}/${files.length}: ${files[i].name}`);
      const { hash, url } = await computeDHash(files[i]);
      entries.push({ name: files[i].name, size: files[i].size, hash, url });
      await nextTick();
    }
    const used = new Set<number>();
    const groups: DuplicateGroup[] = [];
    for (let i = 0; i < entries.length; i++) {
      if (used.has(i)) continue;
      const matches: DuplicateGroup["items"] = [];
      for (let j = i + 1; j < entries.length; j++) {
        if (used.has(j)) continue;
        const dist = hammingDistance(entries[i].hash, entries[j].hash);
        if (dist <= opts.dupMaxDistance) {
          used.add(j);
          matches.push({
            name: entries[j].name,
            size: entries[j].size,
            similarity: Math.round(((64 - dist) / 64) * 100),
            url: entries[j].url,
          });
        }
      }
      if (matches.length > 0) {
        used.add(i);
        groups.push({
          primaryName: entries[i].name,
          primarySize: entries[i].size,
          similarity: Math.max(...matches.map((m) => m.similarity)),
          items: [
            { name: entries[i].name, size: entries[i].size, similarity: 100, url: entries[i].url },
            ...matches,
          ],
        });
      }
    }
    const report = groups.length
      ? groups
          .map(
            (g, idx) =>
              `Group ${idx + 1} (${g.similarity}% match):\n` +
              g.items.map((it) => `  - ${it.name} (${formatBytes(it.size)}, ${it.similarity}%)`).join("\n")
          )
          .join("\n\n")
      : `Scanned ${files.length} images. No visual duplicates found (threshold ≤ ${opts.dupMaxDistance} bits).`;

    return {
      files: [
        {
          name: "nagafile-duplicate-audit.txt",
          blob: new Blob([report], { type: "text/plain;charset=utf-8" }),
          mimeType: "text/plain",
        },
      ],
      note:
        groups.length > 0
          ? `Found ${groups.length} duplicate/similar cluster(s) across ${files.length} image(s).`
          : `All ${files.length} image(s) look visually unique.`,
      duplicates: groups,
    };
  }

  if (toolId === "image-comparison") {
    if (files.length < 2) throw new Error("Upload two images (A and B) to compare.");
    onProgress?.("Rendering pixel difference map...");
    const a = await fileToCanvas(files[0], 1024);
    const b = await fileToCanvas(files[1], 1024);
    const w = Math.max(a.width, b.width);
    const h = Math.max(a.height, b.height);
    const normA = document.createElement("canvas");
    const normB = document.createElement("canvas");
    const diff = document.createElement("canvas");
    normA.width = normB.width = diff.width = w;
    normA.height = normB.height = diff.height = h;
    normA.getContext("2d")!.drawImage(a.canvas, 0, 0, w, h);
    normB.getContext("2d")!.drawImage(b.canvas, 0, 0, w, h);
    const da = normA.getContext("2d")!.getImageData(0, 0, w, h).data;
    const db = normB.getContext("2d")!.getImageData(0, 0, w, h).data;
    const dctx = diff.getContext("2d")!;
    const out = dctx.createImageData(w, h);

    let totalDiff = 0;
    for (let i = 0; i < da.length; i += 4) {
      const dr = Math.abs(da[i] - db[i]);
      const dg = Math.abs(da[i + 1] - db[i + 1]);
      const dbv = Math.abs(da[i + 2] - db[i + 2]);
      const delta = (dr + dg + dbv) / 3;
      totalDiff += delta / 255;
      if (delta > 12) {
        out.data[i] = 244;
        out.data[i + 1] = 63;
        out.data[i + 2] = 94;
        out.data[i + 3] = Math.min(255, Math.round(delta * 2.6 + 80));
      } else {
        const lum = Math.round((da[i] + da[i + 1] + da[i + 2]) / 3) * 0.45;
        out.data[i] = lum;
        out.data[i + 1] = lum;
        out.data[i + 2] = lum;
        out.data[i + 3] = 255;
      }
    }
    dctx.putImageData(out, 0, 0);
    const pct = Number(((totalDiff / (w * h)) * 100).toFixed(2));
    const blob = await new Promise<Blob | null>((res) => diff.toBlob(res, "image/png"));
    if (!blob) throw new Error("Failed to render diff map.");
    const heatmapUrl = URL.createObjectURL(blob);
    return {
      files: [{ name: "nagafile-image-diff.png", blob, mimeType: "image/png", width: w, height: h }],
      note: `Average pixel difference: ${pct}% (${w}×${h}).`,
      compareDiffPercent: pct,
      compareHeatmapUrl: heatmapUrl,
    };
  }

  if (toolId === "image-metadata-viewer") {
    const meta = await inspectImageMetadata(files[0]);
    const text = Object.entries(meta)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}: ${v}`)
      .join("\n");
    return {
      files: [
        {
          name: `${sanitizeFileName(stripExtension(files[0].name))}-metadata.txt`,
          blob: new Blob([text], { type: "text/plain;charset=utf-8" }),
          mimeType: "text/plain",
        },
      ],
      note: meta.hasExif
        ? `EXIF metadata detected${meta.hasGps ? " (includes GPS tags!)" : ""}.`
        : "No EXIF block detected in this file header.",
      metadata: meta,
    };
  }

  if (toolId === "image-to-base64") {
    const f = files[0];
    const dataUrl = await new Promise<string>((res, rej) => {
      const reader = new FileReader();
      reader.onload = () => res(String(reader.result));
      reader.onerror = () => rej(new Error("Could not read file."));
      reader.readAsDataURL(f);
    });
    return {
      files: [
        {
          name: `${sanitizeFileName(stripExtension(f.name))}-base64.txt`,
          blob: new Blob([dataUrl], { type: "text/plain;charset=utf-8" }),
          mimeType: "text/plain",
        },
      ],
      note: `Encoded ${f.name} (${formatBytes(dataUrl.length)} Base64 string).`,
      base64Text: dataUrl,
    };
  }

  if (toolId === "gif-converter" && files.length > 1) {
    onProgress?.("Assembling animated GIF89a frames...");
    const canvases: HTMLCanvasElement[] = [];
    let targetW = 0;
    let targetH = 0;
    for (const f of files) {
      const { canvas } = await fileToCanvas(f, 540);
      if (targetW === 0) {
        targetW = canvas.width;
        targetH = canvas.height;
      }
      const norm = document.createElement("canvas");
      norm.width = targetW;
      norm.height = targetH;
      const nctx = norm.getContext("2d")!;
      nctx.fillStyle = "#ffffff";
      nctx.fillRect(0, 0, targetW, targetH);
      const scale = Math.min(targetW / canvas.width, targetH / canvas.height);
      const dw = canvas.width * scale;
      const dh = canvas.height * scale;
      nctx.drawImage(canvas, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
      canvases.push(norm);
    }
    const gifBlob = encodeAnimatedGif(canvases, opts.gifFrameDelayMs);
    return {
      files: [{ name: "nagafile-animated.gif", blob: gifBlob, mimeType: "image/gif", width: targetW, height: targetH }],
      note: `Assembled ${canvases.length} frames into an animated GIF89a (${targetW}×${targetH}).`,
    };
  }

  // Standard single/batch image processor
  const outputs: ImageSuiteOutputFile[] = [];
  let avifFallbackNote = false;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const base = sanitizeFileName(stripExtension(file.name), "nagafile-image");
    onProgress?.(`Processing ${i + 1}/${files.length}: ${file.name}`);

    // Dedicated reused engines
    if (toolId === "photo-restoration") {
      const restored = await enhanceImageToBlob(
        file,
        {
          ...DEFAULT_ENHANCE_OPTIONS,
          exposureEv: 0.45,
          shadows: 58,
          gamma: 1.24,
          denoise: 42,
          sharpen: Math.max(25, opts.sharpenStrength),
          saturation: 1.12,
        },
        opts.outputFormat === "jpeg" ? "jpeg" : opts.outputFormat === "webp" ? "webp" : "png",
        opts.quality
      );
      const ext = opts.outputFormat === "jpeg" ? "jpg" : opts.outputFormat === "webp" ? "webp" : "png";
      outputs.push({ name: `${base}-restored.${ext}`, blob: restored, mimeType: restored.type });
      continue;
    }

    if (toolId === "image-watermark") {
      const targetFmt: "jpeg" | "png" | "webp" =
        opts.outputFormat === "jpeg" ? "jpeg" : opts.outputFormat === "webp" ? "webp" : "png";
      const wmBlob = await applyWatermarkToImage(
        file,
        {
          kind: opts.watermarkKind,
          text: opts.watermarkText || "© NagaFile",
          position: opts.watermarkPosition,
          opacity: opts.watermarkOpacity,
          sizePercent: opts.watermarkSize,
          color: opts.watermarkColor,
        },
        targetFmt
      );
      const ext = targetFmt === "jpeg" ? "jpg" : targetFmt;
      outputs.push({ name: `${base}-watermarked.${ext}`, blob: wmBlob, mimeType: wmBlob.type });
      continue;
    }

    const { canvas: srcCanvas, width: sw, height: sh } = await fileToCanvas(file, 0);
    let outCanvas = srcCanvas;
    let chosenFmt: ImageOutputFmt = opts.outputFormat;

    switch (toolId) {
      case "jpg-to-png":
        chosenFmt = "png";
        break;
      case "png-to-jpg":
      case "webp-to-jpg":
        chosenFmt = "jpeg";
        break;
      case "jpg-to-webp":
      case "png-to-webp":
        chosenFmt = "webp";
        break;
      case "avif-converter":
        chosenFmt = opts.outputFormat === "avif" ? "avif" : opts.outputFormat;
        break;
      case "heic-converter":
      case "svg-converter":
      case "gif-converter":
      case "image-converter":
      case "exif-remover":
        chosenFmt = opts.outputFormat;
        break;

      case "image-compressor":
        chosenFmt = opts.outputFormat === "png" ? "webp" : opts.outputFormat;
        break;

      case "compress-target-kb": {
        const targetBytes = Math.max(10, opts.targetKb) * 1024;
        const mime = opts.outputFormat === "webp" ? "image/webp" : "image/jpeg";
        const ext = mime === "image/webp" ? "webp" : "jpg";
        let bestBlob: Blob | null = null;
        let scale = 1;

        for (let attempt = 0; attempt < 5; attempt++) {
          const work = document.createElement("canvas");
          work.width = Math.max(120, Math.round(sw * scale));
          work.height = Math.max(120, Math.round(sh * scale));
          const wctx = work.getContext("2d")!;
          wctx.fillStyle = "#ffffff";
          wctx.fillRect(0, 0, work.width, work.height);
          wctx.imageSmoothingQuality = "high";
          wctx.drawImage(srcCanvas, 0, 0, work.width, work.height);

          let lo = 0.08;
          let hi = 0.96;
          let candidate: Blob | null = null;
          for (let step = 0; step < 7; step++) {
            const mid = (lo + hi) / 2;
            const b = await new Promise<Blob | null>((res) => work.toBlob(res, mime, mid));
            if (!b) break;
            if (b.size <= targetBytes) {
              candidate = b;
              lo = mid;
            } else {
              hi = mid;
            }
          }
          if (candidate) {
            bestBlob = candidate;
            break;
          }
          bestBlob = await new Promise<Blob | null>((res) => work.toBlob(res, mime, 0.1));
          scale *= 0.78;
        }
        if (!bestBlob) throw new Error("Unable to reach target size.");
        outputs.push({ name: `${base}-${opts.targetKb}kb.${ext}`, blob: bestBlob, mimeType: mime });
        continue;
      }

      case "image-resizer": {
        let tw = sw;
        let th = sh;
        if (opts.resizeMode === "percent") {
          const f = Math.max(5, Math.min(400, opts.resizePercent)) / 100;
          tw = Math.max(1, Math.round(sw * f));
          th = Math.max(1, Math.round(sh * f));
        } else {
          tw = Math.max(1, opts.resizeWidth || sw);
          th = opts.resizeLockAspect ? Math.max(1, Math.round((tw / sw) * sh)) : Math.max(1, opts.resizeHeight || sh);
        }
        const rc = document.createElement("canvas");
        rc.width = tw;
        rc.height = th;
        const rctx = rc.getContext("2d")!;
        rctx.imageSmoothingEnabled = true;
        rctx.imageSmoothingQuality = "high";
        rctx.drawImage(srcCanvas, 0, 0, tw, th);
        outCanvas = rc;
        break;
      }

      case "image-cropper": {
        const ratioMap: Record<CropRatioPreset, number> = {
          "1:1": 1,
          "4:3": 4 / 3,
          "16:9": 16 / 9,
          "9:16": 9 / 16,
          "3:2": 3 / 2,
        };
        const targetRatio = ratioMap[opts.cropRatio];
        let cw = sw;
        let ch = sh;
        if (sw / sh > targetRatio) cw = sh * targetRatio;
        else ch = sw / targetRatio;
        cw = cw / Math.max(1, opts.cropZoom);
        ch = ch / Math.max(1, opts.cropZoom);
        const sx = (sw - cw) * Math.max(0, Math.min(1, opts.cropPanX));
        const sy = (sh - ch) * Math.max(0, Math.min(1, opts.cropPanY));
        const cc = document.createElement("canvas");
        cc.width = Math.max(1, Math.round(cw));
        cc.height = Math.max(1, Math.round(ch));
        cc.getContext("2d")!.drawImage(srcCanvas, sx, sy, cw, ch, 0, 0, cc.width, cc.height);
        outCanvas = cc;
        break;
      }

      case "image-rotator": {
        const rad = (opts.rotationDeg * Math.PI) / 180;
        const cos = Math.abs(Math.cos(rad));
        const sin = Math.abs(Math.sin(rad));
        const rw = Math.max(1, Math.round(sw * cos + sh * sin));
        const rh = Math.max(1, Math.round(sw * sin + sh * cos));
        const rc = document.createElement("canvas");
        rc.width = rw;
        rc.height = rh;
        const rctx = rc.getContext("2d")!;
        rctx.translate(rw / 2, rh / 2);
        rctx.rotate(rad);
        rctx.drawImage(srcCanvas, -sw / 2, -sh / 2);
        outCanvas = rc;
        break;
      }

      case "image-flipper": {
        const fc = document.createElement("canvas");
        fc.width = sw;
        fc.height = sh;
        const fctx = fc.getContext("2d")!;
        fctx.translate(opts.flipH ? sw : 0, opts.flipV ? sh : 0);
        fctx.scale(opts.flipH ? -1 : 1, opts.flipV ? -1 : 1);
        fctx.drawImage(srcCanvas, 0, 0);
        outCanvas = fc;
        break;
      }

      case "image-border-maker": {
        const pad = Math.max(0, Math.min(400, opts.borderWidthPx));
        const bc = document.createElement("canvas");
        bc.width = sw + pad * 2;
        bc.height = sh + pad * 2;
        const bctx = bc.getContext("2d")!;
        bctx.fillStyle = opts.borderColor || "#ffffff";
        bctx.fillRect(0, 0, bc.width, bc.height);
        bctx.drawImage(srcCanvas, pad, pad);
        outCanvas = bc;
        break;
      }

      case "rounded-image-maker": {
        chosenFmt = "png";
        const rc = document.createElement("canvas");
        const size = opts.circleAvatar ? Math.min(sw, sh) : 0;
        rc.width = opts.circleAvatar ? size : sw;
        rc.height = opts.circleAvatar ? size : sh;
        const rctx = rc.getContext("2d")!;
        const r = opts.circleAvatar
          ? size / 2
          : (Math.min(sw, sh) * Math.max(0, Math.min(50, opts.cornerRadiusPercent))) / 100;
        rctx.beginPath();
        rctx.roundRect(0, 0, rc.width, rc.height, r);
        rctx.closePath();
        rctx.clip();
        if (opts.circleAvatar) {
          rctx.drawImage(srcCanvas, (sw - size) / 2, (sh - size) / 2, size, size, 0, 0, size, size);
        } else {
          rctx.drawImage(srcCanvas, 0, 0);
        }
        outCanvas = rc;
        break;
      }

      case "image-upscaler": {
        const factor = opts.upscaleFactor === 4 ? 4 : 2;
        const maxSide = 4096;
        const scale = Math.min(factor, maxSide / Math.max(sw, sh));
        const tw = Math.max(sw, Math.round(sw * scale));
        const th = Math.max(sh, Math.round(sh * scale));
        const uc = document.createElement("canvas");
        uc.width = tw;
        uc.height = th;
        const uctx = uc.getContext("2d")!;
        uctx.imageSmoothingEnabled = true;
        uctx.imageSmoothingQuality = "high";
        uctx.drawImage(srcCanvas, 0, 0, tw, th);
        applyUnsharpConvolution(uctx, tw, th, Math.max(20, opts.sharpenStrength));
        outCanvas = uc;
        break;
      }

      case "image-sharpening": {
        applyUnsharpConvolution(srcCanvas.getContext("2d")!, sw, sh, opts.sharpenStrength);
        break;
      }

      case "image-blur": {
        const bc = document.createElement("canvas");
        bc.width = sw;
        bc.height = sh;
        const bctx = bc.getContext("2d")!;
        bctx.filter = `blur(${Math.max(1, opts.blurRadiusPx)}px)`;
        bctx.drawImage(srcCanvas, 0, 0);
        outCanvas = bc;
        break;
      }

      case "image-bg-remover":
      case "bg-changer": {
        const sctx = srcCanvas.getContext("2d")!;
        const imgData = sctx.getImageData(0, 0, sw, sh);
        const mask = computeSmartAlphaMask(imgData, opts.bgTolerance);
        const mode = toolId === "image-bg-remover" ? "transparent" : opts.bgReplaceMode;
        const blob = await renderBgCompositeBlob(
          srcCanvas,
          mask,
          imgData,
          {
            mode,
            solidColor: opts.bgSolidColor,
            gradientFrom: opts.bgGradientFrom,
            gradientTo: opts.bgGradientTo,
            bgImageUrl: null,
          },
          mode === "transparent" ? "png" : opts.outputFormat === "jpeg" ? "jpeg" : "png"
        );
        const ext = mode === "transparent" ? "png" : opts.outputFormat === "jpeg" ? "jpg" : "png";
        outputs.push({ name: `${base}-${toolId === "image-bg-remover" ? "nobg" : "bg"}.${ext}`, blob, mimeType: blob.type });
        continue;
      }

      case "image-transparency": {
        chosenFmt = "png";
        const tc = document.createElement("canvas");
        tc.width = sw;
        tc.height = sh;
        const tctx = tc.getContext("2d")!;
        tctx.globalAlpha = Math.max(0.05, Math.min(1, opts.opacityPercent / 100));
        tctx.drawImage(srcCanvas, 0, 0);
        tctx.globalAlpha = 1;
        if (opts.chromaKeyEnabled) {
          const data = tctx.getImageData(0, 0, sw, sh);
          const { r: kr, g: kg, b: kb } = hexToRgb(opts.chromaKeyColor);
          const tolSq = opts.chromaKeyTolerance * opts.chromaKeyTolerance * 3;
          for (let p = 0; p < data.data.length; p += 4) {
            const dr = data.data[p] - kr;
            const dg = data.data[p + 1] - kg;
            const db = data.data[p + 2] - kb;
            if (dr * dr + dg * dg + db * db <= tolSq) {
              data.data[p + 3] = 0;
            }
          }
          tctx.putImageData(data, 0, 0);
        }
        outCanvas = tc;
        break;
      }

      case "image-pixelator": {
        const block = Math.max(4, Math.min(64, opts.pixelBlockSize));
        const mw = Math.max(1, Math.round(sw / block));
        const mh = Math.max(1, Math.round(sh / block));
        const mini = document.createElement("canvas");
        mini.width = mw;
        mini.height = mh;
        mini.getContext("2d")!.drawImage(srcCanvas, 0, 0, mw, mh);
        const pc = document.createElement("canvas");
        pc.width = sw;
        pc.height = sh;
        const pctx = pc.getContext("2d")!;
        pctx.imageSmoothingEnabled = false;
        pctx.drawImage(mini, 0, 0, mw, mh, 0, 0, sw, sh);
        outCanvas = pc;
        break;
      }

      case "image-filters": {
        const fc = document.createElement("canvas");
        fc.width = sw;
        fc.height = sh;
        const fctx = fc.getContext("2d")!;
        fctx.filter = getCssFilterForPreset(opts.filterPreset);
        fctx.drawImage(srcCanvas, 0, 0);
        outCanvas = fc;
        break;
      }

      case "brightness-adjust": {
        const fc = document.createElement("canvas");
        fc.width = sw;
        fc.height = sh;
        const fctx = fc.getContext("2d")!;
        fctx.filter = `brightness(${opts.brightness}%)`;
        fctx.drawImage(srcCanvas, 0, 0);
        outCanvas = fc;
        break;
      }

      case "contrast-adjust": {
        const fc = document.createElement("canvas");
        fc.width = sw;
        fc.height = sh;
        const fctx = fc.getContext("2d")!;
        fctx.filter = `contrast(${opts.contrast}%)`;
        fctx.drawImage(srcCanvas, 0, 0);
        outCanvas = fc;
        break;
      }

      case "saturation-adjust": {
        const fc = document.createElement("canvas");
        fc.width = sw;
        fc.height = sh;
        const fctx = fc.getContext("2d")!;
        fctx.filter = `saturate(${opts.saturation}%)`;
        fctx.drawImage(srcCanvas, 0, 0);
        outCanvas = fc;
        break;
      }

      case "color-adjust": {
        const fc = document.createElement("canvas");
        fc.width = sw;
        fc.height = sh;
        const fctx = fc.getContext("2d")!;
        fctx.filter = `hue-rotate(${opts.hueRotate}deg) saturate(${opts.saturation}%) brightness(${opts.brightness}%)`;
        fctx.drawImage(srcCanvas, 0, 0);
        if (opts.warmth !== 0) {
          fctx.filter = "none";
          fctx.globalCompositeOperation = "soft-light";
          fctx.fillStyle = opts.warmth > 0 ? `rgba(255,165,64,${Math.min(0.4, opts.warmth / 150)})` : `rgba(64,165,255,${Math.min(0.4, Math.abs(opts.warmth) / 150)})`;
          fctx.fillRect(0, 0, sw, sh);
        }
        outCanvas = fc;
        break;
      }

      case "grayscale-converter": {
        const fc = document.createElement("canvas");
        fc.width = sw;
        fc.height = sh;
        const fctx = fc.getContext("2d")!;
        fctx.filter = `grayscale(1) contrast(${opts.contrast}%)`;
        fctx.drawImage(srcCanvas, 0, 0);
        outCanvas = fc;
        break;
      }

      case "screenshot-editor": {
        chosenFmt = "png";
        const pad = Math.max(16, opts.screenshotPadding);
        const chromeH = opts.screenshotChrome ? 36 : 0;
        const rad = Math.max(0, opts.screenshotRadius);
        const sc = document.createElement("canvas");
        sc.width = sw + pad * 2;
        sc.height = sh + pad * 2 + chromeH;
        const sctx = sc.getContext("2d")!;

        const grad = sctx.createLinearGradient(0, 0, sc.width, sc.height);
        grad.addColorStop(0, opts.screenshotGradFrom);
        grad.addColorStop(1, opts.screenshotGradTo);
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, sc.width, sc.height);

        sctx.save();
        sctx.shadowColor = "rgba(0,0,0,0.42)";
        sctx.shadowBlur = 42;
        sctx.shadowOffsetY = 18;
        sctx.fillStyle = "#18181b";
        sctx.beginPath();
        sctx.roundRect(pad, pad, sw, sh + chromeH, rad);
        sctx.fill();
        sctx.restore();

        sctx.save();
        sctx.beginPath();
        sctx.roundRect(pad, pad, sw, sh + chromeH, rad);
        sctx.clip();
        if (opts.screenshotChrome) {
          sctx.fillStyle = "#27272a";
          sctx.fillRect(pad, pad, sw, chromeH);
          const dots = ["#ef4444", "#f59e0b", "#22c55e"];
          dots.forEach((col, di) => {
            sctx.fillStyle = col;
            sctx.beginPath();
            sctx.arc(pad + 18 + di * 18, pad + chromeH / 2, 5.5, 0, Math.PI * 2);
            sctx.fill();
          });
        }
        sctx.drawImage(srcCanvas, pad, pad + chromeH);
        sctx.restore();
        outCanvas = sc;
        break;
      }
    }

    const encoded = await encodeCanvas(outCanvas, chosenFmt, opts.quality, opts.bgFill);
    if (encoded.fallbackUsed && chosenFmt === "avif") avifFallbackNote = true;
    outputs.push({
      name: `${base}-${toolId}.${encoded.ext}`,
      blob: encoded.blob,
      mimeType: encoded.mime,
      width: outCanvas.width,
      height: outCanvas.height,
    });
    await nextTick();
  }

  return {
    files: outputs,
    note: avifFallbackNote
      ? `Processed ${outputs.length} image(s). AVIF encoder unavailable in this browser — exported as WEBP instead.`
      : `Processed ${outputs.length} image(s) locally inside your browser.`,
  };
}
