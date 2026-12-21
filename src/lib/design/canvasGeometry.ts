import type {
  Canvas as FabricCanvas,
  FabricObject,
  Group as FabricGroup,
} from "fabric";

export type DesignCategoryId =
  | "banner"
  | "flyer"
  | "poster"
  | "event-poster"
  | "logo"
  | "resume-a4"
  | "newsletter"
  | "pitch-slide"
  | "business-card"
  | "id-card"
  | "certificate"
  | "invitation"
  | "whatsapp-status"
  | "instagram-post"
  | "tiktok-post"
  | "youtube-thumb"
  | "meme"
  | "collage";

export interface FormatPreset {
  id: DesignCategoryId;
  label: string;
  width: number;
  height: number;
  note: string;
  printSheetCols?: number;
  printSheetRows?: number;
}

export interface BgPreset {
  id: string;
  label: string;
  mode: "solid" | "gradient";
  c1: string;
  c2: string;
}

export interface CurvedTextConfig {
  text: string;
  radius: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  reverse?: boolean;
  spacing?: number;
}

export const FORMAT_PRESETS: FormatPreset[] = [
  { id: "poster", label: "Poster", width: 800, height: 1200, note: "Event poster · 800×1200" },
  { id: "event-poster", label: "Event Poster", width: 800, height: 1200, note: "Swiss editorial grid · 800×1200" },
  { id: "logo", label: "Logo Mark", width: 800, height: 800, note: "Balanced square monogram · 800×800" },
  { id: "banner", label: "Banner", width: 1200, height: 400, note: "Web & shop header · 1200×400" },
  { id: "flyer", label: "Flyer", width: 800, height: 1131, note: "A4 print flyer · 800×1131" },
  { id: "resume-a4", label: "Resume (A4)", width: 794, height: 1123, note: "Print-ready 2-column CV · 794×1123" },
  { id: "newsletter", label: "Newsletter (A4)", width: 794, height: 1123, note: "Monthly digest grid · 794×1123" },
  { id: "pitch-slide", label: "Pitch Slide (16:9)", width: 1280, height: 720, note: "3-pillar executive slide · 1280×720" },
  { id: "business-card", label: "Business Card", width: 1050, height: 600, note: "3.5×2 in · Print sheet ready", printSheetCols: 2, printSheetRows: 5 },
  { id: "id-card", label: "ID Card", width: 1012, height: 638, note: "CR80 standard · Print sheet ready", printSheetCols: 2, printSheetRows: 4 },
  { id: "certificate", label: "Certificate", width: 1123, height: 794, note: "A4 landscape · 1123×794" },
  { id: "invitation", label: "Invitation", width: 800, height: 1120, note: "Wedding & event · 800×1120" },
  { id: "whatsapp-status", label: "WhatsApp Status", width: 1080, height: 1920, note: "9:16 vertical · 1080×1920" },
  { id: "instagram-post", label: "Instagram Post", width: 1080, height: 1080, note: "Square feed · 1080×1080" },
  { id: "tiktok-post", label: "TikTok Post", width: 1080, height: 1920, note: "Vertical cover · 1080×1920" },
  { id: "youtube-thumb", label: "YouTube Thumbnail", width: 1280, height: 720, note: "16:9 HD · 1280×720" },
  { id: "meme", label: "Meme", width: 1080, height: 1080, note: "Top & bottom impact · 1080×1080" },
  { id: "collage", label: "Photo Collage Grid", width: 1080, height: 1080, note: "4-slot photo grid · 1080×1080" },
];

export const BG_PRESETS: BgPreset[] = [
  { id: "clean-white", label: "Clean White", mode: "solid", c1: "#ffffff", c2: "#ffffff" },
  { id: "slate-ink", label: "Deep Slate", mode: "solid", c1: "#0f172a", c2: "#0f172a" },
  { id: "warm-paper", label: "Warm Paper", mode: "solid", c1: "#faf6ef", c2: "#faf6ef" },
  { id: "ocean", label: "Ocean Dusk", mode: "gradient", c1: "#0f172a", c2: "#0284c7" },
  { id: "emerald", label: "Emerald Ink", mode: "gradient", c1: "#064e3b", c2: "#10b981" },
  { id: "sunset", label: "Sunset Amber", mode: "gradient", c1: "#7c2d12", c2: "#f59e0b" },
  { id: "royal", label: "Royal Indigo", mode: "gradient", c1: "#1e1b4b", c2: "#4f46e5" },
];

export const FONT_OPTIONS = [
  "'Plus Jakarta Sans', 'DM Sans', system-ui, sans-serif",
  "Georgia, serif",
  "'Times New Roman', serif",
  "Impact, 'Arial Black', sans-serif",
  "'Courier New', monospace",
];

