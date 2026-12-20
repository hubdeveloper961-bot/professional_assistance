/**
 * Grid-locked, normalized template & layout engine for NagaFrame, NagaCraft & NagaWire.
 * Pure client-side data model covering layer/blend/filter state,
 * frames/auto-layout/constraints/components, and multi-device flow prototyping.
 */

import type { DevicePresetId } from "@/src/data/devicePresets";

export type DesignBlendMode =
  | "normal"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten"
  | "color-dodge"
  | "color-burn"
  | "soft-light"
  | "hard-light"
  | "difference";

export type DesignToolId =
  | "move"
  | "crop"
  | "marquee"
  | "lasso"
  | "brush"
  | "pencil"
  | "eraser"
  | "bucket"
  | "clone"
  | "eyedropper"
  | "rect"
  | "circle"
  | "line"
  | "text";

export type LayerKind = "rect" | "circle" | "text" | "image" | "raster" | "line";
export type DeviceShellId = "none" | "watch" | "mobile" | "tablet" | "desktop" | "ultrawide";
export type PrototypeTrigger = "click" | "hover" | "drag" | "back" | "delay";
export type PrototypeTransition =
  | "instant"
  | "dissolve"
  | "slide-left"
  | "slide-right"
  | "slide-up"
  | "push"
  | "smart-animate";
export type ConstraintAxis = "start" | "end" | "center" | "stretch";

export type TemplatePresetId =
  | "poster"
  | "flyer"
  | "banner"
  | "business-card"
  | "id-card"
  | "certificate"
  | "invitation"
  | "social-post"
  | "whatsapp-status"
  | "youtube-thumb"
  | "meme"
  | "collage"
  | "ui-mobile-flow"
  | "ui-watch";

export interface LayerAdjustments {
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  vibrance: number; // -100..100
  hue: number; // -180..180
  exposure: number; // -50..50
  blur: number; // 0..20
  sharpen: number; // 0..100
  noise: number; // 0..100
  pixelate: number; // 1..24
  invert: boolean;
  grayscale: boolean;
  threshold: number; // 0 (off) or 1..255
  posterize: number; // 0 (off) or 2..12
  temperature?: number; // -100 (cool) .. 100 (warm)
  motionBlur?: number; // 0..16
}

export interface AutoLayoutConfig {
  enabled: boolean;
  direction: "row" | "column";
  gap: number;
  padding: number;
  align: "start" | "center" | "end";
  wrap: boolean;
  sizing: "hug" | "fill";
}

export interface ConstraintsConfig {
  horizontal: ConstraintAxis;
  vertical: ConstraintAxis;
}

export interface PrototypeLink {
  targetFrameId: string;
  trigger: PrototypeTrigger;
  transition: PrototypeTransition;
  durationMs: number;
  delayMs?: number;
}

export interface PrototypeFlow {
  id: string;
  name: string;
  startFrameId: string;
}

export interface DesignLayer {
  id: string;
  name: string;
  kind: LayerKind;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  zIndex: number;
  opacity: number; // 0..1
  visible: boolean;
  locked: boolean;
  blendMode: DesignBlendMode;
  fill: string;
  stroke: string;
  strokeWidth: number;
  radius: number;
  shadow: boolean;
  clipMask: boolean;
  groupName?: string;
  // Text properties
  text?: string;
  fontSize?: number;
  fontWeight?: string;
  fontFamily?: string;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: "left" | "center" | "right";
  textStroke?: string;
  textStrokeWidth?: number;
  // Media / Raster
  imageDataUrl?: string;
  // Component system
  isMaster?: boolean;
  masterId?: string;
  // Layout & Effects
  constraints: ConstraintsConfig;
  adjustments: LayerAdjustments;
  prototype?: PrototypeLink;
}

export interface DesignFrame {
  id: string;
  name: string;
  category: TemplatePresetId;
  deviceShell: DeviceShellId;
  devicePresetId?: DevicePresetId;
  width: number;
  height: number;
  safeMargin: number;
  background: string;
  bgGradient?: { from: string; to: string; angle: number };
  autoLayout: AutoLayoutConfig;
  layers: DesignLayer[];
  flowX?: number;
  flowY?: number;
}

export interface DesignTokens {
  colors: string[];
  radii: number[];
  textStyles: Array<{ label: string; size: number; weight: string }>;
}

export interface DesignProject {
  version: "1.0";
  name: string;
  presetId: TemplatePresetId;
  activeFrameId: string;
  tokens: DesignTokens;
  frames: DesignFrame[];
  flows?: PrototypeFlow[];
}

export const BLEND_MODES: DesignBlendMode[] = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "color-burn",
  "soft-light",
  "hard-light",
  "difference",
];

export const DEFAULT_ADJUSTMENTS: LayerAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  vibrance: 0,
  hue: 0,
  exposure: 0,
  blur: 0,
  sharpen: 0,
  noise: 0,
  pixelate: 1,
  invert: false,
  grayscale: false,
  threshold: 0,
  posterize: 0,
  temperature: 0,
  motionBlur: 0,
};

export const DEFAULT_AUTO_LAYOUT: AutoLayoutConfig = {
  enabled: false,
  direction: "column",
  gap: 16,
  padding: 24,
  align: "start",
  wrap: false,
  sizing: "fill",
};

export const DEFAULT_TOKENS: DesignTokens = {
  colors: ["#0f172a", "#ffffff", "#2563eb", "#0f766e", "#b45309", "#dc2626", "#facc15", "#e2e8f0"],
  radii: [0, 8, 16, 24, 999],
  textStyles: [
    { label: "Display", size: 64, weight: "800" },
    { label: "Heading", size: 40, weight: "700" },
    { label: "Subhead", size: 26, weight: "600" },
    { label: "Body", size: 20, weight: "400" },
    { label: "Caption", size: 14, weight: "500" },
  ],
};

export const DEVICE_SHELL_SIZES: Record<DeviceShellId, { label: string; maxW: number; bezel: string; radius: number }> = {
  none: { label: "No Shell", maxW: 900, bezel: "0px", radius: 6 },
  watch: { label: "Watch (≤280px)", maxW: 260, bezel: "12px", radius: 34 },
  mobile: { label: "Mobile (390px)", maxW: 360, bezel: "10px", radius: 28 },
  tablet: { label: "Tablet (768px)", maxW: 540, bezel: "12px", radius: 20 },
  desktop: { label: "Desktop (1280px)", maxW: 720, bezel: "8px", radius: 12 },
  ultrawide: { label: "Ultrawide (1680px)", maxW: 820, bezel: "8px", radius: 10 },
};

export interface TemplatePresetMeta {
  id: TemplatePresetId;
  label: string;
  sizeText: string;
  printSheetCols?: number;
  printSheetRows?: number;
}

export const TEMPLATE_PRESETS: TemplatePresetMeta[] = [
  { id: "poster", label: "Poster", sizeText: "800×1200" },
  { id: "flyer", label: "Flyer", sizeText: "800×1131" },
  { id: "banner", label: "Banner", sizeText: "1200×400" },
  { id: "business-card", label: "Business Card", sizeText: "1050×600", printSheetCols: 2, printSheetRows: 5 },
  { id: "id-card", label: "ID Card", sizeText: "1012×638", printSheetCols: 2, printSheetRows: 4 },
  { id: "certificate", label: "Certificate", sizeText: "1123×794" },
  { id: "invitation", label: "Invitation", sizeText: "800×1120" },
  { id: "social-post", label: "Social Post", sizeText: "1080×1080" },
  { id: "whatsapp-status", label: "WhatsApp Status", sizeText: "1080×1920" },
  { id: "youtube-thumb", label: "YouTube Thumb", sizeText: "1280×720" },
  { id: "meme", label: "Meme", sizeText: "1080×1080" },
  { id: "collage", label: "Photo Collage", sizeText: "1080×1080" },
  { id: "ui-mobile-flow", label: "UI Prototype (2 Screens)", sizeText: "390×844" },
  { id: "ui-watch", label: "Watch Screen", sizeText: "260×320" },
];

