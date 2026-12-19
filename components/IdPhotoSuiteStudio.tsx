"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileImage,
  Grid,
  Info,
  Paintbrush,
  Printer,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import {
  ID_PHOTO_DISCLAIMER,
  ID_PHOTO_GROUPS,
  ID_PHOTO_MAP,
  type IdPhotoGroupId,
  type IdPhotoToolId,
  getIdPhotoToolsByGroup,
} from "@/lib/idPhotoSuiteCatalog";
import {
  ID_BG_SWATCHES,
  SHEET_PAPERS,
  type BrushMode,
  type IdUnit,
  type PhotoQualityReport,
  type SheetPaperId,
  analyzePhotoQuality,
  buildAutoBgMask,
  buildCroppedBaseFrame,
  canvasToBlob,
  compositePortraitCanvas,
  computeSheetGrid,
  exportPrintSheetPdf,
  loadHtmlImage,
  mmToPx,
  mmToUnit,
  paintBrushStroke,
  renderPrintSheetCanvas,
  unitToMm,
} from "@/lib/idPhotoEngine";
import { formatBytes, triggerDownload } from "@/lib/utils";
import type { ScanGatePhase } from "./ScanGateOverlay";

interface IdPhotoSuiteStudioProps {
  locale: Locale;
  activeIdPhotoTool: IdPhotoToolId;
  onSelectIdPhotoTool: (toolId: IdPhotoToolId) => void;
  onRunScan: (phase: ScanGatePhase, label: string, onComplete?: () => void) => void;
  onNotify: (text: string, kind?: "info" | "success" | "error") => void;
  autoDownload: boolean;
}

interface ExportLogItem {
  id: string;
  name: string;
  size: number;
  url: string;
  time: string;
}

const UI_COPY: Record<
  Locale,
  {
    eyebrow: string;
    heading: string;
    uploadTitle: string;
    uploadHint: string;
    replaceBtn: string;
    clearBtn: string;
    dimensions: string;
    unit: string;
    width: string;
    height: string;
    dpi: string;
    framing: string;
    zoom: string;
    panX: string;
    panY: string;
    resetCrop: string;
    faceGuide: string;
    bgSwap: string;
    enableBg: string;
    tolerance: string;
    brushMode: string;
    brushErase: string;
    brushRestore: string;
    brushSize: string;
    resetMask: string;
    sheetSetup: string;
    paperSize: string;
    copies: string;
    spacing: string;
    margin: string;
    cutMarks: string;
    borderLine: string;
    exportPortraitJpg: string;
    exportPortraitPng: string;
    exportSheetPng: string;
    exportSheetPdf: string;
    printNow: string;
    qualityTitle: string;
    qualitySubtitle: string;
    noFileYet: string;
    recentExports: string;
    visaPreset: string;
    capacityLabel: string;
    printNote: string;
    overallPass: string;
    overallWarn: string;
    overallFail: string;
    metricLabels: Record<"dpi" | "resolution" | "aspect" | "brightness" | "sharpness", string>;
    brushHint: string;
  }
