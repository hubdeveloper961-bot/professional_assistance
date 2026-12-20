"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Eraser,
  ImagePlus,
  PenTool,
  Plus,
  Printer,
  SlidersHorizontal,
  Stamp,
  Trash2,
  Type,
  Undo2,
} from "lucide-react";
import {
  LAYOUT_MODE_LABELS,
  LETTER_PRESETS,
  getLetterPresetById,
  type AddressAlignment,
  type LetterFormatRules,
  type LetterLayoutMode,
  type LetterPreset,
  type LetterPresetId,
  type SubjectPrefix,
  type SubjectStyle,
} from "@/src/lib/letters/letterRules";

type SignatureMode = "draw" | "upload" | "typed" | "none";
type StampShape = "circle" | "rect";

interface DrawStroke {
  points: Array<{ x: number; y: number }>;
  color: string;
  width: number;
}

const INK_SWATCHES = [
  { label: "Navy Black", hex: "#0f172a" },
  { label: "Royal Blue", hex: "#1e3a8a" },
  { label: "Jet Black", hex: "#000000" },
];

const STAMP_COLORS = [
  { label: "Official Blue", hex: "#1e3a8a" },
  { label: "Official Red", hex: "#991b1b" },
  { label: "Official Green", hex: "#065f46" },
  { label: "Charcoal", hex: "#1f2937" },
];

function formatDisplayDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

/** Rasterizes typed formal signature onto transparent canvas PNG for PDF & preview consistency */
function renderTypedSignaturePng(name: string, color: string): string | null {
  if (typeof document === "undefined" || !name.trim()) return null;
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 120;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = color;
  ctx.font = "italic 600 52px Georgia, 'Times New Roman', serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(name.trim(), 12, 62, 456);
  // Subtle flourish stroke
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(12, 92);
  ctx.quadraticCurveTo(130, 102, Math.min(440, 28 + name.trim().length * 20), 86);
  ctx.stroke();
  return c.toDataURL("image/png");
}

/** Cleans light/white background from uploaded signature scan and returns transparent PNG */
function cleanupUploadedSignature(
  srcDataUrl: string,
  threshold: number
): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 560;
      const scale = Math.min(maxW / Math.max(1, img.width), 1);
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;

      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;
      let foundInk = false;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (a < 20 || lum >= threshold) {
            data[i + 3] = 0;
          } else {
            foundInk = true;
            // Slightly darken faint ink
            data[i] = Math.max(0, r - 20);
            data[i + 1] = Math.max(0, g - 20);
            data[i + 2] = Math.max(0, b - 20);
            data[i + 3] = Math.min(255, Math.round(((threshold - lum) / Math.max(1, threshold)) * 340));
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);

      if (!foundInk) {
        resolve(c.toDataURL("image/png"));
        return;
      }
      const pad = 8;
      const sx = Math.max(0, minX - pad);
      const sy = Math.max(0, minY - pad);
      const sw = Math.min(w - sx, maxX - minX + pad * 2);
      const sh = Math.min(h - sy, maxY - minY + pad * 2);
      const out = document.createElement("canvas");
      out.width = Math.max(1, sw);
      out.height = Math.max(1, sh);
      out.getContext("2d")?.drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
      resolve(out.toDataURL("image/png"));
    };
    img.onerror = () => resolve(null);
    img.src = srcDataUrl;
  });
}