export const CURVE_PRESETS: Array<{ id: string; label: string; patch: Partial<LayerAdjustments> }> = [
  { id: "reset", label: "Normal", patch: { ...DEFAULT_ADJUSTMENTS } },
  { id: "vivid", label: "Punchy", patch: { contrast: 18, saturation: 24, vibrance: 18, brightness: 4 } },
  { id: "matte", label: "Matte Film", patch: { contrast: -12, saturation: -14, brightness: 8, hue: 4 } },
  { id: "crisp-bw", label: "Crisp B&W", patch: { grayscale: true, contrast: 28, brightness: 5 } },
  { id: "high-key", label: "High-Key", patch: { brightness: 18, exposure: 16, contrast: 8 } },
  { id: "vintage", label: "Warm Print", patch: { hue: -10, saturation: -18, contrast: 10, noise: 18 } },
];

let uidCounter = 0;
export function nextDesignId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${uidCounter}`;
}

export function createLayer(partial: Partial<DesignLayer> & Pick<DesignLayer, "name" | "kind" | "x" | "y" | "w" | "h">): DesignLayer {
  return {
    id: nextDesignId("layer"),
    rotation: 0,
    zIndex: 1,
    opacity: 1,
    visible: true,
    locked: false,
    blendMode: "normal",
    fill: "#2563eb",
    stroke: "transparent",
    strokeWidth: 0,
    radius: 0,
    shadow: false,
    clipMask: false,
    fontFamily: "Inter, system-ui, sans-serif",
    lineHeight: 1.2,
    letterSpacing: 0,
    textAlign: "left",
    constraints: { horizontal: "start", vertical: "start" },
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    ...partial,
  };
}

/** Ensures document fonts are settled before measuring/exporting text. */
export async function waitForDesignFonts(): Promise<void> {
  if (typeof document !== "undefined" && "fonts" in document) {
    try {
      await (document as Document & { fonts: FontFaceSet }).fonts.ready;
    } catch {
      // ignore font loading timeout
    }
  }
}

/** Clamps and normalizes every layer inside a frame's safe bounds & clean zIndex sequence. */
export function normalizeFrameLayers(frame: DesignFrame): DesignFrame {
  const sorted = [...frame.layers].sort((a, b) => a.zIndex - b.zIndex);
  const layers = sorted.map((l, idx) => ({
    ...l,
    zIndex: idx + 1,
    w: Math.max(12, Math.min(frame.width * 1.5, Math.round(l.w))),
    h: Math.max(8, Math.min(frame.height * 1.5, Math.round(l.h))),
    x: Math.round(l.x),
    y: Math.round(l.y),
    opacity: Math.max(0.05, Math.min(1, l.opacity)),
  }));
  return { ...frame, layers };
}

/** Applies NagaCraft Auto-Layout stack rules to unlocked visible layers inside a frame. */
export function applyAutoLayout(frame: DesignFrame): DesignFrame {
  if (!frame.autoLayout.enabled) return frame;
  const { direction, gap, padding, align, sizing } = frame.autoLayout;
  const innerW = Math.max(40, frame.width - padding * 2);
  const innerH = Math.max(40, frame.height - padding * 2);
  let cursor = padding;

  const nextLayers = frame.layers.map((layer) => {
    if (!layer.visible || layer.locked) return layer;
    if (direction === "column") {
      const nextW = sizing === "fill" ? innerW : layer.w;
      let nextX = padding;
      if (align === "center") nextX = padding + (innerW - nextW) / 2;
      else if (align === "end") nextX = frame.width - padding - nextW;
      const out = { ...layer, x: Math.round(nextX), y: Math.round(cursor), w: Math.round(nextW) };
      cursor += layer.h + gap;
      return out;
    } else {
      const nextH = sizing === "fill" ? innerH : layer.h;
      let nextY = padding;
      if (align === "center") nextY = padding + (innerH - nextH) / 2;
      else if (align === "end") nextY = frame.height - padding - nextH;
      const out = { ...layer, x: Math.round(cursor), y: Math.round(nextY), h: Math.round(nextH) };
      cursor += layer.w + gap;
      return out;
    }
  });
  return { ...frame, layers: nextLayers };
}

/** Applies NagaCraft layout constraints when resizing a frame. */
export function resizeFrameWithConstraints(frame: DesignFrame, nextW: number, nextH: number): DesignFrame {
  const dw = nextW - frame.width;
  const dh = nextH - frame.height;
  const sx = nextW / Math.max(1, frame.width);
  const sy = nextH / Math.max(1, frame.height);

  const layers = frame.layers.map((l) => {
    let { x, y, w, h } = l;
    if (l.constraints.horizontal === "end") x += dw;
    else if (l.constraints.horizontal === "center") x = (l.x + l.w / 2) * sx - l.w / 2;
    else if (l.constraints.horizontal === "stretch") w = Math.max(16, w + dw);

    if (l.constraints.vertical === "end") y += dh;
    else if (l.constraints.vertical === "center") y = (l.y + l.h / 2) * sy - l.h / 2;
    else if (l.constraints.vertical === "stretch") h = Math.max(12, h + dh);

    return { ...l, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
  });

  return applyAutoLayout({ ...frame, width: Math.round(nextW), height: Math.round(nextH), layers });
}

/** Grid-locked, non-overlapping template hydrator for all 14 formats. */
export function hydrateTemplate(presetId: TemplatePresetId): DesignProject {
  const buildFrame = (
    id: string,
    name: string,
    width: number,
    height: number,
    safeMargin: number,
    deviceShell: DeviceShellId,
    background: string,
    layers: DesignLayer[],
    bgGradient?: { from: string; to: string; angle: number }
  ): DesignFrame =>
    normalizeFrameLayers({
      id,
      name,
      category: presetId,
      deviceShell,
      width,
      height,
      safeMargin,
      background,
      bgGradient,
      autoLayout: { ...DEFAULT_AUTO_LAYOUT, padding: safeMargin },
      layers: layers.map((layer, idx) => ({ ...layer, id: `${id}-l${idx + 1}` })),
    });

  if (presetId === "ui-mobile-flow") {
    const f1Id = "frame-home";
    const f2Id = "frame-detail";
    return {
      version: "1.0",
      name: "Mobile App Prototype",
      presetId,
      activeFrameId: f1Id,
      tokens: DEFAULT_TOKENS,
      flows: [
        { id: "flow-1", name: "Flow 1: Main Journey", startFrameId: f1Id },
        { id: "flow-2", name: "Flow 2: Detail Return", startFrameId: f2Id },
      ],
      frames: [
        buildFrame(
          f1Id,
          "Home Screen",
          390,
          844,
          24,
          "mobile",
          "#f8fafc",
          [
            createLayer({ name: "Top Header Bar", kind: "rect", x: 0, y: 0, w: 390, h: 96, fill: "#0f172a", zIndex: 1, constraints: { horizontal: "stretch", vertical: "start" } }),
            createLayer({ name: "Brand Title", kind: "text", x: 24, y: 40, w: 260, h: 38, text: "NagaFile Studio", fontSize: 24, fontWeight: "700", fill: "#ffffff", zIndex: 2 }),
            createLayer({ name: "Hero Card", kind: "rect", x: 24, y: 120, w: 342, h: 190, fill: "#2563eb", radius: 20, shadow: true, zIndex: 3, constraints: { horizontal: "stretch", vertical: "start" } }),
            createLayer({ name: "Hero Heading", kind: "text", x: 44, y: 148, w: 300, h: 72, text: "Design & Print\nWithout Limits", fontSize: 28, fontWeight: "800", fill: "#ffffff", zIndex: 4 }),
            createLayer({ name: "Hero Subtext", kind: "text", x: 44, y: 232, w: 290, h: 48, text: "100% browser-local workspace.\nZero AI. Free forever.", fontSize: 15, fontWeight: "400", fill: "#dbeafe", zIndex: 5 }),
            createLayer({
              name: "Primary CTA Button",
              kind: "rect",
              x: 24,
              y: 338,
              w: 342,
              h: 56,
              fill: "#0f172a",
              radius: 14,
              zIndex: 6,
              prototype: { targetFrameId: f2Id, trigger: "click", transition: "slide-left", durationMs: 320 },
            }),
            createLayer({
              name: "CTA Label",
              kind: "text",
              x: 24,
              y: 352,
              w: 342,
              h: 32,
              text: "Open Template Details →",
              fontSize: 16,
              fontWeight: "700",
              fill: "#ffffff",
              textAlign: "center",
              zIndex: 7,
              prototype: { targetFrameId: f2Id, trigger: "click", transition: "slide-left", durationMs: 320 },
            }),
            createLayer({ name: "Feature Tile A", kind: "rect", x: 24, y: 422, w: 163, h: 140, fill: "#ffffff", stroke: "#cbd5e1", strokeWidth: 2, radius: 16, zIndex: 8 }),
            createLayer({ name: "Tile A Text", kind: "text", x: 40, y: 472, w: 132, h: 44, text: "PDF Suite\n45+ tools", fontSize: 15, fontWeight: "600", fill: "#0f172a", textAlign: "center", zIndex: 9 }),
            createLayer({ name: "Feature Tile B", kind: "rect", x: 203, y: 422, w: 163, h: 140, fill: "#ffffff", stroke: "#cbd5e1", strokeWidth: 2, radius: 16, zIndex: 10 }),
            createLayer({ name: "Tile B Text", kind: "text", x: 219, y: 472, w: 132, h: 44, text: "ID Photos\nPrint Sheets", fontSize: 15, fontWeight: "600", fill: "#0f172a", textAlign: "center", zIndex: 11 }),
          ]
        ),
        buildFrame(
          f2Id,
          "Details Screen",
          390,
          844,
          24,
          "mobile",
          "#ffffff",
          [
            createLayer({ name: "Detail Header", kind: "rect", x: 0, y: 0, w: 390, h: 96, fill: "#0f766e", zIndex: 1 }),
            createLayer({
              name: "Back Button",
              kind: "text",
              x: 24,
              y: 42,
              w: 140,
              h: 34,
              text: "← Back",
              fontSize: 18,
              fontWeight: "700",
              fill: "#ffffff",
              zIndex: 2,
              prototype: { targetFrameId: f1Id, trigger: "back", transition: "slide-right", durationMs: 280 },
            }),
            createLayer({ name: "Preview Surface", kind: "rect", x: 24, y: 124, w: 342, h: 240, fill: "#e2e8f0", radius: 18, zIndex: 3 }),
            createLayer({ name: "Preview Label", kind: "text", x: 24, y: 226, w: 342, h: 36, text: "Interactive Screen #2", fontSize: 20, fontWeight: "700", fill: "#334155", textAlign: "center", zIndex: 4 }),
            createLayer({ name: "Details Heading", kind: "text", x: 24, y: 396, w: 342, h: 40, text: "Grid-Locked Layout", fontSize: 26, fontWeight: "800", fill: "#0f172a", zIndex: 5 }),
            createLayer({ name: "Details Copy", kind: "text", x: 24, y: 444, w: 342, h: 96, text: "All elements respect safe margins, z-index ordering, and auto-layout constraints. Tap Back to return.", fontSize: 16, fontWeight: "400", fill: "#475569", lineHeight: 1.45, zIndex: 6 }),
            createLayer({
              name: "Return CTA",
              kind: "rect",
              x: 24,
              y: 724,
              w: 342,
              h: 54,
              fill: "#0f766e",
              radius: 14,
              zIndex: 7,
              prototype: { targetFrameId: f1Id, trigger: "click", transition: "dissolve", durationMs: 280 },
            }),
            createLayer({
              name: "Return Label",
              kind: "text",
              x: 24,
              y: 738,
              w: 342,
              h: 30,
              text: "Back to Home Screen",
              fontSize: 16,
              fontWeight: "700",
              fill: "#ffffff",
              textAlign: "center",
              zIndex: 8,
              prototype: { targetFrameId: f1Id, trigger: "click", transition: "dissolve", durationMs: 280 },
            }),
          ]
        ),
      ],
    };
  }

  if (presetId === "ui-watch") {
    const fId = "frame-watch";
    return {
      version: "1.0",
      name: "Watch Interface",
      presetId,
      activeFrameId: fId,
      tokens: DEFAULT_TOKENS,
      frames: [
        buildFrame(fId, "Watch Home", 260, 320, 18, "watch", "#09090b", [
          createLayer({ name: "Time", kind: "text", x: 18, y: 26, w: 224, h: 64, text: "09:41", fontSize: 54, fontWeight: "800", fill: "#ffffff", textAlign: "center", zIndex: 1 }),
          createLayer({ name: "Date", kind: "text", x: 18, y: 94, w: 224, h: 24, text: "SAT · 20 DEC", fontSize: 14, fontWeight: "600", fill: "#94a3b8", textAlign: "center", letterSpacing: 2, zIndex: 2 }),
          createLayer({ name: "Status Card", kind: "rect", x: 18, y: 138, w: 224, h: 92, fill: "#1e293b", radius: 22, zIndex: 3 }),
          createLayer({ name: "Card Text", kind: "text", x: 32, y: 158, w: 196, h: 52, text: "Ready to Export\n100% On-Device", fontSize: 16, fontWeight: "600", fill: "#e2e8f0", textAlign: "center", zIndex: 4 }),
          createLayer({ name: "Action Pill", kind: "rect", x: 40, y: 248, w: 180, h: 44, fill: "#10b981", radius: 999, zIndex: 5 }),
          createLayer({ name: "Action Label", kind: "text", x: 40, y: 259, w: 180, h: 24, text: "OPEN TOOL", fontSize: 14, fontWeight: "800", fill: "#052e16", textAlign: "center", zIndex: 6 }),
        ]),
      ],
    };
  }

  if (presetId === "banner") {
    const fId = "frame-banner";
    return {
      version: "1.0",
      name: "Web Banner",
      presetId,
      activeFrameId: fId,
      tokens: DEFAULT_TOKENS,
      frames: [
        buildFrame(
          fId,
          "Banner 1200×400",
          1200,
          400,
          56,
          "desktop",
          "#0f172a",
          [
            createLayer({ name: "Accent Glow", kind: "circle", x: 900, y: -90, w: 380, h: 380, fill: "#38bdf8", opacity: 0.16, zIndex: 1 }),
            createLayer({ name: "Eyebrow", kind: "text", x: 64, y: 66, w: 720, h: 32, text: "CLEAN · LOCAL · FREE FOREVER", fontSize: 20, fontWeight: "700", fill: "#7dd3fc", letterSpacing: 2, zIndex: 2 }),
            createLayer({ name: "Headline", kind: "text", x: 64, y: 112, w: 800, h: 88, text: "YOUR HEADLINE BANNER", fontSize: 60, fontWeight: "800", fill: "#ffffff", zIndex: 3 }),
            createLayer({ name: "Subtitle", kind: "text", x: 64, y: 202, w: 760, h: 42, text: "Sharp grid-aligned message built right in your browser.", fontSize: 26, fontWeight: "400", fill: "#e0f2fe", zIndex: 4 }),
            createLayer({ name: "CTA Box", kind: "rect", x: 64, y: 274, w: 230, h: 62, fill: "#facc15", radius: 12, zIndex: 5 }),
            createLayer({ name: "CTA Text", kind: "text", x: 64, y: 289, w: 230, h: 34, text: "GET STARTED", fontSize: 22, fontWeight: "800", fill: "#0f172a", textAlign: "center", zIndex: 6 }),
          ],
          { from: "#0f172a", to: "#0369a1", angle: 135 }
        ),
      ],
    };
  }

  if (presetId === "business-card") {
    const fId = "frame-bcard";
    return {
      version: "1.0",
      name: "Business Card",
      presetId,
      activeFrameId: fId,
      tokens: DEFAULT_TOKENS,
      frames: [
        buildFrame(fId, "Business Card 1050×600", 1050, 600, 56, "none", "#0f172a", [
          createLayer({ name: "Left Accent Bar", kind: "rect", x: 0, y: 0, w: 26, h: 600, fill: "#10b981", zIndex: 1 }),
          createLayer({ name: "Full Name", kind: "text", x: 84, y: 150, w: 820, h: 78, text: "YOUR FULL NAME", fontSize: 60, fontWeight: "800", fill: "#f8fafc", zIndex: 2 }),
          createLayer({ name: "Job Title", kind: "text", x: 84, y: 238, w: 720, h: 40, text: "Founder / Print & Digital Designer", fontSize: 28, fontWeight: "500", fill: "#94a3b8", zIndex: 3 }),
          createLayer({ name: "Divider Line", kind: "line", x: 84, y: 312, w: 340, h: 4, fill: "#10b981", zIndex: 4 }),
          createLayer({ name: "Contact Info", kind: "text", x: 84, y: 348, w: 820, h: 110, text: "hello@example.com  ·  +255 700 000 000\nCity Center, Plot 14  ·  yourwebsite.com", fontSize: 26, fontWeight: "400", fill: "#e2e8f0", lineHeight: 1.6, zIndex: 5 }),
        ]),
      ],
    };
  }

  if (presetId === "id-card") {
    const fId = "frame-idcard";
    return {
      version: "1.0",
      name: "ID Card",
      presetId,
      activeFrameId: fId,
      tokens: DEFAULT_TOKENS,
      frames: [
        buildFrame(fId, "ID Card 1012×638", 1012, 638, 40, "none", "#ffffff", [
          createLayer({ name: "Header Band", kind: "rect", x: 0, y: 0, w: 1012, h: 132, fill: "#0f766e", zIndex: 1 }),
          createLayer({ name: "Org Title", kind: "text", x: 48, y: 40, w: 916, h: 52, text: "OFFICIAL ORGANIZATION ID CARD", fontSize: 38, fontWeight: "800", fill: "#ffffff", textAlign: "center", zIndex: 2 }),
          createLayer({ name: "Photo Frame", kind: "rect", x: 56, y: 176, w: 256, h: 320, fill: "#e2e8f0", stroke: "#0f766e", strokeWidth: 4, radius: 14, zIndex: 3 }),
          createLayer({ name: "Photo Hint", kind: "text", x: 56, y: 318, w: 256, h: 38, text: "PHOTO", fontSize: 28, fontWeight: "700", fill: "#64748b", textAlign: "center", zIndex: 4 }),
          createLayer({ name: "Holder Name", kind: "text", x: 356, y: 194, w: 600, h: 64, text: "MEMBER FULL NAME", fontSize: 44, fontWeight: "800", fill: "#0f172a", zIndex: 5 }),
          createLayer({ name: "Holder Meta", kind: "text", x: 356, y: 274, w: 600, h: 180, text: "Role: Staff / Student / Member\nID Number: NF-2026-0042\nIssued: Jan 2026 · Valid: Dec 2027", fontSize: 28, fontWeight: "400", fill: "#334155", lineHeight: 1.6, zIndex: 6 }),
          createLayer({ name: "Footer Bar", kind: "rect", x: 0, y: 590, w: 1012, h: 48, fill: "#0f172a", zIndex: 7 }),
        ]),
      ],
    };
  }

  if (presetId === "certificate") {
    const fId = "frame-cert";
    return {
      version: "1.0",
      name: "Certificate",
      presetId,
      activeFrameId: fId,
      tokens: DEFAULT_TOKENS,
      frames: [
        buildFrame(fId, "Certificate A4 Landscape", 1123, 794, 48, "none", "#faf6ef", [
          createLayer({ name: "Outer Border", kind: "rect", x: 34, y: 34, w: 1055, h: 726, fill: "transparent", stroke: "#0f172a", strokeWidth: 6, zIndex: 1 }),
          createLayer({ name: "Inner Gold Border", kind: "rect", x: 50, y: 50, w: 1023, h: 694, fill: "transparent", stroke: "#b45309", strokeWidth: 2, zIndex: 2 }),
          createLayer({ name: "Title", kind: "text", x: 100, y: 120, w: 923, h: 64, text: "CERTIFICATE OF ACHIEVEMENT", fontSize: 44, fontWeight: "800", fill: "#0f172a", textAlign: "center", fontFamily: "Georgia, serif", zIndex: 3 }),
          createLayer({ name: "Presented To", kind: "text", x: 100, y: 230, w: 923, h: 36, text: "This certificate is proudly presented to", fontSize: 24, fontWeight: "400", fill: "#475569", textAlign: "center", fontFamily: "Georgia, serif", zIndex: 4 }),
          createLayer({ name: "Recipient Name", kind: "text", x: 100, y: 298, w: 923, h: 88, text: "Recipient Full Name", fontSize: 64, fontWeight: "700", fill: "#b45309", textAlign: "center", fontFamily: "Georgia, serif", zIndex: 5 }),
          createLayer({ name: "Name Rule", kind: "line", x: 280, y: 404, w: 563, h: 2, fill: "#0f172a", zIndex: 6 }),
          createLayer({ name: "Description", kind: "text", x: 150, y: 442, w: 823, h: 80, text: "For outstanding dedication and successful completion of the program.", fontSize: 24, fontWeight: "400", fill: "#334155", textAlign: "center", fontFamily: "Georgia, serif", zIndex: 7 }),
          createLayer({ name: "Sig Left", kind: "text", x: 160, y: 618, w: 300, h: 36, text: "Authorized Signature", fontSize: 20, fontWeight: "600", fill: "#475569", textAlign: "center", zIndex: 8 }),
          createLayer({ name: "Sig Right", kind: "text", x: 663, y: 618, w: 300, h: 36, text: "Date Issued", fontSize: 20, fontWeight: "600", fill: "#475569", textAlign: "center", zIndex: 9 }),
        ]),
      ],
    };
  }

  if (presetId === "collage") {
    const fId = "frame-collage";
    return {
      version: "1.0",
      name: "Photo Collage Grid",
      presetId,
      activeFrameId: fId,
      tokens: DEFAULT_TOKENS,
      frames: [
        buildFrame(fId, "Collage 1080×1080", 1080, 1080, 36, "none", "#f1f5f9", [
          createLayer({ name: "Header", kind: "text", x: 36, y: 34, w: 1008, h: 64, text: "PHOTO COLLAGE", fontSize: 48, fontWeight: "800", fill: "#0f172a", textAlign: "center", zIndex: 1 }),
          createLayer({ name: "Slot 1", kind: "rect", x: 36, y: 120, w: 486, h: 444, fill: "#cbd5e1", radius: 18, zIndex: 2 }),
          createLayer({ name: "Slot 2", kind: "rect", x: 558, y: 120, w: 486, h: 444, fill: "#cbd5e1", radius: 18, zIndex: 3 }),
          createLayer({ name: "Slot 3", kind: "rect", x: 36, y: 600, w: 486, h: 444, fill: "#cbd5e1", radius: 18, zIndex: 4 }),
          createLayer({ name: "Slot 4", kind: "rect", x: 558, y: 600, w: 486, h: 444, fill: "#cbd5e1", radius: 18, zIndex: 5 }),
          createLayer({ name: "Label 1", kind: "text", x: 36, y: 324, w: 486, h: 38, text: "Photo 1", fontSize: 28, fontWeight: "600", fill: "#475569", textAlign: "center", zIndex: 6 }),
          createLayer({ name: "Label 2", kind: "text", x: 558, y: 324, w: 486, h: 38, text: "Photo 2", fontSize: 28, fontWeight: "600", fill: "#475569", textAlign: "center", zIndex: 7 }),
          createLayer({ name: "Label 3", kind: "text", x: 36, y: 804, w: 486, h: 38, text: "Photo 3", fontSize: 28, fontWeight: "600", fill: "#475569", textAlign: "center", zIndex: 8 }),
          createLayer({ name: "Label 4", kind: "text", x: 558, y: 804, w: 486, h: 38, text: "Photo 4", fontSize: 28, fontWeight: "600", fill: "#475569", textAlign: "center", zIndex: 9 }),
        ]),
      ],
    };
  }

  if (presetId === "meme") {
    const fId = "frame-meme";
    return {
      version: "1.0",
      name: "Meme Template",
      presetId,
      activeFrameId: fId,
      tokens: DEFAULT_TOKENS,
      frames: [
        buildFrame(fId, "Meme 1080×1080", 1080, 1080, 48, "none", "#18181b", [
          createLayer({ name: "Image Slot", kind: "rect", x: 56, y: 184, w: 968, h: 712, fill: "#27272a", radius: 16, zIndex: 1 }),
          createLayer({ name: "Top Impact Text", kind: "text", x: 48, y: 54, w: 984, h: 98, text: "TOP MEME TEXT", fontSize: 78, fontWeight: "900", fill: "#ffffff", textStroke: "#000000", textStrokeWidth: 5, textAlign: "center", fontFamily: "Impact, 'Arial Black', sans-serif", zIndex: 2 }),
          createLayer({ name: "Bottom Impact Text", kind: "text", x: 48, y: 928, w: 984, h: 98, text: "BOTTOM MEME TEXT", fontSize: 78, fontWeight: "900", fill: "#ffffff", textStroke: "#000000", textStrokeWidth: 5, textAlign: "center", fontFamily: "Impact, 'Arial Black', sans-serif", zIndex: 3 }),
        ]),
      ],
    };
  }

  if (presetId === "youtube-thumb") {
    const fId = "frame-yt";
    return {
      version: "1.0",
      name: "YouTube Thumbnail",
      presetId,
      activeFrameId: fId,
      tokens: DEFAULT_TOKENS,
      frames: [
        buildFrame(fId, "Thumbnail 1280×720", 1280, 720, 48, "desktop", "#0f172a", [
          createLayer({ name: "Badge", kind: "rect", x: 64, y: 96, w: 224, h: 52, fill: "#dc2626", radius: 10, zIndex: 1 }),
          createLayer({ name: "Badge Text", kind: "text", x: 64, y: 108, w: 224, h: 32, text: "STEP-BY-STEP", fontSize: 22, fontWeight: "800", fill: "#ffffff", textAlign: "center", zIndex: 2 }),
          createLayer({ name: "Main Title", kind: "text", x: 64, y: 190, w: 690, h: 360, text: "BOLD CLEAN\nTHUMBNAIL\nTITLE", fontSize: 88, fontWeight: "900", fill: "#facc15", lineHeight: 1.06, fontFamily: "Impact, 'Arial Black', sans-serif", zIndex: 3 }),
          createLayer({ name: "Photo Card", kind: "rect", x: 790, y: 76, w: 426, h: 568, fill: "#1e293b", stroke: "#334155", strokeWidth: 4, radius: 24, zIndex: 4 }),
          createLayer({ name: "Photo Hint", kind: "text", x: 790, y: 336, w: 426, h: 48, text: "Upload Image", fontSize: 34, fontWeight: "700", fill: "#94a3b8", textAlign: "center", zIndex: 5 }),
        ]),
      ],
    };
  }

  // Default Poster / Flyer / Invitation / Social Post / WhatsApp Status
  const dims: Record<string, { w: number; h: number; shell: DeviceShellId; label: string }> = {
    poster: { w: 800, h: 1200, shell: "none", label: "Poster 800×1200" },
    flyer: { w: 800, h: 1131, shell: "none", label: "Flyer 800×1131" },
    invitation: { w: 800, h: 1120, shell: "none", label: "Invitation 800×1120" },
    "social-post": { w: 1080, h: 1080, shell: "none", label: "Social Post 1080×1080" },
    "whatsapp-status": { w: 1080, h: 1920, shell: "mobile", label: "WhatsApp Status 1080×1920" },
  };
  const d = dims[presetId] ?? dims.poster;
  const pad = Math.round(d.w * 0.08);
  const fId = `frame-${presetId}`;
  const isInvite = presetId === "invitation";

  return {
    version: "1.0",
    name: d.label,
    presetId,
    activeFrameId: fId,
    tokens: DEFAULT_TOKENS,
    frames: [
      buildFrame(
        fId,
        d.label,
        d.w,
        d.h,
        pad,
        d.shell,
        isInvite ? "#fdf8f3" : "#0f172a",
        isInvite
          ? [
              createLayer({ name: "Inner Frame", kind: "rect", x: 48, y: 48, w: d.w - 96, h: d.h - 96, fill: "transparent", stroke: "#9f1239", strokeWidth: 4, zIndex: 1 }),
              createLayer({ name: "Overline", kind: "text", x: pad, y: d.h * 0.16, w: d.w - pad * 2, h: 42, text: "YOU ARE INVITED", fontSize: 30, fontWeight: "700", fill: "#9f1239", textAlign: "center", letterSpacing: 4, fontFamily: "Georgia, serif", zIndex: 2 }),
              createLayer({ name: "Headline", kind: "text", x: pad, y: d.h * 0.28, w: d.w - pad * 2, h: 210, text: "Special\nCelebration", fontSize: 78, fontWeight: "700", fill: "#1c1917", textAlign: "center", fontFamily: "Georgia, serif", zIndex: 3 }),
              createLayer({ name: "Rule", kind: "line", x: d.w * 0.28, y: d.h * 0.54, w: d.w * 0.44, h: 2, fill: "#9f1239", zIndex: 4 }),
              createLayer({ name: "Event Details", kind: "text", x: pad, y: d.h * 0.6, w: d.w - pad * 2, h: 180, text: "Saturday, 24 October 2026\n6:00 PM · Grand Hall\nRSVP: +255 000 000 000", fontSize: 30, fontWeight: "400", fill: "#44403c", textAlign: "center", lineHeight: 1.6, fontFamily: "Georgia, serif", zIndex: 5 }),
            ]
          : [
              createLayer({ name: "Top Orb", kind: "circle", x: d.w * 0.56, y: -d.w * 0.16, w: d.w * 0.68, h: d.w * 0.68, fill: "#38bdf8", opacity: 0.14, zIndex: 1 }),
              createLayer({ name: "Eyebrow", kind: "text", x: pad, y: d.h * 0.14, w: d.w - pad * 2, h: 40, text: "OFFICIAL ANNOUNCEMENT", fontSize: Math.round(d.w * 0.032), fontWeight: "700", fill: "#93c5fd", letterSpacing: 3, zIndex: 2 }),
              createLayer({ name: "Headline", kind: "text", x: pad, y: d.h * 0.24, w: d.w - pad * 2, h: Math.round(d.h * 0.24), text: "Clean Design,\nBuilt on Grid", fontSize: Math.round(d.w * 0.095), fontWeight: "800", fill: "#ffffff", lineHeight: 1.1, zIndex: 3 }),
              createLayer({ name: "Body Copy", kind: "text", x: pad, y: d.h * 0.56, w: d.w - pad * 2, h: Math.round(d.h * 0.14), text: "Move layers, adjust blend modes, apply filters, or switch to Auto-Layout & Prototype mode.", fontSize: Math.round(d.w * 0.038), fontWeight: "400", fill: "#e2e8f0", lineHeight: 1.45, zIndex: 4 }),
              createLayer({ name: "CTA Box", kind: "rect", x: pad, y: d.h * 0.78, w: Math.round(d.w * 0.44), h: Math.round(d.w * 0.1), fill: "#facc15", radius: 14, zIndex: 5 }),
              createLayer({ name: "CTA Label", kind: "text", x: pad, y: d.h * 0.78 + Math.round(d.w * 0.028), w: Math.round(d.w * 0.44), h: Math.round(d.w * 0.05), text: "LEARN MORE", fontSize: Math.round(d.w * 0.032), fontWeight: "800", fill: "#0f172a", textAlign: "center", zIndex: 6 }),
            ],
        isInvite ? undefined : { from: "#0f172a", to: "#1d4ed8", angle: 140 }
      ),
    ],
  };
}

/** Builds CSS filter string for fast GPU preview/export adjustments. */
export function buildFilterString(adj: LayerAdjustments): string {
  const parts: string[] = [];
  const bright = 1 + (adj.brightness + adj.exposure * 0.8) / 100;
  if (Math.abs(bright - 1) > 0.01) parts.push(`brightness(${Math.max(0.1, bright).toFixed(2)})`);
  const cont = 1 + (adj.contrast + adj.sharpen * 0.25) / 100;
  if (Math.abs(cont - 1) > 0.01) parts.push(`contrast(${Math.max(0.1, cont).toFixed(2)})`);
  const sat = 1 + (adj.saturation + adj.vibrance * 0.7) / 100;
  if (Math.abs(sat - 1) > 0.01) parts.push(`saturate(${Math.max(0, sat).toFixed(2)})`);
  if (adj.hue !== 0) parts.push(`hue-rotate(${adj.hue}deg)`);
  const temp = adj.temperature ?? 0;
  if (temp > 0) parts.push(`sepia(${(temp / 220).toFixed(2)})`);
  if (temp < 0) parts.push(`hue-rotate(${Math.round(temp * 0.25)}deg) saturate(${(1 - temp / 400).toFixed(2)})`);
  const blurTotal = adj.blur + (adj.motionBlur ?? 0) * 0.65;
  if (blurTotal > 0) parts.push(`blur(${blurTotal.toFixed(1)}px)`);
  if (adj.grayscale) parts.push("grayscale(1)");
  if (adj.invert) parts.push("invert(1)");
  return parts.length > 0 ? parts.join(" ") : "none";
}

/** Applies pixel-level noise / threshold / posterize / pixelate when requested. */
export function applyPixelEffects(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, adj: LayerAdjustments) {
  if (adj.noise <= 0 && adj.threshold <= 0 && adj.posterize <= 0 && adj.pixelate <= 1) return;
  const rx = Math.max(0, Math.floor(x));
  const ry = Math.max(0, Math.floor(y));
  const rw = Math.min(ctx.canvas.width - rx, Math.ceil(w));
  const rh = Math.min(ctx.canvas.height - ry, Math.ceil(h));
  if (rw <= 2 || rh <= 2) return;

  if (adj.pixelate > 1) {
    const tmp = document.createElement("canvas");
    const scale = 1 / Math.max(2, adj.pixelate);
    tmp.width = Math.max(2, Math.floor(rw * scale));
    tmp.height = Math.max(2, Math.floor(rh * scale));
    const tctx = tmp.getContext("2d");
    if (tctx) {
      tctx.drawImage(ctx.canvas, rx, ry, rw, rh, 0, 0, tmp.width, tmp.height);
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, rx, ry, rw, rh);
      ctx.imageSmoothingEnabled = prevSmooth;
    }
  }

  if (adj.noise > 0 || adj.threshold > 0 || adj.posterize > 0) {
    const img = ctx.getImageData(rx, ry, rw, rh);
    const d = img.data;
    const levels = adj.posterize >= 2 ? Math.max(2, adj.posterize) : 0;
    const step = levels ? 255 / (levels - 1) : 1;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 5) continue;
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];
      if (adj.noise > 0) {
        const n = (Math.random() - 0.5) * adj.noise * 1.4;
        r = Math.max(0, Math.min(255, r + n));
        g = Math.max(0, Math.min(255, g + n));
        b = Math.max(0, Math.min(255, b + n));
      }
      if (adj.posterize >= 2) {
        r = Math.round(r / step) * step;
        g = Math.round(g / step) * step;
        b = Math.round(b / step) * step;
      }
      if (adj.threshold > 0) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const v = lum >= adj.threshold ? 255 : 0;
        r = v;
        g = v;
        b = v;
      }
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
    ctx.putImageData(img, rx, ry);
  }
}

/** Generates clean standalone SVG export for a frame. */
export function exportFrameToSvg(frame: DesignFrame): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const sorted = [...frame.layers].filter((l) => l.visible).sort((a, b) => a.zIndex - b.zIndex);

  const gradDef = frame.bgGradient
    ? `<defs><linearGradient id="bg-grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${frame.bgGradient.from}"/><stop offset="100%" stop-color="${frame.bgGradient.to}"/></linearGradient></defs>`
    : "";
  const bgFill = frame.bgGradient ? "url(#bg-grad)" : frame.background;

  const nodes = sorted
    .map((l) => {
      const cx = l.x + l.w / 2;
      const cy = l.y + l.h / 2;
      const tr = l.rotation ? ` transform="rotate(${l.rotation} ${cx} ${cy})"` : "";
      const style = `opacity="${l.opacity}" style="mix-blend-mode:${l.blendMode}"`;

      if (l.kind === "rect") {
        return `<rect x="${l.x}" y="${l.y}" width="${l.w}" height="${l.h}" rx="${l.radius}" fill="${l.fill}" stroke="${l.stroke}" stroke-width="${l.strokeWidth}" ${style}${tr}/>`;
      }
      if (l.kind === "circle") {
        return `<ellipse cx="${cx}" cy="${cy}" rx="${l.w / 2}" ry="${l.h / 2}" fill="${l.fill}" stroke="${l.stroke}" stroke-width="${l.strokeWidth}" ${style}${tr}/>`;
      }
      if (l.kind === "line") {
        return `<line x1="${l.x}" y1="${l.y}" x2="${l.x + l.w}" y2="${l.y + l.h}" stroke="${l.fill}" stroke-width="${Math.max(2, l.strokeWidth || l.h)}" ${style}${tr}/>`;
      }
      if ((l.kind === "image" || l.kind === "raster") && l.imageDataUrl) {
        return `<image href="${l.imageDataUrl}" x="${l.x}" y="${l.y}" width="${l.w}" height="${l.h}" ${style}${tr}/>`;
      }
      if (l.kind === "text") {
        const anchor = l.textAlign === "center" ? "middle" : l.textAlign === "right" ? "end" : "start";
        const tx = l.textAlign === "center" ? cx : l.textAlign === "right" ? l.x + l.w : l.x;
        const lines = (l.text || "").split(/\r?\n/);
        const lh = (l.fontSize || 24) * (l.lineHeight || 1.2);
        const tspans = lines
          .map((line, i) => `<tspan x="${tx}" dy="${i === 0 ? 0 : lh}">${esc(line)}</tspan>`)
          .join("");
        return `<text x="${tx}" y="${l.y + (l.fontSize || 24)}" text-anchor="${anchor}" fill="${l.fill}" font-family="${esc(l.fontFamily || "sans-serif")}" font-size="${l.fontSize || 24}" font-weight="${l.fontWeight || "600"}" letter-spacing="${l.letterSpacing || 0}" ${style}${tr}>${tspans}</text>`;
      }
      return "";
    })
    .join("\n  ");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${frame.width}" height="${frame.height}" viewBox="0 0 ${frame.width} ${frame.height}">\n  ${gradDef}\n  <rect width="100%" height="100%" fill="${bgFill}"/>\n  ${nodes}\n</svg>`;
}