> = {
  en: {
    eyebrow: "Module 3 · Deterministic Client-Side · Zero AI",
    heading: "Passport & ID Photo Studio",
    uploadTitle: "Drop or select a portrait photo",
    uploadHint: "JPG, PNG, or WEBP · Processed strictly inside your browser",
    replaceBtn: "Change Photo",
    clearBtn: "Remove",
    dimensions: "Output Dimensions",
    unit: "Unit",
    width: "Width",
    height: "Height",
    dpi: "DPI",
    framing: "Manual Framing & Alignment",
    zoom: "Zoom",
    panX: "Horizontal Pan",
    panY: "Vertical Pan",
    resetCrop: "Reset Framing",
    faceGuide: "Face Guide",
    bgSwap: "Solid Background & Touch-Up Brush",
    enableBg: "Replace Background (Border Flood-Fill)",
    tolerance: "Color Tolerance",
    brushMode: "Manual Brush",
    brushErase: "Erase BG",
    brushRestore: "Restore Photo",
    brushSize: "Brush Size",
    resetMask: "Re-run Auto Fill",
    sheetSetup: "Print Sheet Layout",
    paperSize: "Paper Size",
    copies: "Copies",
    spacing: "Gap (mm)",
    margin: "Margin (mm)",
    cutMarks: "Corner Cut Marks",
    borderLine: "Thin Border Line",
    exportPortraitJpg: "Download Photo (JPG)",
    exportPortraitPng: "Download Photo (PNG)",
    exportSheetPng: "Download Sheet (PNG)",
    exportSheetPdf: "Download Print PDF",
    printNow: "Print Sheet (window.print)",
    qualityTitle: "Mathematical Photo Quality Check (No AI)",
    qualitySubtitle: "Deterministic DPI, resolution, aspect ratio, brightness, and Laplacian blur checks.",
    noFileYet: "Upload a portrait photo above to preview live framing, background fill, print sheets, and quality metrics.",
    recentExports: "Recent Exports",
    visaPreset: "Visa Size",
    capacityLabel: "Fits up to",
    printNote: "In your browser print dialog, set Scale to 100% (Actual Size) and Margins to None for exact millimeter sizing.",
    overallPass: "Ready for print formatting",
    overallWarn: "Review highlighted checks",
    overallFail: "Needs a clearer or larger photo",
    metricLabels: {
      dpi: "Effective DPI",
      resolution: "Image Resolution",
      aspect: "Aspect Ratio Match",
      brightness: "Mean Brightness",
      sharpness: "Sharpness (Laplacian Var.)",
    },
    brushHint: "Drag directly on the portrait preview to erase leftover background or restore subject edges.",
  },
  sw: {
    eyebrow: "Moduli 3 · Kihisabati Ndani ya Kivinjari · Bila AI",
    heading: "Studio ya Picha za Pasipoti & ID",
    uploadTitle: "Weka au chagua picha ya uso",
    uploadHint: "JPG, PNG au WEBP · Huchakatwa ndani ya kifaa chako pekee",
    replaceBtn: "Badili Picha",
    clearBtn: "Ondoa",
    dimensions: "Vipimo vya Picha",
    unit: "Kipimo",
    width: "Upana",
    height: "Urefu",
    dpi: "DPI",
    framing: "Mpangilio & Mwongozo wa Uso",
    zoom: "Kuza",
    panX: "Sogeza Kushoto/Kulia",
    panY: "Sogeza Juu/Chini",
    resetCrop: "Rejesha Mpangilio",
    faceGuide: "Mwongozo wa Uso",
    bgSwap: "Rangi ya Nyuma & Brashi ya Mkono",
    enableBg: "Badili Rangi ya Nyuma (Solid Fill)",
    tolerance: "Kiwango cha Rangi (Tolerance)",
    brushMode: "Brashi ya Mkono",
    brushErase: "Futa Nyuma",
    brushRestore: "Rejesha Picha",
    brushSize: "Ukubwa wa Brashi",
    resetMask: "Rudia Auto Fill",
    sheetSetup: "Mpangilio wa Karatasi ya Print",
    paperSize: "Ukubwa wa Karatasi",
    copies: "Nakala",
    spacing: "Nafasi (mm)",
    margin: "Mpaka (mm)",
    cutMarks: "Alama za Kukata",
    borderLine: "Mstari wa Mpaka",
    exportPortraitJpg: "Pakua Picha (JPG)",
    exportPortraitPng: "Pakua Picha (PNG)",
    exportSheetPng: "Pakua Karatasi (PNG)",
    exportSheetPdf: "Pakua Print PDF",
    printNow: "Chapisha Sasa (window.print)",
    qualityTitle: "Ukaguzi wa Ubora (Kihisabati — Bila AI)",
    qualitySubtitle: "Inapima DPI, piksel, uwiano, mwanga na ukali (Laplacian variance).",
    noFileYet: "Pakia picha ya uso hapo juu kuona hakikisho la vipimo, rangi ya nyuma, karatasi na ubora.",
    recentExports: "Faili Zilizopakuliwa",
    visaPreset: "Ukubwa wa Visa",
    capacityLabel: "Inaenea hadi",
    printNote: "Kwenye dirisha la kuchapisha, chagua Scale 100% (Actual Size) na Margins None kwa vipimo halisi.",
    overallPass: "Tayari kwa kuchapisha",
    overallWarn: "Kagua vipimo vilivyotiwa alama",
    overallFail: "Inahitaji picha kubwa au kali zaidi",
    metricLabels: {
      dpi: "DPI Halisi",
      resolution: "Ukubwa wa Piksel",
      aspect: "Uwiano wa Picha",
      brightness: "Wastani wa Mwanga",
      sharpness: "Ukali (Laplacian Var.)",
    },
    brushHint: "Chora moja kwa moja kwenye picha kufuta rangi ya nyuma iliyobaki au kurejesha sehemu ya mwili.",
  },
  fr: {
    eyebrow: "Module 3 · Traitement local déterministe · Sans IA",
    heading: "Studio Photo Passeport & ID",
    uploadTitle: "Déposez ou choisissez un portrait",
    uploadHint: "JPG, PNG ou WEBP · Traité exclusivement dans votre navigateur",
    replaceBtn: "Changer de photo",
    clearBtn: "Retirer",
    dimensions: "Dimensions de sortie",
    unit: "Unité",
    width: "Largeur",
    height: "Hauteur",
    dpi: "DPI",
    framing: "Cadrage manuel & alignement",
    zoom: "Zoom",
    panX: "Déplacement X",
    panY: "Déplacement Y",
    resetCrop: "Réinitialiser",
    faceGuide: "Guide visage",
    bgSwap: "Fond uni & pinceau manuel",
    enableBg: "Remplacer le fond (Remplissage bords)",
    tolerance: "Tolérance couleur",
    brushMode: "Pinceau manuel",
    brushErase: "Effacer fond",
    brushRestore: "Restaurer sujet",
    brushSize: "Taille pinceau",
    resetMask: "Relancer auto",
    sheetSetup: "Mise en page planche",
    paperSize: "Format papier",
    copies: "Copies",
    spacing: "Espacement (mm)",
    margin: "Marge (mm)",
    cutMarks: "Traits de coupe",
    borderLine: "Fine bordure",
    exportPortraitJpg: "Télécharger photo (JPG)",
    exportPortraitPng: "Télécharger photo (PNG)",
    exportSheetPng: "Télécharger planche (PNG)",
    exportSheetPdf: "Télécharger PDF impression",
    printNow: "Imprimer (window.print)",
    qualityTitle: "Contrôle qualité mathématique (Sans IA)",
    qualitySubtitle: "Mesures déterministes : DPI, résolution, ratio, luminosité et netteté (Laplacien).",
    noFileYet: "Importez un portrait ci-dessus pour prévisualiser le cadrage, le fond, la planche et le contrôle qualité.",
    recentExports: "Exports récents",
    visaPreset: "Format Visa",
    capacityLabel: "Capacité max",
    printNote: "Dans la fenêtre d'impression, choisissez Échelle 100 % (Taille réelle) et Marges : Aucune.",
    overallPass: "Prêt pour l'impression",
    overallWarn: "Vérifiez les points signalés",
    overallFail: "Photo plus grande ou plus nette requise",
    metricLabels: {
      dpi: "DPI effectif",
      resolution: "Résolution",
      aspect: "Correspondance ratio",
      brightness: "Luminosité moyenne",
      sharpness: "Netteté (Var. Laplacienne)",
    },
    brushHint: "Faites glisser sur le portrait pour effacer le fond restant ou restaurer les contours.",
  },
};