export const BLEND_MODES: Array<{ value: GlobalCompositeOperation; label: string }> = [
  { value: "source-over", label: "Normal" },
  { value: "multiply", label: "Multiply" },
  { value: "screen", label: "Screen" },
  { value: "overlay", label: "Overlay" },
  { value: "darken", label: "Darken" },
  { value: "lighten", label: "Lighten" },
  { value: "color-dodge", label: "Color Dodge" },
  { value: "color-burn", label: "Color Burn" },
  { value: "hard-light", label: "Hard Light" },
  { value: "soft-light", label: "Soft Light" },
  { value: "difference", label: "Difference" },
  { value: "exclusion", label: "Exclusion" },
];

export function snapValue(value: number, step: number): number {
  if (!Number.isFinite(value) || step <= 0) return value;
  return Math.round(value / step) * step;
}

export function createStarPoints(outerR: number, innerR: number, points = 5) {
  const arr: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / points) * i - Math.PI / 2;
    arr.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
  }
  return arr;
}

export function createPolygonPoints(radius: number, sides = 6) {
  const arr: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < sides; i++) {
    const angle = ((Math.PI * 2) / sides) * i - Math.PI / 2;
    arr.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
  }
  return arr;
}

export function buildSmoothBezierPath(points: Array<{ x: number; y: number }>, closed = false): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const xc = ((points[i].x + points[i + 1].x) / 2).toFixed(1);
    const yc = ((points[i].y + points[i + 1].y) / 2).toFixed(1);
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${xc} ${yc}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  if (closed) d += " Z";
  return d;
}

export function buildArrowPath(length = 180, headSize = 22): string {
  const halfH = headSize * 0.55;
  const shaftEnd = Math.max(20, length - headSize);
  return [
    `M 0 0`,
    `L ${shaftEnd} 0`,
    `M ${shaftEnd - 2} ${-halfH}`,
    `L ${length} 0`,
    `L ${shaftEnd - 2} ${halfH}`,
  ].join(" ");
}

/**
 * Forces safe origin/wrapping and clamps off-bounds objects cleanly back inside
 * the canvas safe box without destroying intentional group/text proportions.
 */
export function normalizeObjectToCanvas(
  obj: FabricObject,
  canvasWidth: number,
  canvasHeight: number,
  options?: { snapStep?: number; margin?: number }
): void {
  const margin = options?.margin ?? 0;
  const snapStep = options?.snapStep ?? 0;

  if (obj.type === "textbox") {
    const tb = obj as unknown as {
      splitByGrapheme?: boolean;
      width?: number;
      set: (props: Record<string, unknown>) => void;
    };
    tb.splitByGrapheme = true;
    const maxW = Math.max(40, canvasWidth - margin * 2);
    if (typeof tb.width === "number" && tb.width > maxW) {
      tb.set({ width: maxW });
    }
  }

  obj.setCoords();
  const rect = obj.getBoundingRect();

  let dx = 0;
  let dy = 0;

  if (rect.width <= canvasWidth - margin * 2) {
    if (rect.left < margin) dx = margin - rect.left;
    else if (rect.left + rect.width > canvasWidth - margin) {
      dx = canvasWidth - margin - (rect.left + rect.width);
    }
  } else {
    dx = canvasWidth / 2 - (rect.left + rect.width / 2);
  }

  if (rect.height <= canvasHeight - margin * 2) {
    if (rect.top < margin) dy = margin - rect.top;
    else if (rect.top + rect.height > canvasHeight - margin) {
      dy = canvasHeight - margin - (rect.top + rect.height);
    }
  } else {
    dy = canvasHeight / 2 - (rect.top + rect.height / 2);
  }

  let nextLeft = (obj.left ?? 0) + dx;
  let nextTop = (obj.top ?? 0) + dy;

  if (snapStep > 0) {
    nextLeft = snapValue(nextLeft, snapStep);
    nextTop = snapValue(nextTop, snapStep);
  }

  obj.set({ left: nextLeft, top: nextTop });
  obj.setCoords();
}

/**
 * Builds deterministic curved/arc text as a Fabric Group of rotated glyph nodes.
 * Renders crisply in SVG, PNG, JPG, WebP, JSON, and PDF exports.
 */