/** Generates CSS, Tailwind, and SVG Dev Inspect snippets for a selected layer. */
export function generateInspectSnippets(layer: DesignLayer, frame: DesignFrame): { css: string; tailwind: string } {
  const cssLines = [
    `/* ${layer.name} (${layer.kind}) */`,
    `position: absolute;`,
    `left: ${layer.x}px; /* ${((layer.x / frame.width) * 100).toFixed(1)}% */`,
    `top: ${layer.y}px;`,
    `width: ${layer.w}px;`,
    `height: ${layer.h}px;`,
    `z-index: ${layer.zIndex};`,
    `opacity: ${layer.opacity.toFixed(2)};`,
  ];
  if (layer.blendMode !== "normal") cssLines.push(`mix-blend-mode: ${layer.blendMode};`);
  if (layer.rotation !== 0) cssLines.push(`transform: rotate(${layer.rotation}deg);`);
  if (layer.kind === "text") {
    cssLines.push(`color: ${layer.fill};`);
    cssLines.push(`font-size: ${layer.fontSize || 24}px;`);
    cssLines.push(`font-weight: ${layer.fontWeight || 600};`);
    cssLines.push(`line-height: ${layer.lineHeight || 1.2};`);
    if (layer.letterSpacing) cssLines.push(`letter-spacing: ${layer.letterSpacing}px;`);
    cssLines.push(`text-align: ${layer.textAlign || "left"};`);
  } else {
    if (layer.fill !== "transparent") cssLines.push(`background-color: ${layer.fill};`);
    if (layer.radius > 0) cssLines.push(`border-radius: ${layer.radius}px;`);
    if (layer.strokeWidth > 0) cssLines.push(`border: ${layer.strokeWidth}px solid ${layer.stroke};`);
    if (layer.shadow) cssLines.push(`box-shadow: 0 12px 30px rgba(15, 23, 42, 0.22);`);
  }

  const twParts = [
    "absolute",
    `w-[${layer.w}px]`,
    `h-[${layer.h}px]`,
    layer.radius >= 999 ? "rounded-full" : layer.radius > 0 ? `rounded-[${layer.radius}px]` : "",
    layer.blendMode !== "normal" ? `mix-blend-${layer.blendMode}` : "",
    layer.shadow ? "shadow-xl" : "",
    layer.kind === "text" ? `text-[${layer.fontSize || 24}px] text-${layer.textAlign || "left"}` : "",
  ].filter(Boolean);

  return {
    css: cssLines.join("\n"),
    tailwind: twParts.join(" "),
  };
}