export function IdPhotoSuiteStudio({
  locale,
  activeIdPhotoTool,
  onSelectIdPhotoTool,
  onRunScan,
  onNotify,
  autoDownload,
}: IdPhotoSuiteStudioProps) {
  const t = UI_COPY[locale];
  const toolDef = ID_PHOTO_MAP[activeIdPhotoTool];
  const activeGroup: IdPhotoGroupId = toolDef.group;
  const groupTools = useMemo(() => getIdPhotoToolsByGroup(activeGroup), [activeGroup]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const portraitCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sheetCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const maskRef = useRef<Uint8Array | null>(null);
  const isPaintingRef = useRef(false);

  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string>("portrait");
  const [unit, setUnit] = useState<IdUnit>("mm");
  const [widthMm, setWidthMm] = useState<number>(toolDef.defaultWidthMm);
  const [heightMm, setHeightMm] = useState<number>(toolDef.defaultHeightMm);
  const [dpi, setDpi] = useState<number>(300);

  const [zoom, setZoom] = useState<number>(1.08);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(-10);
  const [showFaceGuide, setShowFaceGuide] = useState<boolean>(true);

  const [enableBgReplace, setEnableBgReplace] = useState<boolean>(false);
  const [bgColor, setBgColor] = useState<string>("#ffffff");
  const [tolerance, setTolerance] = useState<number>(36);
  const [brushMode, setBrushMode] = useState<BrushMode>("erase");
  const [brushSize, setBrushSize] = useState<number>(20);
  const [maskVersion, setMaskVersion] = useState<number>(0);

  const [paper, setPaper] = useState<SheetPaperId>("a4");
  const [copies, setCopies] = useState<number>(8);
  const [spacingMm, setSpacingMm] = useState<number>(4);
  const [marginMm, setMarginMm] = useState<number>(10);
  const [cutMarks, setCutMarks] = useState<boolean>(true);
  const [borderLine, setBorderLine] = useState<boolean>(true);

  const [qualityReport, setQualityReport] = useState<PhotoQualityReport | null>(null);
  const [exportsLog, setExportsLog] = useState<ExportLogItem[]>([]);
  const [printPreviewUrl, setPrintPreviewUrl] = useState<string | null>(null);

  const handleSelectTool = useCallback(
    (nextId: IdPhotoToolId) => {
      onSelectIdPhotoTool(nextId);
      const nextDef = ID_PHOTO_MAP[nextId];
      if (nextDef.group === "id-makers") {
        setWidthMm(nextDef.defaultWidthMm);
        setHeightMm(nextDef.defaultHeightMm);
        if (imgRef.current) {
          setQualityReport(analyzePhotoQuality(imgRef.current, nextDef.defaultWidthMm, nextDef.defaultHeightMm, dpi));
        }
      }
      if (nextId === "id-bg-color-changer") setEnableBgReplace(true);
      if (nextId === "face-position-guide") setShowFaceGuide(true);
      if (nextId === "a4-photo-layout") setPaper("a4");
      if (nextId === "r-layouts-photo") setPaper("4r");
      if (nextId === "multi-photos-page") setCopies(8);
    },
    [dpi, onSelectIdPhotoTool]
  );

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [photoUrl]);

  const recomputeMaskForCurrentFrame = useCallback(() => {
    const img = imgRef.current;
    if (!img) {
      maskRef.current = null;
      return;
    }
    const frame = buildCroppedBaseFrame(img, widthMm, heightMm, dpi, { zoom, offsetX, offsetY }, 560);
    maskRef.current = buildAutoBgMask(frame, tolerance);
    setMaskVersion((v) => v + 1);
  }, [dpi, heightMm, offsetX, offsetY, tolerance, widthMm, zoom]);

  const handleUploadFile = useCallback(
    (file: File | null | undefined) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        onNotify("Please choose a valid JPG, PNG, or WEBP image.", "error");
        return;
      }
      onRunScan("upload", toolDef.scanTexts[locale], async () => {
        try {
          const nextUrl = URL.createObjectURL(file);
          const loaded = await loadHtmlImage(nextUrl);
          imgRef.current = loaded;
          setPhotoUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return nextUrl;
          });
          setPhotoName(file.name.replace(/\.[^.]+$/, "") || "id-photo");
          setQualityReport(analyzePhotoQuality(loaded, widthMm, heightMm, dpi));
          const frame = buildCroppedBaseFrame(loaded, widthMm, heightMm, dpi, { zoom, offsetX, offsetY }, 560);
          maskRef.current = buildAutoBgMask(frame, tolerance);
          setMaskVersion((v) => v + 1);
        } catch {
          onNotify("Could not read this image file.", "error");
        }
      });
    },
    [dpi, heightMm, locale, offsetX, offsetY, onNotify, onRunScan, tolerance, toolDef.scanTexts, widthMm, zoom]
  );

  const handleClearPhoto = useCallback(() => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    imgRef.current = null;
    maskRef.current = null;
    setPhotoUrl(null);
    setQualityReport(null);
    setPrintPreviewUrl(null);
  }, [photoUrl]);

  // Render preview canvases deterministically whenever inputs change
  const sheetMetrics = useMemo(
    () =>
      computeSheetGrid({
        paper,
        photoWidthMm: widthMm,
        photoHeightMm: heightMm,
        copies,
        spacingMm,
        marginMm,
        cutMarks,
        borderLine,
        dpi,
      }),
    [borderLine, copies, cutMarks, dpi, heightMm, marginMm, paper, spacingMm, widthMm]
  );

  const renderCanvases = useCallback(() => {
    const img = imgRef.current;
    const pCanvas = portraitCanvasRef.current;
    if (!img || !pCanvas) return;

    const previewFrame = buildCroppedBaseFrame(img, widthMm, heightMm, dpi, { zoom, offsetX, offsetY }, 560);
    if (!maskRef.current || maskRef.current.length !== previewFrame.width * previewFrame.height) {
      maskRef.current = buildAutoBgMask(previewFrame, tolerance);
    }

    const composited = compositePortraitCanvas(previewFrame, maskRef.current, bgColor, enableBgReplace);
    pCanvas.width = composited.width;
    pCanvas.height = composited.height;
    const pCtx = pCanvas.getContext("2d");
    if (pCtx) {
      pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      pCtx.drawImage(composited, 0, 0);
    }

    const sCanvas = sheetCanvasRef.current;
    if (sCanvas) {
      const { canvas: sheetOut } = renderPrintSheetCanvas(
        composited,
        {
          paper,
          photoWidthMm: widthMm,
          photoHeightMm: heightMm,
          copies,
          spacingMm,
          marginMm,
          cutMarks,
          borderLine,
          dpi,
        },
        96
      );
      sCanvas.width = sheetOut.width;
      sCanvas.height = sheetOut.height;
      const sCtx = sCanvas.getContext("2d");
      if (sCtx) {
        sCtx.clearRect(0, 0, sCanvas.width, sCanvas.height);
        sCtx.drawImage(sheetOut, 0, 0);
      }
    }
  }, [bgColor, borderLine, copies, cutMarks, dpi, enableBgReplace, heightMm, marginMm, paper, spacingMm, tolerance, widthMm, zoom, offsetX, offsetY]);

  useEffect(() => {
    renderCanvases();
  }, [renderCanvases, maskVersion, photoUrl]);

  // Manual touch-up brush on portrait preview canvas
  const handleBrushAtEvent = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!enableBgReplace || !maskRef.current || !portraitCanvasRef.current) return;
      const canvas = portraitCanvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
      const scaledRadius = (brushSize / Math.max(100, rect.width)) * canvas.width;
      paintBrushStroke(maskRef.current, canvas.width, canvas.height, x, y, scaledRadius, brushMode);
      renderCanvases();
    },
    [brushMode, brushSize, enableBgReplace, renderCanvases]
  );

  const buildFullResPortrait = useCallback((): HTMLCanvasElement | null => {
    const img = imgRef.current;
    if (!img) return null;
    const frame = buildCroppedBaseFrame(img, widthMm, heightMm, dpi, { zoom, offsetX, offsetY });
    let finalMask: Uint8Array | null = null;
    if (enableBgReplace) {
      if (maskRef.current && portraitCanvasRef.current) {
        // Upscale edited manual mask deterministically via offscreen canvas (nearest/bilinear)
        const pw = portraitCanvasRef.current.width;
        const ph = portraitCanvasRef.current.height;
        finalMask = new Uint8Array(frame.width * frame.height);
        for (let y = 0; y < frame.height; y++) {
          const sy = Math.min(ph - 1, Math.floor((y / frame.height) * ph));
          for (let x = 0; x < frame.width; x++) {
            const sx = Math.min(pw - 1, Math.floor((x / frame.width) * pw));
            finalMask[y * frame.width + x] = maskRef.current[sy * pw + sx];
          }
        }
      } else {
        finalMask = buildAutoBgMask(frame, tolerance);
      }
    }
    return compositePortraitCanvas(frame, finalMask, bgColor, enableBgReplace);
  }, [bgColor, dpi, enableBgReplace, heightMm, offsetX, offsetY, tolerance, widthMm, zoom]);

  const recordExport = useCallback(
    (name: string, blob: Blob) => {
      const url = URL.createObjectURL(blob);
      const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setExportsLog((prev) => [{ id: `${Date.now()}-${name}`, name, size: blob.size, url, time }, ...prev].slice(0, 6));
      if (autoDownload) {
        triggerDownload(url, name);
      }
      onNotify(`${name} (${formatBytes(blob.size)})`, "success");
    },
    [autoDownload, onNotify]
  );

  const handleExportPortrait = useCallback(
    (fmt: "jpeg" | "png") => {
      if (!imgRef.current) return;
      onRunScan("download", toolDef.scanTexts[locale], async () => {
        const full = buildFullResPortrait();
        if (!full) return;
        const blob = await canvasToBlob(full, fmt);
        const ext = fmt === "jpeg" ? "jpg" : "png";
        recordExport(`${photoName}-${Math.round(widthMm)}x${Math.round(heightMm)}mm-${dpi}dpi.${ext}`, blob);
      });
    },
    [buildFullResPortrait, dpi, heightMm, locale, onRunScan, photoName, recordExport, toolDef.scanTexts, widthMm]
  );

  const handleExportSheet = useCallback(
    (fmt: "png" | "pdf") => {
      if (!imgRef.current) return;
      onRunScan("download", toolDef.scanTexts[locale], async () => {
        const full = buildFullResPortrait();
        if (!full) return;
        const sheetOpts = {
          paper,
          photoWidthMm: widthMm,
          photoHeightMm: heightMm,
          copies,
          spacingMm,
          marginMm,
          cutMarks,
          borderLine,
          dpi,
        };
        if (fmt === "pdf") {
          const blob = await exportPrintSheetPdf(full, sheetOpts);
          recordExport(`${photoName}-${paper}-${sheetMetrics.placed}x.pdf`, blob);
        } else {
          const { canvas } = renderPrintSheetCanvas(full, sheetOpts, Math.min(300, Math.max(150, dpi)));
          const blob = await canvasToBlob(canvas, "png");
          recordExport(`${photoName}-${paper}-${sheetMetrics.placed}x.png`, blob);
        }
      });
    },
    [
      borderLine,
      buildFullResPortrait,
      copies,
      cutMarks,
      dpi,
      heightMm,
      locale,
      marginMm,
      onRunScan,
      paper,
      photoName,
      recordExport,
      sheetMetrics.placed,
      spacingMm,
      toolDef.scanTexts,
      widthMm,
    ]
  );

  const handlePrintNow = useCallback(() => {
    if (!imgRef.current) return;
    onRunScan("convert", t.printNow, () => {
      const full = buildFullResPortrait();
      if (!full) return;
      const { canvas } = renderPrintSheetCanvas(
        full,
        {
          paper,
          photoWidthMm: widthMm,
          photoHeightMm: heightMm,
          copies,
          spacingMm,
          marginMm,
          cutMarks,
          borderLine,
          dpi,
        },
        150
      );
      setPrintPreviewUrl(canvas.toDataURL("image/png"));
      window.setTimeout(() => {
        window.print();
      }, 220);
    });
  }, [borderLine, buildFullResPortrait, copies, cutMarks, dpi, heightMm, marginMm, onRunScan, paper, spacingMm, t.printNow, widthMm]);

  const updateDimension = (axis: "w" | "h", raw: string) => {
    const num = Number(raw);
    if (!Number.isFinite(num) || num <= 0) return;
    const mm = Math.max(10, Math.min(300, unitToMm(num, unit, dpi)));
    const nextW = axis === "w" ? mm : widthMm;
    const nextH = axis === "h" ? mm : heightMm;
    if (axis === "w") setWidthMm(nextW);
    else setHeightMm(nextH);
    if (imgRef.current) {
      setQualityReport(analyzePhotoQuality(imgRef.current, nextW, nextH, dpi));
    }
  };

  const outPxW = mmToPx(widthMm, dpi);
  const outPxH = mmToPx(heightMm, dpi);
  const paperSpec = SHEET_PAPERS[paper];
  const isSheetFocused = activeGroup === "print-verify" && activeIdPhotoTool !== "photo-quality-checker";
  const isQualityFocused = activeIdPhotoTool === "photo-quality-checker";

  return (
    <section className="space-y-6">
      {/* Dedicated @media print layout for accurate physical paper size printing */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #naga-id-print-area,
          #naga-id-print-area * {
            visibility: visible !important;
          }
          #naga-id-print-area {
            position: fixed !important;
            inset: 0 !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
            z-index: 99999 !important;
          }
          #naga-id-print-area img {
            width: ${paperSpec.widthMm}mm !important;
            height: ${paperSpec.heightMm}mm !important;
            max-width: none !important;
            max-height: none !important;
            object-fit: contain !important;
          }
          @page {
            size: ${paperSpec.widthMm}mm ${paperSpec.heightMm}mm;
            margin: 0;
          }
        }
      `}</style>

      {printPreviewUrl && (
        <div id="naga-id-print-area" className="hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={printPreviewUrl} alt="ID Photo Print Sheet" />
        </div>
      )}

      {/* Header & Mandatory Disclaimer */}
      <div className="space-y-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              {t.eyebrow}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[var(--ink)] sm:text-3xl">
              {t.heading}
            </h2>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1 text-[11px] font-medium text-[var(--ink-secondary)]">
            <ShieldCheck className="h-3.5 w-3.5" />
            15 Tools · 100% Local
          </span>
        </div>

        {/* Mandatory localized legal & accuracy disclaimer */}
        <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink)]" />
          <p>{ID_PHOTO_DISCLAIMER[locale]}</p>
        </div>
      </div>

      {/* Wrapped Sub-group Tabs (NO horizontal scrolling) */}
      <div className="space-y-2.5 border-y border-[var(--border-hairline)] py-3">
        <div className="grid grid-cols-1 gap-1.5 sm:flex sm:flex-wrap">
          {ID_PHOTO_GROUPS.map((group) => {
            const active = group.id === activeGroup;
            const count = getIdPhotoToolsByGroup(group.id).length;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => {
                  const first = getIdPhotoToolsByGroup(group.id)[0];
                  if (first) handleSelectTool(first.id);
                }}
                className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition-colors sm:text-center ${
                  active
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                }`}
              >
                {group.labels[locale]} ({count})
              </button>
            );
          })}
        </div>

        {/* Wrapped Tool Buttons */}
        <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
          {groupTools.map((item) => {
            const isActive = item.id === activeIdPhotoTool;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTool(item.id)}
                className={`whitespace-nowrap rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink)] ring-1 ring-[var(--ink)]"
                    : "border-[var(--border-hairline)] bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                }`}
              >
                {item.labels[locale]}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[var(--ink-muted)]">{toolDef.summaries[locale]}</p>
      </div>

      {/* Upload Drop Area */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(e) => {
          handleUploadFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {!photoUrl ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleUploadFile(e.dataTransfer.files?.[0]);
          }}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-14 text-center transition-colors hover:bg-[var(--surface-subtle)]"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)] transition-transform group-hover:scale-105">
            <Upload className="h-5 w-5" />
          </div>
          <p className="mt-4 text-sm font-semibold text-[var(--ink)]">{t.uploadTitle}</p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">{t.uploadHint}</p>
          <p className="mt-3 text-[11px] text-[var(--ink-muted)]">{t.noFileYet}</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          {/* LEFT: Live Interactive Portrait Canvas + Optional Sheet Preview */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                <FileImage className="h-4 w-4" />
                <span className="max-w-[200px] truncate font-medium text-[var(--ink)]">{photoName}</span>
                <span className="text-[var(--ink-muted)]">
                  · {widthMm.toFixed(1)}×{heightMm.toFixed(1)} mm ({outPxW}×{outPxH} px @ {dpi} DPI)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  {t.replaceBtn}
                </button>
                <button
                  type="button"
                  onClick={handleClearPhoto}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-red-500"
                >
                  <Trash2 className="h-3 w-3" />
                  {t.clearBtn}
                </button>
              </div>
            </div>

            {/* Portrait Editor Canvas with Manual Face Guide Overlay */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  {toolDef.labels[locale]}
                </span>
                <button
                  type="button"
                  onClick={() => setShowFaceGuide((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)]"
                >
                  {showFaceGuide ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {t.faceGuide}
                </button>
              </div>

              <div className="relative mx-auto w-full max-w-[360px] overflow-hidden rounded-xl border border-[var(--border-strong)] bg-white shadow-sm">
                <canvas
                  ref={portraitCanvasRef}
                  onPointerDown={(e) => {
                    if (!enableBgReplace) return;
                    isPaintingRef.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    handleBrushAtEvent(e);
                  }}
                  onPointerMove={(e) => {
                    if (!isPaintingRef.current) return;
                    handleBrushAtEvent(e);
                  }}
                  onPointerUp={() => {
                    isPaintingRef.current = false;
                  }}
                  onPointerCancel={() => {
                    isPaintingRef.current = false;
                  }}
                  className={`block h-auto w-full touch-none select-none ${
                    enableBgReplace ? "cursor-crosshair" : "cursor-default"
                  }`}
                />

                {/* Manual SVG Face Position Guide Overlay (non-blocking pointer events) */}
                {showFaceGuide && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    {/* Crown / top head margin line */}
                    <line x1="8" y1="12" x2="92" y2="12" stroke="rgba(14,165,233,0.8)" strokeWidth="0.6" strokeDasharray="2.5 2" />
                    {/* Eye line */}
                    <line x1="8" y1="45" x2="92" y2="45" stroke="rgba(16,185,129,0.85)" strokeWidth="0.6" strokeDasharray="2 2" />
                    {/* Chin line */}
                    <line x1="8" y1="74" x2="92" y2="74" stroke="rgba(14,165,233,0.8)" strokeWidth="0.6" strokeDasharray="2.5 2" />
                    {/* Center axis */}
                    <line x1="50" y1="4" x2="50" y2="96" stroke="rgba(100,116,139,0.5)" strokeWidth="0.5" strokeDasharray="2 2" />
                    {/* Head oval */}
                    <ellipse
                      cx="50"
                      cy="44"
                      rx="26"
                      ry="31"
                      fill="none"
                      stroke="rgba(15,23,42,0.7)"
                      strokeWidth="0.8"
                      strokeDasharray="3 2"
                    />
                  </svg>
                )}
              </div>

              {enableBgReplace && (
                <p className="mt-2.5 text-center text-[11px] text-[var(--ink-muted)]">{t.brushHint}</p>
              )}
            </div>

            {/* Print Sheet Live Preview */}
            <div className={`rounded-2xl border bg-[var(--surface)] p-4 ${isSheetFocused ? "border-[var(--ink)]" : "border-[var(--border-hairline)]"}`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                  <Grid className="h-4 w-4 text-[var(--ink-muted)]" />
                  <span>{paperSpec.label}</span>
                </div>
                <span className="text-[11px] text-[var(--ink-muted)]">
                  {sheetMetrics.placed} / {sheetMetrics.maxCapacity} ({sheetMetrics.cols}×{sheetMetrics.rows})
                </span>
              </div>
              <div className="mx-auto max-w-[380px] overflow-hidden rounded-lg border border-[var(--border-strong)] bg-white p-2 shadow-sm">
                <canvas ref={sheetCanvasRef} className="block h-auto w-full" />
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--ink-muted)]">{t.printNote}</p>
            </div>
          </div>

          {/* RIGHT: Controls & Mathematical Quality Checker */}
          <div className="space-y-4">
            {/* Quality Report Card (prominent when quality checker selected or always accessible) */}
            {qualityReport && (
              <div
                className={`rounded-2xl border bg-[var(--surface)] p-4 ${
                  isQualityFocused ? "border-[var(--ink)]" : "border-[var(--border-hairline)]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink)]">
                      {t.qualityTitle}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">{t.qualitySubtitle}</p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      qualityReport.overall === "pass"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : qualityReport.overall === "warn"
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-red-500/15 text-red-700 dark:text-red-300"
                    }`}
                  >
                    {qualityReport.overall === "pass" ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <AlertCircle className="h-3 w-3" />
                    )}
                    {qualityReport.overall === "pass"
                      ? t.overallPass
                      : qualityReport.overall === "warn"
                        ? t.overallWarn
                        : t.overallFail}
                  </span>
                </div>

                <div className="mt-3 divide-y divide-[var(--border-hairline)]">
                  {qualityReport.metrics.map((m) => (
                    <div key={m.key} className="flex items-center justify-between py-2 text-xs">
                      <span className="text-[var(--ink-secondary)]">{t.metricLabels[m.key]}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-[var(--ink)]">{m.valueLabel}</span>
                        <span className="hidden text-[10px] text-[var(--ink-muted)] sm:inline">({m.targetLabel})</span>
                        <span
                          className={`h-2 w-2 rounded-full ${
                            m.status === "pass"
                              ? "bg-emerald-500"
                              : m.status === "warn"
                                ? "bg-amber-500"
                                : "bg-red-500"
                          }`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dimensions & Units */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink)]">
                  {t.dimensions}
                </h3>
                {activeIdPhotoTool === "visa-photo-maker" && (
                  <div className="flex gap-1">
                    {[
                      { label: "51×51 mm (2×2\")", w: 51, h: 51 },
                      { label: "35×45 mm", w: 35, h: 45 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setWidthMm(preset.w);
                          setHeightMm(preset.h);
                          if (imgRef.current) {
                            setQualityReport(analyzePhotoQuality(imgRef.current, preset.w, preset.h, dpi));
                          }
                        }}
                        className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink)] hover:border-[var(--border-strong)]"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">{t.unit}</span>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as IdUnit)}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1.5 text-xs text-[var(--ink)]"
                  >
                    <option value="mm">mm</option>
                    <option value="cm">cm</option>
                    <option value="in">inch</option>
                    <option value="px">px</option>
                  </select>
                </label>

                <label className="space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">{t.width} ({unit})</span>
                  <input
                    type="number"
                    step={unit === "px" ? 1 : 0.1}
                    value={mmToUnit(widthMm, unit, dpi)}
                    onChange={(e) => updateDimension("w", e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1.5 text-xs text-[var(--ink)]"
                  />
                </label>

                <label className="space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">{t.height} ({unit})</span>
                  <input
                    type="number"
                    step={unit === "px" ? 1 : 0.1}
                    value={mmToUnit(heightMm, unit, dpi)}
                    onChange={(e) => updateDimension("h", e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1.5 text-xs text-[var(--ink)]"
                  />
                </label>

                <label className="space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">{t.dpi}</span>
                  <select
                    value={dpi}
                    onChange={(e) => {
                      const nextDpi = Number(e.target.value);
                      setDpi(nextDpi);
                      if (imgRef.current) {
                        setQualityReport(analyzePhotoQuality(imgRef.current, widthMm, heightMm, nextDpi));
                      }
                    }}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1.5 text-xs text-[var(--ink)]"
                  >
                    <option value={150}>150 DPI</option>
                    <option value={300}>300 DPI</option>
                    <option value={600}>600 DPI</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Manual Framing Controls */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink)]">
                  {t.framing}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1.08);
                    setOffsetX(0);
                    setOffsetY(-10);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  <RotateCcw className="h-3 w-3" />
                  {t.resetCrop}
                </button>
              </div>

              <div className="space-y-2.5">
                <label className="block text-[11px]">
                  <div className="mb-1 flex justify-between text-[var(--ink-secondary)]">
                    <span>{t.zoom}</span>
                    <span className="font-mono">{zoom.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={2.6}
                    step={0.02}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-[var(--ink)]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-[11px]">
                    <div className="mb-1 flex justify-between text-[var(--ink-secondary)]">
                      <span>{t.panX}</span>
                      <span className="font-mono">{offsetX}%</span>
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={offsetX}
                      onChange={(e) => setOffsetX(Number(e.target.value))}
                      className="w-full accent-[var(--ink)]"
                    />
                  </label>
                  <label className="block text-[11px]">
                    <div className="mb-1 flex justify-between text-[var(--ink-secondary)]">
                      <span>{t.panY}</span>
                      <span className="font-mono">{offsetY}%</span>
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={offsetY}
                      onChange={(e) => setOffsetY(Number(e.target.value))}
                      className="w-full accent-[var(--ink)]"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Background Color Changer + Manual Brush (No AI) */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink)]">
                  {t.bgSwap}
                </h3>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--ink)]">
                  <input
                    type="checkbox"
                    checked={enableBgReplace}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setEnableBgReplace(next);
                      if (next) recomputeMaskForCurrentFrame();
                    }}
                    className="h-3.5 w-3.5 accent-[var(--ink)]"
                  />
                  {t.enableBg}
                </label>
              </div>

              {enableBgReplace && (
                <div className="mt-3 space-y-3 border-t border-[var(--border-hairline)] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {ID_BG_SWATCHES.map((sw) => (
                      <button
                        key={sw.color}
                        type="button"
                        title={sw.label}
                        onClick={() => setBgColor(sw.color)}
                        className={`h-7 w-7 rounded-full border transition-transform ${
                          bgColor.toLowerCase() === sw.color.toLowerCase()
                            ? "scale-110 border-[var(--ink)] ring-2 ring-[var(--ink)]/30"
                            : "border-[var(--border-strong)]"
                        }`}
                        style={{ backgroundColor: sw.color }}
                      />
                    ))}
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="h-7 w-10 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent p-0.5"
                      aria-label="Custom background color"
                    />
                  </div>

                  <label className="block text-[11px]">
                    <div className="mb-1 flex justify-between text-[var(--ink-secondary)]">
                      <span>{t.tolerance}</span>
                      <span className="font-mono">{tolerance}</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={95}
                      value={tolerance}
                      onChange={(e) => {
                        const nextTol = Number(e.target.value);
                        setTolerance(nextTol);
                        if (imgRef.current) {
                          const frame = buildCroppedBaseFrame(
                            imgRef.current,
                            widthMm,
                            heightMm,
                            dpi,
                            { zoom, offsetX, offsetY },
                            560
                          );
                          maskRef.current = buildAutoBgMask(frame, nextTol);
                          setMaskVersion((v) => v + 1);
                        }
                      }}
                      className="w-full accent-[var(--ink)]"
                    />
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setBrushMode("erase")}
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                          brushMode === "erase"
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                            : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                        }`}
                      >
                        <Eraser className="h-3.5 w-3.5" />
                        {t.brushErase}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBrushMode("restore")}
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                          brushMode === "restore"
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                            : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                        }`}
                      >
                        <Paintbrush className="h-3.5 w-3.5" />
                        {t.brushRestore}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={recomputeMaskForCurrentFrame}
                      className="text-[11px] text-[var(--ink-muted)] underline hover:text-[var(--ink)]"
                    >
                      {t.resetMask}
                    </button>
                  </div>

                  <label className="block text-[11px]">
                    <div className="mb-1 flex justify-between text-[var(--ink-secondary)]">
                      <span>{t.brushSize}</span>
                      <span className="font-mono">{brushSize} px</span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={64}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-full accent-[var(--ink)]"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Print Sheet Setup */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink)]">
                  {t.sheetSetup}
                </h3>
                <span className="text-[11px] text-[var(--ink-muted)]">
                  {t.capacityLabel} {sheetMetrics.maxCapacity}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="col-span-2 space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">{t.paperSize}</span>
                  <select
                    value={paper}
                    onChange={(e) => setPaper(e.target.value as SheetPaperId)}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1.5 text-xs text-[var(--ink)]"
                  >
                    {(Object.keys(SHEET_PAPERS) as SheetPaperId[]).map((id) => (
                      <option key={id} value={id}>
                        {SHEET_PAPERS[id].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">{t.copies}</span>
                  <select
                    value={copies}
                    onChange={(e) => setCopies(Number(e.target.value))}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1.5 text-xs text-[var(--ink)]"
                  >
                    {[2, 4, 6, 8, 12, 16, 20, 24, 32].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-[11px]">
                  <span className="text-[var(--ink-muted)]">{t.spacing}</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={spacingMm}
                    onChange={(e) => setSpacingMm(Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1.5 text-xs text-[var(--ink)]"
                  />
                </label>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--ink-secondary)]">
                <label className="inline-flex items-center gap-1.5">
                  <span className="text-[11px] text-[var(--ink-muted)]">{t.margin}:</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={marginMm}
                    onChange={(e) => setMarginMm(Math.max(0, Math.min(30, Number(e.target.value) || 0)))}
                    className="w-16 rounded border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 py-1 text-xs text-[var(--ink)]"
                  />
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={cutMarks}
                    onChange={(e) => setCutMarks(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--ink)]"
                  />
                  {t.cutMarks}
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={borderLine}
                    onChange={(e) => setBorderLine(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--ink)]"
                  />
                  {t.borderLine}
                </label>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleExportPortrait("jpeg")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <Download className="h-3.5 w-3.5" />
                {t.exportPortraitJpg}
              </button>
              <button
                type="button"
                onClick={() => handleExportPortrait("png")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <Download className="h-3.5 w-3.5" />
                {t.exportPortraitPng}
              </button>
              <button
                type="button"
                onClick={() => handleExportSheet("png")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-2.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
              >
                <Download className="h-3.5 w-3.5" />
                {t.exportSheetPng}
              </button>
              <button
                type="button"
                onClick={() => handleExportSheet("pdf")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--ink)] bg-[var(--ink)] px-3 py-2.5 text-xs font-semibold text-[var(--canvas)] transition-opacity hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" />
                {t.exportSheetPdf}
              </button>
              <button
                type="button"
                onClick={handlePrintNow}
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <Printer className="h-4 w-4" />
                {t.printNow}
              </button>
            </div>

            {/* Recent Exports Log */}
            {exportsLog.length > 0 && (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5">
                <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  {t.recentExports}
                </h4>
                <div className="divide-y divide-[var(--border-hairline)]">
                  {exportsLog.map((exp) => (
                    <div key={exp.id} className="flex items-center justify-between gap-2 py-1.5 text-xs">
                      <span className="truncate text-[var(--ink)]">{exp.name}</span>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-[11px] text-[var(--ink-muted)]">{formatBytes(exp.size)}</span>
                        <button
                          type="button"
                          onClick={() => triggerDownload(exp.url, exp.name)}
                          className="rounded border border-[var(--border-hairline)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                        >
                          ↓
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
