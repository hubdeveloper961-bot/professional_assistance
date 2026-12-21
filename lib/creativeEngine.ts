import { drawLockedLogoSquare, loadLockedBrandImage } from "./brand";

export type CreativeExportFormat = "png" | "jpeg" | "webp";
export type CreativeAlign = "left" | "center" | "right";
export type MemeFontStyle = "impact" | "editorial" | "display";
export type BadgePreset = "none" | "NEW" | "SALE" | "OFFICIAL" | "LIMITED" | "custom";

export interface CreativeStampOptions {
  badgePreset: BadgePreset;
  customBadgeText: string;
  badgeColor: string;
  includeNagaMark: boolean;
}

export interface MemeRenderOptions extends CreativeStampOptions {
  topText: string;
  bottomText: string;
  fontStyle: MemeFontStyle;
  fontScale: number; // 0.6 to 1.6
  textColor: string;
  strokeEnabled: boolean;
  strokeWidth: number; // 1 to 10
  shadowEnabled: boolean;
  align: CreativeAlign;
  uppercase: boolean;
}

export interface StickerRenderOptions extends CreativeStampOptions {
  zoom: number; // 1 to 2.5
  panX: number; // 0 to 1
  panY: number; // 0 to 1
  borderWidth: number; // 0 to 28
  borderColor: string;
  maskShape: "rounded" | "circle" | "square";
  backdrop: "transparent" | "solid";
  backdropColor: string;
}

export type StatusBackdropMode = "blur" | "gradient" | "solid";
export type StatusGradientId = "obsidian" | "prism" | "linen" | "emerald" | "dusk";

export const STATUS_GRADIENTS: Record<StatusGradientId, [string, string, string]> = {
  obsidian: ["#09090b", "#18181c", "#27272a"],
  prism: ["#1e293b", "#4c5178", "#2d6a70"],
  linen: ["#f6f3ee", "#e9e2d8", "#d7cec2"],
  emerald: ["#0d221c", "#163b30", "#225747"],
  dusk: ["#1f1c2c", "#3a3550", "#6e5d70"],
};

export interface StatusRenderOptions extends CreativeStampOptions {
  backdropMode: StatusBackdropMode;
  gradientId: StatusGradientId;
  solidColor: string;
  fitMode: "contain" | "cover";
  paddingPct: number; // 0 to 18
  caption: string;
  captionColor: string;
}

export type PosterAspectId = "1:1" | "4:5" | "9:16" | "16:9";

export const POSTER_DIMENSIONS: Record<PosterAspectId, { w: number; h: number }> = {
  "1:1": { w: 1080, h: 1080 },
  "4:5": { w: 1080, h: 1350 },
  "9:16": { w: 1080, h: 1920 },
  "16:9": { w: 1280, h: 720 },
};

export interface QuotePosterOptions extends CreativeStampOptions {
  quote: string;
  author: string;
  gradientId: StatusGradientId;
  aspect: PosterAspectId;
  fontStyle: MemeFontStyle;
  align: CreativeAlign;
  textColor: string;
  fontScale: number; // 0.7 to 1.4
}

export type CollageLayoutId = "2-side" | "2-stack" | "3-hero" | "4-grid";

export interface CollageRenderOptions extends CreativeStampOptions {
  layout: CollageLayoutId;
  aspect: PosterAspectId;
  gapPx: number; // 0 to 48
  cornerRadius: number; // 0 to 40
  bgColor: string;
}

export interface WhatsAppCompressPreset {
  id: "fast" | "hd" | "status";
  targetBytes: number;
  maxSide: number;
  initialQuality: number;
}

export const WHATSAPP_COMPRESS_PRESETS: WhatsAppCompressPreset[] = [
  { id: "fast", targetBytes: 150 * 1024, maxSide: 1080, initialQuality: 0.68 },
  { id: "hd", targetBytes: 600 * 1024, maxSide: 1600, initialQuality: 0.82 },
  { id: "status", targetBytes: 900 * 1024, maxSide: 1920, initialQuality: 0.86 },
];

export function loadImageElement(source: File | Blob | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const isUrl = typeof source === "string";
    const objUrl = isUrl ? null : URL.createObjectURL(source);
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (objUrl) URL.revokeObjectURL(objUrl);
      resolve(img);
    };
    img.onerror = () => {
      if (objUrl) URL.revokeObjectURL(objUrl);
      reject(new Error("Could not decode image."));
    };
    img.src = isUrl ? source : objUrl!;
  });
}