/** Renders a full DesignFrame to a target 2D canvas for high-res PNG/JPG/WEBP/PDF export. */
export async function renderFrameToCanvas(frame: DesignFrame, targetCanvas?: HTMLCanvasElement): Promise<HTMLCanvasElement> {
  await waitForDesignFonts();
  const canvas = targetCanvas ?? document.createElement("canvas");
  canvas.width = frame.width;
  canvas.height = frame.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, frame.width, frame.height);
  if (frame.bgGradient) {
    const rad = (frame.bgGradient.angle * Math.PI) / 180;
    const x1 = frame.width / 2 - Math.cos(rad) * (frame.width / 2);
    const y1 = frame.height / 2 - Math.sin(rad) * (frame.height / 2);
    const x2 = frame.width / 2 + Math.cos(rad) * (frame.width / 2);
    const y2 = frame.height / 2 + Math.sin(rad) * (frame.height / 2);
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, frame.bgGradient.from);
    g.addColorStop(1, frame.bgGradient.to);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = frame.background || "#ffffff";
  }
  ctx.fillRect(0, 0, frame.width, frame.height);

  const sorted = [...frame.layers].filter((l) => l.visible).sort((a, b) => a.zIndex - b.zIndex);
  for (const layer of sorted) {
    ctx.save();
    ctx.globalAlpha = layer.opacity;
    ctx.globalCompositeOperation = (layer.blendMode === "normal" ? "source-over" : layer.blendMode) as GlobalCompositeOperation;
    ctx.filter = buildFilterString(layer.adjustments);

    const cx = layer.x + layer.w / 2;
    const cy = layer.y + layer.h / 2;
    if (layer.rotation) {
      ctx.translate(cx, cy);
      ctx.rotate((layer.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    if (layer.shadow) {
      ctx.shadowColor = "rgba(15, 23, 42, 0.25)";
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
    }

    if (layer.clipMask) {
      ctx.beginPath();
      ctx.roundRect(layer.x, layer.y, layer.w, layer.h, layer.radius || 0);
      ctx.clip();
    }

    if (layer.kind === "rect") {
      ctx.beginPath();
      ctx.roundRect(layer.x, layer.y, layer.w, layer.h, layer.radius || 0);
      if (layer.fill !== "transparent") {
        ctx.fillStyle = layer.fill;
        ctx.fill();
      }
      if (layer.strokeWidth > 0 && layer.stroke !== "transparent") {
        ctx.lineWidth = layer.strokeWidth;
        ctx.strokeStyle = layer.stroke;
        ctx.stroke();
      }
    } else if (layer.kind === "circle") {
      ctx.beginPath();
      ctx.ellipse(cx, cy, layer.w / 2, layer.h / 2, 0, 0, Math.PI * 2);
      if (layer.fill !== "transparent") {
        ctx.fillStyle = layer.fill;
        ctx.fill();
      }
      if (layer.strokeWidth > 0 && layer.stroke !== "transparent") {
        ctx.lineWidth = layer.strokeWidth;
        ctx.strokeStyle = layer.stroke;
        ctx.stroke();
      }
    } else if (layer.kind === "line") {
      ctx.strokeStyle = layer.fill;
      ctx.lineWidth = Math.max(2, layer.strokeWidth || layer.h);
      ctx.beginPath();
      ctx.moveTo(layer.x, layer.y);
      ctx.lineTo(layer.x + layer.w, layer.y + layer.h);
      ctx.stroke();
    } else if ((layer.kind === "image" || layer.kind === "raster") && layer.imageDataUrl) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, layer.x, layer.y, layer.w, layer.h);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = layer.imageDataUrl!;
      });
    } else if (layer.kind === "text") {
      const fSize = layer.fontSize || 24;
      ctx.font = `${layer.fontWeight || "600"} ${fSize}px ${layer.fontFamily || "Inter, system-ui, sans-serif"}`;
      ctx.fillStyle = layer.fill;
      ctx.textBaseline = "top";
      ctx.textAlign = layer.textAlign || "left";
      const tx = layer.textAlign === "center" ? cx : layer.textAlign === "right" ? layer.x + layer.w : layer.x;
      const lines = (layer.text || "").split(/\r?\n/);
      const lh = fSize * (layer.lineHeight || 1.2);
      lines.forEach((line, idx) => {
        const ly = layer.y + idx * lh;
        if (layer.textStroke && layer.textStrokeWidth) {
          ctx.lineWidth = layer.textStrokeWidth;
          ctx.strokeStyle = layer.textStroke;
          ctx.strokeText(line, tx, ly, layer.w);
        }
        ctx.fillText(line, tx, ly, layer.w);
      });
    }

    ctx.restore();
    applyPixelEffects(ctx, layer.x, layer.y, layer.w, layer.h, layer.adjustments);
  }

  return canvas;
}

