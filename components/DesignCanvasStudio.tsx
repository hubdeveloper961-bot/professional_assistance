"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Circle as CircleIcon,
  Copy,
  Download,
  ImagePlus,
  Italic,
  Lock,
  Minus,
  Printer,
  Redo2,
  Square,
  Star,
  Trash2,
  Triangle as TriangleIcon,
  Type,
  Undo2,
  Unlock,
  LayoutTemplate,
} from "lucide-react";
import type { Canvas as FabricCanvas, FabricObject } from "fabric";

type DesignCategoryId =
  | "banner"
  | "flyer"
  | "poster"
  | "event-poster"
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

interface FormatPreset {
  id: DesignCategoryId;
  label: string;
  width: number;
  height: number;
  note: string;
  printSheetCols?: number;
  printSheetRows?: number;
}

interface BgPreset {
  id: string;
  label: string;
  mode: "solid" | "gradient";
  c1: string;
  c2: string;
}

interface LayerInfo {
  index: number;
  name: string;
  type: string;
  locked: boolean;
}

const FORMAT_PRESETS: FormatPreset[] = [
  { id: "banner", label: "Banner", width: 1200, height: 400, note: "Web & shop header · 1200×400" },
  { id: "flyer", label: "Flyer", width: 800, height: 1131, note: "A4 print flyer · 800×1131" },
  { id: "poster", label: "Poster", width: 800, height: 1200, note: "Event poster · 800×1200" },
  { id: "event-poster", label: "Event Poster", width: 800, height: 1200, note: "Editorial Swiss grid · 800×1200" },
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

const BG_PRESETS: BgPreset[] = [
  { id: "clean-white", label: "Clean White", mode: "solid", c1: "#ffffff", c2: "#ffffff" },
  { id: "slate-ink", label: "Deep Slate", mode: "solid", c1: "#0f172a", c2: "#0f172a" },
  { id: "warm-paper", label: "Warm Paper", mode: "solid", c1: "#faf6ef", c2: "#faf6ef" },
  { id: "ocean", label: "Ocean Dusk", mode: "gradient", c1: "#0f172a", c2: "#0284c7" },
  { id: "emerald", label: "Emerald Ink", mode: "gradient", c1: "#064e3b", c2: "#10b981" },
  { id: "sunset", label: "Sunset Amber", mode: "gradient", c1: "#7c2d12", c2: "#f59e0b" },
  { id: "royal", label: "Royal Indigo", mode: "gradient", c1: "#1e1b4b", c2: "#4f46e5" },
];

const FONT_OPTIONS = [
  "'Plus Jakarta Sans', 'DM Sans', system-ui, sans-serif",
  "Georgia, serif",
  "'Times New Roman', serif",
  "Impact, 'Arial Black', sans-serif",
  "'Courier New', monospace",
];

function createStarPoints(outerR: number, innerR: number, points = 5) {
  const arr: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / points) * i - Math.PI / 2;
    arr.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
  }
  return arr;
}