export function buildCurvedTextGroup(
  fab: typeof import("fabric"),
  cfg: CurvedTextConfig,
  left: number,
  top: number
): FabricGroup {
  const chars = Array.from(cfg.text || "CURVED TEXT");
  const radius = Math.max(40, cfg.radius);
  const spacing = cfg.spacing ?? 1.05;
  const approxStepRad = ((cfg.fontSize * 0.68 * spacing) / radius);
  const totalAngle = approxStepRad * Math.max(0, chars.length - 1);
  const startAngle = -totalAngle / 2;

  const glyphObjects: FabricObject[] = chars.map((ch, idx) => {
    const theta = startAngle + idx * approxStepRad;
    const x = Math.sin(theta) * radius;
    const y = (cfg.reverse ? 1 : -1) * Math.cos(theta) * radius;
    const angleDeg = ((cfg.reverse ? -theta : theta) * 180) / Math.PI;
    return new fab.FabricText(ch, {
      left: x,
      top: y,
      originX: "center",
      originY: "center",
      angle: angleDeg,
      fontSize: cfg.fontSize,
      fontFamily: cfg.fontFamily,
      fontWeight: cfg.fontWeight,
      fill: cfg.fill,
      stroke: cfg.strokeWidth > 0 ? cfg.stroke : undefined,
      strokeWidth: cfg.strokeWidth,
    });
  });

  const group = new fab.Group(glyphObjects, {
    left,
    top,
    originX: "left",
    originY: "top",
    subTargetCheck: false,
  });

  // Tag metadata for live curved text editing & layers panel
  (group as unknown as { data?: Record<string, unknown> }).data = {
    isCurvedText: true,
    curvedConfig: { ...cfg },
    layerLabel: `Arc: ${cfg.text.slice(0, 18)}`,
  };
  group.setCoords();
  return group;
}

/**
 * Deterministic template generator.
 * CRITICAL (Fabric v7): Fabric v7 defaults originX/originY to "center".
 * Every object helper below explicitly forces originX: "left", originY: "top"
 * and splitByGrapheme: true on Textbox so zero text overflows or shifts off-canvas.
 */