export interface MagicResizeFormat {
  id: string;
  label: string;
  width: number;
  height: number;
  safeMargin: number;
  devicePresetId: DevicePresetId;
}

export const MAGIC_RESIZE_FORMATS: MagicResizeFormat[] = [
  { id: "ig-post", label: "Instagram Post", width: 1080, height: 1080, safeMargin: 64, devicePresetId: "iphone-16-pro" },
  { id: "story-reels", label: "Story / Reels", width: 1080, height: 1920, safeMargin: 72, devicePresetId: "iphone-16-pro" },
  { id: "wa-status", label: "WhatsApp Status", width: 1080, height: 1920, safeMargin: 72, devicePresetId: "pixel-9-pro" },
  { id: "poster", label: "Poster (A3/A4)", width: 800, height: 1200, safeMargin: 52, devicePresetId: "ipad-pro-11" },
  { id: "flyer", label: "Flyer (A5)", width: 800, height: 1131, safeMargin: 48, devicePresetId: "ipad-pro-11" },
  { id: "banner", label: "Wide Banner", width: 1200, height: 400, safeMargin: 32, devicePresetId: "desktop-fhd" },
  { id: "biz-card", label: "Business Card", width: 1050, height: 600, safeMargin: 48, devicePresetId: "macbook-14" },
  { id: "id-card", label: "ID Card", width: 1012, height: 638, safeMargin: 40, devicePresetId: "macbook-14" },
  { id: "cert", label: "Certificate", width: 1123, height: 794, safeMargin: 56, devicePresetId: "ipad-pro-11" },
  { id: "yt-thumb", label: "YouTube Thumb", width: 1280, height: 720, safeMargin: 48, devicePresetId: "desktop-fhd" },
  { id: "slide", label: "Slide Deck (16:9)", width: 1280, height: 720, safeMargin: 56, devicePresetId: "macbook-14" },
];