function getFontFamily(style: MemeFontStyle): string {
  switch (style) {
    case "impact":
      return `Impact, "Arial Black", "Plus Jakarta Sans", system-ui, sans-serif`;
    case "editorial":
      return `Georgia, "Times New Roman", serif`;
    case "display":
      return `"Plus Jakarta Sans", "DM Sans", system-ui, sans-serif`;
  }
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const safeMaxW = Math.max(24, maxWidth);
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  const breakLongWord = (word: string): string[] => {
    if (ctx.measureText(word).width <= safeMaxW) return [word];
    const parts: string[] = [];
    let chunk = "";
    for (const ch of word) {
      const next = chunk + ch;
      if (chunk && ctx.measureText(next).width > safeMaxW) {
        parts.push(chunk);
        chunk = ch;
      } else {
        chunk = next;
      }
    }
    if (chunk) parts.push(chunk);
    return parts;
  };

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const rawWords = trimmed.split(/\s+/).filter(Boolean);
    const words = rawWords.flatMap(breakLongWord);
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= safeMaxW) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

async function applyCreativeOverlays(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: CreativeStampOptions
): Promise<void> {
  const pad = Math.round(Math.min(width, height) * 0.04);

  // Optional editorial badge/stamp (top-left)
  const rawBadge =
    opts.badgePreset === "none"
      ? ""
      : opts.badgePreset === "custom"
      ? opts.customBadgeText.trim()
      : opts.badgePreset;

  if (rawBadge) {
    const label = rawBadge.toUpperCase().slice(0, 18);
    const fontSize = Math.max(18, Math.round(Math.min(width, height) * 0.032));
    ctx.save();
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const metrics = ctx.measureText(label);
    const bx = pad;
    const by = pad;
    const bw = Math.round(metrics.width + fontSize * 1.15);
    const bh = Math.round(fontSize * 1.65);

    ctx.fillStyle = opts.badgeColor || "#09090b";
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, Math.round(bh * 0.24));
    ctx.fill();

    ctx.fillStyle = isLightHex(opts.badgeColor) ? "#09090b" : "#fafafa";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, bx + bw / 2, by + bh / 2 + 1);
    ctx.restore();
  }

  // Optional locked static NagaFile Logo.png mark (bottom-right)
  if (opts.includeNagaMark) {
    try {
      const logoImg = await loadLockedBrandImage();
      const side = Math.max(44, Math.round(Math.min(width, height) * 0.085));
      const lx = width - side - pad;
      const ly = height - side - pad;
      ctx.save();
      ctx.globalAlpha = 0.9;
      drawLockedLogoSquare(ctx, logoImg, lx, ly, side, 0.22);
      ctx.restore();
    } catch {
      // Skip overlay cleanly if logo fails to decode
    }
  }
}

function isLightHex(hex: string): boolean {
  const clean = (hex || "#09090b").replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 155;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  panX = 0.5,
  panY = 0.5,
  zoom = 1
) {
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  const targetRatio = dw / dh;
  const srcRatio = nw / nh;

  let baseW = nw;
  let baseH = nh;
  if (srcRatio > targetRatio) {
    baseW = nh * targetRatio;
  } else {
    baseH = nw / targetRatio;
  }

  const sw = baseW / Math.max(1, zoom);
  const sh = baseH / Math.max(1, zoom);
  const maxOffsetX = Math.max(0, nw - sw);
  const maxOffsetY = Math.max(0, nh - sh);
  const sx = maxOffsetX * Math.max(0, Math.min(1, panX));
  const sy = maxOffsetY * Math.max(0, Math.min(1, panY));

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  const scale = Math.min(dw / nw, dh / nh);
  const rw = nw * scale;
  const rh = nh * scale;
  ctx.drawImage(img, dx + (dw - rw) / 2, dy + (dh - rh) / 2, rw, rh);
}