/** Generates a crisp user-supplied circular or rectangular stamp PNG */
function renderStampPng(
  org: string,
  label: string,
  dateStr: string,
  color: string,
  shape: StampShape
): string | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = shape === "circle" ? 240 : 300;
  c.height = shape === "circle" ? 240 : 120;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.82;

  if (shape === "circle") {
    const cx = 120;
    const cy = 120;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 106, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 96, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 13px system-ui, sans-serif";
    const orgText = (org || "ORGANIZATION").toUpperCase().slice(0, 26);
    ctx.fillText(orgText, cx, cy - 38, 165);
    ctx.font = "800 18px system-ui, sans-serif";
    ctx.fillText((label || "OFFICIAL COPY").toUpperCase().slice(0, 18), cx, cy - 2, 165);
    ctx.font = "600 12px monospace";
    ctx.fillText(dateStr || "", cx, cy + 32, 150);
    ctx.font = "600 10px system-ui, sans-serif";
    ctx.fillText("USER-SUPPLIED STAMP", cx, cy + 60, 150);
  } else {
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 284, 104);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(15, 15, 270, 90);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.fillText((org || "ORGANIZATION").toUpperCase().slice(0, 32), 150, 40, 250);
    ctx.font = "800 18px system-ui, sans-serif";
    ctx.fillText((label || "OFFICIAL COPY").toUpperCase().slice(0, 22), 150, 66, 250);
    ctx.font = "600 11px monospace";
    ctx.fillText(`${dateStr || ""} · USER-SUPPLIED`.trim(), 150, 90, 250);
  }

  return c.toDataURL("image/png");
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [15, 23, 42];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function LetterBuilder({
  onNotify = () => {},
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
}) {
  const initialPreset = LETTER_PRESETS[0];
  const [presetId, setPresetId] = useState<LetterPresetId>(initialPreset.id);
  const [rules, setRules] = useState<LetterFormatRules>(initialPreset.rules);
  const [accent, setAccent] = useState(initialPreset.accent);
  const [paperSize, setPaperSize] = useState<"a4" | "letter">("a4");
  const [showMore, setShowMore] = useState(false);

  // Content state
  const [letterDate, setLetterDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [ourRef, setOurRef] = useState(initialPreset.starter.ourRef);
  const [yourRef, setYourRef] = useState(initialPreset.starter.yourRef);
  const [senderName, setSenderName] = useState(initialPreset.starter.senderName);
  const [senderTitle, setSenderTitle] = useState(initialPreset.starter.senderTitle);
  const [senderOrg, setSenderOrg] = useState(initialPreset.starter.senderOrg);
  const [senderPrimaryAddress, setSenderPrimaryAddress] = useState(initialPreset.starter.senderPrimaryAddress);
  const [senderSecondaryAddress, setSenderSecondaryAddress] = useState(initialPreset.starter.senderSecondaryAddress);
  const [senderContact, setSenderContact] = useState(initialPreset.starter.senderContact);
  const [viaText, setViaText] = useState(initialPreset.starter.viaText);
  const [recipientName, setRecipientName] = useState(initialPreset.starter.recipientName);
  const [recipientTitle, setRecipientTitle] = useState(initialPreset.starter.recipientTitle);
  const [recipientOrg, setRecipientOrg] = useState(initialPreset.starter.recipientOrg);
  const [recipientAddress, setRecipientAddress] = useState(initialPreset.starter.recipientAddress);
  const [salutation, setSalutation] = useState(initialPreset.starter.salutation);
  const [subject, setSubject] = useState(initialPreset.starter.subject);
  const [body, setBody] = useState(initialPreset.starter.body);
  const [closing, setClosing] = useState(initialPreset.starter.closing);
  const [ccList, setCcList] = useState<string[]>(initialPreset.starter.ccList);
  const [ccDraft, setCcDraft] = useState("");

  // Signature state
  const [sigMode, setSigMode] = useState<SignatureMode>("draw");
  const [sigInkColor, setSigInkColor] = useState("#0f172a");
  const [sigPenWidth, setSigPenWidth] = useState(2.6);
  const [drawnSigUrl, setDrawnSigUrl] = useState<string | null>(null);
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const [uploadedRawUrl, setUploadedRawUrl] = useState<string | null>(null);
  const [uploadedCleanUrl, setUploadedCleanUrl] = useState<string | null>(null);
  const [uploadThreshold, setUploadThreshold] = useState(215);
  const [typedSigName, setTypedSigName] = useState(initialPreset.starter.senderName);
  const [showPrintedTitle, setShowPrintedTitle] = useState(true);

  // Stamp state
  const [stampEnabled, setStampEnabled] = useState(false);
  const [stampShape, setStampShape] = useState<StampShape>("circle");
  const [stampColor, setStampColor] = useState("#1e3a8a");
  const [stampOrg, setStampOrg] = useState(initialPreset.starter.senderOrg || "OFFICIAL DESK");
  const [stampLabel, setStampLabel] = useState("RECEIVED / ISSUED");

  const [exporting, setExporting] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");

  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const activeStrokeRef = useRef<DrawStroke | null>(null);

  const activePreset: LetterPreset = useMemo(() => getLetterPresetById(presetId), [presetId]);

  const applyPreset = (preset: LetterPreset) => {
    setPresetId(preset.id);
    setRules(preset.rules);
    setAccent(preset.accent);
    setOurRef(preset.starter.ourRef);
    setYourRef(preset.starter.yourRef);
    setSenderName(preset.starter.senderName);
    setSenderTitle(preset.starter.senderTitle);
    setSenderOrg(preset.starter.senderOrg);
    setSenderPrimaryAddress(preset.starter.senderPrimaryAddress);
    setSenderSecondaryAddress(preset.starter.senderSecondaryAddress);
    setSenderContact(preset.starter.senderContact);
    setViaText(preset.starter.viaText);
    setRecipientName(preset.starter.recipientName);
    setRecipientTitle(preset.starter.recipientTitle);
    setRecipientOrg(preset.starter.recipientOrg);
    setRecipientAddress(preset.starter.recipientAddress);
    setSalutation(preset.starter.salutation);
    setSubject(preset.starter.subject);
    setBody(preset.starter.body);
    setClosing(preset.starter.closing);
    setCcList(preset.starter.ccList);
    setTypedSigName(preset.starter.senderName);
    setStampEnabled(preset.rules.recommendedStamp);
    setStampOrg(preset.starter.senderOrg || preset.starter.senderName || "OFFICIAL DESK");
  };

  // Redraw signature canvas from strokes
  const repaintSignatureCanvas = useCallback((list: DrawStroke[]) => {
    const c = drawCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of list) {
      if (s.points.length < 2) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.points[0].x, s.points[0].y);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
      ctx.stroke();
    }
    if (list.length > 0) {
      setDrawnSigUrl(c.toDataURL("image/png"));
    } else {
      setDrawnSigUrl(null);
    }
  }, []);

  useEffect(() => {
    if (sigMode === "draw") {
      repaintSignatureCanvas(strokes);
    }
  }, [sigMode, strokes, repaintSignatureCanvas]);

  // Process uploaded signature background removal
  useEffect(() => {
    if (!uploadedRawUrl) return;
    let cancelled = false;
    void cleanupUploadedSignature(uploadedRawUrl, uploadThreshold).then((out) => {
      if (!cancelled) setUploadedCleanUrl(out);
    });
    return () => {
      cancelled = true;
    };
  }, [uploadedRawUrl, uploadThreshold]);

  const typedSigUrl = useMemo(
    () => (sigMode === "typed" ? renderTypedSignaturePng(typedSigName, sigInkColor) : null),
    [sigMode, typedSigName, sigInkColor]
  );

  const activeSignatureUrl = useMemo(() => {
    if (sigMode === "draw") return drawnSigUrl;
    if (sigMode === "upload") return uploadedRawUrl ? uploadedCleanUrl : null;
    if (sigMode === "typed") return typedSigUrl;
    return null;
  }, [sigMode, drawnSigUrl, uploadedRawUrl, uploadedCleanUrl, typedSigUrl]);

  const stampUrl = useMemo(() => {
    if (!stampEnabled) return null;
    return renderStampPng(stampOrg, stampLabel, formatDisplayDate(letterDate), stampColor, stampShape);
  }, [stampEnabled, stampOrg, stampLabel, letterDate, stampColor, stampShape]);

  // Signature pad pointer handlers
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = drawCanvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  };

  const onPadDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    isDrawingRef.current = true;
    activeStrokeRef.current = { points: [pt], color: sigInkColor, width: sigPenWidth };
  };

  const onPadMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    const pt = getCanvasPoint(e);
    activeStrokeRef.current.points.push(pt);
    const c = drawCanvasRef.current;
    const ctx = c?.getContext("2d");
    if (c && ctx) {
      const pts = activeStrokeRef.current.points;
      if (pts.length >= 2) {
        ctx.strokeStyle = activeStrokeRef.current.color;
        ctx.lineWidth = activeStrokeRef.current.width;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(pts[pts.length - 2].x, pts[pts.length - 2].y);
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
        ctx.stroke();
      }
    }
  };

  const onPadUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const completed = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (completed && completed.points.length >= 2) {
      setStrokes((prev) => [...prev, completed]);
    }
  };

  const handleUploadSignature = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorBanner("Please upload a PNG, JPG, or WEBP image for your signature.");
      return;
    }
    setErrorBanner("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setUploadedRawUrl(reader.result);
        setSigMode("upload");
      }
    };
    reader.readAsDataURL(file);
  };

  const addCc = () => {
    const clean = ccDraft.trim();
    if (!clean) return;
    setCcList((prev) => [...prev, clean]);
    setCcDraft("");
  };

  const displayDate = formatDisplayDate(letterDate);
  const formattedSubject =
    rules.subjectStyle === "bold-upper" ? subject.toUpperCase() : subject;
  const paragraphs = body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Clean multi-page PDF export with keep-together address & signature blocks
  const handleExportPdf = async () => {
    setErrorBanner("");
    setExporting(true);
    try {
      const doc = new jsPDF({
        orientation: "p",
        unit: "pt",
        format: paperSize === "a4" ? "a4" : "letter",
      });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const marginX = 56;
      const marginTop = 54;
      const marginBottom = 56;
      const contentW = pageW - marginX * 2;
      const fontName = rules.font === "serif" ? "times" : "helvetica";
      const [ar, ag, ab] = hexToRgb(accent);

      let y = marginTop;

      const ensureSpace = (needed: number) => {
        if (y + needed > pageH - marginBottom) {
          doc.addPage();
          y = marginTop;
        }
      };

      // Top accent line for split-letterhead
      if (rules.senderAlignment === "split-letterhead") {
        doc.setFillColor(ar, ag, ab);
        doc.rect(marginX, y - 18, contentW, 3.5, "F");
      }

      // Sender address block (keep together)
      const primaryLines = splitLines(senderPrimaryAddress);
      const secondaryLines = rules.showDualAddress ? splitLines(senderSecondaryAddress) : [];

      if (rules.senderAlignment === "split-letterhead") {
        // Organization centered/left, dual addresses side-by-side
        if (senderOrg.trim()) {
          doc.setFont(fontName, "bold");
          doc.setFontSize(13);
          doc.setTextColor(ar, ag, ab);
          doc.text(senderOrg.toUpperCase(), marginX, y);
          y += 16;
        }
        doc.setFont(fontName, "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(55, 65, 81);
        const startY = y;
        let leftY = startY;
        let rightY = startY;
        primaryLines.forEach((line) => {
          doc.text(line, marginX, leftY);
          leftY += 12.5;
        });
        secondaryLines.forEach((line) => {
          doc.text(line, pageW - marginX, rightY, { align: "right" });
          rightY += 12.5;
        });
        y = Math.max(leftY, rightY);
        if (senderContact.trim()) {
          doc.setFontSize(8.5);
          doc.setTextColor(100, 116, 139);
          doc.text(senderContact, marginX, y + 2);
          y += 14;
        }
        doc.setDrawColor(203, 213, 225);
        doc.line(marginX, y, pageW - marginX, y);
        y += 18;
      } else {
        const alignRight = rules.senderAlignment === "right";
        const ax = alignRight ? pageW - marginX : marginX;
        const opt = alignRight ? ({ align: "right" } as const) : undefined;

        if (senderOrg.trim()) {
          doc.setFont(fontName, "bold");
          doc.setFontSize(11);
          doc.setTextColor(ar, ag, ab);
          doc.text(senderOrg.toUpperCase(), ax, y, opt);
          y += 14;
        } else if (senderName.trim()) {
          doc.setFont(fontName, "bold");
          doc.setFontSize(11);
          doc.setTextColor(15, 23, 42);
          doc.text(senderName, ax, y, opt);
          y += 14;
        }
        doc.setFont(fontName, "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(55, 65, 81);
        [...primaryLines, ...secondaryLines].forEach((line) => {
          doc.text(line, ax, y, opt);
          y += 12.5;
        });
        if (senderContact.trim()) {
          doc.setFontSize(9);
          doc.setTextColor(100, 116, 139);
          doc.text(senderContact, ax, y, opt);
          y += 13;
        }
        y += 10;
      }

      // REF lines & Date
      const refLines: string[] = [];
      if (rules.showOurRef && ourRef.trim()) refLines.push(`Our Ref: ${ourRef.trim()}`);
      if (rules.showYourRef && yourRef.trim()) refLines.push(`Your Ref: ${yourRef.trim()}`);

      if (refLines.length > 0 || displayDate) {
        if (rules.dateAlignment === "right" && refLines.length > 0) {
          doc.setFont(fontName, "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(30, 41, 59);
          refLines.forEach((rl, i) => doc.text(rl, marginX, y + i * 13));
          if (displayDate) {
            doc.setFont(fontName, "normal");
            doc.text(displayDate, pageW - marginX, y, { align: "right" });
          }
          y += Math.max(refLines.length * 13, 14) + 12;
        } else {
          if (refLines.length > 0) {
            doc.setFont(fontName, "bold");
            doc.setFontSize(9.5);
            doc.setTextColor(30, 41, 59);
            refLines.forEach((rl) => {
              doc.text(rl, marginX, y);
              y += 13;
            });
            y += 6;
          }
          if (displayDate) {
            doc.setFont(fontName, "normal");
            doc.setFontSize(10);
            doc.setTextColor(30, 41, 59);
            doc.text(
              displayDate,
              rules.dateAlignment === "right" ? pageW - marginX : marginX,
              y,
              rules.dateAlignment === "right" ? { align: "right" } : undefined
            );
            y += 20;
          }
        }
      }

      // Recipient Block (keep together)
      const recLines = [
        recipientName.trim(),
        recipientTitle.trim(),
        recipientOrg.trim(),
        ...splitLines(recipientAddress),
      ].filter(Boolean);
      if (recLines.length > 0) {
        ensureSpace(recLines.length * 13 + 14);
        doc.setFontSize(10.2);
        doc.setTextColor(15, 23, 42);
        recLines.forEach((line, i) => {
          doc.setFont(fontName, i === 0 ? "bold" : "normal");
          doc.text(line, marginX, y);
          y += 13.5;
        });
        y += 10;
      }

      // VIA Block (keep together)
      if (rules.showVia && viaText.trim()) {
        const vLines = splitLines(viaText);
        ensureSpace(vLines.length * 13 + 18);
        doc.setFont(fontName, "bold");
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text("VIA / U.F.S.:", marginX, y);
        y += 13.5;
        doc.setFont(fontName, "normal");
        vLines.forEach((line) => {
          doc.text(line, marginX + 18, y);
          y += 13;
        });
        y += 10;
      }

      // Salutation
      if (salutation.trim()) {
        ensureSpace(22);
        doc.setFont(fontName, "normal");
        doc.setFontSize(10.5);
        doc.setTextColor(15, 23, 42);
        doc.text(salutation.trim(), marginX, y);
        y += 18;
      }

      // Subject Line
      if (formattedSubject.trim()) {
        const fullSubj = `${rules.subjectPrefix} ${formattedSubject.trim()}`;
        const wrappedSubj = doc.splitTextToSize(fullSubj, contentW);
        ensureSpace(wrappedSubj.length * 14 + 14);
        doc.setFont(fontName, "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(ar, ag, ab);
        wrappedSubj.forEach((line: string) => {
          doc.text(line, marginX, y);
          if (rules.subjectStyle === "bold-underline") {
            const lw = doc.getTextWidth(line);
            doc.setDrawColor(ar, ag, ab);
            doc.setLineWidth(0.7);
            doc.line(marginX, y + 2, marginX + lw, y + 2);
          }
          y += 14.5;
        });
        y += 8;
      }

      // Body paragraphs (respect semi-block first-line indent!)
      doc.setFont(fontName, "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(30, 41, 59);
      const lineH = 15.2;
      paragraphs.forEach((para) => {
        const textToWrap = rules.indentParagraphs ? `        ${para}` : para;
        const lines = doc.splitTextToSize(textToWrap, contentW);
        // Orphan/widow soft guard
        if (y + Math.min(lines.length, 2) * lineH > pageH - marginBottom) {
          doc.addPage();
          y = marginTop;
        }
        lines.forEach((line: string) => {
          ensureSpace(lineH);
          doc.text(line, marginX, y);
          y += lineH;
        });
        y += 9;
      });

      // Signature + Stamp block (strict KEEP-TOGETHER so signature never clips across pages!)
      const sigBlockNeeded = 128 + (rules.showCc && ccList.length > 0 ? ccList.length * 13 + 22 : 0);
      ensureSpace(sigBlockNeeded);
      y += 10;

      doc.setFont(fontName, "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(closing || "Yours sincerely,", marginX, y);
      y += 10;

      const sigTopY = y;
      if (activeSignatureUrl) {
        try {
          doc.addImage(activeSignatureUrl, "PNG", marginX, sigTopY, 138, 42);
        } catch {
          // ignore malformed sig
        }
      }
      if (stampUrl) {
        try {
          const sw = stampShape === "circle" ? 76 : 112;
          const sh = stampShape === "circle" ? 76 : 46;
          doc.addImage(stampUrl, "PNG", marginX + 205, sigTopY - 8, sw, sh);
        } catch {
          // ignore
        }
      }
      y += 50;

      doc.setFont(fontName, "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(senderName || "Authorized Signatory", marginX, y);
      y += 13;
      if (showPrintedTitle) {
        doc.setFont(fontName, "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(71, 85, 105);
        if (senderTitle.trim()) {
          doc.text(senderTitle.trim(), marginX, y);
          y += 12.5;
        }
        if (senderOrg.trim()) {
          doc.text(senderOrg.trim(), marginX, y);
          y += 12.5;
        }
      }

      // CC / Copy-to block
      if (rules.showCc && ccList.length > 0) {
        y += 14;
        doc.setFont(fontName, "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(51, 65, 85);
        doc.text("CC / c.c.:", marginX, y);
        y += 12.5;
        doc.setFont(fontName, "normal");
        ccList.forEach((entry, idx) => {
          doc.text(`${idx + 1}. ${entry}`, marginX + 12, y);
          y += 12.5;
        });
      }

      const safeName = (activePreset.id || "letter").replace(/[^a-z0-9-]+/gi, "-");
      doc.save(`nagafile-${safeName}.pdf`);
      onNotify(`Exported ${activePreset.label} as ${paperSize.toUpperCase()} PDF.`, "success");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 3-Step Flow Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs print:hidden">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--ink-secondary)]">
          <span><strong className="text-[var(--ink)]">1.</strong> Pick Letter Type & Rules</span>
          <span className="text-[var(--ink-muted)]">·</span>
          <span><strong className="text-[var(--ink)]">2.</strong> Edit Addresses, Body & Signature</span>
          <span className="text-[var(--ink-muted)]">·</span>
          <span><strong className="text-[var(--ink)]">3.</strong> Preview & Export</span>
        </div>
        <span className="text-[11px] text-[var(--ink-muted)]">
          {LAYOUT_MODE_LABELS[rules.layout].label} · {paperSize.toUpperCase()}
        </span>
      </div>

      {errorBanner && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-300 print:hidden">
          {errorBanner}
        </div>
      )}

      {/* Step 1: 12 Letter Type Presets */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--ink)]">12 Rule-Based Letter Templates</h3>
          <span className="text-[11px] text-[var(--ink-muted)]">{activePreset.shortDesc}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {LETTER_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p)}
              className={`min-h-8 rounded-lg border px-2.5 text-[11px] font-medium whitespace-nowrap ${
                presetId === p.id
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Two-Column Editor + Live Paper Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Controls & Signature Studio */}
        <div className="xl:col-span-5 space-y-4 print:hidden">
          {/* Layout Rules & Overrides */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[var(--ink)]">Formatting Rules</h3>
              <button
                type="button"
                onClick={() => setShowMore((m) => !m)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>More options</span>
                {showMore ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(["block", "modified-block", "semi-block"] as LetterLayoutMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    setRules((prev) => ({
                      ...prev,
                      layout: mode,
                      senderAlignment: mode === "modified-block" ? "right" : prev.senderAlignment === "split-letterhead" ? "split-letterhead" : "left",
                      dateAlignment: mode === "modified-block" ? "right" : prev.dateAlignment,
                      indentParagraphs: mode === "semi-block",
                    }))
                  }
                  className={`min-h-8 rounded-md border px-1.5 text-[11px] font-medium ${
                    rules.layout === mode
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {mode === "block" ? "Block" : mode === "modified-block" ? "Mod. Block" : "Semi-Block"}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1 text-[11px]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={rules.showDualAddress} onChange={(e) => setRules((r) => ({ ...r, showDualAddress: e.target.checked }))} />
                <span>Dual / Branch Address</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={rules.showOurRef} onChange={(e) => setRules((r) => ({ ...r, showOurRef: e.target.checked }))} />
                <span>Our Ref</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={rules.showYourRef} onChange={(e) => setRules((r) => ({ ...r, showYourRef: e.target.checked }))} />
                <span>Your Ref</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={rules.showVia} onChange={(e) => setRules((r) => ({ ...r, showVia: e.target.checked }))} />
                <span>VIA / Routing</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={rules.showCc} onChange={(e) => setRules((r) => ({ ...r, showCc: e.target.checked }))} />
                <span>CC / Copy-to</span>
              </label>
            </div>

            {showMore && (
              <div className="grid grid-cols-2 gap-2.5 border-t border-[var(--border-hairline)] pt-3">
                <label>
                  <span className="block mb-1 text-[var(--ink-secondary)]">Sender Alignment</span>
                  <select
                    value={rules.senderAlignment}
                    onChange={(e) => setRules((r) => ({ ...r, senderAlignment: e.target.value as AddressAlignment }))}
                    className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
                  >
                    <option value="left">Left Official</option>
                    <option value="right">Right Modified</option>
                    <option value="split-letterhead">Split Letterhead</option>
                  </select>
                </label>
                <label>
                  <span className="block mb-1 text-[var(--ink-secondary)]">Subject Prefix</span>
                  <select
                    value={rules.subjectPrefix}
                    onChange={(e) => setRules((r) => ({ ...r, subjectPrefix: e.target.value as SubjectPrefix }))}
                    className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
                  >
                    <option value="RE:">RE:</option>
                    <option value="YAH:">YAH:</option>
                    <option value="SUBJECT:">SUBJECT:</option>
                  </select>
                </label>
                <label>
                  <span className="block mb-1 text-[var(--ink-secondary)]">Subject Style</span>
                  <select
                    value={rules.subjectStyle}
                    onChange={(e) => setRules((r) => ({ ...r, subjectStyle: e.target.value as SubjectStyle }))}
                    className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
                  >
                    <option value="bold-underline">Bold + Underline</option>
                    <option value="bold-upper">Bold Uppercase</option>
                    <option value="bold">Bold Only</option>
                  </select>
                </label>
                <label>
                  <span className="block mb-1 text-[var(--ink-secondary)]">Paper & Font</span>
                  <div className="flex gap-1">
                    <select
                      value={paperSize}
                      onChange={(e) => setPaperSize(e.target.value as "a4" | "letter")}
                      className="flex-1 min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 text-xs"
                    >
                      <option value="a4">A4</option>
                      <option value="letter">Letter</option>
                    </select>
                    <select
                      value={rules.font}
                      onChange={(e) => setRules((r) => ({ ...r, font: e.target.value as "serif" | "sans" }))}
                      className="flex-1 min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 text-xs"
                    >
                      <option value="serif">Serif</option>
                      <option value="sans">Sans</option>
                    </select>
                  </div>
                </label>
                <label className="col-span-2 flex items-center gap-2">
                  <span className="text-[var(--ink-secondary)]">Accent Color</span>
                  <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-7 w-12 rounded border border-[var(--border-hairline)]" />
                </label>
              </div>
            )}
          </div>

          {/* Addresses & Metadata */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3 text-xs">
            <h3 className="font-semibold text-[var(--ink)]">Addresses & References</h3>
            <div className="grid grid-cols-2 gap-2">
              <label>
                <span className="block mb-1 text-[var(--ink-secondary)]">Date</span>
                <input type="date" value={letterDate} onChange={(e) => setLetterDate(e.target.value)} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs" />
              </label>
              <label>
                <span className="block mb-1 text-[var(--ink-secondary)]">Sender Name</span>
                <input type="text" value={senderName} onChange={(e) => setSenderName(e.target.value)} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs" />
              </label>
              <label>
                <span className="block mb-1 text-[var(--ink-secondary)]">Title / Role</span>
                <input type="text" value={senderTitle} onChange={(e) => setSenderTitle(e.target.value)} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs" />
              </label>
              <label>
                <span className="block mb-1 text-[var(--ink-secondary)]">Organization (Optional)</span>
                <input type="text" value={senderOrg} onChange={(e) => setSenderOrg(e.target.value)} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs" />
              </label>
            </div>

            {(rules.showOurRef || rules.showYourRef) && (
              <div className="grid grid-cols-2 gap-2">
                {rules.showOurRef && (
                  <label>
                    <span className="block mb-1 text-[var(--ink-secondary)]">Our Ref</span>
                    <input type="text" value={ourRef} onChange={(e) => setOurRef(e.target.value)} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono text-xs" />
                  </label>
                )}
                {rules.showYourRef && (
                  <label>
                    <span className="block mb-1 text-[var(--ink-secondary)]">Your Ref</span>
                    <input type="text" value={yourRef} onChange={(e) => setYourRef(e.target.value)} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono text-xs" />
                  </label>
                )}
              </div>
            )}

            <label className="block">
              <span className="block mb-1 text-[var(--ink-secondary)]">Primary Sender Address</span>
              <textarea rows={2} value={senderPrimaryAddress} onChange={(e) => setSenderPrimaryAddress(e.target.value)} className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-xs" />
            </label>

            {rules.showDualAddress && (
              <label className="block">
                <span className="block mb-1 text-[var(--ink-secondary)]">Secondary / Branch / Postal Address</span>
                <textarea rows={2} value={senderSecondaryAddress} onChange={(e) => setSenderSecondaryAddress(e.target.value)} className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-xs" />
              </label>
            )}

            <label className="block">
              <span className="block mb-1 text-[var(--ink-secondary)]">Sender Contact Line</span>
              <input type="text" value={senderContact} onChange={(e) => setSenderContact(e.target.value)} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs" />
            </label>

            <div className="border-t border-[var(--border-hairline)] pt-2.5 grid grid-cols-2 gap-2">
              <label>
                <span className="block mb-1 text-[var(--ink-secondary)]">Recipient Name / Office</span>
                <input type="text" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs" />
              </label>
              <label>
                <span className="block mb-1 text-[var(--ink-secondary)]">Recipient Organization</span>
                <input type="text" value={recipientOrg} onChange={(e) => setRecipientOrg(e.target.value)} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs" />
              </label>
              <label className="col-span-2">
                <span className="block mb-1 text-[var(--ink-secondary)]">Recipient Address</span>
                <textarea rows={2} value={recipientAddress} onChange={(e) => setRecipientAddress(e.target.value)} className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-xs" />
              </label>
            </div>

            {rules.showVia && (
              <label className="block">
                <span className="block mb-1 text-[var(--ink-secondary)]">VIA / U.F.S. Routing Office</span>
                <textarea rows={2} value={viaText} onChange={(e) => setViaText(e.target.value)} placeholder="Through the Head of Department..." className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-xs" />
              </label>
            )}
          </div>

          {/* Letter Content */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-2.5 text-xs">
            <h3 className="font-semibold text-[var(--ink)]">Letter Content</h3>
            <div className="grid grid-cols-2 gap-2">
              <label>
                <span className="block mb-1 text-[var(--ink-secondary)]">Salutation</span>
                <input type="text" value={salutation} onChange={(e) => setSalutation(e.target.value)} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs" />
              </label>
              <label>
                <span className="block mb-1 text-[var(--ink-secondary)]">Closing</span>
                <input type="text" value={closing} onChange={(e) => setClosing(e.target.value)} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs" />
              </label>
            </div>
            <label className="block">
              <span className="block mb-1 text-[var(--ink-secondary)]">Subject Line</span>
              <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs font-medium" />
            </label>
            <label className="block">
              <span className="block mb-1 text-[var(--ink-secondary)]">Body (blank line = new paragraph)</span>
              <textarea rows={8} value={body} onChange={(e) => setBody(e.target.value)} className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] p-2.5 text-xs leading-relaxed" />
            </label>

            {rules.showCc && (
              <div className="border-t border-[var(--border-hairline)] pt-2.5 space-y-2">
                <span className="font-medium text-[var(--ink-secondary)]">CC / Copy-to Recipients</span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={ccDraft}
                    onChange={(e) => setCcDraft(e.target.value)}
                    placeholder="e.g. Human Resources File"
                    className="flex-1 min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
                  />
                  <button type="button" onClick={addCc} className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[var(--border-strong)] px-2.5 text-xs font-medium">
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
                {ccList.length > 0 && (
                  <ul className="space-y-1">
                    {ccList.map((entry, idx) => (
                      <li key={idx} className="flex items-center justify-between gap-2 rounded bg-[var(--surface-subtle)] px-2 py-1 text-[11px]">
                        <span className="truncate">{idx + 1}. {entry}</span>
                        <button type="button" onClick={() => setCcList((prev) => prev.filter((_, i) => i !== idx))} aria-label="Remove CC">
                          <Trash2 className="h-3 w-3 text-red-600" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Signature & Stamp System */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 space-y-3 text-xs">
            <h3 className="font-semibold text-[var(--ink)]">Signature & Optional Stamp</h3>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { id: "draw", label: "Draw", icon: PenTool },
                  { id: "upload", label: "Upload", icon: ImagePlus },
                  { id: "typed", label: "Typed", icon: Type },
                  { id: "none", label: "None", icon: Eraser },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSigMode(id)}
                  className={`inline-flex min-h-8 items-center justify-center gap-1 rounded-md border text-[11px] font-medium ${
                    sigMode === id
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <Icon className="h-3 w-3" /> {label}
                </button>
              ))}
            </div>

            {sigMode === "draw" && (
              <div className="space-y-2">
                <canvas
                  ref={drawCanvasRef}
                  width={460}
                  height={130}
                  onPointerDown={onPadDown}
                  onPointerMove={onPadMove}
                  onPointerUp={onPadUp}
                  onPointerCancel={onPadUp}
                  className="w-full touch-none rounded-lg border border-dashed border-[var(--border-strong)] bg-white cursor-crosshair"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {INK_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        title={sw.label}
                        onClick={() => setSigInkColor(sw.hex)}
                        className={`h-5 w-5 rounded-full border-2 ${sigInkColor === sw.hex ? "border-sky-500" : "border-[var(--border-hairline)]"}`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                    <input type="range" aria-label="Pen thickness" min={1.2} max={5} step={0.2} value={sigPenWidth} onChange={(e) => setSigPenWidth(Number(e.target.value))} className="w-20 accent-[var(--ink)]" />
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setStrokes((s) => s.slice(0, -1))} disabled={strokes.length === 0} className="inline-flex h-7 items-center gap-1 rounded border border-[var(--border-hairline)] px-2 text-[11px] disabled:opacity-40">
                      <Undo2 className="h-3 w-3" /> Undo
                    </button>
                    <button type="button" onClick={() => setStrokes([])} className="inline-flex h-7 items-center gap-1 rounded border border-[var(--border-hairline)] px-2 text-[11px]">
                      Clear
                    </button>
                  </div>
                </div>
              </div>
            )}

            {sigMode === "upload" && (
              <div className="space-y-2">
                <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-medium hover:bg-[var(--surface-subtle)]">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>Upload Signature Photo / PNG</span>
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => { handleUploadSignature(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                {uploadedRawUrl && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[var(--ink-secondary)]">Paper Background Cleanup</span>
                      <span className="font-mono tabular-nums">{uploadThreshold}</span>
                    </div>
                    <input type="range" min={110} max={250} value={uploadThreshold} onChange={(e) => setUploadThreshold(Number(e.target.value))} className="w-full accent-[var(--ink)]" />
                    {uploadedCleanUrl && (
                      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={uploadedCleanUrl} alt="Cleaned signature preview" className="max-h-16 object-contain" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {sigMode === "typed" && (
              <div className="space-y-2">
                <input type="text" value={typedSigName} onChange={(e) => setTypedSigName(e.target.value)} placeholder="Type signature name" className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs" />
                <div className="flex items-center gap-1.5">
                  {INK_SWATCHES.map((sw) => (
                    <button key={sw.hex} type="button" title={sw.label} onClick={() => setSigInkColor(sw.hex)} className={`h-5 w-5 rounded-full border-2 ${sigInkColor === sw.hex ? "border-sky-500" : "border-[var(--border-hairline)]"}`} style={{ backgroundColor: sw.hex }} />
                  ))}
                </div>
              </div>
            )}

            <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
              <input type="checkbox" checked={showPrintedTitle} onChange={(e) => setShowPrintedTitle(e.target.checked)} />
              <span>Print role & organization below name</span>
            </label>

            {/* Stamp / Seal Toggle */}
            <div className="border-t border-[var(--border-hairline)] pt-2.5 space-y-2">
              <label className="inline-flex items-center gap-1.5 font-medium cursor-pointer">
                <input type="checkbox" checked={stampEnabled} onChange={(e) => setStampEnabled(e.target.checked)} />
                <Stamp className="h-3.5 w-3.5" />
                <span>Add User-Supplied Stamp / Seal</span>
              </label>
              {stampEnabled && (
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" value={stampOrg} onChange={(e) => setStampOrg(e.target.value)} placeholder="Stamp Organization" className="col-span-2 min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs" />
                  <input type="text" value={stampLabel} onChange={(e) => setStampLabel(e.target.value)} placeholder="Center Label" className="min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs" />
                  <select value={stampShape} onChange={(e) => setStampShape(e.target.value as StampShape)} className="min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs">
                    <option value="circle">Circular Seal</option>
                    <option value="rect">Rectangular Stamp</option>
                  </select>
                  <div className="col-span-2 flex items-center gap-1.5">
                    {STAMP_COLORS.map((c) => (
                      <button key={c.hex} type="button" title={c.label} onClick={() => setStampColor(c.hex)} className={`h-5 w-5 rounded-full border-2 ${stampColor === c.hex ? "border-sky-500" : "border-[var(--border-hairline)]"}`} style={{ backgroundColor: c.hex }} />
                    ))}
                    <span className="text-[10px] text-[var(--ink-muted)]">Clearly marked as user-supplied</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Live Paper Preview & Export */}
        <div className="xl:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <span className="text-xs font-medium text-[var(--ink-secondary)]">
              Live {paperSize.toUpperCase()} Print Preview
            </span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => window.print()} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold">
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
              <button type="button" onClick={() => void handleExportPdf()} disabled={exporting} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3.5 text-xs font-semibold text-[var(--canvas)] disabled:opacity-50">
                <Download className="h-3.5 w-3.5" /> {exporting ? "Generating..." : `Export ${paperSize.toUpperCase()} PDF`}
              </button>
            </div>
          </div>

          <article
            className={`mx-auto rounded-lg border border-zinc-300 bg-white text-zinc-900 shadow-lg print:border-0 print:shadow-none ${
              paperSize === "a4" ? "max-w-[794px] min-h-[1000px]" : "max-w-[816px] min-h-[960px]"
            } p-8 sm:p-12 space-y-5 ${rules.font === "serif" ? "font-serif" : "font-sans"}`}
          >
            {/* Split Letterhead Accent */}
            {rules.senderAlignment === "split-letterhead" && (
              <div className="space-y-2 border-b border-zinc-300 pb-3" style={{ borderTop: `4px solid ${accent}`, paddingTop: "10px" }}>
                {senderOrg && (
                  <h2 className="text-lg font-bold tracking-wide uppercase" style={{ color: accent }}>
                    {senderOrg}
                  </h2>
                )}
                <div className="grid grid-cols-2 gap-4 text-[12px] leading-snug text-zinc-700">
                  <div>
                    {splitLines(senderPrimaryAddress).map((l, i) => (
                      <div key={i}>{l}</div>
                    ))}
                  </div>
                  {rules.showDualAddress && (
                    <div className="text-right">
                      {splitLines(senderSecondaryAddress).map((l, i) => (
                        <div key={i}>{l}</div>
                      ))}
                    </div>
                  )}
                </div>
                {senderContact && <p className="text-[11px] text-zinc-500">{senderContact}</p>}
              </div>
            )}

            {/* Block or Right-Aligned Sender */}
            {rules.senderAlignment !== "split-letterhead" && (
              <div className={`text-[12.5px] leading-snug text-zinc-800 ${rules.senderAlignment === "right" ? "text-right" : "text-left"}`}>
                {senderOrg ? (
                  <div className="font-bold uppercase tracking-wide" style={{ color: accent }}>{senderOrg}</div>
                ) : (
                  <div className="font-bold text-zinc-900">{senderName}</div>
                )}
                {splitLines(senderPrimaryAddress).map((l, i) => (
                  <div key={i}>{l}</div>
                ))}
                {rules.showDualAddress &&
                  splitLines(senderSecondaryAddress).map((l, i) => (
                    <div key={`s-${i}`} className="text-zinc-600">{l}</div>
                  ))}
                {senderContact && <div className="mt-1 text-[11.5px] text-zinc-500">{senderContact}</div>}
              </div>
            )}

            {/* REF + Date */}
            <div className={`flex flex-wrap gap-2 text-[12.5px] ${rules.dateAlignment === "right" ? "justify-between" : "flex-col"}`}>
              <div className="space-y-0.5 font-semibold text-zinc-800">
                {rules.showOurRef && ourRef && <div>Our Ref: <span className="font-mono">{ourRef}</span></div>}
                {rules.showYourRef && yourRef && <div>Your Ref: <span className="font-mono">{yourRef}</span></div>}
              </div>
              {displayDate && <div className={rules.dateAlignment === "right" ? "text-right" : "text-left"}>{displayDate}</div>}
            </div>

            {/* Recipient Block */}
            <div className="text-[13px] leading-snug text-zinc-900 break-inside-avoid">
              {recipientName && <div className="font-bold">{recipientName}</div>}
              {recipientTitle && <div>{recipientTitle}</div>}
              {recipientOrg && <div>{recipientOrg}</div>}
              {splitLines(recipientAddress).map((l, i) => (
                <div key={i}>{l}</div>
              ))}
            </div>

            {/* VIA Block */}
            {rules.showVia && viaText.trim() && (
              <div className="text-[12.5px] leading-snug break-inside-avoid">
                <div className="font-bold">VIA / U.F.S.:</div>
                <div className="ps-5">
                  {splitLines(viaText).map((l, i) => (
                    <div key={i}>{l}</div>
                  ))}
                </div>
              </div>
            )}

            {/* Salutation */}
            {salutation && <p className="text-[13.5px]">{salutation}</p>}

            {/* Subject */}
            {subject && (
              <p
                className={`text-[13.5px] font-bold tracking-wide ${
                  rules.subjectStyle === "bold-underline" ? "underline underline-offset-4" : ""
                }`}
                style={{ color: accent }}
              >
                {rules.subjectPrefix} {formattedSubject}
              </p>
            )}

            {/* Body Paragraphs */}
            <div className="space-y-3.5 text-[13.5px] leading-[1.68] text-zinc-800">
              {paragraphs.map((para, i) => (
                <p key={i} className={rules.indentParagraphs ? "indent-8" : ""}>
                  {para}
                </p>
              ))}
            </div>

            {/* Signature & Stamp Block (keep together) */}
            <div className="pt-4 break-inside-avoid space-y-2">
              <p className="text-[13.5px]">{closing}</p>
              <div className="flex flex-wrap items-center gap-8 min-h-[58px]">
                {activeSignatureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={activeSignatureUrl} alt="Signature" className="h-14 max-w-[200px] object-contain" />
                ) : (
                  <div className="h-10 w-40 border-b border-zinc-400" />
                )}
                {stampUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={stampUrl} alt="User-supplied stamp" className={`${stampShape === "circle" ? "h-20 w-20" : "h-14 w-32"} object-contain`} />
                )}
              </div>
              <div className="text-[13px] leading-snug">
                <div className="font-bold text-zinc-900">{senderName}</div>
                {showPrintedTitle && senderTitle && <div className="text-zinc-600">{senderTitle}</div>}
                {showPrintedTitle && senderOrg && <div className="text-zinc-600">{senderOrg}</div>}
              </div>
            </div>

            {/* CC Block */}
            {rules.showCc && ccList.length > 0 && (
              <div className="pt-4 text-[12px] text-zinc-700 break-inside-avoid">
                <div className="font-bold mb-1">CC / c.c.:</div>
                <ol className="list-decimal ps-5 space-y-0.5">
                  {ccList.map((entry, idx) => (
                    <li key={idx}>{entry}</li>
                  ))}
                </ol>
              </div>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