/** Duplicates a frame into a target format while scaling layers proportionally and respecting safe margins. */
export function magicResizeFrame(source: DesignFrame, format: MagicResizeFormat): DesignFrame {
  const sx = format.width / Math.max(1, source.width);
  const sy = format.height / Math.max(1, source.height);
  const uniform = Math.min(sx, sy);
  const offsetX = (format.width - source.width * uniform) / 2;
  const offsetY = (format.height - source.height * uniform) / 2;

  const layers: DesignLayer[] = source.layers.map((l) => ({
    ...l,
    id: nextDesignId("layer"),
    x: Math.round(offsetX + l.x * uniform),
    y: Math.round(offsetY + l.y * uniform),
    w: Math.max(16, Math.round(l.w * uniform)),
    h: Math.max(8, Math.round(l.h * uniform)),
    fontSize: l.fontSize ? Math.max(12, Math.round(l.fontSize * uniform)) : undefined,
    radius: Math.round(l.radius * uniform),
    strokeWidth: Math.max(0, Math.round(l.strokeWidth * uniform)),
    isMaster: false,
    masterId: undefined,
  }));

  return normalizeFrameLayers({
    ...source,
    id: nextDesignId("frame"),
    name: `${source.name} · ${format.label}`,
    width: format.width,
    height: format.height,
    safeMargin: format.safeMargin,
    devicePresetId: format.devicePresetId,
    layers,
  });
}