function fillGradient(ctx: CanvasRenderingContext2D, w: number, h: number, id: StatusGradientId) {
  const stops = STATUS_GRADIENTS[id];
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(0.5, stops[1]);
  grad.addColorStop(1, stops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

export async function renderMemeCanvas(
  img: HTMLImageElement,
  opts: MemeRenderOptions,
  maxSide = 1400
): Promise<HTMLCanvasElement> {
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  const scale = Math.min(1, maxSide / Math.max(nw, nh));
  const w = Math.max(1, Math.round(nw * scale));
  const h = Math.max(1, Math.round(nh * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  ctx.drawImage(img, 0, 0, w, h);

  const fontSize = Math.max(20, Math.round(Math.min(w, h) * 0.088 * opts.fontScale));
  const lineHeight = fontSize * 1.14;
  const padX = Math.round(w * 0.06);
  const padY = Math.round(h * 0.055);
  const maxWidth = w - padX * 2;
  const x = opts.align === "left" ? padX : opts.align === "right" ? w - padX : w / 2;

  ctx.save();
  ctx.font = `${opts.fontStyle === "editorial" ? "700" : "800"} ${fontSize}px ${getFontFamily(
    opts.fontStyle
  )}`;
  ctx.textAlign = opts.align;
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;

  const drawTextLines = (lines: string[], startY: number, baseline: CanvasTextBaseline) => {
    ctx.textBaseline = baseline;
    lines.forEach((line, idx) => {
      const ly = startY + idx * lineHeight;
      if (opts.shadowEnabled) {
        ctx.shadowColor = "rgba(0,0,0,0.68)";
        ctx.shadowBlur = Math.max(4, fontSize * 0.14);
        ctx.shadowOffsetY = Math.max(2, fontSize * 0.04);
      } else {
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
      }
      if (opts.strokeEnabled) {
        ctx.strokeStyle = isLightHex(opts.textColor) ? "#09090b" : "#ffffff";
        ctx.lineWidth = Math.max(2, Math.round(opts.strokeWidth * (fontSize / 56)));
        ctx.strokeText(line, x, ly);
      }
      ctx.fillStyle = opts.textColor || "#ffffff";
      ctx.fillText(line, x, ly);
    });
  };

  if (opts.topText.trim()) {
    const t = opts.uppercase ? opts.topText.toUpperCase() : opts.topText;
    drawTextLines(wrapLines(ctx, t, maxWidth), padY, "top");
  }

  if (opts.bottomText.trim()) {
    const b = opts.uppercase ? opts.bottomText.toUpperCase() : opts.bottomText;
    const lines = wrapLines(ctx, b, maxWidth);
    const totalH = lines.length * lineHeight;
    drawTextLines(lines, h - padY - totalH + lineHeight * 0.12, "top");
  }

  ctx.restore();

  await applyCreativeOverlays(ctx, w, h, opts);
  return canvas;
}

export async function renderStickerCanvas(
  img: HTMLImageElement,
  opts: StickerRenderOptions
): Promise<HTMLCanvasElement> {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  if (opts.backdrop === "solid") {
    ctx.fillStyle = opts.backdropColor || "#ffffff";
    ctx.fillRect(0, 0, size, size);
  } else {
    ctx.clearRect(0, 0, size, size);
  }

  const border = Math.max(0, Math.min(28, opts.borderWidth));
  const outerPad = 8;
  const outerSize = size - outerPad * 2;
  const innerSize = outerSize - border * 2;
  const innerPos = outerPad + border;

  const buildShapePath = (pos: number, s: number, radius: number) => {
    ctx.beginPath();
    if (opts.maskShape === "circle") {
      ctx.arc(pos + s / 2, pos + s / 2, s / 2, 0, Math.PI * 2);
    } else if (opts.maskShape === "rounded") {
      ctx.roundRect(pos, pos, s, s, radius);
    } else {
      ctx.rect(pos, pos, s, s);
    }
  };

  if (border > 0) {
    ctx.save();
    ctx.fillStyle = opts.borderColor || "#ffffff";
    buildShapePath(outerPad, outerSize, 78);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  buildShapePath(innerPos, innerSize, Math.max(12, 78 - border));
  ctx.clip();
  drawCoverImage(ctx, img, innerPos, innerPos, innerSize, innerSize, opts.panX, opts.panY, opts.zoom);
  ctx.restore();

  await applyCreativeOverlays(ctx, size, size, opts);
  return canvas;
}

export async function renderStatusCanvas(
  img: HTMLImageElement,
  opts: StatusRenderOptions
): Promise<HTMLCanvasElement> {
  const w = 1080;
  const h = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  if (opts.backdropMode === "blur") {
    ctx.save();
    ctx.filter = "blur(42px) brightness(0.72) saturate(1.1)";
    drawCoverImage(ctx, img, -48, -48, w + 96, h + 96, 0.5, 0.5, 1.05);
    ctx.restore();
    ctx.fillStyle = "rgba(9, 9, 11, 0.22)";
    ctx.fillRect(0, 0, w, h);
  } else if (opts.backdropMode === "gradient") {
    fillGradient(ctx, w, h, opts.gradientId);
  } else {
    ctx.fillStyle = opts.solidColor || "#09090b";
    ctx.fillRect(0, 0, w, h);
  }

  const padPx = Math.round((Math.min(w, h) * opts.paddingPct) / 100);
  const bottomReserve = opts.caption.trim() ? 220 : 0;
  const frameX = padPx;
  const frameY = padPx;
  const frameW = w - padPx * 2;
  const frameH = h - padPx * 2 - bottomReserve;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(frameX, frameY, frameW, frameH, padPx > 0 ? 36 : 0);
  ctx.clip();
  if (opts.fitMode === "cover") {
    drawCoverImage(ctx, img, frameX, frameY, frameW, frameH, 0.5, 0.5, 1);
  } else {
    drawContainImage(ctx, img, frameX, frameY, frameW, frameH);
  }
  ctx.restore();

  if (opts.caption.trim()) {
    ctx.save();
    ctx.font = `600 46px "Plus Jakarta Sans", "DM Sans", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = opts.captionColor || "#fafafa";
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 14;
    const lines = wrapLines(ctx, opts.caption.trim(), w - 120).slice(0, 3);
    const startY = h - bottomReserve / 2 - ((lines.length - 1) * 58) / 2;
    lines.forEach((line, idx) => ctx.fillText(line, w / 2, startY + idx * 58));
    ctx.restore();
  }

  await applyCreativeOverlays(ctx, w, h, opts);
  return canvas;
}

export async function renderQuotePosterCanvas(
  opts: QuotePosterOptions
): Promise<HTMLCanvasElement> {
  const { w, h } = POSTER_DIMENSIONS[opts.aspect];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  fillGradient(ctx, w, h, opts.gradientId);

  // Subtle editorial border inset
  const inset = Math.round(Math.min(w, h) * 0.055);
  ctx.save();
  ctx.strokeStyle = isLightHex(STATUS_GRADIENTS[opts.gradientId][1])
    ? "rgba(9,9,11,0.14)"
    : "rgba(255,255,255,0.14)";
  ctx.lineWidth = 2;
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  ctx.restore();

  const textColor =
    opts.textColor ||
    (isLightHex(STATUS_GRADIENTS[opts.gradientId][1]) ? "#09090b" : "#fafafa");

  const padX = Math.round(w * 0.12);
  const maxWidth = w - padX * 2;
  const fontSize = Math.round(Math.min(w, h) * 0.068 * opts.fontScale);
  const lineHeight = fontSize * 1.32;

  ctx.save();
  ctx.font = `${opts.fontStyle === "editorial" ? "500" : "700"} ${fontSize}px ${getFontFamily(
    opts.fontStyle
  )}`;
  ctx.textAlign = opts.align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = textColor;

  const lines = wrapLines(ctx, opts.quote.trim() || "Create calmly. Share sharply.", maxWidth);
  const totalTextH = lines.length * lineHeight;
  const authorBlockH = opts.author.trim() ? fontSize * 1.2 : 0;
  const startY = (h - totalTextH - authorBlockH) / 2 + lineHeight / 2;
  const x = opts.align === "left" ? padX : opts.align === "right" ? w - padX : w / 2;

  lines.forEach((line, i) => ctx.fillText(line, x, startY + i * lineHeight));

  if (opts.author.trim()) {
    ctx.font = `500 ${Math.max(20, Math.round(fontSize * 0.42))}px "DM Sans", system-ui, sans-serif`;
    ctx.globalAlpha = 0.72;
    ctx.fillText(`— ${opts.author.trim()}`, x, startY + totalTextH + fontSize * 0.45);
  }
  ctx.restore();

  await applyCreativeOverlays(ctx, w, h, opts);
  return canvas;
}

export async function renderCollageCanvas(
  images: HTMLImageElement[],
  opts: CollageRenderOptions
): Promise<HTMLCanvasElement> {
  const { w, h } = POSTER_DIMENSIONS[opts.aspect];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");

  ctx.fillStyle = opts.bgColor || "#09090b";
  ctx.fillRect(0, 0, w, h);

  const g = Math.max(0, Math.min(48, opts.gapPx));
  const r = Math.max(0, Math.min(40, opts.cornerRadius));
  const rects: Array<{ x: number; y: number; rw: number; rh: number }> = [];

  if (opts.layout === "2-side") {
    const cw = (w - g * 3) / 2;
    const ch = h - g * 2;
    rects.push({ x: g, y: g, rw: cw, rh: ch });
    rects.push({ x: g * 2 + cw, y: g, rw: cw, rh: ch });
  } else if (opts.layout === "2-stack") {
    const cw = w - g * 2;
    const ch = (h - g * 3) / 2;
    rects.push({ x: g, y: g, rw: cw, rh: ch });
    rects.push({ x: g, y: g * 2 + ch, rw: cw, rh: ch });
  } else if (opts.layout === "3-hero") {
    const topH = (h - g * 3) * 0.56;
    const botH = h - g * 3 - topH;
    const cw = (w - g * 3) / 2;
    rects.push({ x: g, y: g, rw: w - g * 2, rh: topH });
    rects.push({ x: g, y: g * 2 + topH, rw: cw, rh: botH });
    rects.push({ x: g * 2 + cw, y: g * 2 + topH, rw: cw, rh: botH });
  } else {
    const cw = (w - g * 3) / 2;
    const ch = (h - g * 3) / 2;
    rects.push({ x: g, y: g, rw: cw, rh: ch });
    rects.push({ x: g * 2 + cw, y: g, rw: cw, rh: ch });
    rects.push({ x: g, y: g * 2 + ch, rw: cw, rh: ch });
    rects.push({ x: g * 2 + cw, y: g * 2 + ch, rw: cw, rh: ch });
  }

  rects.forEach((cell, i) => {
    const img = images[i];
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cell.x, cell.y, cell.rw, cell.rh, r);
    ctx.clip();
    if (img) {
      drawCoverImage(ctx, img, cell.x, cell.y, cell.rw, cell.rh, 0.5, 0.5, 1);
    } else {
      ctx.fillStyle = isLightHex(opts.bgColor) ? "rgba(9,9,11,0.06)" : "rgba(255,255,255,0.06)";
      ctx.fillRect(cell.x, cell.y, cell.rw, cell.rh);
    }
    ctx.restore();
  });

  await applyCreativeOverlays(ctx, w, h, opts);
  return canvas;
}

export async function canvasToCreativeBlob(
  canvas: HTMLCanvasElement,
  format: CreativeExportFormat,
  quality = 0.9
): Promise<Blob> {
  const mime =
    format === "jpeg" ? "image/jpeg" : format === "webp" ? "image/webp" : "image/png";
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Failed to export creative image."));
      },
      mime,
      format === "png" ? undefined : quality
    );
  });
}

export async function compressForWhatsApp(
  file: File,
  preset: WhatsAppCompressPreset,
  includeNagaMark: boolean
): Promise<{ blob: Blob; width: number; height: number; ext: string }> {
  const img = await loadImageElement(file);
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;

  const attemptEncode = async (maxSide: number, quality: number) => {
    const scale = Math.min(1, maxSide / Math.max(nw, nh));
    const w = Math.max(1, Math.round(nw * scale));
    const h = Math.max(1, Math.round(nh * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    if (includeNagaMark) {
      await applyCreativeOverlays(ctx, w, h, {
        badgePreset: "none",
        customBadgeText: "",
        badgeColor: "#09090b",
        includeNagaMark: true,
      });
    }
    const blob = await canvasToCreativeBlob(canvas, "jpeg", quality);
    return { blob, width: w, height: h, ext: "jpg" };
  };

  let best = await attemptEncode(preset.maxSide, preset.initialQuality);
  if (best.blob.size <= preset.targetBytes) return best;

  const steps = [
    { d: preset.maxSide, q: 0.68 },
    { d: Math.min(preset.maxSide, 1280), q: 0.58 },
    { d: Math.min(preset.maxSide, 1080), q: 0.48 },
    { d: 900, q: 0.4 },
    { d: 720, q: 0.34 },
  ];

  for (const step of steps) {
    const next = await attemptEncode(step.d, step.q);
    if (next.blob.size < best.blob.size) best = next;
    if (best.blob.size <= preset.targetBytes) break;
  }

  return best;
}