export function populateDeterministicTemplate(
  fab: typeof import("fabric"),
  canvas: FabricCanvas,
  fmt: FormatPreset
): string {
  canvas.clear();
  canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
  const w = fmt.width;
  const h = fmt.height;
  const font = FONT_OPTIONS[0];
  const serif = "Georgia, serif";

  const addRect = (opts: Record<string, unknown>) => {
    const r = new fab.Rect({ originX: "left", originY: "top", ...opts });
    canvas.add(r);
    return r;
  };
  const addText = (text: string, opts: Record<string, unknown>) => {
    const tb = new fab.Textbox(text, {
      originX: "left",
      originY: "top",
      splitByGrapheme: true,
      lineHeight: 1.18,
      ...opts,
    });
    canvas.add(tb);
    return tb;
  };
  const addCircle = (opts: Record<string, unknown>) => {
    const circ = new fab.Circle({ originX: "left", originY: "top", ...opts });
    canvas.add(circ);
    return circ;
  };
  const addLine = (x1: number, y1: number, x2: number, y2: number, opts: Record<string, unknown>) => {
    const ln = new fab.Line([x1, y1, x2, y2], {
      originX: "left",
      originY: "top",
      ...opts,
    });
    canvas.add(ln);
    return ln;
  };
  const setBg = (fill: string) => {
    canvas.backgroundColor = fill;
    return fill;
  };

  let bg = "#ffffff";

  if (fmt.id === "logo") {
    bg = setBg("#ffffff");
    const cx = w / 2;
    const cy = h / 2 - 40;
    addRect({ left: 60, top: 60, width: w - 120, height: h - 120, rx: 32, ry: 32, fill: "#f8fafc", stroke: "#e2e8f0", strokeWidth: 2 });
    addCircle({ left: cx - 150, top: cy - 150, radius: 150, fill: "#0f172a" });
    const hex = new fab.Polygon(createPolygonPoints(102, 6), {
      left: cx,
      top: cy,
      originX: "center",
      originY: "center",
      fill: "transparent",
      stroke: "#38bdf8",
      strokeWidth: 8,
    });
    canvas.add(hex);
    addText("NF", { left: cx - 110, top: cy - 52, width: 220, fontSize: 96, fontWeight: "900", fontFamily: font, fill: "#ffffff", textAlign: "center" });
    addText("NAGAFILE STUDIO", { left: 100, top: cy + 190, width: w - 200, fontSize: 42, fontWeight: "800", fontFamily: font, fill: "#0f172a", textAlign: "center", charSpacing: 140 });
    addText("DESIGN · SYSTEMS · IDENTITY", { left: 120, top: cy + 250, width: w - 240, fontSize: 18, fontWeight: "600", fontFamily: font, fill: "#64748b", textAlign: "center", charSpacing: 180 });
  } else if (fmt.id === "business-card") {
    bg = setBg("#0f172a");
    addRect({ left: 0, top: 0, width: 24, height: h, fill: "#38bdf8" });
    addRect({ left: 24, top: 0, width: w - 24, height: h, fill: "#0f172a", selectable: false, evented: false });
    addCircle({ left: w - 220, top: -90, radius: 190, fill: "rgba(56,189,248,0.12)" });
    addText("YOUR NAME", { left: 86, top: 156, width: 660, fontSize: 64, fontWeight: "800", fontFamily: font, fill: "#ffffff" });
    addText("Founder · Creative Director", { left: 88, top: 244, width: 580, fontSize: 28, fontWeight: "500", fontFamily: font, fill: "#38bdf8" });
    addLine(88, 326, 420, 326, { stroke: "#334155", strokeWidth: 2 });
    addText("+1 (555) 012-3456\nhello@studio-brand.com\nwww.studio-brand.com", { left: 88, top: 360, width: 640, fontSize: 24, fontFamily: font, fill: "#cbd5e1", lineHeight: 1.55 });
  } else if (fmt.id === "id-card") {
    bg = setBg("#ffffff");
    addRect({ left: 0, top: 0, width: w, height: 146, fill: "#0f172a" });
    addText("STAFF IDENTITY CARD", { left: 48, top: 44, width: 700, fontSize: 38, fontWeight: "800", fontFamily: font, fill: "#ffffff", charSpacing: 60 });
    addText("ORGANIZATION · ACCESS PASS", { left: 48, top: 96, width: 600, fontSize: 18, fontFamily: font, fill: "#94a3b8", charSpacing: 120 });
    addRect({ left: 56, top: 196, width: 252, height: 312, rx: 14, ry: 14, fill: "#f1f5f9", stroke: "#cbd5e1", strokeWidth: 2 });
    addText("PHOTO\nPLACEHOLDER", { left: 72, top: 320, width: 220, fontSize: 20, fontWeight: "600", fontFamily: font, fill: "#64748b", textAlign: "center" });
    addText("Full Employee Name", { left: 354, top: 208, width: 600, fontSize: 44, fontWeight: "800", fontFamily: font, fill: "#0f172a" });
    addText("ROLE: SENIOR ENGINEER", { left: 354, top: 278, width: 580, fontSize: 23, fontWeight: "700", fontFamily: font, fill: "#0284c7" });
    addLine(354, 326, 948, 326, { stroke: "#e2e8f0", strokeWidth: 2 });
    addText("ID NO: EMP-2026-042\nDEPT: ENGINEERING & R&D\nVALID THRU: 12 / 2027", { left: 354, top: 354, width: 580, fontSize: 23, fontFamily: font, fill: "#334155", lineHeight: 1.6 });
    addRect({ left: 0, top: h - 56, width: w, height: 56, fill: "#0284c7" });
    addText("AUTHORIZED PERSONNEL ONLY", { left: 48, top: h - 40, width: w - 96, fontSize: 18, fontWeight: "700", fontFamily: font, fill: "#ffffff", textAlign: "center", charSpacing: 120 });
  } else if (fmt.id === "certificate") {
    bg = setBg("#fffdf7");
    addRect({ left: 28, top: 28, width: w - 56, height: h - 56, fill: "transparent", stroke: "#b45309", strokeWidth: 6 });
    addRect({ left: 46, top: 46, width: w - 92, height: h - 92, fill: "transparent", stroke: "#d97706", strokeWidth: 2 });
    addText("CERTIFICATE", { left: 100, top: 108, width: w - 200, fontSize: 66, fontWeight: "700", fontFamily: serif, fill: "#0f172a", textAlign: "center", charSpacing: 120 });
    addText("OF ACHIEVEMENT & EXCELLENCE", { left: 120, top: 186, width: w - 240, fontSize: 24, fontWeight: "600", fontFamily: font, fill: "#b45309", textAlign: "center", charSpacing: 120 });
    addText("This certificate is proudly presented to", { left: 120, top: 280, width: w - 240, fontSize: 22, fontFamily: serif, fontStyle: "italic", fill: "#475569", textAlign: "center" });
    addText("Recipient Full Name", { left: 120, top: 344, width: w - 240, fontSize: 58, fontWeight: "700", fontFamily: serif, fill: "#0f172a", textAlign: "center" });
    addLine(250, 428, w - 250, 428, { stroke: "#b45309", strokeWidth: 2 });
    addText("In recognition of outstanding dedication, completion of curriculum, and exemplary performance.", { left: 160, top: 458, width: w - 320, fontSize: 22, fontFamily: font, fill: "#334155", textAlign: "center" });
    addLine(170, 622, 430, 622, { stroke: "#0f172a", strokeWidth: 2 });
    addText("Director Signature", { left: 170, top: 636, width: 260, fontSize: 18, fontFamily: font, fill: "#475569", textAlign: "center" });
    addLine(w - 430, 622, w - 170, 622, { stroke: "#0f172a", strokeWidth: 2 });
    addText("Date Issued", { left: w - 430, top: 636, width: 260, fontSize: 18, fontFamily: font, fill: "#475569", textAlign: "center" });
  } else if (fmt.id === "banner") {
    bg = setBg("#0f172a");
    addRect({ left: 0, top: 0, width: 18, height: h, fill: "#10b981" });
    addCircle({ left: w - 300, top: -90, radius: 280, fill: "rgba(16,185,129,0.14)" });
    addText("SEASONAL LAUNCH OFFER", { left: 64, top: 76, width: 760, fontSize: 20, fontWeight: "700", fontFamily: font, fill: "#34d399", charSpacing: 160 });
    addText("Build Something Bold Today", { left: 64, top: 118, width: 790, fontSize: 58, fontWeight: "800", fontFamily: font, fill: "#ffffff" });
    addText("Clean typography · Print & web ready · Instant vector export", { left: 64, top: 204, width: 780, fontSize: 22, fontFamily: font, fill: "#cbd5e1" });
    addRect({ left: w - 270, top: 158, width: 210, height: 68, rx: 10, ry: 10, fill: "#10b981" });
    addText("EXPLORE NOW", { left: w - 266, top: 179, width: 202, fontSize: 20, fontWeight: "800", fontFamily: font, fill: "#052e16", textAlign: "center" });
  } else if (fmt.id === "event-poster") {
    bg = setBg("#faf6ef");
    addRect({ left: 0, top: 0, width: w, height: 22, fill: "#0f172a" });
    addRect({ left: 0, top: h - 22, width: w, height: 22, fill: "#dc2626" });
    addText("ANNUAL DESIGN SYMPOSIUM · 2026", { left: 56, top: 68, width: w - 112, fontSize: 20, fontWeight: "700", fontFamily: font, fill: "#dc2626", charSpacing: 100 });
    addLine(56, 112, w - 56, 112, { stroke: "#0f172a", strokeWidth: 3 });
    addText("FUTURE\nOF CRAFT\n& FORM", { left: 56, top: 148, width: w - 112, fontSize: 94, fontWeight: "800", fontFamily: font, fill: "#0f172a", lineHeight: 0.98 });
    addRect({ left: 56, top: 492, width: 220, height: 10, fill: "#dc2626" });
    addText("Keynotes, live design critiques, typography workshops, and studio showcases featuring regional and global leaders.", { left: 56, top: 536, width: w - 112, fontSize: 27, fontFamily: serif, fill: "#334155", lineHeight: 1.38 });
    addRect({ left: 56, top: 750, width: (w - 136) / 2, height: 204, fill: "#0f172a" });
    addText("WHEN", { left: 82, top: 778, width: 260, fontSize: 16, fontWeight: "700", fontFamily: font, fill: "#94a3b8", charSpacing: 120 });
    addText("NOV 14–16\n2026\n09:00 – 18:00", { left: 82, top: 814, width: 270, fontSize: 28, fontWeight: "700", fontFamily: font, fill: "#ffffff", lineHeight: 1.25 });
    addRect({ left: 80 + (w - 136) / 2, top: 750, width: (w - 136) / 2, height: 204, fill: "#ffffff", stroke: "#0f172a", strokeWidth: 2 });
    addText("WHERE", { left: 106 + (w - 136) / 2, top: 778, width: 260, fontSize: 16, fontWeight: "700", fontFamily: font, fill: "#64748b", charSpacing: 120 });
    addText("Central Hall\nDowntown District\nFree Entry RSVP", { left: 106 + (w - 136) / 2, top: 814, width: 270, fontSize: 26, fontWeight: "700", fontFamily: font, fill: "#0f172a", lineHeight: 1.25 });
    addText("RSVP · events.studio-brand.com · Limited Seating", { left: 56, top: 1030, width: w - 112, fontSize: 21, fontWeight: "600", fontFamily: font, fill: "#475569", textAlign: "center" });
  } else if (fmt.id === "resume-a4") {
    bg = setBg("#ffffff");
    addRect({ left: 0, top: 0, width: 244, height: h, fill: "#0f172a" });
    addText("JORDAN\nELLIS", { left: 28, top: 48, width: 188, fontSize: 33, fontWeight: "800", fontFamily: font, fill: "#ffffff", lineHeight: 1.05 });
    addText("PRODUCT DESIGNER", { left: 28, top: 136, width: 188, fontSize: 13, fontWeight: "700", fontFamily: font, fill: "#38bdf8", charSpacing: 80 });
    addLine(28, 174, 212, 174, { stroke: "#334155", strokeWidth: 1.5 });
    addText("CONTACT\nhello@example.com\n+1 555 019 2834\nCity, Country", { left: 28, top: 202, width: 190, fontSize: 14, fontFamily: font, fill: "#cbd5e1", lineHeight: 1.65 });
    addText("CORE SKILLS\n• Visual Systems\n• Typography\n• Prototyping\n• User Research\n• Front-End UI", { left: 28, top: 382, width: 190, fontSize: 14, fontFamily: font, fill: "#cbd5e1", lineHeight: 1.7 });
    addText("SUMMARY", { left: 284, top: 56, width: 460, fontSize: 15, fontWeight: "800", fontFamily: font, fill: "#0284c7", charSpacing: 100 });
    addText("Multidisciplinary designer with 6+ years shipping accessible web tools, clear editorial systems, and measurable product growth.", { left: 284, top: 86, width: 466, fontSize: 16, fontFamily: font, fill: "#334155", lineHeight: 1.48 });
    addLine(284, 190, w - 40, 190, { stroke: "#e2e8f0", strokeWidth: 2 });
    addText("EXPERIENCE", { left: 284, top: 214, width: 460, fontSize: 15, fontWeight: "800", fontFamily: font, fill: "#0284c7", charSpacing: 100 });
    addText("Senior Product Designer · Northstar Labs\n2023 – Present\nLed redesign of core editor suite, reducing task friction by 38% across desktop and mobile teams.", { left: 284, top: 250, width: 466, fontSize: 15, fontFamily: font, fill: "#0f172a", lineHeight: 1.5 });
    addText("UI Designer · Civic Digital\n2020 – 2023\nBuilt print-ready PDF workflows, modular component tokens, and WCAG-compliant layouts.", { left: 284, top: 394, width: 466, fontSize: 15, fontFamily: font, fill: "#0f172a", lineHeight: 1.5 });
    addLine(284, 536, w - 40, 536, { stroke: "#e2e8f0", strokeWidth: 2 });
    addText("EDUCATION", { left: 284, top: 562, width: 460, fontSize: 15, fontWeight: "800", fontFamily: font, fill: "#0284c7", charSpacing: 100 });
    addText("B.A. Visual Communication Design\nState University · 2016 – 2020", { left: 284, top: 596, width: 466, fontSize: 15, fontFamily: font, fill: "#334155", lineHeight: 1.55 });
  } else if (fmt.id === "newsletter") {
    bg = setBg("#ffffff");
    addRect({ left: 0, top: 0, width: w, height: 148, fill: "#0f172a" });
    addText("STUDIO MONTHLY", { left: 48, top: 44, width: w - 96, fontSize: 44, fontWeight: "800", fontFamily: serif, fill: "#ffffff" });
    addText("ISSUE 09 · QUARTERLY HIGHLIGHTS & FIELD NOTES", { left: 48, top: 100, width: w - 96, fontSize: 15, fontWeight: "600", fontFamily: font, fill: "#94a3b8", charSpacing: 120 });
    addText("Feature Story: Designing for Clarity at Any Screen Size", { left: 48, top: 190, width: w - 96, fontSize: 32, fontWeight: "700", fontFamily: serif, fill: "#0f172a", lineHeight: 1.2 });
    addText("A crisp modular grid lets teams publish faster without sacrificing readability, hierarchy, or print polish. Every container snaps to consistent margins so labels never clip or collide.", { left: 48, top: 294, width: w - 96, fontSize: 17, fontFamily: font, fill: "#334155", lineHeight: 1.5 });
    addLine(48, 412, w - 48, 412, { stroke: "#e2e8f0", strokeWidth: 2 });
    const colW = (w - 128) / 2;
    addRect({ left: 48, top: 448, width: colW, height: 286, fill: "#f8fafc", stroke: "#e2e8f0", strokeWidth: 1.5 });
    addText("01 · PRODUCT UPDATE", { left: 70, top: 472, width: colW - 44, fontSize: 14, fontWeight: "800", fontFamily: font, fill: "#0284c7" });
    addText("Deterministic export pipelines now preserve exact typography and spacing across PNG, SVG, JPG, WebP, and PDF.", { left: 70, top: 508, width: colW - 44, fontSize: 16, fontFamily: font, fill: "#334155", lineHeight: 1.5 });
    addRect({ left: 80 + colW, top: 448, width: colW, height: 286, fill: "#f8fafc", stroke: "#e2e8f0", strokeWidth: 1.5 });
    addText("02 · COMMUNITY NOTES", { left: 102 + colW, top: 472, width: colW - 44, fontSize: 14, fontWeight: "800", fontFamily: font, fill: "#0284c7" });
    addText("Submit your templates and workshops for next month’s issue by emailing editors@studio-brand.com.", { left: 102 + colW, top: 508, width: colW - 44, fontSize: 16, fontFamily: font, fill: "#334155", lineHeight: 1.5 });
  } else if (fmt.id === "pitch-slide") {
    bg = setBg("#0f172a");
    addRect({ left: 0, top: 0, width: w, height: 8, fill: "#38bdf8" });
    addText("STRATEGIC OVERVIEW · 01", { left: 72, top: 64, width: 600, fontSize: 17, fontWeight: "700", fontFamily: font, fill: "#38bdf8", charSpacing: 140 });
    addText("Scaling Faster With Structured Execution", { left: 72, top: 108, width: w - 144, fontSize: 54, fontWeight: "800", fontFamily: font, fill: "#ffffff", lineHeight: 1.12 });
    const cardW = (w - 192) / 3;
    const pillars = [
      { n: "01", title: "Standardize", desc: "Deterministic templates cut rework and align brand quality." },
      { n: "02", title: "Accelerate", desc: "Browser-native workflows eliminate wait queues and friction." },
      { n: "03", title: "Measure", desc: "Track completion, export quality, and team velocity cleanly." },
    ];
    pillars.forEach((p, idx) => {
      const x = 72 + idx * (cardW + 24);
      addRect({ left: x, top: 320, width: cardW, height: 270, rx: 12, ry: 12, fill: "#1e293b", stroke: "#334155", strokeWidth: 1.5 });
      addText(p.n, { left: x + 28, top: 350, width: 80, fontSize: 30, fontWeight: "800", fontFamily: font, fill: "#38bdf8" });
      addText(p.title, { left: x + 28, top: 406, width: cardW - 56, fontSize: 28, fontWeight: "700", fontFamily: font, fill: "#ffffff" });
      addText(p.desc, { left: x + 28, top: 462, width: cardW - 56, fontSize: 20, fontFamily: font, fill: "#cbd5e1", lineHeight: 1.4 });
    });
    addText("Confidential · Internal Review Deck", { left: 72, top: h - 56, width: 520, fontSize: 16, fontFamily: font, fill: "#64748b" });
  } else if (fmt.id === "collage") {
    bg = setBg("#f8fafc");
    const pad = 44;
    const gap = 24;
    const slotW = (w - pad * 2 - gap) / 2;
    const slotH = (h - pad * 2 - gap - 96) / 2;
    addText("PHOTO COLLAGE", { left: pad, top: 28, width: w - pad * 2, fontSize: 34, fontWeight: "800", fontFamily: font, fill: "#0f172a", textAlign: "center" });
    [
      { c: 0, r: 0, label: "Slot 1" },
      { c: 1, r: 0, label: "Slot 2" },
      { c: 0, r: 1, label: "Slot 3" },
      { c: 1, r: 1, label: "Slot 4" },
    ].forEach((s) => {
      const x = pad + s.c * (slotW + gap);
      const y = 98 + s.r * (slotH + gap);
      addRect({ left: x, top: y, width: slotW, height: slotH, rx: 14, ry: 14, fill: "#e2e8f0", stroke: "#cbd5e1", strokeWidth: 2 });
      addText(s.label, { left: x, top: y + slotH / 2 - 14, width: slotW, fontSize: 24, fontWeight: "600", fontFamily: font, fill: "#64748b", textAlign: "center" });
    });
  } else if (fmt.id === "meme") {
    bg = setBg("#0f172a");
    addRect({ left: 48, top: 150, width: w - 96, height: h - 300, rx: 16, ry: 16, fill: "#1e293b", stroke: "#334155", strokeWidth: 2 });
    addText("UPLOAD PHOTO HERE", { left: 100, top: h / 2 - 20, width: w - 200, fontSize: 32, fontWeight: "700", fontFamily: font, fill: "#64748b", textAlign: "center" });
    addText("TOP CAPTION", { left: 48, top: 44, width: w - 96, fontSize: 64, fontWeight: "900", fontFamily: "Impact, 'Arial Black', sans-serif", fill: "#ffffff", stroke: "#000000", strokeWidth: 2, textAlign: "center" });
    addText("BOTTOM CAPTION", { left: 48, top: h - 116, width: w - 96, fontSize: 64, fontWeight: "900", fontFamily: "Impact, 'Arial Black', sans-serif", fill: "#ffffff", stroke: "#000000", strokeWidth: 2, textAlign: "center" });
  } else if (fmt.id === "youtube-thumb") {
    bg = setBg("#0f172a");
    addRect({ left: 0, top: 0, width: w, height: h, fill: "#0f172a" });
    addCircle({ left: w - 340, top: -80, radius: 340, fill: "rgba(239,68,68,0.18)" });
    addRect({ left: 68, top: 96, width: 230, height: 50, rx: 6, ry: 6, fill: "#ef4444" });
    addText("NEW GUIDE", { left: 68, top: 107, width: 230, fontSize: 22, fontWeight: "800", fontFamily: font, fill: "#ffffff", textAlign: "center", charSpacing: 100 });
    addText("MASTER\nMODERN\nDESIGN", { left: 68, top: 184, width: 760, fontSize: 106, fontWeight: "900", fontFamily: "Impact, 'Arial Black', sans-serif", fill: "#ffffff", lineHeight: 0.96 });
    addRect({ left: 68, top: h - 112, width: 520, height: 48, rx: 6, ry: 6, fill: "rgba(255,255,255,0.1)" });
    addText("Step-by-step vector workflow in 10 minutes", { left: 86, top: h - 98, width: 490, fontSize: 21, fontWeight: "600", fontFamily: font, fill: "#e2e8f0" });
  } else if (fmt.id === "invitation") {
    bg = setBg("#faf6ef");
    addRect({ left: 40, top: 40, width: w - 80, height: h - 80, fill: "transparent", stroke: "#b45309", strokeWidth: 3 });
    addRect({ left: 56, top: 56, width: w - 112, height: h - 112, fill: "transparent", stroke: "#d97706", strokeWidth: 1.5 });
    addText("YOU ARE CORDIALLY INVITED", { left: 96, top: 156, width: w - 192, fontSize: 20, fontWeight: "600", fontFamily: font, fill: "#b45309", textAlign: "center", charSpacing: 160 });
    addText("Autumn\nGala Evening", { left: 96, top: 248, width: w - 192, fontSize: 78, fontWeight: "700", fontFamily: serif, fill: "#0f172a", textAlign: "center", lineHeight: 1.1 });
    addLine(w / 2 - 120, 480, w / 2 + 120, 480, { stroke: "#b45309", strokeWidth: 2 });
    addText("SATURDAY · NOVEMBER 28, 2026\nAT 6:30 PM", { left: 96, top: 530, width: w - 192, fontSize: 26, fontWeight: "600", fontFamily: font, fill: "#334155", textAlign: "center", lineHeight: 1.45 });
    addText("Grand Pavilion Terrace\n145 Harbor Avenue", { left: 96, top: 690, width: w - 192, fontSize: 24, fontFamily: serif, fontStyle: "italic", fill: "#475569", textAlign: "center", lineHeight: 1.5 });
    addText("RSVP BY NOV 15 · rsvp@studio-brand.com", { left: 96, top: h - 180, width: w - 192, fontSize: 19, fontWeight: "700", fontFamily: font, fill: "#0f172a", textAlign: "center", charSpacing: 80 });
  } else {
    // Clean Swiss grid default for Poster, Flyer, Instagram, WhatsApp, TikTok
    bg = setBg("#faf6ef");
    const pad = Math.round(w * 0.08);
    const titleSize = Math.round(Math.min(w * 0.11, h * 0.082));
    addRect({ left: 0, top: 0, width: w, height: Math.max(14, Math.round(h * 0.015)), fill: "#0f172a" });
    addRect({ left: pad, top: Math.round(h * 0.075), width: 64, height: 6, fill: "#0284c7" });
    addText(fmt.label.toUpperCase(), { left: pad, top: Math.round(h * 0.105), width: w - pad * 2, fontSize: Math.max(18, Math.round(w * 0.025)), fontWeight: "700", fontFamily: font, fill: "#0284c7", charSpacing: 160 });
    addText("Bold Design.\nBuilt to Stand Out.", { left: pad, top: Math.round(h * 0.165), width: w - pad * 2, fontSize: titleSize, fontWeight: "800", fontFamily: font, fill: "#0f172a", lineHeight: 1.06 });
    const ruleY = Math.round(h * 0.165 + titleSize * 2.55);
    addLine(pad, ruleY, w - pad, ruleY, { stroke: "#cbd5e1", strokeWidth: 2 });
    addText("Double-click any text to edit live. Add shapes, curved text, freehand paths, or images — then export cleanly in PNG, SVG, JPG, WebP, or PDF.", { left: pad, top: ruleY + 28, width: w - pad * 2, fontSize: Math.max(20, Math.round(w * 0.032)), fontFamily: font, fill: "#334155", lineHeight: 1.45 });
    const footerH = Math.max(76, Math.round(h * 0.088));
    addRect({ left: 0, top: h - footerH, width: w, height: footerH, fill: "#0f172a" });
    addText("DATE · LOCATION · WWW.BRAND.COM", { left: pad, top: h - Math.round(footerH * 0.64), width: w - pad * 2, fontSize: Math.max(16, Math.round(w * 0.024)), fontWeight: "700", fontFamily: font, fill: "#ffffff", textAlign: "center", charSpacing: 120 });
  }

  // Normalize coordinates & bounding boxes across every added object
  for (const obj of canvas.getObjects()) {
    obj.setCoords();
  }
  canvas.renderAll();
  return bg;
}