export interface StickerPreset {
  id: string;
  label: string;
  category: "badge" | "ribbon" | "frame" | "callout" | "qr";
  build: (frameW: number, frameH: number, nextZ: number) => DesignLayer[];
}

export const STICKER_PACK: StickerPreset[] = [
  {
    id: "badge-free",
    label: "100% Free Badge",
    category: "badge",
    build: (fw, fh, z) => [
      createLayer({ name: "Free Badge", kind: "circle", x: fw - 180, y: 40, w: 132, h: 132, fill: "#10b981", shadow: true, zIndex: z }),
      createLayer({ name: "Free Badge Text", kind: "text", x: fw - 180, y: 84, w: 132, h: 48, text: "100%\nFREE", fontSize: 20, fontWeight: "800", fill: "#ffffff", textAlign: "center", lineHeight: 1.05, zIndex: z + 1 }),
    ],
  },
  {
    id: "badge-verified",
    label: "Verified Pill",
    category: "badge",
    build: (fw, fh, z) => [
      createLayer({ name: "Verified Pill", kind: "rect", x: Math.round(fw / 2 - 110), y: 48, w: 220, h: 48, fill: "#0f172a", radius: 999, stroke: "#38bdf8", strokeWidth: 2, zIndex: z }),
      createLayer({ name: "Verified Label", kind: "text", x: Math.round(fw / 2 - 110), y: 60, w: 220, h: 26, text: "✓ VERIFIED OFFICIAL", fontSize: 14, fontWeight: "700", fill: "#ffffff", textAlign: "center", letterSpacing: 1.2, zIndex: z + 1 }),
    ],
  },
  {
    id: "ribbon-top",
    label: "Corner Ribbon",
    category: "ribbon",
    build: (fw, _fh, z) => [
      createLayer({ name: "Promo Ribbon", kind: "rect", x: Math.round(fw * 0.08), y: 28, w: Math.round(fw * 0.36), h: 42, fill: "#dc2626", radius: 6, rotation: -3, shadow: true, zIndex: z }),
      createLayer({ name: "Ribbon Text", kind: "text", x: Math.round(fw * 0.08), y: 39, w: Math.round(fw * 0.36), h: 24, text: "LIMITED OFFER", fontSize: 15, fontWeight: "800", fill: "#ffffff", textAlign: "center", rotation: -3, letterSpacing: 1.4, zIndex: z + 1 }),
    ],
  },
  {
    id: "callout-tag",
    label: "Callout Tag",
    category: "callout",
    build: (fw, fh, z) => [
      createLayer({ name: "Callout Box", kind: "rect", x: Math.round(fw * 0.12), y: Math.round(fh * 0.72), w: 260, h: 72, fill: "#facc15", radius: 14, shadow: true, zIndex: z }),
      createLayer({ name: "Callout Copy", kind: "text", x: Math.round(fw * 0.12) + 12, y: Math.round(fh * 0.72) + 20, w: 236, h: 36, text: "Tap or Scan Today →", fontSize: 19, fontWeight: "800", fill: "#0f172a", textAlign: "center", zIndex: z + 1 }),
    ],
  },
  {
    id: "border-frame",
    label: "Editorial Frame",
    category: "frame",
    build: (fw, fh, z) => [
      createLayer({ name: "Outer Border Frame", kind: "rect", x: 24, y: 24, w: fw - 48, h: fh - 48, fill: "transparent", stroke: "#d4af37", strokeWidth: 5, radius: 16, zIndex: z }),
    ],
  },
  {
    id: "qr-placeholder",
    label: "QR Placeholder",
    category: "qr",
    build: (fw, fh, z) => {
      const size = Math.max(96, Math.min(160, Math.round(Math.min(fw, fh) * 0.2)));
      const qrSvg = encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 21 21" shape-rendering="crispEdges"><rect width="21" height="21" fill="#ffffff"/><path fill="#0f172a" d="M1 1h7v7H1zM2 2v5h5V2zm1 1h3v3H3zm10-2h7v7h-7zm1 1v5h5V2zm1 1h3v3h-3zM1 13h7v7H1zm1 1v5h5v-5zm1 1h3v3H3zm7-13h2v2h-2zm0 4h2v2h-2zm-2 4h3v2H8zm5 0h2v2h-2zm3 0h2v3h-2zm-6 3h3v2h-3zm4 1h2v3h-2zm-2 3h2v2h-2zm4 0h3v2h-3z"/></svg>`
      );
      return [
        createLayer({
          name: "QR Code Frame",
          kind: "image",
          x: fw - size - 36,
          y: fh - size - 36,
          w: size,
          h: size,
          fill: "#ffffff",
          radius: 10,
          stroke: "#0f172a",
          strokeWidth: 3,
          shadow: true,
          imageDataUrl: `data:image/svg+xml,${qrSvg}`,
          zIndex: z,
        }),
      ];
    },
  },
];