export function DesignCanvasStudio({
  onNotify = () => {},
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
}) {
  const canvasHostRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<FabricCanvas | null>(null);
  const fabricModRef = useRef<typeof import("fabric") | null>(null);
  const historyRef = useRef<string[]>([]);
  const redoRef = useRef<string[]>([]);
  const restoringRef = useRef(false);

  const [formatId, setFormatId] = useState<DesignCategoryId>("poster");
  const [ready, setReady] = useState(false);
  const [showBorder, setShowBorder] = useState(false);
  const [bgColor, setBgColor] = useState("#ffffff");
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [layers, setLayers] = useState<LayerInfo[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");
  const [snapGuideX, setSnapGuideX] = useState<number | null>(null);
  const [snapGuideY, setSnapGuideY] = useState<number | null>(null);

  // Selected object properties
  const [selIsText, setSelIsText] = useState(false);
  const [selFill, setSelFill] = useState("#0f172a");
  const [selStroke, setSelStroke] = useState("#0f172a");
  const [selFontSize, setSelFontSize] = useState(44);
  const [selFontFamily, setSelFontFamily] = useState(FONT_OPTIONS[0]);
  const [selOpacity, setSelOpacity] = useState(1);
  const [selBold, setSelBold] = useState(false);
  const [selItalic, setSelItalic] = useState(false);
  const [selLocked, setSelLocked] = useState(false);

  const viewportHostRef = useRef<HTMLDivElement>(null);
  const [stageW, setStageW] = useState(720);

  useEffect(() => {
    const el = viewportHostRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width;
      if (width && width > 80) setStageW(Math.max(240, width - 32));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const activeFormat = FORMAT_PRESETS.find((f) => f.id === formatId) ?? FORMAT_PRESETS[0];

  // Display scale adapts smoothly across desktop & mobile containers
  const maxDisplayW = Math.min(720, stageW);
  const maxDisplayH = 540;
  const viewScale = Math.min(maxDisplayW / activeFormat.width, maxDisplayH / activeFormat.height, 1);

  const refreshLayersAndSelection = useCallback(() => {
    const c = fabricRef.current;
    if (!c) return;
    const objs = c.getObjects();
    setLayers(
      objs.map((obj, idx) => ({
        index: idx,
        name:
          (obj as FabricObject & { customLabel?: string }).customLabel ||
          (obj.type === "textbox" || obj.type === "i-text" || obj.type === "text"
            ? `Text: ${String((obj as unknown as { text?: string }).text ?? "").slice(0, 18) || "Text"}`
            : obj.type === "image"
            ? "Image Layer"
            : obj.type.charAt(0).toUpperCase() + obj.type.slice(1)),
        type: obj.type,
        locked: Boolean(obj.lockMovementX && obj.lockMovementY),
      }))
    );

    const active = c.getActiveObject();
    if (!active) {
      setSelectedIndex(null);
      setSelIsText(false);
      return;
    }
    const idx = objs.indexOf(active);
    setSelectedIndex(idx >= 0 ? idx : null);
    const isText = active.type === "textbox" || active.type === "i-text" || active.type === "text";
    setSelIsText(isText);
    if (typeof active.fill === "string") setSelFill(active.fill);
    if (typeof active.stroke === "string") setSelStroke(active.stroke);
    setSelOpacity(typeof active.opacity === "number" ? active.opacity : 1);
    setSelLocked(Boolean(active.lockMovementX && active.lockMovementY));
    if (isText) {
      const t = active as unknown as { fontSize?: number; fontFamily?: string; fontWeight?: string; fontStyle?: string };
      setSelFontSize(t.fontSize ?? 44);
      setSelFontFamily(t.fontFamily ?? FONT_OPTIONS[0]);
      setSelBold(t.fontWeight === "bold" || t.fontWeight === "700" || t.fontWeight === "800");
      setSelItalic(t.fontStyle === "italic");
    }
  }, []);

  const pushHistory = useCallback(() => {
    const c = fabricRef.current;
    if (!c || restoringRef.current) return;
    const snap = JSON.stringify(c.toJSON());
    const last = historyRef.current[historyRef.current.length - 1];
    if (snap === last) return;
    historyRef.current = [...historyRef.current.slice(-24), snap];
    redoRef.current = [];
    setCanUndo(historyRef.current.length > 1);
    setCanRedo(false);
  }, []);

  const applyTemplate = useCallback(
    (preset: FormatPreset, blank = false) => {
      const c = fabricRef.current;
      const fab = fabricModRef.current;
      if (!c || !fab) return;

      restoringRef.current = true;
      c.clear();
      c.setDimensions({ width: preset.width, height: preset.height });
      c.backgroundColor = "#ffffff";
      setBgColor("#ffffff");
      setShowBorder(false);

      if (!blank) {
        const w = preset.width;
        const h = preset.height;

        if (preset.id === "business-card") {
          c.backgroundColor = "#0f172a";
          setBgColor("#0f172a");
          c.add(new fab.Rect({ left: 0, top: 0, width: 22, height: h, fill: "#10b981", selectable: true }));
          c.add(new fab.Textbox("YOUR NAME", { left: 76, top: 150, width: w - 160, fontSize: 64, fontWeight: "bold", fill: "#f8fafc", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("Job Title / Founder", { left: 76, top: 235, width: w - 160, fontSize: 30, fill: "#94a3b8", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Line([76, 310, 420, 310], { stroke: "#10b981", strokeWidth: 4 }));
          c.add(new fab.Textbox("hello@example.com  ·  +255 000 000 000\nYour City, Country  ·  yourwebsite.com", { left: 76, top: 350, width: w - 160, fontSize: 26, fill: "#e2e8f0", lineHeight: 1.5, fontFamily: FONT_OPTIONS[0] }));
        } else if (preset.id === "id-card") {
          c.backgroundColor = "#ffffff";
          c.add(new fab.Rect({ left: 0, top: 0, width: w, height: 140, fill: "#0f766e" }));
          c.add(new fab.Textbox("ORGANIZATION ID CARD", { left: 50, top: 44, width: w - 100, fontSize: 42, fontWeight: "bold", fill: "#ffffff", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Rect({ left: 60, top: 190, width: 260, height: 320, fill: "#e2e8f0", stroke: "#0f766e", strokeWidth: 4, rx: 12, ry: 12 }));
          c.add(new fab.Textbox("PHOTO", { left: 60, top: 332, width: 260, fontSize: 28, fill: "#64748b", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("FULL NAME", { left: 365, top: 205, width: 580, fontSize: 48, fontWeight: "bold", fill: "#0f172a", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("Role: Member / Student / Staff\nID No: NF-2026-001\nIssued: Jan 2026  ·  Valid: Dec 2027", { left: 365, top: 285, width: 580, fontSize: 28, fill: "#334155", lineHeight: 1.55, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Rect({ left: 0, top: h - 42, width: w, height: 42, fill: "#0f172a" }));
        } else if (preset.id === "certificate") {
          c.backgroundColor = "#faf6ef";
          setBgColor("#faf6ef");
          c.add(new fab.Rect({ left: 34, top: 34, width: w - 68, height: h - 68, fill: "transparent", stroke: "#0f172a", strokeWidth: 6 }));
          c.add(new fab.Rect({ left: 50, top: 50, width: w - 100, height: h - 100, fill: "transparent", stroke: "#b45309", strokeWidth: 2 }));
          c.add(new fab.Textbox("CERTIFICATE OF ACHIEVEMENT", { left: 100, top: 120, width: w - 200, fontSize: 48, fontWeight: "bold", fill: "#0f172a", textAlign: "center", fontFamily: FONT_OPTIONS[1] }));
          c.add(new fab.Textbox("This certificate is proudly presented to", { left: 100, top: 235, width: w - 200, fontSize: 26, fill: "#475569", textAlign: "center", fontFamily: FONT_OPTIONS[1] }));
          c.add(new fab.Textbox("Recipient Full Name", { left: 100, top: 310, width: w - 200, fontSize: 68, fontWeight: "bold", fill: "#b45309", textAlign: "center", fontFamily: FONT_OPTIONS[1] }));
          c.add(new fab.Line([280, 412, w - 280, 412], { stroke: "#0f172a", strokeWidth: 2 }));
          c.add(new fab.Textbox("For outstanding dedication and completion of the program.", { left: 150, top: 448, width: w - 300, fontSize: 26, fill: "#334155", textAlign: "center", fontFamily: FONT_OPTIONS[1] }));
          c.add(new fab.Textbox("Authorized Signature", { left: 160, top: 615, width: 320, fontSize: 22, fill: "#475569", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("Date Issued", { left: w - 480, top: 615, width: 320, fontSize: 22, fill: "#475569", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
        } else if (preset.id === "banner") {
          const grad = new fab.Gradient({
            type: "linear",
            coords: { x1: 0, y1: 0, x2: w, y2: h },
            colorStops: [
              { offset: 0, color: "#0f172a" },
              { offset: 1, color: "#0284c7" },
            ],
          });
          c.backgroundColor = grad;
          c.add(new fab.Circle({ left: w - 260, top: -60, radius: 180, fill: "rgba(255,255,255,0.08)" }));
          c.add(new fab.Textbox("YOUR HEADLINE BANNER", { left: 72, top: 105, width: 820, fontSize: 64, fontWeight: "bold", fill: "#ffffff", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("Short supporting message · Call to action · 100% Free", { left: 72, top: 205, width: 820, fontSize: 30, fill: "#e0f2fe", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Rect({ left: 72, top: 276, width: 250, height: 64, fill: "#facc15", rx: 10, ry: 10 }));
          c.add(new fab.Textbox("LEARN MORE", { left: 72, top: 292, width: 250, fontSize: 26, fontWeight: "bold", fill: "#0f172a", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
        } else if (preset.id === "meme") {
          c.backgroundColor = "#18181b";
          setBgColor("#18181b");
          c.add(new fab.Rect({ left: 60, top: 180, width: w - 120, height: h - 360, fill: "#27272a", rx: 16, ry: 16 }));
          c.add(new fab.Textbox("Upload your image here", { left: 60, top: h / 2 - 20, width: w - 120, fontSize: 34, fill: "#a1a1aa", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("TOP MEME TEXT", { left: 48, top: 52, width: w - 96, fontSize: 78, fontWeight: "bold", fill: "#ffffff", stroke: "#000000", strokeWidth: 4, textAlign: "center", fontFamily: FONT_OPTIONS[3] }));
          c.add(new fab.Textbox("BOTTOM MEME TEXT", { left: 48, top: h - 140, width: w - 96, fontSize: 78, fontWeight: "bold", fill: "#ffffff", stroke: "#000000", strokeWidth: 4, textAlign: "center", fontFamily: FONT_OPTIONS[3] }));
        } else if (preset.id === "collage") {
          c.backgroundColor = "#f4f4f5";
          setBgColor("#f4f4f5");
          const gap = 28;
          const cw = (w - gap * 3) / 2;
          const ch = (h - gap * 3 - 90) / 2;
          c.add(new fab.Textbox("PHOTO COLLAGE", { left: 40, top: 32, width: w - 80, fontSize: 46, fontWeight: "bold", fill: "#09090b", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
          const slots = [
            { left: gap, top: 100 + gap / 2 },
            { left: gap * 2 + cw, top: 100 + gap / 2 },
            { left: gap, top: 100 + ch + gap * 1.5 },
            { left: gap * 2 + cw, top: 100 + ch + gap * 1.5 },
          ];
          slots.forEach((s, i) => {
            c.add(new fab.Rect({ left: s.left, top: s.top, width: cw, height: ch, fill: "#e4e4e7", rx: 14, ry: 14, stroke: "#d4d4d8", strokeWidth: 2 }));
            c.add(new fab.Textbox(`Photo ${i + 1}`, { left: s.left, top: s.top + ch / 2 - 18, width: cw, fontSize: 30, fill: "#71717a", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
          });
        } else if (preset.id === "youtube-thumb") {
          c.backgroundColor = "#111827";
          setBgColor("#111827");
          c.add(new fab.Rect({ left: 0, top: 0, width: w * 0.62, height: h, fill: "#0f172a" }));
          c.add(new fab.Rect({ left: 60, top: 120, width: 220, height: 52, fill: "#dc2626", rx: 8, ry: 8 }));
          c.add(new fab.Textbox("NEW GUIDE", { left: 60, top: 132, width: 220, fontSize: 28, fontWeight: "bold", fill: "#ffffff", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("BIG BOLD\nTHUMBNAIL\nTITLE", { left: 60, top: 210, width: 700, fontSize: 88, fontWeight: "bold", fill: "#facc15", lineHeight: 1.08, fontFamily: FONT_OPTIONS[3] }));
          c.add(new fab.Rect({ left: 810, top: 90, width: 410, height: 540, fill: "#1f2937", rx: 22, ry: 22, stroke: "#374151", strokeWidth: 3 }));
          c.add(new fab.Textbox("Drop Photo\nHere", { left: 810, top: 320, width: 410, fontSize: 38, fill: "#9ca3af", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
        } else if (preset.id === "invitation") {
          c.backgroundColor = "#fdf8f3";
          setBgColor("#fdf8f3");
          c.add(new fab.Rect({ left: 48, top: 48, width: w - 96, height: h - 96, fill: "transparent", stroke: "#9f1239", strokeWidth: 4 }));
          c.add(new fab.Textbox("YOU ARE INVITED", { left: 80, top: 170, width: w - 160, fontSize: 34, fill: "#9f1239", textAlign: "center", fontFamily: FONT_OPTIONS[1] }));
          c.add(new fab.Textbox("Special\nCelebration", { left: 80, top: 280, width: w - 160, fontSize: 84, fontWeight: "bold", fill: "#1c1917", textAlign: "center", lineHeight: 1.12, fontFamily: FONT_OPTIONS[1] }));
          c.add(new fab.Line([240, 560, w - 240, 560], { stroke: "#9f1239", strokeWidth: 2 }));
          c.add(new fab.Textbox("Saturday, 24 October 2026\n6:00 PM · Grand Hall, City Center\nRSVP: +255 000 000 000", { left: 80, top: 630, width: w - 160, fontSize: 32, fill: "#44403c", textAlign: "center", lineHeight: 1.65, fontFamily: FONT_OPTIONS[1] }));
        } else if (preset.id === "event-poster") {
          c.backgroundColor = "#f8f8fa";
          setBgColor("#f8f8fa");
          c.add(new fab.Rect({ left: 0, top: 0, width: w, height: 16, fill: "#09090b" }));
          c.add(new fab.Textbox("ANNUAL SYMPOSIUM · DAR ES SALAAM", { left: 56, top: 64, width: w - 112, fontSize: 18, fontWeight: "bold", fill: "#52525b", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("Design &\nDigital\nSystems 2026", { left: 56, top: 118, width: w - 112, fontSize: 78, fontWeight: "bold", fill: "#09090b", lineHeight: 1.05, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Line([56, 398, w - 56, 398], { stroke: "#09090b", strokeWidth: 3 }));
          c.add(new fab.Textbox("DATE\n14–15 Oct 2026", { left: 56, top: 430, width: 215, fontSize: 22, fontWeight: "bold", fill: "#09090b", lineHeight: 1.4, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("VENUE\nCivic Hall, Center", { left: 292, top: 430, width: 220, fontSize: 22, fontWeight: "bold", fill: "#09090b", lineHeight: 1.4, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("DOORS\n09:00 EAT", { left: 532, top: 430, width: 212, fontSize: 22, fontWeight: "bold", fill: "#09090b", lineHeight: 1.4, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Rect({ left: 56, top: 560, width: w - 112, height: 360, fill: "#09090b", rx: 18, ry: 18 }));
          c.add(new fab.Textbox("PROGRAM HIGHLIGHTS\n\n01. Keynotes on print & web craft\n02. Hands-on grid workshops\n03. Portfolio reviews & networking", { left: 96, top: 610, width: w - 192, fontSize: 27, fontWeight: "bold", fill: "#f8fafc", lineHeight: 1.5, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Line([56, 982, w - 56, 982], { stroke: "#d4d4d8", strokeWidth: 2 }));
          c.add(new fab.Textbox("Register: example.org/symposium\nevents@example.org", { left: 56, top: 1018, width: 450, fontSize: 22, fill: "#3f3f46", lineHeight: 1.45, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Rect({ left: w - 260, top: 1018, width: 204, height: 64, fill: "#0f766e", rx: 12, ry: 12 }));
          c.add(new fab.Textbox("RSVP NOW", { left: w - 260, top: 1038, width: 204, fontSize: 20, fontWeight: "bold", fill: "#ffffff", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
        } else if (preset.id === "resume-a4") {
          c.backgroundColor = "#ffffff";
          setBgColor("#ffffff");
          c.add(new fab.Rect({ left: 0, top: 0, width: 248, height: h, fill: "#0f172a" }));
          c.add(new fab.Textbox("CONTACT\n\nyou@example.com\n+255 700 000 000\nDar es Salaam, TZ\nlinkedin.com/in/you", { left: 32, top: 72, width: 184, fontSize: 15, fill: "#e2e8f0", lineHeight: 1.65, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("CORE SKILLS\n\nDesign Systems\nPrint Typography\nTypeScript & React\nAccessibility (WCAG)\nPDF Workflows", { left: 32, top: 320, width: 184, fontSize: 15, fill: "#e2e8f0", lineHeight: 1.7, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("LANGUAGES\n\nEnglish — Fluent\nSwahili — Native", { left: 32, top: 620, width: 184, fontSize: 15, fill: "#e2e8f0", lineHeight: 1.7, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("FULL NAME HERE", { left: 288, top: 56, width: w - 332, fontSize: 40, fontWeight: "bold", fill: "#09090b", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("Senior Product Designer & Front-End Lead", { left: 288, top: 114, width: w - 332, fontSize: 18, fontWeight: "bold", fill: "#0f766e", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Line([288, 162, w - 44, 162], { stroke: "#e4e4e7", strokeWidth: 2 }));
          c.add(new fab.Textbox("PROFILE SUMMARY\nDetail-oriented designer and engineer focused on accessible interfaces, crisp print deliverables, and reliable web applications.", { left: 288, top: 196, width: w - 332, fontSize: 15, fill: "#27272a", lineHeight: 1.6, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("EXPERIENCE\n\nLead Product Designer · Studio North (2023–Present)\n• Delivered unified component library across 4 tools.\n• Reduced print-layout QA issues using strict grids.\n\nWeb Designer · Coastal Media Lab (2020–2023)\n• Standardized PDF export templates for handoff.", { left: 288, top: 360, width: w - 332, fontSize: 15, fill: "#27272a", lineHeight: 1.6, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("EDUCATION\n\nB.Sc. Computer Science & Design\nUniversity Name · 2016–2020 · First Class Honours", { left: 288, top: 820, width: w - 332, fontSize: 15, fill: "#18181b", lineHeight: 1.6, fontFamily: FONT_OPTIONS[0] }));
        } else if (preset.id === "newsletter") {
          c.backgroundColor = "#fafaf9";
          setBgColor("#fafaf9");
          c.add(new fab.Rect({ left: 44, top: 40, width: w - 88, height: 120, fill: "#09090b", rx: 12, ry: 12 }));
          c.add(new fab.Textbox("ISSUE 12 · OCTOBER 2026 · MONTHLY BRIEF", { left: 72, top: 60, width: w - 144, fontSize: 13, fontWeight: "bold", fill: "#a1a1aa", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("The Studio Digest", { left: 72, top: 88, width: w - 144, fontSize: 42, fontWeight: "bold", fill: "#ffffff", fontFamily: FONT_OPTIONS[1] }));
          c.add(new fab.Rect({ left: 44, top: 188, width: w - 88, height: 268, fill: "#ffffff", stroke: "#d4d4d8", strokeWidth: 2, rx: 12, ry: 12 }));
          c.add(new fab.Textbox("FEATURE STORY\nBuilding Reliable Local-First Document Workflows\n\nStandardized reusable PDF templates, clear grid margins, and offline export tools so every team ships crisp documents without formatting surprises.", { left: 72, top: 218, width: w - 144, fontSize: 17, fill: "#18181b", lineHeight: 1.5, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Rect({ left: 44, top: 484, width: 341, height: 320, fill: "#ffffff", stroke: "#d4d4d8", strokeWidth: 2, rx: 12, ry: 12 }));
          c.add(new fab.Textbox("Upcoming Dates\n\nOct 18 — Typography\nOct 25 — Exam Design\nNov 02 — PDF Prep", { left: 68, top: 516, width: 293, fontSize: 17, fill: "#27272a", lineHeight: 1.65, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Rect({ left: 409, top: 484, width: 341, height: 320, fill: "#ffffff", stroke: "#d4d4d8", strokeWidth: 2, rx: 12, ry: 12 }));
          c.add(new fab.Textbox("Quick Updates\n\n• A4 print-ready margins\n• Global GPA calculator\n• Clean cover grids", { left: 433, top: 516, width: 293, fontSize: 17, fill: "#27272a", lineHeight: 1.65, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Rect({ left: 44, top: 836, width: w - 88, height: 164, fill: "#f4f4f5", rx: 12, ry: 12 }));
          c.add(new fab.Textbox("“Clarity in structure creates space for better thinking and faster collaboration.”", { left: 84, top: 882, width: w - 168, fontSize: 23, fill: "#18181b", textAlign: "center", lineHeight: 1.4, fontFamily: FONT_OPTIONS[1] }));
          c.add(new fab.Textbox("Studio Digest · example.org · Published Monthly", { left: 44, top: 1052, width: w - 88, fontSize: 13, fill: "#71717a", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
        } else if (preset.id === "pitch-slide") {
          c.backgroundColor = "#ffffff";
          setBgColor("#ffffff");
          c.add(new fab.Textbox("02 · SOLUTION OVERVIEW", { left: 64, top: 56, width: 600, fontSize: 16, fontWeight: "bold", fill: "#0f766e", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("Three pillars behind a faster workflow", { left: 64, top: 96, width: w - 128, fontSize: 50, fontWeight: "bold", fill: "#09090b", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("Reliable print, document, and study tools without cloud lock-in.", { left: 64, top: 176, width: 920, fontSize: 22, fill: "#52525b", fontFamily: FONT_OPTIONS[0] }));
          const cards = [
            { x: 64, bg: "#f4f4f5", numFill: "#0f766e", titleFill: "#09090b", bodyFill: "#3f3f46", num: "01", title: "Strict Grid Discipline", body: "Aligned to safe margins with automatic wrapping so zero labels clip." },
            { x: 460, bg: "#f4f4f5", numFill: "#0f766e", titleFill: "#09090b", bodyFill: "#3f3f46", num: "02", title: "100% Local Privacy", body: "Runs directly in the browser with offline export to PDF, PNG, and SVG." },
            { x: 856, bg: "#09090b", numFill: "#5eead4", titleFill: "#ffffff", bodyFill: "#e4e4e7", num: "03", title: "Print-Ready Output", body: "Matched typography and clean margins across handouts, resumes, and slides." },
          ];
          cards.forEach((cd) => {
            c.add(new fab.Rect({ left: cd.x, top: 268, width: 360, height: 320, fill: cd.bg, rx: 18, ry: 18 }));
            c.add(new fab.Textbox(cd.num, { left: cd.x + 32, top: 304, width: 296, fontSize: 34, fontWeight: "bold", fill: cd.numFill, fontFamily: FONT_OPTIONS[0] }));
            c.add(new fab.Textbox(cd.title, { left: cd.x + 32, top: 366, width: 296, fontSize: 26, fontWeight: "bold", fill: cd.titleFill, fontFamily: FONT_OPTIONS[0] }));
            c.add(new fab.Textbox(cd.body, { left: cd.x + 32, top: 424, width: 296, fontSize: 19, fill: cd.bodyFill, lineHeight: 1.5, fontFamily: FONT_OPTIONS[0] }));
          });
          c.add(new fab.Line([64, 636, w - 64, 636], { stroke: "#e4e4e7", strokeWidth: 2 }));
          c.add(new fab.Textbox("Organization Name · Presentation Deck", { left: 64, top: 656, width: 500, fontSize: 15, fill: "#71717a", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("2 / 10", { left: 960, top: 656, width: 256, fontSize: 15, fontWeight: "bold", fill: "#52525b", textAlign: "right", fontFamily: FONT_OPTIONS[0] }));
        } else {
          // Flyer, Poster, WhatsApp Status, Instagram Post, TikTok Post
          const grad = new fab.Gradient({
            type: "linear",
            coords: { x1: 0, y1: 0, x2: w, y2: h },
            colorStops: [
              { offset: 0, color: "#0f172a" },
              { offset: 1, color: "#1d4ed8" },
            ],
          });
          c.backgroundColor = grad;
          c.add(new fab.Circle({ left: w * 0.62, top: -w * 0.14, radius: w * 0.34, fill: "rgba(255,255,255,0.08)" }));
          c.add(new fab.Textbox("ANNOUNCEMENT", { left: w * 0.08, top: h * 0.14, width: w * 0.84, fontSize: Math.round(w * 0.036), fill: "#93c5fd", fontWeight: "bold", fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("Create Something\nWorth Sharing", { left: w * 0.08, top: h * 0.24, width: w * 0.84, fontSize: Math.round(w * 0.092), fontWeight: "bold", fill: "#ffffff", lineHeight: 1.12, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Textbox("Double-click any text to edit. Add photos, shapes, colors, and borders — free and 100% private.", { left: w * 0.08, top: h * 0.56, width: w * 0.84, fontSize: Math.round(w * 0.038), fill: "#e2e8f0", lineHeight: 1.4, fontFamily: FONT_OPTIONS[0] }));
          c.add(new fab.Rect({ left: w * 0.08, top: h * 0.78, width: w * 0.42, height: Math.round(w * 0.1), fill: "#facc15", rx: 14, ry: 14 }));
          c.add(new fab.Textbox("GET STARTED", { left: w * 0.08, top: h * 0.78 + Math.round(w * 0.025), width: w * 0.42, fontSize: Math.round(w * 0.036), fontWeight: "bold", fill: "#0f172a", textAlign: "center", fontFamily: FONT_OPTIONS[0] }));
        }
      }

      c.renderAll();
      restoringRef.current = false;
      const initial = JSON.stringify(c.toJSON());
      historyRef.current = [initial];
      redoRef.current = [];
      setCanUndo(false);
      setCanRedo(false);
      refreshLayersAndSelection();
    },
    [refreshLayersAndSelection]
  );

  // Initialize Fabric canvas once on client
  useEffect(() => {
    let disposed = false;
    (async () => {
      try {
        const fab = await import("fabric");
        if (disposed || !canvasHostRef.current) return;
        fabricModRef.current = fab;

        const c = new fab.Canvas(canvasHostRef.current, {
          width: FORMAT_PRESETS[2].width,
          height: FORMAT_PRESETS[2].height,
          backgroundColor: "#ffffff",
          preserveObjectStacking: true,
        });
        fabricRef.current = c;

        c.on("selection:created", refreshLayersAndSelection);
        c.on("selection:updated", refreshLayersAndSelection);
        c.on("selection:cleared", refreshLayersAndSelection);
        c.on("object:added", () => {
          refreshLayersAndSelection();
          pushHistory();
        });
        c.on("object:removed", () => {
          refreshLayersAndSelection();
          pushHistory();
        });
        c.on("object:modified", () => {
          setSnapGuideX(null);
          setSnapGuideY(null);
          refreshLayersAndSelection();
          pushHistory();
        });

        setReady(true);
        applyTemplate(FORMAT_PRESETS[2], false);
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : "Could not load the canvas editor.");
      }
    })();

    return () => {
      disposed = true;
      fabricRef.current?.dispose();
      fabricRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Snap guides during drag
  useEffect(() => {
    const c = fabricRef.current;
    if (!c) return;
    const onMove = (e: { target?: FabricObject }) => {
      if (!snapEnabled || !e.target) {
        setSnapGuideX(null);
        setSnapGuideY(null);
        return;
      }
      const obj = e.target;
      const cw = c.getWidth();
      const ch = c.getHeight();
      const center = obj.getCenterPoint();
      const threshold = 16;

      let gx: number | null = null;
      let gy: number | null = null;
      if (Math.abs(center.x - cw / 2) < threshold) {
        obj.set({ left: obj.left + (cw / 2 - center.x) });
        gx = 50;
      }
      if (Math.abs(center.y - ch / 2) < threshold) {
        obj.set({ top: obj.top + (ch / 2 - center.y) });
        gy = 50;
      }
      setSnapGuideX(gx);
      setSnapGuideY(gy);
    };
    const onUp = () => {
      setSnapGuideX(null);
      setSnapGuideY(null);
    };
    c.on("object:moving", onMove);
    c.on("mouse:up", onUp);
    return () => {
      c.off("object:moving", onMove);
      c.off("mouse:up", onUp);
    };
  }, [ready, snapEnabled]);

  const handleSelectFormat = (id: DesignCategoryId, blank = false) => {
    const preset = FORMAT_PRESETS.find((f) => f.id === id);
    if (!preset) return;
    setFormatId(id);
    applyTemplate(preset, blank);
  };

  const applyBgPreset = (bg: BgPreset) => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;
    if (bg.mode === "solid") {
      c.backgroundColor = bg.c1;
      setBgColor(bg.c1);
    } else {
      c.backgroundColor = new fab.Gradient({
        type: "linear",
        coords: { x1: 0, y1: 0, x2: c.getWidth(), y2: c.getHeight() },
        colorStops: [
          { offset: 0, color: bg.c1 },
          { offset: 1, color: bg.c2 },
        ],
      });
    }
    c.renderAll();
    pushHistory();
  };

  const handleCustomBg = (color: string) => {
    const c = fabricRef.current;
    if (!c) return;
    setBgColor(color);
    c.backgroundColor = color;
    c.renderAll();
    pushHistory();
  };

  const toggleBorder = () => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;
    const existing = c.getObjects().find((o) => (o as FabricObject & { customLabel?: string }).customLabel === "Frame Border");
    if (existing) {
      c.remove(existing);
      setShowBorder(false);
    } else {
      const rect = new fab.Rect({
        left: 24,
        top: 24,
        width: c.getWidth() - 48,
        height: c.getHeight() - 48,
        fill: "transparent",
        stroke: "#facc15",
        strokeWidth: 10,
        selectable: true,
      });
      (rect as FabricObject & { customLabel?: string }).customLabel = "Frame Border";
      c.add(rect);
      setShowBorder(true);
    }
    c.renderAll();
  };

  const addText = (text = "Double-click to edit", fontSize = 52) => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;
    const t = new fab.Textbox(text, {
      left: c.getWidth() * 0.15,
      top: c.getHeight() * 0.4,
      width: c.getWidth() * 0.7,
      fontSize,
      fontWeight: "bold",
      fill: bgColor === "#0f172a" || bgColor === "#18181b" ? "#ffffff" : "#0f172a",
      textAlign: "center",
      fontFamily: FONT_OPTIONS[0],
    });
    c.add(t);
    c.setActiveObject(t);
    c.renderAll();
  };

  const addShape = (kind: "rect" | "circle" | "triangle" | "star" | "line") => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;
    const cx = c.getWidth() / 2;
    const cy = c.getHeight() / 2;
    let obj: FabricObject;
    if (kind === "rect") {
      obj = new fab.Rect({ left: cx - 100, top: cy - 70, width: 200, height: 140, fill: "#2563eb", rx: 12, ry: 12 });
    } else if (kind === "circle") {
      obj = new fab.Circle({ left: cx - 80, top: cy - 80, radius: 80, fill: "#10b981" });
    } else if (kind === "triangle") {
      obj = new fab.Triangle({ left: cx - 85, top: cy - 75, width: 170, height: 150, fill: "#f59e0b" });
    } else if (kind === "star") {
      obj = new fab.Polygon(createStarPoints(90, 42, 5), { left: cx - 90, top: cy - 86, fill: "#facc15" });
    } else {
      obj = new fab.Line([cx - 160, cy, cx + 160, cy], { stroke: "#0f172a", strokeWidth: 8 });
    }
    c.add(obj);
    c.setActiveObject(obj);
    c.renderAll();
  };

  const handleUploadImage = (file: File | undefined) => {
    if (!file) return;
    const fab = fabricModRef.current;
    const c = fabricRef.current;
    if (!fab || !c) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = reader.result as string;
        const img = await fab.FabricImage.fromURL(dataUrl);
        const maxW = c.getWidth() * 0.65;
        const maxH = c.getHeight() * 0.65;
        const scale = Math.min(maxW / (img.width || 1), maxH / (img.height || 1), 1);
        img.scale(scale);
        img.set({
          left: (c.getWidth() - (img.width || 0) * scale) / 2,
          top: (c.getHeight() - (img.height || 0) * scale) / 2,
        });
        c.add(img);
        c.setActiveObject(img);
        c.renderAll();
      } catch {
        setErrorBanner("Could not place that image on the canvas. Try JPG, PNG, or WEBP.");
      }
    };
    reader.readAsDataURL(file);
  };

  const updateActive = (patch: Record<string, unknown>) => {
    const c = fabricRef.current;
    if (!c) return;
    const active = c.getActiveObject();
    if (!active) return;
    active.set(patch);
    c.renderAll();
    refreshLayersAndSelection();
    pushHistory();
  };

  const handleDuplicate = async () => {
    const c = fabricRef.current;
    if (!c) return;
    const active = c.getActiveObject();
    if (!active) return;
    const cloned = await active.clone();
    cloned.set({ left: active.left + 28, top: active.top + 28 });
    c.add(cloned);
    c.setActiveObject(cloned);
    c.renderAll();
  };

  const handleDelete = () => {
    const c = fabricRef.current;
    if (!c) return;
    const active = c.getActiveObject();
    if (!active) return;
    c.remove(active);
    c.discardActiveObject();
    c.renderAll();
  };

  const handleLayerOrder = (dir: "up" | "down") => {
    const c = fabricRef.current;
    if (!c) return;
    const active = c.getActiveObject();
    if (!active) return;
    if (dir === "up") c.bringObjectForward(active);
    else c.sendObjectBackwards(active);
    c.renderAll();
    refreshLayersAndSelection();
    pushHistory();
  };

  const toggleLock = () => {
    const next = !selLocked;
    updateActive({
      lockMovementX: next,
      lockMovementY: next,
      lockRotation: next,
      lockScalingX: next,
      lockScalingY: next,
    });
  };

  const handleUndo = async () => {
    const c = fabricRef.current;
    if (!c || historyRef.current.length <= 1) return;
    const current = historyRef.current.pop()!;
    redoRef.current.push(current);
    const prev = historyRef.current[historyRef.current.length - 1];
    restoringRef.current = true;
    await c.loadFromJSON(JSON.parse(prev));
    c.renderAll();
    restoringRef.current = false;
    setCanUndo(historyRef.current.length > 1);
    setCanRedo(true);
    refreshLayersAndSelection();
  };

  const handleRedo = async () => {
    const c = fabricRef.current;
    if (!c || redoRef.current.length === 0) return;
    const next = redoRef.current.pop()!;
    historyRef.current.push(next);
    restoringRef.current = true;
    await c.loadFromJSON(JSON.parse(next));
    c.renderAll();
    restoringRef.current = false;
    setCanUndo(historyRef.current.length > 1);
    setCanRedo(redoRef.current.length > 0);
    refreshLayersAndSelection();
  };

  const exportImage = (fmt: "png" | "jpeg") => {
    const c = fabricRef.current;
    if (!c) return;
    c.discardActiveObject();
    c.renderAll();
    const dataUrl = c.toDataURL({ format: fmt, quality: 0.94, multiplier: 1 });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `nagafile-${activeFormat.id}.${fmt === "jpeg" ? "jpg" : "png"}`;
    a.click();
    onNotify(`Downloaded ${activeFormat.label} as ${fmt.toUpperCase()}.`, "success");
  };

  const exportPdf = () => {
    const c = fabricRef.current;
    if (!c) return;
    c.discardActiveObject();
    c.renderAll();
    const dataUrl = c.toDataURL({ format: "png", multiplier: 1 });
    const orient = activeFormat.width >= activeFormat.height ? "l" : "p";
    const doc = new jsPDF({ orientation: orient, unit: "px", format: [activeFormat.width, activeFormat.height] });
    doc.addImage(dataUrl, "PNG", 0, 0, activeFormat.width, activeFormat.height);
    doc.save(`nagafile-${activeFormat.id}.pdf`);
    onNotify(`Exported ${activeFormat.label} PDF.`, "success");
  };

  const exportPrintSheet = () => {
    const c = fabricRef.current;
    if (!c) return;
    c.discardActiveObject();
    c.renderAll();
    const dataUrl = c.toDataURL({ format: "png", multiplier: 1 });
    const cols = activeFormat.printSheetCols ?? 2;
    const rows = activeFormat.printSheetRows ?? 2;
    const doc = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
    const pageW = 210;
    const pageH = 297;
    const margin = 10;
    const gap = 5;
    const cellW = (pageW - margin * 2 - gap * (cols - 1)) / cols;
    const cellH = (pageH - margin * 2 - gap * (rows - 1)) / rows;
    const ratio = activeFormat.width / activeFormat.height;

    let drawW = cellW;
    let drawH = cellW / ratio;
    if (drawH > cellH) {
      drawH = cellH;
      drawW = cellH * ratio;
    }

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = margin + col * (cellW + gap) + (cellW - drawW) / 2;
        const y = margin + r * (cellH + gap) + (cellH - drawH) / 2;
        doc.addImage(dataUrl, "PNG", x, y, drawW, drawH);
        doc.setDrawColor(180);
        doc.setLineDashPattern([1, 1], 0);
        doc.rect(x, y, drawW, drawH);
      }
    }
    doc.save(`nagafile-${activeFormat.id}-a4-print-sheet.pdf`);
    onNotify(`Generated A4 Print Sheet (${cols * rows} copies).`, "success");
  };

  return (
    <div className="space-y-5">
      {/* 3-Step Flow */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--ink-secondary)]">
          <span><strong className="text-[var(--ink)]">1.</strong> Pick Format / Template</span>
          <span className="text-[var(--ink-muted)]">·</span>
          <span><strong className="text-[var(--ink)]">2.</strong> Edit Layers</span>
          <span className="text-[var(--ink-muted)]">·</span>
          <span><strong className="text-[var(--ink)]">3.</strong> Export / Print</span>
        </div>
        <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
          {activeFormat.width} × {activeFormat.height} px
        </span>
      </div>

      {errorBanner && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
          {errorBanner}
        </div>
      )}

      {/* Format Picker */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
            <LayoutTemplate className="h-3.5 w-3.5" /> Templates & Blank Canvases
          </h3>
          <button
            type="button"
            onClick={() => handleSelectFormat(formatId, true)}
            className="min-h-8 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[11px] font-medium hover:border-[var(--border-strong)]"
          >
            Start Blank ({activeFormat.label})
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FORMAT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectFormat(preset.id, false)}
              className={`min-h-8 rounded-lg border px-2.5 text-[11px] font-medium whitespace-nowrap ${
                formatId === preset.id
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-[var(--ink-muted)]">{activeFormat.note} · Double-click text on canvas to edit directly.</p>
      </div>

      {/* Main Editor Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Canvas Stage */}
        <div className="xl:col-span-8 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3">
          {/* Quick Add Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => addText()} className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[var(--ink)] px-2.5 text-xs font-semibold text-[var(--canvas)]">
                <Type className="h-3.5 w-3.5" /> Text
              </button>
              <label className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 text-xs font-medium hover:bg-[var(--surface-subtle)]">
                <ImagePlus className="h-3.5 w-3.5" /> Image
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    handleUploadImage(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              <button type="button" aria-label="Add rectangle" onClick={() => addShape("rect")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)]">
                <Square className="h-3.5 w-3.5" />
              </button>
              <button type="button" aria-label="Add circle" onClick={() => addShape("circle")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)]">
                <CircleIcon className="h-3.5 w-3.5" />
              </button>
              <button type="button" aria-label="Add triangle" onClick={() => addShape("triangle")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)]">
                <TriangleIcon className="h-3.5 w-3.5" />
              </button>
              <button type="button" aria-label="Add star" onClick={() => addShape("star")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)]">
                <Star className="h-3.5 w-3.5" />
              </button>
              <button type="button" aria-label="Add line" onClick={() => addShape("line")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)]">
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={toggleBorder} className={`min-h-8 rounded-lg border px-2.5 text-[11px] font-medium ${showBorder ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)]"}`}>
                Border
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setSnapEnabled((s) => !s)} className={`min-h-8 rounded-lg border px-2 text-[11px] font-medium ${snapEnabled ? "border-[var(--border-strong)] text-[var(--ink)]" : "border-[var(--border-hairline)] text-[var(--ink-muted)]"}`}>
                Snap {snapEnabled ? "On" : "Off"}
              </button>
              <button type="button" onClick={() => void handleUndo()} disabled={!canUndo} aria-label="Undo" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] disabled:opacity-40">
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => void handleRedo()} disabled={!canRedo} aria-label="Redo" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] disabled:opacity-40">
                <Redo2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Scaled Interactive Fabric Viewport */}
          <div
            ref={viewportHostRef}
            className="flex items-center justify-center overflow-auto rounded-xl bg-[var(--surface-subtle)] p-4 min-h-[280px] sm:min-h-[340px]"
          >
            <div
              className="relative shadow-lg shrink-0"
              style={{
                width: Math.round(activeFormat.width * viewScale),
                height: Math.round(activeFormat.height * viewScale),
              }}
            >
              <div
                style={{
                  transform: `scale(${viewScale})`,
                  transformOrigin: "top left",
                  width: activeFormat.width,
                  height: activeFormat.height,
                }}
              >
                <canvas ref={canvasHostRef} />
              </div>
              {snapGuideX !== null && (
                <div className="pointer-events-none absolute top-0 bottom-0 w-px bg-sky-500" style={{ left: `${snapGuideX}%` }} />
              )}
              {snapGuideY !== null && (
                <div className="pointer-events-none absolute left-0 right-0 h-px bg-sky-500" style={{ top: `${snapGuideY}%` }} />
              )}
            </div>
          </div>
        </div>

        {/* Right Controls: Style, Layers, Export */}
        <div className="xl:col-span-4 space-y-4">
          {/* Background */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5 text-xs">
            <h3 className="font-semibold text-[var(--ink)]">Background & Gradients</h3>
            <div className="grid grid-cols-4 gap-1.5">
              {BG_PRESETS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  title={bg.label}
                  onClick={() => applyBgPreset(bg)}
                  className="h-8 rounded-md border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                  style={{
                    background: bg.mode === "gradient" ? `linear-gradient(135deg, ${bg.c1}, ${bg.c2})` : bg.c1,
                  }}
                />
              ))}
              <label className="flex h-8 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] text-[10px] font-medium">
                Pick
                <input type="color" value={bgColor} onChange={(e) => handleCustomBg(e.target.value)} className="sr-only" />
              </label>
            </div>
          </div>

          {/* Selected Layer Controls */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[var(--ink)]">Layer Properties</h3>
              {selectedIndex !== null && (
                <div className="flex items-center gap-1">
                  <button type="button" aria-label="Move layer up" onClick={() => handleLayerOrder("up")} className="p-1 rounded border border-[var(--border-hairline)]"><ArrowUp className="h-3.5 w-3.5" /></button>
                  <button type="button" aria-label="Move layer down" onClick={() => handleLayerOrder("down")} className="p-1 rounded border border-[var(--border-hairline)]"><ArrowDown className="h-3.5 w-3.5" /></button>
                  <button type="button" aria-label="Duplicate layer" onClick={() => void handleDuplicate()} className="p-1 rounded border border-[var(--border-hairline)]"><Copy className="h-3.5 w-3.5" /></button>
                  <button type="button" aria-label="Lock or unlock layer" onClick={toggleLock} className="p-1 rounded border border-[var(--border-hairline)]">{selLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}</button>
                  <button type="button" aria-label="Delete layer" onClick={handleDelete} className="p-1 rounded border border-red-500/40 text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              )}
            </div>

            {selectedIndex === null ? (
              <p className="text-[var(--ink-muted)]">Click any text, image, or shape on the canvas to edit colors, font, size, opacity, or layer order.</p>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <label>
                    <span className="block mb-1 text-[var(--ink-secondary)]">Fill Color</span>
                    <input type="color" value={selFill} onChange={(e) => updateActive({ fill: e.target.value })} className="h-8 w-full rounded border border-[var(--border-hairline)]" />
                  </label>
                  <label>
                    <span className="block mb-1 text-[var(--ink-secondary)]">Stroke Color</span>
                    <input type="color" value={selStroke} onChange={(e) => updateActive({ stroke: e.target.value })} className="h-8 w-full rounded border border-[var(--border-hairline)]" />
                  </label>
                </div>

                <label className="block">
                  <div className="flex justify-between mb-1">
                    <span className="text-[var(--ink-secondary)]">Opacity</span>
                    <span className="font-mono tabular-nums">{Math.round(selOpacity * 100)}%</span>
                  </div>
                  <input type="range" min={0.1} max={1} step={0.05} value={selOpacity} onChange={(e) => updateActive({ opacity: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                </label>

                {selIsText && (
                  <div className="space-y-2 border-t border-[var(--border-hairline)] pt-2.5">
                    <select
                      value={selFontFamily}
                      onChange={(e) => updateActive({ fontFamily: e.target.value })}
                      className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f.split(",")[0].replace(/'/g, "")}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={12}
                        max={220}
                        value={selFontSize}
                        onChange={(e) => updateActive({ fontSize: Number(e.target.value) })}
                        className="w-20 min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono text-xs"
                      />
                      <button type="button" onClick={() => updateActive({ fontWeight: selBold ? "normal" : "bold" })} className={`inline-flex h-8 w-8 items-center justify-center rounded border ${selBold ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)]"}`}><Bold className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => updateActive({ fontStyle: selItalic ? "normal" : "italic" })} className={`inline-flex h-8 w-8 items-center justify-center rounded border ${selItalic ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)]"}`}><Italic className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => updateActive({ textAlign: "left" })} className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border-hairline)]"><AlignLeft className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => updateActive({ textAlign: "center" })} className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border-hairline)]"><AlignCenter className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => updateActive({ textAlign: "right" })} className="inline-flex h-8 w-8 items-center justify-center rounded border border-[var(--border-hairline)]"><AlignRight className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {layers.length > 0 && (
              <div className="border-t border-[var(--border-hairline)] pt-2.5 space-y-1">
                <span className="text-[11px] font-medium text-[var(--ink-muted)]">Layers ({layers.length})</span>
                <div className="max-h-36 overflow-y-auto space-y-1">
                  {[...layers].reverse().map((l) => (
                    <button
                      key={l.index}
                      type="button"
                      onClick={() => {
                        const c = fabricRef.current;
                        const obj = c?.getObjects()[l.index];
                        if (c && obj) {
                          c.setActiveObject(obj);
                          c.renderAll();
                          refreshLayersAndSelection();
                        }
                      }}
                      className={`flex w-full items-center justify-between rounded-md border px-2 py-1 text-left text-[11px] ${
                        selectedIndex === l.index
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                          : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)]"
                      }`}
                    >
                      <span className="truncate">{l.name}</span>
                      {l.locked && <Lock className="h-3 w-3 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Export */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2">
            <h3 className="text-xs font-semibold text-[var(--ink)]">Export & Print</h3>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => exportImage("png")} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-[var(--ink)] px-3 text-xs font-semibold text-[var(--canvas)]">
                <Download className="h-3.5 w-3.5" /> PNG
              </button>
              <button type="button" onClick={() => exportImage("jpeg")} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold">
                <Download className="h-3.5 w-3.5" /> JPG
              </button>
              <button type="button" onClick={exportPdf} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold">
                <Download className="h-3.5 w-3.5" /> PDF
              </button>
              <button type="button" onClick={exportPrintSheet} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold">
                <Printer className="h-3.5 w-3.5" /> Print Sheet
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
