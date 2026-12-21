"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowUpToLine,
  Bold,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileJson,
  FlipHorizontal2,
  FolderOpen,
  Group,
  ImagePlus,
  Italic,
  Layers,
  LayoutTemplate,
  Lock,
  Palette,
  Printer,
  Redo2,
  RotateCcw,
  Search,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Wrench,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { ResizableStudioFrame } from "@/src/components/shell/ResizableStudioFrame";
import type {
  Canvas as FabricCanvas,
  FabricObject,
  Group as FabricGroup,
} from "fabric";
import {
  BG_PRESETS,
  BLEND_MODES,
  FONT_OPTIONS,
  FORMAT_PRESETS,
  buildArrowPath,
  buildCurvedTextGroup,
  buildSmoothBezierPath,
  createPolygonPoints,
  createStarPoints,
  normalizeObjectToCanvas,
  populateDeterministicTemplate,
  snapValue,
  type BgPreset,
  type CurvedTextConfig,
  type DesignCategoryId,
  type FormatPreset,
} from "@/src/lib/design/canvasGeometry";
import {
  VECTOR_TOOLS_100,
  VECTOR_TOOLS_COUNT,
  VECTOR_TOOL_GROUPS,
  type VectorToolGroup,
} from "@/src/lib/design/vectorToolsRegistry";
import {
  createBadgePoints,
  createCalloutPath,
  createConicPatternElement,
  createDividerPath,
  createGearPoints,
  createHatchPatternElement,
  createRibbonPath,
  createSpiralPath,
  createWavePath,
  generateBarcodeDataUrl,
  generateQrDataUrl,
  performBooleanOp,
  togglePathSmoothness,
} from "@/src/lib/design/vectorOps";

type ActiveMode =
  | "select"
  | "node-select"
  | "pen"
  | "brush"
  | "pencil"
  | "calligraphy"
  | "airbrush"
  | "marker"
  | "eraser"
  | "eyedropper"
  | "bucket"
  | "pan";

interface LayerInfo {
  index: number;
  name: string;
  type: string;
  locked: boolean;
  visible: boolean;
}

interface TaggedObject extends FabricObject {
  data?: {
    isCurvedText?: boolean;
    curvedConfig?: CurvedTextConfig;
    layerLabel?: string;
    isBorder?: boolean;
  };
}

interface InspectorMetrics {
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  opacity: number;
  type: string;
  hasMask: boolean;
  padLeft: number;
  padTop: number;
  padRight: number;
  padBottom: number;
}

export function DesignCanvasStudio({
  onNotify = () => {},
  leftCollapsed = false,
  rightCollapsed = false,
  resetSignal = 0,
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
  leftCollapsed?: boolean;
  rightCollapsed?: boolean;
  resetSignal?: number;
}) {
  const canvasHostRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<FabricCanvas | null>(null);
  const fabricModRef = useRef<typeof import("fabric") | null>(null);
  const viewportHostRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<string[]>([]);
  const redoRef = useRef<string[]>([]);
  const restoringRef = useRef(false);
  const panStateRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const [formatId, setFormatId] = useState<DesignCategoryId>("poster");
  const [ready, setReady] = useState(false);
  const [activeMode, setActiveMode] = useState<ActiveMode>("select");
  const [activeSwatch, setActiveSwatch] = useState("#0284c7");
  const [showBorder, setShowBorder] = useState(false);
  const [bgColor, setBgColor] = useState("#faf6ef");
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [gridSize, setGridSize] = useState(40);
  const [showRulers, setShowRulers] = useState(true);
  const [showSafeArea, setShowSafeArea] = useState(false);
  const [showCenterGuides, setShowCenterGuides] = useState(false);
  const [showInspector, setShowInspector] = useState(true);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [fitScale, setFitScale] = useState(0.55);
  const [layers, setLayers] = useState<LayerInfo[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedCount, setSelectedCount] = useState(0);
  const [selIsCurvedText, setSelIsCurvedText] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");
  const [snapGuideX, setSnapGuideX] = useState<number | null>(null);
  const [snapGuideY, setSnapGuideY] = useState<number | null>(null);
  const [inspector, setInspector] = useState<InspectorMetrics | null>(null);

  // Studio drawer tabs (Left Assets / Right Inspector vs 100 Tools)
  const [leftTab, setLeftTab] = useState<"templates" | "elements" | "text" | "media" | "brand" | "layers">("templates");
  const [rightTab, setRightTab] = useState<"inspector" | "tools">("inspector");
  const [formatQuery, setFormatQuery] = useState("");

  // Tool Browser (100 tools searchable & collapsible)
  const [toolSearch, setToolSearch] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<VectorToolGroup, boolean>>({
    "select-path": true,
    "align-arrange": false,
    "shapes-gen": true,
    "brush-paint": false,
    typography: false,
    "layers-export": false,
  });

  // Brush / Pen / QR settings
  const [brushWidth, setBrushWidth] = useState(5);
  const [penPoints, setPenPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [penClosed, setPenClosed] = useState(false);
  const [nodeHandles, setNodeHandles] = useState<Array<{ x: number; y: number }>>([]);

  // Selected style state
  const [selIsText, setSelIsText] = useState(false);
  const [selFill, setSelFill] = useState("#0f172a");
  const [selStroke, setSelStroke] = useState("#0f172a");
  const [selStrokeWidth, setSelStrokeWidth] = useState(0);
  const [selOpacity, setSelOpacity] = useState(1);
  const [selAngle, setSelAngle] = useState(0);
  const [selBlendMode, setSelBlendMode] = useState<GlobalCompositeOperation>("source-over");
  const [selFontFamily, setSelFontFamily] = useState(FONT_OPTIONS[0]);
  const [selFontSize, setSelFontSize] = useState(44);
  const [selFontWeight, setSelFontWeight] = useState("700");
  const [selItalic, setSelItalic] = useState(false);
  const [selCharSpacing, setSelCharSpacing] = useState(0);
  const [selLineHeight, setSelLineHeight] = useState(1.18);
  const [selShadowEnabled, setSelShadowEnabled] = useState(false);
  const [selShadowColor, setSelShadowColor] = useState("#000000");
  const [selShadowBlur, setSelShadowBlur] = useState(8);

  const [curvedTextDraft, setCurvedTextDraft] = useState<CurvedTextConfig>({
    text: "CURVED BADGE TEXT",
    radius: 170,
    fontSize: 30,
    fontFamily: FONT_OPTIONS[0],
    fontWeight: "800",
    fill: "#0f172a",
    stroke: "#ffffff",
    strokeWidth: 0,
    reverse: false,
    spacing: 1.08,
  });

  const activeFormat: FormatPreset =
    FORMAT_PRESETS.find((f) => f.id === formatId) ?? FORMAT_PRESETS[0];

  const effectiveScale = Math.max(0.14, Math.min(2.4, fitScale * (zoomPercent / 100)));

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    if (!q) return VECTOR_TOOLS_100;
    return VECTOR_TOOLS_100.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.keywords.toLowerCase().includes(q) ||
        String(t.index) === q
    );
  }, [toolSearch]);

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(historyRef.current.length > 1);
    setCanRedo(redoRef.current.length > 0);
  }, []);

  const pushHistory = useCallback(() => {
    const c = fabricRef.current;
    if (!c || restoringRef.current) return;
    try {
      const json = JSON.stringify(c.toObject(["data", "selectable", "evented"]));
      const last = historyRef.current[historyRef.current.length - 1];
      if (json !== last) {
        historyRef.current.push(json);
        if (historyRef.current.length > 45) historyRef.current.shift();
        redoRef.current = [];
        syncHistoryFlags();
      }
    } catch {
      // ignore serialization edge errors
    }
  }, [syncHistoryFlags]);

  const refreshLayersAndSelection = useCallback(() => {
    const c = fabricRef.current;
    if (!c) return;
    const objs = c.getObjects();
    setLayers(
      objs.map((obj, idx) => {
        const tagged = obj as TaggedObject;
        const textPreview =
          obj.type === "textbox" || obj.type === "text" || obj.type === "i-text"
            ? String((obj as unknown as { text?: string }).text ?? "")
                .replace(/\s+/g, " ")
                .trim()
                .slice(0, 20)
            : "";
        return {
          index: idx,
          name: tagged.data?.layerLabel || (textPreview ? `Text: ${textPreview}` : `${obj.type} ${idx + 1}`),
          type: obj.type ?? "object",
          locked: Boolean(obj.lockMovementX && obj.lockMovementY),
          visible: obj.visible !== false,
        };
      })
    );

    const activeObjs = c.getActiveObjects();
    setSelectedCount(activeObjs.length);
    const active = c.getActiveObject() as TaggedObject | undefined;
    if (!active) {
      setSelectedIndex(null);
      setSelIsText(false);
      setSelIsCurvedText(false);
      setInspector(null);
      setNodeHandles([]);
      return;
    }

    const idx = objs.indexOf(active);
    setSelectedIndex(idx >= 0 ? idx : null);
    active.setCoords();
    const r = active.getBoundingRect();
    setInspector({
      x: Math.round(r.left),
      y: Math.round(r.top),
      w: Math.round(r.width),
      h: Math.round(r.height),
      angle: Math.round(active.angle ?? 0),
      opacity: Math.round(Number(active.opacity ?? 1) * 100),
      type: active.type ?? "object",
      hasMask: Boolean(active.clipPath),
      padLeft: Math.round(r.left),
      padTop: Math.round(r.top),
      padRight: Math.round(c.getWidth() - (r.left + r.width)),
      padBottom: Math.round(c.getHeight() - (r.top + r.height)),
    });

    // Extract node anchor overlay points if Path / Polygon
    if (active.type === "polygon") {
      const poly = active as unknown as {
        points?: Array<{ x: number; y: number }>;
        calcTransformMatrix: () => [number, number, number, number, number, number];
        pathOffset?: { x: number; y: number };
      };
      const m = poly.calcTransformMatrix();
      const ox = poly.pathOffset?.x ?? 0;
      const oy = poly.pathOffset?.y ?? 0;
      setNodeHandles(
        (poly.points ?? []).slice(0, 24).map((p) => ({
          x: m[0] * (p.x - ox) + m[2] * (p.y - oy) + m[4],
          y: m[1] * (p.x - ox) + m[3] * (p.y - oy) + m[5],
        }))
      );
    } else if (active.type === "path") {
      const pObj = active as unknown as {
        path?: Array<Array<string | number>>;
        calcTransformMatrix: () => [number, number, number, number, number, number];
        pathOffset?: { x: number; y: number };
      };
      const m = pObj.calcTransformMatrix();
      const ox = pObj.pathOffset?.x ?? 0;
      const oy = pObj.pathOffset?.y ?? 0;
      const pts: Array<{ x: number; y: number }> = [];
      for (const cmd of pObj.path ?? []) {
        const t = String(cmd[0]);
        let px: number | null = null;
        let py: number | null = null;
        if (t === "M" || t === "L") {
          px = Number(cmd[1]);
          py = Number(cmd[2]);
        } else if (t === "Q") {
          px = Number(cmd[3]);
          py = Number(cmd[4]);
        } else if (t === "C") {
          px = Number(cmd[5]);
          py = Number(cmd[6]);
        }
        if (px !== null && py !== null) {
          pts.push({
            x: m[0] * (px - ox) + m[2] * (py - oy) + m[4],
            y: m[1] * (px - ox) + m[3] * (py - oy) + m[5],
          });
        }
      }
      setNodeHandles(pts.slice(0, 32));
    } else {
      setNodeHandles([]);
    }

    const isCurved = Boolean(active.data?.isCurvedText && active.data?.curvedConfig);
    setSelIsCurvedText(isCurved);
    if (isCurved && active.data?.curvedConfig) {
      setCurvedTextDraft({ ...active.data.curvedConfig });
    }

    const isTxt = active.type === "textbox" || active.type === "text" || active.type === "i-text";
    setSelIsText(isTxt);

    if (typeof active.fill === "string" && /^#[0-9a-f]{6}$/i.test(active.fill)) {
      setSelFill(active.fill);
    }
    if (typeof active.stroke === "string" && /^#[0-9a-f]{6}$/i.test(active.stroke)) {
      setSelStroke(active.stroke);
    }
    setSelStrokeWidth(Number(active.strokeWidth ?? 0));
    setSelOpacity(Number(active.opacity ?? 1));
    setSelAngle(Math.round(Number(active.angle ?? 0)));
    setSelBlendMode((active.globalCompositeOperation || "source-over") as GlobalCompositeOperation);
    setSelShadowEnabled(Boolean(active.shadow));

    if (isTxt) {
      const t = active as unknown as {
        fontFamily?: string;
        fontSize?: number;
        fontWeight?: string | number;
        fontStyle?: string;
        charSpacing?: number;
        lineHeight?: number;
      };
      setSelFontFamily(t.fontFamily || FONT_OPTIONS[0]);
      setSelFontSize(Math.round(Number(t.fontSize ?? 44)));
      setSelFontWeight(String(t.fontWeight ?? "700"));
      setSelItalic(t.fontStyle === "italic");
      setSelCharSpacing(Number(t.charSpacing ?? 0));
      setSelLineHeight(Number(t.lineHeight ?? 1.18));
    }
  }, []);

  const applyTemplate = useCallback(
    (fmt: FormatPreset) => {
      const c = fabricRef.current;
      const fab = fabricModRef.current;
      if (!c || !fab) return;
      restoringRef.current = true;
      setPenPoints([]);
      setShowBorder(false);
      c.setDimensions({ width: fmt.width, height: fmt.height });
      const bg = populateDeterministicTemplate(fab, c, fmt);
      setBgColor(bg);
      restoringRef.current = false;
      historyRef.current = [];
      redoRef.current = [];
      pushHistory();
      refreshLayersAndSelection();
    },
    [pushHistory, refreshLayersAndSelection]
  );

  // Measure viewport container
  useEffect(() => {
    const host = viewportHostRef.current;
    if (!host) return;
    const updateScale = () => {
      const availW = Math.max(240, host.clientWidth - (showRulers ? 56 : 32));
      const availH = Math.max(280, Math.min(620, window.innerHeight * 0.65));
      const s = Math.min(availW / activeFormat.width, availH / activeFormat.height, 1);
      setFitScale(Math.max(0.18, s));
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(host);
    window.addEventListener("resize", updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [activeFormat.width, activeFormat.height, showRulers]);

  // Initialize Fabric v7 Canvas once
  useEffect(() => {
    let disposed = false;
    (async () => {
      try {
        const fab = await import("fabric");
        if (disposed || !canvasHostRef.current) return;
        fabricModRef.current = fab;
        const c = new fab.Canvas(canvasHostRef.current, {
          width: FORMAT_PRESETS[0].width,
          height: FORMAT_PRESETS[0].height,
          backgroundColor: "#faf6ef",
          preserveObjectStacking: true,
          selection: true,
        });
        fabricRef.current = c;

        const onModify = () => {
          setSnapGuideX(null);
          setSnapGuideY(null);
          pushHistory();
          refreshLayersAndSelection();
        };
        c.on("selection:created", refreshLayersAndSelection);
        c.on("selection:updated", refreshLayersAndSelection);
        c.on("selection:cleared", refreshLayersAndSelection);
        c.on("object:modified", onModify);
        c.on("object:added", () => {
          if (!restoringRef.current) refreshLayersAndSelection();
        });
        c.on("object:removed", () => {
          if (!restoringRef.current) refreshLayersAndSelection();
        });
        c.on("path:created", (e) => {
          if (e.path) {
            (e.path as TaggedObject).data = { layerLabel: "Vector Stroke" };
            pushHistory();
            refreshLayersAndSelection();
          }
        });
        setReady(true);
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : "Could not initialize vector canvas.");
      }
    })();
    return () => {
      disposed = true;
      fabricRef.current?.dispose();
      fabricRef.current = null;
    };
  }, [pushHistory, refreshLayersAndSelection]);

  // Snap guides on drag
  useEffect(() => {
    const c = fabricRef.current;
    if (!c) return;
    const handleMoving = (e: { target?: FabricObject }) => {
      const t = e.target;
      if (!t || activeMode !== "select") return;
      const cw = c.getWidth();
      const ch = c.getHeight();
      const center = t.getCenterPoint();
      let gx: number | null = null;
      let gy: number | null = null;
      if (snapEnabled) {
        if (Math.abs(center.x - cw / 2) < 12) {
          t.set({ left: (t.left ?? 0) + (cw / 2 - center.x) });
          gx = 50;
        } else if (showGrid) {
          t.set({ left: snapValue(t.left ?? 0, gridSize) });
        }
        if (Math.abs(center.y - ch / 2) < 12) {
          t.set({ top: (t.top ?? 0) + (ch / 2 - center.y) });
          gy = 50;
        } else if (showGrid) {
          t.set({ top: snapValue(t.top ?? 0, gridSize) });
        }
        t.setCoords();
      }
      setSnapGuideX(gx);
      setSnapGuideY(gy);
    };
    const handleUp = () => {
      setSnapGuideX(null);
      setSnapGuideY(null);
    };
    c.on("object:moving", handleMoving);
    c.on("mouse:up", handleUp);
    return () => {
      c.off("object:moving", handleMoving);
      c.off("mouse:up", handleUp);
    };
  }, [snapEnabled, showGrid, gridSize, activeMode, ready]);

  // Populate initial & format-switch templates
  useEffect(() => {
    if (!ready) return;
    applyTemplate(activeFormat);
  }, [ready, activeFormat, applyTemplate]);

  // Sync interactive drawing / brush / eyedropper / bucket / pan modes
  useEffect(() => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;

    const isDraw =
      activeMode === "brush" ||
      activeMode === "pencil" ||
      activeMode === "calligraphy" ||
      activeMode === "airbrush" ||
      activeMode === "marker";
    c.isDrawingMode = isDraw;
    c.selection = activeMode === "select" || activeMode === "node-select";
    c.skipTargetFind = activeMode === "pen" || activeMode === "pan";
    c.defaultCursor =
      activeMode === "pan"
        ? "grab"
        : activeMode === "pen" || activeMode === "eyedropper"
          ? "crosshair"
          : activeMode === "eraser" || activeMode === "bucket"
            ? "cell"
            : "default";

    if (isDraw) {
      if (activeMode === "airbrush" && fab.SprayBrush) {
        const spray = new fab.SprayBrush(c);
        spray.color = activeSwatch;
        spray.width = Math.max(18, brushWidth * 4);
        spray.density = 24;
        spray.dotWidth = 2;
        c.freeDrawingBrush = spray;
      } else {
        const brush = new fab.PencilBrush(c);
        if (activeMode === "pencil") {
          brush.color = activeSwatch;
          brush.width = Math.max(1.5, brushWidth * 0.4);
        } else if (activeMode === "calligraphy") {
          brush.color = activeSwatch;
          brush.width = Math.max(10, brushWidth * 2);
        } else if (activeMode === "marker") {
          const hex = activeSwatch.replace("#", "");
          const r = parseInt(hex.slice(0, 2) || "02", 16);
          const g = parseInt(hex.slice(2, 4) || "84", 16);
          const b = parseInt(hex.slice(4, 6) || "c7", 16);
          brush.color = `rgba(${r},${g},${b},0.38)`;
          brush.width = Math.max(16, brushWidth * 3);
        } else {
          brush.color = activeSwatch;
          brush.width = brushWidth;
        }
        c.freeDrawingBrush = brush;
      }
    }

    const onDown = (opt: { e: MouseEvent | TouchEvent; target?: FabricObject }) => {
      if (activeMode === "pan") {
        const ev = "touches" in opt.e ? opt.e.touches[0] : opt.e;
        if (!ev) return;
        panStateRef.current = { active: true, lastX: ev.clientX, lastY: ev.clientY };
        return;
      }
      if (activeMode === "eraser" && opt.target) {
        c.remove(opt.target);
        c.discardActiveObject();
        c.renderAll();
        pushHistory();
        refreshLayersAndSelection();
        return;
      }
      if (activeMode === "eyedropper") {
        if (opt.target && typeof opt.target.fill === "string" && opt.target.fill.startsWith("#")) {
          setActiveSwatch(opt.target.fill);
          onNotify(`Sampled color ${opt.target.fill}`, "info");
        } else if (typeof c.backgroundColor === "string") {
          setActiveSwatch(c.backgroundColor);
          onNotify(`Sampled background ${c.backgroundColor}`, "info");
        }
        setActiveMode("select");
        return;
      }
      if (activeMode === "bucket") {
        if (opt.target) {
          opt.target.set({ fill: activeSwatch });
          c.renderAll();
          pushHistory();
          refreshLayersAndSelection();
        } else {
          c.backgroundColor = activeSwatch;
          setBgColor(activeSwatch);
          c.renderAll();
          pushHistory();
        }
        onNotify(`Applied bucket fill ${activeSwatch}`, "success");
        return;
      }
      if (activeMode === "pen") {
        const pt = c.getScenePoint(opt.e);
        setPenPoints((prev) => [...prev, { x: pt.x, y: pt.y }]);
      }
    };

    const onMove = (opt: { e: MouseEvent | TouchEvent }) => {
      if (activeMode === "pan" && panStateRef.current.active) {
        const ev = "touches" in opt.e ? opt.e.touches[0] : opt.e;
        if (!ev) return;
        const vt = c.viewportTransform ?? [1, 0, 0, 1, 0, 0];
        vt[4] += (ev.clientX - panStateRef.current.lastX) / Math.max(0.2, effectiveScale);
        vt[5] += (ev.clientY - panStateRef.current.lastY) / Math.max(0.2, effectiveScale);
        c.setViewportTransform(vt);
        panStateRef.current.lastX = ev.clientX;
        panStateRef.current.lastY = ev.clientY;
        c.requestRenderAll();
      }
    };

    const onUp = () => {
      panStateRef.current.active = false;
    };

    c.on("mouse:down", onDown);
    c.on("mouse:move", onMove);
    c.on("mouse:up", onUp);
    return () => {
      c.off("mouse:down", onDown);
      c.off("mouse:move", onMove);
      c.off("mouse:up", onUp);
    };
  }, [activeMode, activeSwatch, brushWidth, effectiveScale, pushHistory, refreshLayersAndSelection, onNotify, ready]);

  // History restore
  const restoreJson = useCallback(
    async (json: string) => {
      const c = fabricRef.current;
      if (!c) return;
      restoringRef.current = true;
      await c.loadFromJSON(JSON.parse(json));
      c.setViewportTransform([1, 0, 0, 1, 0, 0]);
      for (const obj of c.getObjects()) obj.setCoords();
      c.renderAll();
      restoringRef.current = false;
      refreshLayersAndSelection();
      syncHistoryFlags();
    },
    [refreshLayersAndSelection, syncHistoryFlags]
  );

  const handleUndo = useCallback(async () => {
    if (historyRef.current.length <= 1) return;
    const cur = historyRef.current.pop()!;
    redoRef.current.push(cur);
    await restoreJson(historyRef.current[historyRef.current.length - 1]);
  }, [restoreJson]);

  const handleRedo = useCallback(async () => {
    const next = redoRef.current.pop();
    if (!next) return;
    historyRef.current.push(next);
    await restoreJson(next);
  }, [restoreJson]);

  const handleDuplicate = useCallback(async () => {
    const c = fabricRef.current;
    const active = c?.getActiveObject();
    if (!c || !active) return;
    const cloned = await active.clone();
    cloned.set({ left: (active.left ?? 0) + 24, top: (active.top ?? 0) + 24 });
    c.add(cloned);
    c.setActiveObject(cloned);
    c.renderAll();
    pushHistory();
    refreshLayersAndSelection();
  }, [pushHistory, refreshLayersAndSelection]);

  const handleDelete = useCallback(() => {
    const c = fabricRef.current;
    if (!c) return;
    const activeObjs = c.getActiveObjects();
    if (activeObjs.length === 0) return;
    activeObjs.forEach((o) => c.remove(o));
    c.discardActiveObject();
    c.renderAll();
    pushHistory();
    refreshLayersAndSelection();
  }, [pushHistory, refreshLayersAndSelection]);

  // Exports
  const exportRaster = useCallback((format: "png" | "jpeg" | "webp") => {
    const c = fabricRef.current;
    if (!c) return;
    c.discardActiveObject();
    c.renderAll();
    const a = document.createElement("a");
    a.href = c.toDataURL({ format, quality: format === "png" ? 1 : 0.94, multiplier: 2 });
    a.download = `nagafile-${activeFormat.id}.${format === "jpeg" ? "jpg" : format}`;
    a.click();
    onNotify(`Exported ${format.toUpperCase()} (${activeFormat.width * 2}×${activeFormat.height * 2}px).`, "success");
  }, [activeFormat, onNotify]);

  const exportSvg = useCallback(() => {
    const c = fabricRef.current;
    if (!c) return;
    c.discardActiveObject();
    c.renderAll();
    const blob = new Blob([c.toSVG()], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nagafile-${activeFormat.id}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Exported vector SVG.", "success");
  }, [activeFormat, onNotify]);

  const updateActive = useCallback((props: Record<string, unknown>) => {
    const c = fabricRef.current;
    const active = c?.getActiveObject();
    if (!c || !active) return;
    active.set(props);
    active.setCoords();
    c.renderAll();
    refreshLayersAndSelection();
    pushHistory();
  }, [pushHistory, refreshLayersAndSelection]);

  const commitPenPath = () => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab || penPoints.length < 2) {
      setPenPoints([]);
      return;
    }
    const p = new fab.Path(buildSmoothBezierPath(penPoints, penClosed), {
      originX: "left",
      originY: "top",
      fill: penClosed ? activeSwatch : "transparent",
      stroke: penClosed ? "#0f172a" : activeSwatch,
      strokeWidth: Math.max(2, brushWidth),
      strokeLineCap: "round",
      strokeLineJoin: "round",
    });
    (p as TaggedObject).data = { layerLabel: "Bezier Path" };
    c.add(p);
    c.setActiveObject(p);
    c.renderAll();
    setPenPoints([]);
    setActiveMode("select");
    pushHistory();
    refreshLayersAndSelection();
    onNotify("Committed smooth bezier path.", "success");
  };

  // Master 100-Tool Dispatcher (every single ID maps to a real working action)
  const executeVectorTool = useCallback(
    async (toolId: string) => {
      const c = fabricRef.current;
      const fab = fabricModRef.current;
      if (!c || !fab) return;
      const active = c.getActiveObject() as TaggedObject | undefined;
      const objs = c.getActiveObjects();
      const cw = c.getWidth();
      const ch = c.getHeight();
      const cx = Math.round(cw / 2);
      const cy = Math.round(ch / 2);

      const addGenerated = (obj: FabricObject, label: string) => {
        (obj as TaggedObject).data = { layerLabel: label };
        c.add(obj);
        normalizeObjectToCanvas(obj, cw, ch, { margin: 20 });
        c.setActiveObject(obj);
        c.renderAll();
        setActiveMode("select");
        pushHistory();
        refreshLayersAndSelection();
      };

      switch (toolId) {
        // 1. Select, Transform & Path Ops (1–20)
        case "select": setActiveMode("select"); break;
        case "node-select":
          setActiveMode("node-select");
          onNotify("Node Edit active: select any Polygon or Path to inspect anchors.", "info");
          break;
        case "select-all": {
          const all = c.getObjects().filter((o) => o.selectable !== false);
          if (all.length) {
            const sel = new fab.ActiveSelection(all, { canvas: c });
            c.setActiveObject(sel);
            c.renderAll();
            refreshLayersAndSelection();
          }
          break;
        }
        case "deselect": c.discardActiveObject(); c.renderAll(); refreshLayersAndSelection(); break;
        case "invert-select": {
          const cur = new Set(objs);
          const inv = c.getObjects().filter((o) => o.selectable !== false && !cur.has(o));
          c.discardActiveObject();
          if (inv.length) c.setActiveObject(new fab.ActiveSelection(inv, { canvas: c }));
          c.renderAll();
          refreshLayersAndSelection();
          break;
        }
        case "scale-up":
          if (active) updateActive({ scaleX: (active.scaleX ?? 1) * 1.1, scaleY: (active.scaleY ?? 1) * 1.1 });
          break;
        case "scale-down":
          if (active) updateActive({ scaleX: (active.scaleX ?? 1) * 0.9, scaleY: (active.scaleY ?? 1) * 0.9 });
          break;
        case "scale-reset":
          if (active) updateActive({ scaleX: 1, scaleY: 1, skewX: 0, skewY: 0, angle: 0 });
          break;
        case "rotate-ccw":
          if (active) updateActive({ angle: Math.round(((active.angle ?? 0) - 90) % 360) });
          break;
        case "rotate-cw":
          if (active) updateActive({ angle: Math.round(((active.angle ?? 0) + 90) % 360) });
          break;
        case "flip-h":
          if (active) updateActive({ flipX: !active.flipX });
          break;
        case "flip-v":
          if (active) updateActive({ flipY: !active.flipY });
          break;
        case "skew-x":
          if (active) updateActive({ skewX: ((active.skewX ?? 0) + 10) % 45 });
          break;
        case "skew-y":
          if (active) updateActive({ skewY: ((active.skewY ?? 0) + 10) % 45 });
          break;
        case "bool-union":
        case "bool-subtract":
        case "bool-intersect":
        case "bool-exclude":
        case "bool-divide": {
          const op = toolId.replace("bool-", "") as "union" | "subtract" | "intersect" | "exclude" | "divide";
          const ok = await performBooleanOp(fab, c, op);
          if (ok) {
            pushHistory();
            refreshLayersAndSelection();
            onNotify(`Applied Boolean ${op}.`, "success");
          } else {
            onNotify("Select 2+ overlapping shapes to run Boolean ops.", "info");
          }
          break;
        }
        case "node-smooth": {
          if (!active) {
            onNotify("Select a vector Path to toggle smooth/corner nodes.", "info");
            break;
          }
          const res = togglePathSmoothness(fab, c, active);
          if (res) {
            pushHistory();
            refreshLayersAndSelection();
            onNotify(`Converted path anchors to ${res} points.`, "success");
          } else {
            onNotify("Select a multi-point Bezier/Pen path first.", "info");
          }
          break;
        }

        // 2. Align, Distribute & Arrange (21–35)
        case "align-left":
        case "align-center":
        case "align-right":
        case "align-top":
        case "align-middle":
        case "align-bottom": {
          if (!active) break;
          const r = active.getBoundingRect();
          let dx = 0;
          let dy = 0;
          if (toolId === "align-left") dx = 24 - r.left;
          else if (toolId === "align-center") dx = cw / 2 - (r.left + r.width / 2);
          else if (toolId === "align-right") dx = cw - 24 - (r.left + r.width);
          else if (toolId === "align-top") dy = 24 - r.top;
          else if (toolId === "align-middle") dy = ch / 2 - (r.top + r.height / 2);
          else if (toolId === "align-bottom") dy = ch - 24 - (r.top + r.height);
          updateActive({ left: (active.left ?? 0) + dx, top: (active.top ?? 0) + dy });
          break;
        }
        case "dist-h":
        case "dist-v": {
          if (objs.length < 3) {
            onNotify("Select 3+ objects to distribute evenly.", "info");
            break;
          }
          const horiz = toolId === "dist-h";
          const sorted = [...objs].sort((a, b) =>
            horiz
              ? a.getBoundingRect().left - b.getBoundingRect().left
              : a.getBoundingRect().top - b.getBoundingRect().top
          );
          const first = sorted[0].getBoundingRect();
          const last = sorted[sorted.length - 1].getBoundingRect();
          if (horiz) {
            const gap = (last.left + last.width - first.left - sorted.reduce((s, o) => s + o.getBoundingRect().width, 0)) / (sorted.length - 1);
            let cur = first.left + first.width + gap;
            for (let i = 1; i < sorted.length - 1; i++) {
              const b = sorted[i].getBoundingRect();
              sorted[i].set({ left: (sorted[i].left ?? 0) + (cur - b.left) });
              sorted[i].setCoords();
              cur += b.width + gap;
            }
          } else {
            const gap = (last.top + last.height - first.top - sorted.reduce((s, o) => s + o.getBoundingRect().height, 0)) / (sorted.length - 1);
            let cur = first.top + first.height + gap;
            for (let i = 1; i < sorted.length - 1; i++) {
              const b = sorted[i].getBoundingRect();
              sorted[i].set({ top: (sorted[i].top ?? 0) + (cur - b.top) });
              sorted[i].setCoords();
              cur += b.height + gap;
            }
          }
          c.renderAll();
          pushHistory();
          refreshLayersAndSelection();
          break;
        }
        case "match-width":
          if (objs.length >= 2) {
            const targetW = objs[0].getBoundingRect().width;
            objs.slice(1).forEach((o) => {
              const curW = o.getBoundingRect().width || 1;
              o.set({ scaleX: (o.scaleX ?? 1) * (targetW / curW) });
              o.setCoords();
            });
            c.renderAll();
            pushHistory();
          } else onNotify("Select 2+ objects to match width.", "info");
          break;
        case "match-height":
          if (objs.length >= 2) {
            const targetH = objs[0].getBoundingRect().height;
            objs.slice(1).forEach((o) => {
              const curH = o.getBoundingRect().height || 1;
              o.set({ scaleY: (o.scaleY ?? 1) * (targetH / curH) });
              o.setCoords();
            });
            c.renderAll();
            pushHistory();
          } else onNotify("Select 2+ objects to match height.", "info");
          break;
        case "z-front": if (active) { c.bringObjectToFront(active); c.renderAll(); pushHistory(); refreshLayersAndSelection(); } break;
        case "z-forward": if (active) { c.bringObjectForward(active); c.renderAll(); pushHistory(); refreshLayersAndSelection(); } break;
        case "z-backward": if (active) { c.sendObjectBackwards(active); c.renderAll(); pushHistory(); refreshLayersAndSelection(); } break;
        case "z-back": if (active) { c.sendObjectToBack(active); c.renderAll(); pushHistory(); refreshLayersAndSelection(); } break;
        case "auto-align":
          c.setViewportTransform([1, 0, 0, 1, 0, 0]);
          for (const o of c.getObjects()) {
            if ((o as TaggedObject).data?.isBorder) continue;
            normalizeObjectToCanvas(o, cw, ch, { margin: 16, snapStep: showGrid ? gridSize : 8 });
          }
          c.renderAll();
          pushHistory();
          refreshLayersAndSelection();
          onNotify("Auto-aligned all layers inside safe bounds.", "success");
          break;

        // 3. Shapes & Procedural Generators (36–55)
        case "shape-rect": addGenerated(new fab.Rect({ originX: "left", originY: "top", left: cx - 100, top: cy - 65, width: 200, height: 130, fill: activeSwatch }), "Rectangle"); break;
        case "shape-rounded": addGenerated(new fab.Rect({ originX: "left", originY: "top", left: cx - 105, top: cy - 65, width: 210, height: 130, rx: 24, ry: 24, fill: activeSwatch }), "Rounded Rect"); break;
        case "shape-circle": addGenerated(new fab.Circle({ originX: "left", originY: "top", left: cx - 75, top: cy - 75, radius: 75, fill: activeSwatch }), "Circle"); break;
        case "shape-ellipse": addGenerated(new fab.Ellipse({ originX: "left", originY: "top", left: cx - 105, top: cy - 60, rx: 105, ry: 60, fill: activeSwatch }), "Ellipse"); break;
        case "shape-triangle": addGenerated(new fab.Triangle({ originX: "left", originY: "top", left: cx - 80, top: cy - 75, width: 160, height: 150, fill: activeSwatch }), "Triangle"); break;
        case "shape-pentagon": addGenerated(new fab.Polygon(createPolygonPoints(78, 5), { originX: "left", originY: "top", left: cx - 78, top: cy - 78, fill: activeSwatch }), "Pentagon"); break;
        case "shape-hexagon": addGenerated(new fab.Polygon(createPolygonPoints(78, 6), { originX: "left", originY: "top", left: cx - 78, top: cy - 78, fill: activeSwatch }), "Hexagon"); break;
        case "shape-octagon": addGenerated(new fab.Polygon(createPolygonPoints(78, 8), { originX: "left", originY: "top", left: cx - 78, top: cy - 78, fill: activeSwatch }), "Octagon"); break;
        case "shape-star-5": addGenerated(new fab.Polygon(createStarPoints(88, 38, 5), { originX: "left", originY: "top", left: cx - 88, top: cy - 88, fill: "#f59e0b" }), "5-Point Star"); break;
        case "shape-star-8": addGenerated(new fab.Polygon(createStarPoints(88, 48, 8), { originX: "left", originY: "top", left: cx - 88, top: cy - 88, fill: "#f59e0b" }), "8-Point Burst"); break;
        case "gen-gear": addGenerated(new fab.Polygon(createGearPoints(84, 64, 10), { originX: "left", originY: "top", left: cx - 84, top: cy - 84, fill: activeSwatch }), "Gear"); break;
        case "gen-callout": addGenerated(new fab.Path(createCalloutPath(230, 134), { originX: "left", originY: "top", left: cx - 115, top: cy - 67, fill: "#ffffff", stroke: "#0f172a", strokeWidth: 3 }), "Callout"); break;
        case "gen-badge": addGenerated(new fab.Polygon(createBadgePoints(84, 72, 16), { originX: "left", originY: "top", left: cx - 84, top: cy - 84, fill: "#0f172a", stroke: "#f59e0b", strokeWidth: 4 }), "Seal Badge"); break;
        case "gen-ribbon": addGenerated(new fab.Path(createRibbonPath(280, 72), { originX: "left", originY: "top", left: cx - 140, top: cy - 36, fill: activeSwatch }), "Banner Ribbon"); break;
        case "gen-grid": {
          const cells: FabricObject[] = [];
          for (let r = 0; r < 2; r++) {
            for (let col = 0; col < 3; col++) {
              cells.push(new fab.Rect({ originX: "left", originY: "top", left: col * 88, top: r * 72, width: 78, height: 62, rx: 6, ry: 6, fill: "#f1f5f9", stroke: "#94a3b8", strokeWidth: 2 }));
            }
          }
          addGenerated(new fab.Group(cells, { originX: "left", originY: "top", left: cx - 130, top: cy - 70 }), "Grid Block");
          break;
        }
        case "gen-spiral": addGenerated(new fab.Path(createSpiralPath(3.5, 80), { originX: "left", originY: "top", left: cx - 80, top: cy - 80, fill: "transparent", stroke: activeSwatch, strokeWidth: 4 }), "Spiral"); break;
        case "gen-wave": addGenerated(new fab.Path(createWavePath(340, 68, 3), { originX: "left", originY: "top", left: cx - 170, top: cy - 34, fill: "transparent", stroke: activeSwatch, strokeWidth: 6, strokeLineCap: "round" }), "Wave Divider"); break;
        case "gen-divider": addGenerated(new fab.Path(createDividerPath(320), { originX: "left", originY: "top", left: cx - 160, top: cy - 12, fill: activeSwatch, stroke: activeSwatch, strokeWidth: 3 }), "Divider"); break;
        case "gen-qr": {
          const url = await generateQrDataUrl("https://nagafile.app");
          const img = await fab.FabricImage.fromURL(url);
          img.set({ originX: "left", originY: "top", left: cx - 90, top: cy - 90, scaleX: 180 / (img.width || 320), scaleY: 180 / (img.height || 320) });
          addGenerated(img, "QR Code");
          break;
        }
        case "gen-barcode": {
          const url = await generateBarcodeDataUrl("NAGA2026001");
          const img = await fab.FabricImage.fromURL(url);
          img.set({ originX: "left", originY: "top", left: cx - 130, top: cy - 50, scaleX: 260 / (img.width || 300), scaleY: 100 / (img.height || 100) });
          addGenerated(img, "Barcode");
          break;
        }

        // 4. Brushes, Paint, Filters & Fills (56–72)
        case "tool-pen": setActiveMode("pen"); break;
        case "tool-brush": setActiveMode("brush"); break;
        case "tool-pencil": setActiveMode("pencil"); break;
        case "tool-calligraphy": setActiveMode("calligraphy"); break;
        case "tool-airbrush": setActiveMode("airbrush"); break;
        case "tool-marker": setActiveMode("marker"); break;
        case "tool-eraser": setActiveMode("eraser"); break;
        case "tool-eyedropper": setActiveMode("eyedropper"); break;
        case "tool-bucket": setActiveMode("bucket"); break;
        case "tool-smudge":
          if (active) updateActive({ opacity: Math.max(0.35, Number(active.opacity ?? 1) - 0.15), shadow: new fab.Shadow({ color: selFill, blur: 10, offsetX: 0, offsetY: 0 }) });
          break;
        case "fx-blur":
          if (active && active.type === "image") {
            const img = active as unknown as { filters?: unknown[]; applyFilters: () => void };
            img.filters = [new fab.filters.Blur({ blur: 0.25 })];
            img.applyFilters();
            c.renderAll();
            pushHistory();
          } else if (active) {
            updateActive({ shadow: new fab.Shadow({ color: "rgba(15,23,42,0.4)", blur: 18, offsetX: 0, offsetY: 0 }) });
          }
          break;
        case "fx-sharpen":
          if (active && active.type === "image") {
            const img = active as unknown as { filters?: unknown[]; applyFilters: () => void };
            img.filters = [new fab.filters.Contrast({ contrast: 0.28 })];
            img.applyFilters();
            c.renderAll();
            pushHistory();
          } else if (active) {
            updateActive({ shadow: null, opacity: 1 });
          }
          break;
        case "tool-clone": await handleDuplicate(); break;
        case "fill-linear":
          if (active) {
            active.set({
              fill: new fab.Gradient({
                type: "linear",
                coords: { x1: 0, y1: 0, x2: active.width || 160, y2: active.height || 160 },
                colorStops: [{ offset: 0, color: "#0f172a" }, { offset: 1, color: activeSwatch }],
              }),
            });
            c.renderAll();
            pushHistory();
          }
          break;
        case "fill-radial":
          if (active) {
            const rad = Math.max(40, Math.min(active.width || 120, active.height || 120) * 0.65);
            active.set({
              fill: new fab.Gradient({
                type: "radial",
                coords: { x1: (active.width || 120) / 2, y1: (active.height || 120) / 2, r1: 0, x2: (active.width || 120) / 2, y2: (active.height || 120) / 2, r2: rad },
                colorStops: [{ offset: 0, color: "#f8fafc" }, { offset: 1, color: activeSwatch }],
              }),
            });
            c.renderAll();
            pushHistory();
          }
          break;
        case "fill-conic":
          if (active) {
            active.set({
              fill: new fab.Pattern({ source: createConicPatternElement("#0f172a", activeSwatch, "#f59e0b"), repeat: "no-repeat" }),
            });
            c.renderAll();
            pushHistory();
          }
          break;
        case "fill-pattern":
          if (active) {
            active.set({
              fill: new fab.Pattern({ source: createHatchPatternElement(activeSwatch, "#f8fafc"), repeat: "repeat" }),
            });
            c.renderAll();
            pushHistory();
          }
          break;

        // 5. Typography & Effects (73–84)
        case "txt-heading":
        case "txt-subhead":
        case "txt-body": {
          const size = toolId === "txt-heading" ? 56 : toolId === "txt-subhead" ? 34 : 22;
          const weight = toolId === "txt-heading" ? "800" : toolId === "txt-subhead" ? "600" : "400";
          const txt = toolId === "txt-heading" ? "Headline Text" : toolId === "txt-subhead" ? "Supporting Subheading" : "Editable body paragraph with clean safe wrapping.";
          addGenerated(
            new fab.Textbox(txt, {
              originX: "left",
              originY: "top",
              splitByGrapheme: true,
              left: Math.round(cw * 0.1),
              top: Math.round(ch * 0.35),
              width: Math.round(cw * 0.8),
              fontSize: size,
              fontWeight: weight,
              fontFamily: FONT_OPTIONS[0],
              fill: bgColor === "#0f172a" ? "#ffffff" : "#0f172a",
              lineHeight: 1.2,
            }),
            txt.slice(0, 16)
          );
          break;
        }
        case "txt-curved": {
          const cfg: CurvedTextConfig = { ...curvedTextDraft, fill: bgColor === "#0f172a" ? "#ffffff" : "#0f172a" };
          addGenerated(buildCurvedTextGroup(fab, cfg, cx - cfg.radius, cy - cfg.radius / 2), "Curved Text");
          break;
        }
        case "txt-outline":
          if (active) updateActive({ stroke: activeSwatch, strokeWidth: (active.strokeWidth ?? 0) > 0 ? 0 : 2.5 });
          break;
        case "txt-shadow":
          if (active) updateActive({ shadow: active.shadow ? null : new fab.Shadow({ color: "rgba(15,23,42,0.45)", blur: 10, offsetX: 3, offsetY: 4 }) });
          break;
        case "txt-case":
          if (selIsText && active) {
            const tb = active as unknown as { text?: string; set: (p: Record<string, unknown>) => void };
            const cur = tb.text ?? "";
            const next = cur === cur.toUpperCase() ? cur.toLowerCase() : cur === cur.toLowerCase() ? cur.replace(/\b\w/g, (m) => m.toUpperCase()) : cur.toUpperCase();
            updateActive({ text: next });
          }
          break;
        case "txt-track-up": if (selIsText) updateActive({ charSpacing: Math.min(400, selCharSpacing + 40) }); break;
        case "txt-track-down": if (selIsText) updateActive({ charSpacing: Math.max(-50, selCharSpacing - 20) }); break;
        case "txt-lead-up": if (selIsText) updateActive({ lineHeight: Math.min(2.6, Number((selLineHeight + 0.15).toFixed(2))) }); break;
        case "txt-rtl":
          if (selIsText && active) {
            const tb = active as unknown as { direction?: string; textAlign?: string };
            const isRtl = tb.direction === "rtl";
            updateActive({ direction: isRtl ? "ltr" : "rtl", textAlign: isRtl ? "left" : "right" });
          }
          break;
        case "txt-autofit":
          if (selIsText && active) {
            normalizeObjectToCanvas(active, cw, ch, { margin: 24 });
            c.renderAll();
            pushHistory();
            refreshLayersAndSelection();
          }
          break;

        // 6. Layers, Masks, View & Export (85–100)
        case "layer-group":
          if (objs.length >= 2) {
            c.discardActiveObject();
            objs.forEach((o) => c.remove(o));
            const grp = new fab.Group(objs);
            (grp as TaggedObject).data = { layerLabel: `Group (${objs.length})` };
            c.add(grp);
            c.setActiveObject(grp);
            c.renderAll();
            pushHistory();
            refreshLayersAndSelection();
          } else onNotify("Select 2+ objects to group.", "info");
          break;
        case "layer-ungroup":
          if (active && active.type === "group") {
            const children = (active as FabricGroup).removeAll();
            c.remove(active);
            children.forEach((chItem) => {
              chItem.setCoords();
              c.add(chItem);
            });
            c.discardActiveObject();
            c.renderAll();
            pushHistory();
            refreshLayersAndSelection();
          }
          break;
        case "layer-mask-circle":
          if (active) {
            const rad = Math.min(active.width || 120, active.height || 120) / 2;
            active.set({ clipPath: new fab.Circle({ radius: rad, originX: "center", originY: "center" }) });
            c.renderAll();
            pushHistory();
            refreshLayersAndSelection();
          }
          break;
        case "layer-mask-clear":
          if (active) {
            active.set({ clipPath: undefined });
            c.renderAll();
            pushHistory();
            refreshLayersAndSelection();
          }
          break;
        case "layer-lock":
          if (active) {
            const next = !(active.lockMovementX && active.lockMovementY);
            active.set({ lockMovementX: next, lockMovementY: next, lockScalingX: next, lockScalingY: next, lockRotation: next });
            c.renderAll();
            pushHistory();
            refreshLayersAndSelection();
          }
          break;
        case "layer-visibility":
          if (active) {
            active.set({ visible: active.visible === false });
            c.discardActiveObject();
            c.renderAll();
            pushHistory();
            refreshLayersAndSelection();
          }
          break;
        case "view-grid": setShowGrid((g) => !g); break;
        case "view-snap": setSnapEnabled((s) => !s); break;
        case "view-rulers": setShowRulers((r) => !r); break;
        case "view-safe-area": setShowSafeArea((s) => !s); break;
        case "view-guides": setShowCenterGuides((g) => !g); break;
        case "tool-pan": setActiveMode("pan"); break;
        case "exp-svg": exportSvg(); break;
        case "exp-png": exportRaster("png"); break;
        case "exp-copy-code": {
          const svgCode = c.toSVG();
          await navigator.clipboard?.writeText(svgCode);
          onNotify("Copied SVG markup to clipboard.", "success");
          break;
        }
        case "view-inspector": setShowInspector((v) => !v); break;
        default: break;
      }
    },
    [
      activeSwatch,
      bgColor,
      curvedTextDraft,
      exportRaster,
      exportSvg,
      gridSize,
      handleDuplicate,
      onNotify,
      pushHistory,
      refreshLayersAndSelection,
      selCharSpacing,
      selFill,
      selIsText,
      selLineHeight,
      showGrid,
      updateActive,
    ]
  );

  // Additional quick utilities
  const addArrowShape = () => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;
    const arrow = new fab.Path(buildArrowPath(220, 26), {
      originX: "left",
      originY: "top",
      left: Math.round(activeFormat.width / 2 - 110),
      top: Math.round(activeFormat.height / 2 - 14),
      fill: "transparent",
      stroke: activeSwatch,
      strokeWidth: 6,
      strokeLineCap: "round",
      strokeLineJoin: "round",
    });
    (arrow as TaggedObject).data = { layerLabel: "Arrow" };
    c.add(arrow);
    c.setActiveObject(arrow);
    c.renderAll();
    pushHistory();
    refreshLayersAndSelection();
  };

  const toggleBorder = () => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;
    const existing = c.getObjects().find((o) => (o as TaggedObject).data?.isBorder);
    if (existing) {
      c.remove(existing);
      setShowBorder(false);
    } else {
      const rect = new fab.Rect({
        originX: "left",
        originY: "top",
        left: 20,
        top: 20,
        width: activeFormat.width - 40,
        height: activeFormat.height - 40,
        fill: "transparent",
        stroke: activeSwatch,
        strokeWidth: 8,
        selectable: false,
        evented: false,
      });
      (rect as TaggedObject).data = { isBorder: true, layerLabel: "Canvas Border" };
      c.add(rect);
      setShowBorder(true);
    }
    c.renderAll();
    pushHistory();
    refreshLayersAndSelection();
  };

  const handleUploadImage = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const c = fabricRef.current;
      const fab = fabricModRef.current;
      if (!c || !fab) return;
      try {
        const img = await fab.FabricImage.fromURL(String(reader.result));
        const maxW = activeFormat.width * 0.6;
        const maxH = activeFormat.height * 0.6;
        const scale = Math.min(maxW / (img.width || 1), maxH / (img.height || 1), 1);
        img.set({
          originX: "left",
          originY: "top",
          scaleX: scale,
          scaleY: scale,
          left: Math.round((activeFormat.width - (img.width || 0) * scale) / 2),
          top: Math.round((activeFormat.height - (img.height || 0) * scale) / 2),
        });
        (img as TaggedObject).data = { layerLabel: `Image: ${file.name.slice(0, 14)}` };
        c.add(img);
        c.setActiveObject(img);
        c.renderAll();
        pushHistory();
        refreshLayersAndSelection();
      } catch {
        onNotify("Could not place image on canvas.", "error");
      }
    };
    reader.readAsDataURL(file);
  };

  const applyBgPreset = (preset: BgPreset) => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;
    c.backgroundColor =
      preset.mode === "solid"
        ? preset.c1
        : new fab.Gradient({
            type: "linear",
            coords: { x1: 0, y1: 0, x2: activeFormat.width, y2: activeFormat.height },
            colorStops: [{ offset: 0, color: preset.c1 }, { offset: 1, color: preset.c2 }],
          });
    setBgColor(preset.c1);
    c.renderAll();
    pushHistory();
  };

  const updateSelectedCurvedText = (patch: Partial<CurvedTextConfig>) => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    const active = c?.getActiveObject() as TaggedObject | undefined;
    if (!c || !fab || !active?.data?.isCurvedText) return;
    const nextCfg: CurvedTextConfig = { ...curvedTextDraft, ...patch };
    setCurvedTextDraft(nextCfg);
    const idx = c.getObjects().indexOf(active);
    const rep = buildCurvedTextGroup(fab, nextCfg, active.left ?? 100, active.top ?? 100);
    rep.set({ angle: active.angle ?? 0 });
    c.remove(active);
    c.insertAt(Math.max(0, idx), rep);
    c.setActiveObject(rep);
    c.renderAll();
    pushHistory();
    refreshLayersAndSelection();
  };

  const exportProjectJson = () => {
    const c = fabricRef.current;
    if (!c) return;
    const blob = new Blob(
      [JSON.stringify({ version: 3, formatId: activeFormat.id, width: activeFormat.width, height: activeFormat.height, bgColor, canvas: c.toObject(["data", "selectable", "evented"]) }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nagafile-${activeFormat.id}.canvas.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Saved JSON project.", "success");
  };

  const importProjectJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const c = fabricRef.current;
      if (!c) return;
      try {
        const parsed = JSON.parse(String(reader.result)) as { formatId?: DesignCategoryId; width?: number; height?: number; bgColor?: string; canvas?: Record<string, unknown> };
        if (parsed.formatId && FORMAT_PRESETS.some((f) => f.id === parsed.formatId)) setFormatId(parsed.formatId);
        restoringRef.current = true;
        if (parsed.width && parsed.height) c.setDimensions({ width: parsed.width, height: parsed.height });
        await c.loadFromJSON(parsed.canvas ?? parsed);
        c.setViewportTransform([1, 0, 0, 1, 0, 0]);
        for (const o of c.getObjects()) o.setCoords();
        if (parsed.bgColor) setBgColor(parsed.bgColor);
        c.renderAll();
        restoringRef.current = false;
        pushHistory();
        refreshLayersAndSelection();
        onNotify("Imported JSON project.", "success");
      } catch {
        restoringRef.current = false;
        onNotify("Invalid JSON project file.", "error");
      }
    };
    reader.readAsText(file);
  };

  const exportPdf = () => {
    const c = fabricRef.current;
    if (!c) return;
    c.discardActiveObject();
    c.renderAll();
    const doc = new jsPDF({ orientation: activeFormat.width > activeFormat.height ? "landscape" : "portrait", unit: "pt", format: [activeFormat.width, activeFormat.height] });
    doc.addImage(c.toDataURL({ format: "png", multiplier: 2 }), "PNG", 0, 0, activeFormat.width, activeFormat.height);
    doc.save(`nagafile-${activeFormat.id}.pdf`);
    onNotify("Exported PDF.", "success");
  };

  // Canvas keyboard shortcuts: Delete/Backspace, Undo/Redo, Duplicate, Esc
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const c = fabricRef.current;
      const active = c?.getActiveObject() as (FabricObject & { isEditing?: boolean }) | undefined;
      if (active?.isEditing) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) void handleRedo();
        else void handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        void handleRedo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        void handleDuplicate();
      } else if (e.key === "Escape") {
        if (activeMode === "pen" && penPoints.length > 0) {
          setPenPoints([]);
          setActiveMode("select");
        } else if (c) {
          c.discardActiveObject();
          c.renderAll();
          refreshLayersAndSelection();
        }
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedCount > 0) {
        e.preventDefault();
        handleDelete();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeMode, handleDelete, handleDuplicate, handleRedo, handleUndo, penPoints.length, refreshLayersAndSelection, selectedCount]);

  const displayW = Math.round(activeFormat.width * effectiveScale);
  const displayH = Math.round(activeFormat.height * effectiveScale);
  const rulerStepPx = activeFormat.width > 1000 ? 200 : 100;
  const xTicks = Array.from({ length: Math.floor(activeFormat.width / rulerStepPx) + 1 }, (_, i) => i * rulerStepPx);
  const yTicks = Array.from({ length: Math.floor(activeFormat.height / rulerStepPx) + 1 }, (_, i) => i * rulerStepPx);

  const filteredFormats = formatQuery.trim()
    ? FORMAT_PRESETS.filter(
        (f) =>
          f.label.toLowerCase().includes(formatQuery.trim().toLowerCase()) ||
          f.note.toLowerCase().includes(formatQuery.trim().toLowerCase())
      )
    : FORMAT_PRESETS;

  const floatingBarLeft = inspector
    ? Math.max(12, Math.min(Math.max(12, displayW - 220), Math.round((inspector.x + inspector.w / 2) * effectiveScale - 110)))
    : 12;
  const floatingBarTop = inspector
    ? Math.max(8, Math.round(inspector.y * effectiveScale) - 42)
    : 8;

  const leftDrawer = (
    <div className="flex flex-col h-full text-xs">
      {/* Compact Icon Tab Bar */}
      <div className="grid grid-cols-6 border-b border-[var(--border-hairline)] bg-[var(--panel-header)] p-1 gap-0.5">
        {(
          [
            { id: "templates", label: "Templates", icon: LayoutTemplate },
            { id: "elements", label: "Elements", icon: Shapes },
            { id: "text", label: "Text", icon: Type },
            { id: "media", label: "Media", icon: ImagePlus },
            { id: "brand", label: "Brand", icon: Palette },
            { id: "layers", label: "Layers", icon: Layers },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = leftTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              title={tab.label}
              onClick={() => setLeftTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-md py-1.5 text-[9.5px] font-medium transition-colors ${
                active
                  ? "bg-[var(--accent-studio)] text-[var(--accent-studio-ink)]"
                  : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="truncate max-w-full">{tab.label.slice(0, 5)}</span>
            </button>
          );
        })}
      </div>

      {/* Drawer Content */}
      <div className="p-3 space-y-2.5 flex-1 overflow-y-auto">
        {leftTab === "templates" && (
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <input
                value={formatQuery}
                onChange={(e) => setFormatQuery(e.target.value)}
                placeholder="Search formats…"
                className="h-8 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] pl-8 pr-2 text-[11px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {filteredFormats.map((f) => {
                const isSelected = f.id === formatId;
                const aspect = f.width / f.height;
                const boxW = aspect >= 1 ? 38 : Math.max(18, Math.round(30 * aspect));
                const boxH = aspect >= 1 ? Math.max(16, Math.round(38 / aspect)) : 30;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormatId(f.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-center transition-colors ${
                      isSelected
                        ? "border-[var(--accent-studio)] bg-[var(--accent-studio)]/10 text-[var(--ink)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex h-9 items-center justify-center">
                      <div
                        className="rounded-xs border border-[var(--border-strong)] bg-[var(--surface)]"
                        style={{ width: boxW, height: boxH }}
                      />
                    </div>
                    <span className="text-[10.5px] font-semibold leading-tight truncate w-full">{f.label}</span>
                    <span className="font-mono text-[9px] text-[var(--ink-muted)] tabular-nums">
                      {f.width}×{f.height}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {leftTab === "elements" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[var(--ink)]">Quick Shapes & Generators</h3>
              <input
                type="color"
                aria-label="Active swatch"
                value={activeSwatch}
                onChange={(e) => setActiveSwatch(e.target.value)}
                className="h-5 w-6 rounded border border-[var(--border-hairline)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: "shape-rect", label: "Rectangle" },
                { id: "shape-rounded", label: "Rounded Box" },
                { id: "shape-circle", label: "Circle" },
                { id: "shape-ellipse", label: "Ellipse" },
                { id: "shape-triangle", label: "Triangle" },
                { id: "shape-hexagon", label: "Hexagon" },
                { id: "shape-star-5", label: "5-Pt Star" },
                { id: "shape-star-8", label: "8-Pt Burst" },
                { id: "gen-gear", label: "Gear" },
                { id: "gen-callout", label: "Callout" },
                { id: "gen-badge", label: "Seal Badge" },
                { id: "gen-ribbon", label: "Ribbon" },
                { id: "gen-wave", label: "Wave" },
                { id: "gen-divider", label: "Divider" },
                { id: "gen-grid", label: "Grid Block" },
                { id: "gen-spiral", label: "Spiral" },
                { id: "gen-qr", label: "QR Code" },
                { id: "gen-barcode", label: "Barcode" },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void executeVectorTool(item.id)}
                  className="min-h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px] font-medium hover:border-[var(--border-strong)] hover:text-[var(--ink)] truncate"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={addArrowShape}
                className="col-span-2 min-h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2 text-[11px] font-medium hover:bg-[var(--surface)]"
              >
                + Insert Vector Arrow
              </button>
            </div>
            <button
              type="button"
              onClick={() => setRightTab("tools")}
              className="w-full min-h-8 rounded-lg border border-[var(--border-hairline)] text-[11px] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
            >
              Browse All {VECTOR_TOOLS_COUNT} Tools →
            </button>
          </div>
        )}

        {leftTab === "text" && (
          <div className="space-y-2">
            <h3 className="font-semibold text-[var(--ink)]">Add Typography</h3>
            <button
              type="button"
              onClick={() => void executeVectorTool("txt-heading")}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] p-2.5 text-left hover:border-[var(--accent-studio)]"
            >
              <span className="block font-display text-base font-bold text-[var(--ink)]">Add a heading</span>
              <span className="text-[10px] text-[var(--ink-muted)]">Bold display title layer</span>
            </button>
            <button
              type="button"
              onClick={() => void executeVectorTool("txt-subhead")}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5 text-left hover:border-[var(--border-strong)]"
            >
              <span className="block text-sm font-semibold text-[var(--ink)]">Add a subheading</span>
              <span className="text-[10px] text-[var(--ink-muted)]">Section or deck lead</span>
            </button>
            <button
              type="button"
              onClick={() => void executeVectorTool("txt-body")}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5 text-left hover:border-[var(--border-strong)]"
            >
              <span className="block text-xs text-[var(--ink-secondary)]">Add body copy paragraph</span>
              <span className="text-[10px] text-[var(--ink-muted)]">Auto-wrapped text box</span>
            </button>
            <button
              type="button"
              onClick={() => void executeVectorTool("txt-curved")}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5 text-left hover:border-[var(--border-strong)]"
            >
              <span className="block text-xs font-semibold text-[var(--ink)]">Curved / Arc Text Badge</span>
              <span className="text-[10px] text-[var(--ink-muted)]">Editable radius & flip</span>
            </button>
          </div>
        )}

        {leftTab === "media" && (
          <div className="space-y-2.5">
            <h3 className="font-semibold text-[var(--ink)]">Uploads & Projects</h3>
            <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] py-7 px-3 cursor-pointer text-center hover:border-[var(--accent-studio)]">
              <ImagePlus className="h-5 w-5 text-[var(--ink-secondary)]" />
              <span className="text-[11px] font-semibold">Upload Image Layer</span>
              <span className="text-[10px] text-[var(--ink-muted)]">PNG, JPG, WebP, SVG</span>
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
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={exportProjectJson}
                className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[11px]"
              >
                <FileJson className="h-3.5 w-3.5" /> Save JSON
              </button>
              <label className="inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[11px]">
                <FolderOpen className="h-3.5 w-3.5" /> Open JSON
                <input
                  type="file"
                  accept=".json"
                  className="sr-only"
                  onChange={(e) => {
                    importProjectJson(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>
        )}

        {leftTab === "brand" && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <h3 className="font-semibold text-[var(--ink)]">Canvas Background</h3>
              <div className="grid grid-cols-4 gap-1.5">
                {BG_PRESETS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    title={bg.label}
                    onClick={() => applyBgPreset(bg)}
                    className="h-8 rounded-md border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                    style={{
                      background:
                        bg.mode === "gradient"
                          ? `linear-gradient(135deg, ${bg.c1}, ${bg.c2})`
                          : bg.c1,
                    }}
                  />
                ))}
                <label className="flex h-8 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] text-[10px] hover:border-[var(--border-strong)]">
                  Pick
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => {
                      setBgColor(e.target.value);
                      if (fabricRef.current) {
                        fabricRef.current.backgroundColor = e.target.value;
                        fabricRef.current.renderAll();
                        pushHistory();
                      }
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-[var(--border-hairline)] pt-2.5">
              <h3 className="font-semibold text-[var(--ink)]">Brand Swatch & Frame</h3>
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-[11px] cursor-pointer">
                  <input
                    type="color"
                    value={activeSwatch}
                    onChange={(e) => setActiveSwatch(e.target.value)}
                    className="h-6 w-8 rounded border border-[var(--border-hairline)]"
                  />
                  <span className="font-mono text-[10px]">{activeSwatch}</span>
                </label>
                <button
                  type="button"
                  onClick={toggleBorder}
                  className={`min-h-7 rounded-md border px-2.5 text-[10.5px] font-medium ${
                    showBorder
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--surface-subtle)]"
                  }`}
                >
                  {showBorder ? "Border On" : "Add Border"}
                </button>
              </div>
            </div>
          </div>
        )}

        {leftTab === "layers" && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[var(--ink)]">Layers ({layers.length})</h3>
              {selectedCount > 0 && (
                <button
                  type="button"
                  onClick={() => void executeVectorTool("layer-group")}
                  className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] hover:border-[var(--border-strong)]"
                >
                  Group
                </button>
              )}
            </div>
            <div className="space-y-1">
              {[...layers].reverse().map((l) => (
                <div
                  key={l.index}
                  className={`flex items-center justify-between gap-1 rounded-md border px-2 py-1.5 text-[10.5px] ${
                    selectedIndex === l.index
                      ? "border-[var(--accent-studio)] bg-[var(--accent-studio)] text-[var(--accent-studio-ink)]"
                      : "border-[var(--border-hairline)] bg-[var(--surface-subtle)]"
                  }`}
                >
                  <button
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
                    className="flex-1 truncate text-left"
                  >
                    {l.name}
                  </button>
                  <button
                    type="button"
                    aria-label="Toggle visibility"
                    onClick={() => {
                      const c = fabricRef.current;
                      const obj = c?.getObjects()[l.index];
                      if (c && obj) {
                        obj.set({ visible: obj.visible === false });
                        c.renderAll();
                        refreshLayersAndSelection();
                        pushHistory();
                      }
                    }}
                    className="p-0.5"
                  >
                    {l.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  </button>
                  {l.locked && <Lock className="h-3 w-3 shrink-0" />}
                </div>
              ))}
              {layers.length === 0 && (
                <p className="py-4 text-center text-[11px] text-[var(--ink-muted)]">No layers yet.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const rightDrawer = (
    <div className="flex flex-col h-full text-xs">
      {/* Segmented Inspector / Tools Tabs */}
      <div className="grid grid-cols-2 border-b border-[var(--border-hairline)] bg-[var(--panel-header)] p-1 gap-1">
        <button
          type="button"
          onClick={() => setRightTab("inspector")}
          className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md text-[11px] font-semibold transition-colors ${
            rightTab === "inspector"
              ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-xs"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" /> Inspector
        </button>
        <button
          type="button"
          onClick={() => setRightTab("tools")}
          className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md text-[11px] font-semibold transition-colors ${
            rightTab === "tools"
              ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-xs"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
          }`}
        >
          <Wrench className="h-3.5 w-3.5" /> Tools ({VECTOR_TOOLS_COUNT})
        </button>
      </div>

      <div className="p-3 space-y-3 flex-1 overflow-y-auto">
        {rightTab === "tools" ? (
          <>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--ink)]">All Vector Tools</span>
              <label className="inline-flex items-center gap-1 text-[10px] text-[var(--ink-muted)] cursor-pointer">
                Color
                <input
                  type="color"
                  value={activeSwatch}
                  onChange={(e) => setActiveSwatch(e.target.value)}
                  className="h-5 w-6 rounded border border-[var(--border-hairline)]"
                />
              </label>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <input
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder="Search 100 tools (gear, qr, blur…)"
                className="h-8 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] pl-8 pr-2 text-[11px]"
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--ink-muted)]">
              <span>Stroke / Brush ({brushWidth}px)</span>
              <input
                type="range"
                min={1}
                max={32}
                value={brushWidth}
                onChange={(e) => setBrushWidth(Number(e.target.value))}
                className="w-24 accent-[var(--accent-studio)]"
              />
            </div>

            {toolSearch.trim() ? (
              <div className="grid grid-cols-1 gap-1 pt-1">
                {filteredTools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => void executeVectorTool(tool.id)}
                    className={`flex items-center justify-between rounded-md border px-2 py-1.5 text-left text-[11px] transition-colors ${
                      tool.isMode && tool.id.replace("tool-", "") === activeMode
                        ? "border-[var(--accent-studio)] bg-[var(--accent-studio)] text-[var(--accent-studio-ink)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <span className="truncate">{tool.label}</span>
                    <span className="font-mono text-[9px] opacity-60 tabular-nums">{tool.index}</span>
                  </button>
                ))}
                {filteredTools.length === 0 && (
                  <p className="py-4 text-center text-[11px] text-[var(--ink-muted)]">No matching tools.</p>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                {VECTOR_TOOL_GROUPS.map((grp) => {
                  const isOpen = expandedGroups[grp.id];
                  const items = VECTOR_TOOLS_100.filter((t) => t.group === grp.id);
                  return (
                    <div key={grp.id} className="border border-[var(--border-hairline)] rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setExpandedGroups((prev) => ({ ...prev, [grp.id]: !prev[grp.id] }))}
                        className="flex w-full items-center justify-between bg-[var(--surface-subtle)] px-2.5 py-2 text-left text-[11px] font-semibold text-[var(--ink)]"
                      >
                        <span className="truncate">{grp.label}</span>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] shrink-0">
                          {grp.count} {isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                        </span>
                      </button>
                      {isOpen && (
                        <div className="grid grid-cols-2 gap-1 p-1.5 bg-[var(--surface)]">
                          {items.map((tool) => {
                            const modeMatch = tool.isMode && tool.id.replace("tool-", "") === activeMode;
                            return (
                              <button
                                key={tool.id}
                                type="button"
                                title={`#${tool.index} ${tool.label}`}
                                onClick={() => void executeVectorTool(tool.id)}
                                className={`min-h-7 rounded border px-1.5 text-left text-[10px] leading-tight truncate transition-colors ${
                                  modeMatch
                                    ? "border-[var(--accent-studio)] bg-[var(--accent-studio)] text-[var(--accent-studio-ink)] font-medium"
                                    : "border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
                                }`}
                              >
                                {tool.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <>
            {/* Bounds & Properties Inspector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-[var(--ink)]">Selection Properties</h3>
                {selectedCount > 0 && (
                  <div className="flex items-center gap-1">
                    <button type="button" title="Duplicate (Ctrl+D)" aria-label="Duplicate" onClick={() => void handleDuplicate()} className="p-1 rounded border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><Copy className="h-3.5 w-3.5" /></button>
                    <button type="button" title="Delete (Del)" aria-label="Delete" onClick={handleDelete} className="p-1 rounded border border-red-500/40 text-red-500 hover:bg-red-500/10"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                )}
              </div>

              {showInspector && inspector && (
                <div className="grid grid-cols-4 gap-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-2 font-mono text-[10px] tabular-nums text-[var(--ink-secondary)]">
                  <div>X {inspector.x}</div>
                  <div>Y {inspector.y}</div>
                  <div>W {inspector.w}</div>
                  <div>H {inspector.h}</div>
                  <div>∠ {inspector.angle}°</div>
                  <div>α {inspector.opacity}%</div>
                  <div className="col-span-2 truncate">{inspector.hasMask ? "Clipped" : inspector.type}</div>
                </div>
              )}

              {selectedCount === 0 ? (
                <p className="rounded-lg border border-dashed border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 text-[11px] text-[var(--ink-muted)] leading-relaxed">
                  Select any element on the stage to edit Transform, Fill/Stroke, Blend Mode, Shadow, Typography, or Curved Text.
                </p>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    <label>
                      <span className="block text-[10px] text-[var(--ink-muted)]">Fill</span>
                      <input type="color" value={selFill} onChange={(e) => updateActive({ fill: e.target.value })} className="h-7 w-full rounded border border-[var(--border-hairline)]" />
                    </label>
                    <label>
                      <span className="block text-[10px] text-[var(--ink-muted)]">Stroke</span>
                      <input type="color" value={selStroke} onChange={(e) => updateActive({ stroke: e.target.value })} className="h-7 w-full rounded border border-[var(--border-hairline)]" />
                    </label>
                    <label>
                      <span className="block text-[10px] text-[var(--ink-muted)]">SW</span>
                      <input type="number" min={0} max={24} value={selStrokeWidth} onChange={(e) => updateActive({ strokeWidth: Math.max(0, Number(e.target.value) || 0) })} className="h-7 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1 font-mono text-[11px]" />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <label>
                      <span className="block text-[10px] text-[var(--ink-muted)]">Angle °</span>
                      <input type="number" value={selAngle} onChange={(e) => updateActive({ angle: Number(e.target.value) || 0 })} className="h-7 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 font-mono text-[11px]" />
                    </label>
                    <label>
                      <span className="block text-[10px] text-[var(--ink-muted)]">Blend</span>
                      <select value={selBlendMode} onChange={(e) => updateActive({ globalCompositeOperation: e.target.value })} className="h-7 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1 text-[10px]">
                        {BLEND_MODES.map((m) => (<option key={m.value} value={m.value}>{m.label}</option>))}
                      </select>
                    </label>
                  </div>

                  <label className="block">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-[var(--ink-muted)]">Opacity</span>
                      <span className="font-mono tabular-nums">{Math.round(selOpacity * 100)}%</span>
                    </div>
                    <input type="range" min={0.05} max={1} step={0.05} value={selOpacity} onChange={(e) => updateActive({ opacity: Number(e.target.value) })} className="w-full accent-[var(--accent-studio)]" />
                  </label>

                  <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2">
                    <label className="inline-flex items-center gap-1 text-[11px] cursor-pointer">
                      <input type="checkbox" checked={selShadowEnabled} onChange={(e) => { void executeVectorTool("txt-shadow"); setSelShadowEnabled(e.target.checked); }} /> Drop Shadow
                    </label>
                    {selShadowEnabled && (
                      <div className="flex items-center gap-1">
                        <input type="color" value={selShadowColor} onChange={(e) => { setSelShadowColor(e.target.value); const fab = fabricModRef.current; if (fab) updateActive({ shadow: new fab.Shadow({ color: e.target.value, blur: selShadowBlur, offsetX: 3, offsetY: 3 }) }); }} className="h-5 w-6 rounded border border-[var(--border-hairline)]" />
                        <input type="range" min={0} max={28} value={selShadowBlur} onChange={(e) => { const b = Number(e.target.value); setSelShadowBlur(b); const fab = fabricModRef.current; if (fab) updateActive({ shadow: new fab.Shadow({ color: selShadowColor, blur: b, offsetX: 3, offsetY: 3 }) }); }} className="w-14 accent-[var(--accent-studio)]" />
                      </div>
                    )}
                  </div>

                  {selIsCurvedText && (
                    <div className="space-y-1.5 border-t border-[var(--border-hairline)] pt-2">
                      <span className="font-semibold text-[11px]">Arc Text</span>
                      <input value={curvedTextDraft.text} onChange={(e) => updateSelectedCurvedText({ text: e.target.value })} className="h-7 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px]" />
                      <input type="range" min={60} max={420} value={curvedTextDraft.radius} onChange={(e) => updateSelectedCurvedText({ radius: Number(e.target.value) })} className="w-full accent-[var(--accent-studio)]" />
                      <label className="inline-flex items-center gap-1 text-[10px] cursor-pointer">
                        <input type="checkbox" checked={Boolean(curvedTextDraft.reverse)} onChange={(e) => updateSelectedCurvedText({ reverse: e.target.checked })} /> Flip Arc
                      </label>
                    </div>
                  )}

                  {selIsText && (
                    <div className="space-y-1.5 border-t border-[var(--border-hairline)] pt-2">
                      <select value={selFontFamily} onChange={(e) => updateActive({ fontFamily: e.target.value })} className="w-full min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 text-[10px]">
                        {FONT_OPTIONS.map((f) => (<option key={f} value={f}>{f.split(",")[0].replace(/'/g, "")}</option>))}
                      </select>
                      <div className="flex flex-wrap items-center gap-1">
                        <input type="number" min={10} max={240} value={selFontSize} onChange={(e) => updateActive({ fontSize: Math.max(10, Number(e.target.value) || 12) })} className="w-14 h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1 font-mono text-[10px]" />
                        <select value={selFontWeight} onChange={(e) => updateActive({ fontWeight: e.target.value })} className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1 text-[10px]">
                          {["400", "600", "700", "800", "900"].map((w) => (<option key={w} value={w}>{w}</option>))}
                        </select>
                        <button type="button" onClick={() => updateActive({ fontWeight: selFontWeight === "700" ? "400" : "700" })} className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)]"><Bold className="h-3 w-3" /></button>
                        <button type="button" onClick={() => updateActive({ fontStyle: selItalic ? "normal" : "italic" })} className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)]"><Italic className="h-3 w-3" /></button>
                        <button type="button" onClick={() => updateActive({ textAlign: "left" })} className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)]"><AlignLeft className="h-3 w-3" /></button>
                        <button type="button" onClick={() => updateActive({ textAlign: "center" })} className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)]"><AlignCenter className="h-3 w-3" /></button>
                        <button type="button" onClick={() => updateActive({ textAlign: "right" })} className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)]"><AlignRight className="h-3 w-3" /></button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Export */}
            <div className="border-t border-[var(--border-hairline)] pt-3 space-y-2">
              <h3 className="font-semibold text-[var(--ink)]">Export Canvas</h3>
              <div className="grid grid-cols-3 gap-1">
                <button type="button" onClick={() => exportRaster("png")} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-md bg-[var(--accent-studio)] px-1.5 text-[10px] font-semibold text-[var(--accent-studio-ink)]"><Download className="h-3 w-3" /> PNG</button>
                <button type="button" onClick={() => exportRaster("jpeg")} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-md border border-[var(--border-strong)] px-1.5 text-[10px]">JPG</button>
                <button type="button" onClick={() => exportRaster("webp")} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-md border border-[var(--border-strong)] px-1.5 text-[10px]">WebP</button>
                <button type="button" onClick={exportSvg} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-md border border-[var(--border-strong)] px-1.5 text-[10px]">SVG</button>
                <button type="button" onClick={exportPdf} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-md border border-[var(--border-strong)] px-1.5 text-[10px]">PDF</button>
                <button type="button" onClick={() => window.print()} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-md border border-[var(--border-strong)] px-1.5 text-[10px]"><Printer className="h-3 w-3" /> Print</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );

  const centerCanvas = (
    <div className="flex flex-col h-full">
      {/* Slim Studio Viewport Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--panel-header)] px-3 py-1.5 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-[var(--ink)]">{activeFormat.label}</span>
          <span className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
            {activeFormat.width}×{activeFormat.height}
          </span>
          <span className="text-[var(--ink-muted)]">·</span>
          <span className="text-[var(--ink-secondary)]">Mode: {activeMode}</span>
          {activeMode === "pen" && (
            <>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={penClosed} onChange={(e) => setPenClosed(e.target.checked)} /> Close
              </label>
              <button type="button" onClick={commitPenPath} className="rounded bg-[var(--accent-studio)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-studio-ink)]">Finish ({penPoints.length})</button>
              <button type="button" onClick={() => setPenPoints([])} className="rounded border border-[var(--border-hairline)] px-2 py-0.5 text-[10px]">Cancel</button>
            </>
          )}
          {showGrid && (
            <select value={gridSize} onChange={(e) => setGridSize(Number(e.target.value))} className="h-6 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 font-mono text-[10px]">
              <option value={20}>20px grid</option>
              <option value={40}>40px grid</option>
              <option value={80}>80px grid</option>
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button type="button" title="Auto-Align & Recover Bounds" onClick={() => void executeVectorTool("auto-align")} className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2 text-[10.5px] font-medium hover:border-[var(--accent-studio)]"><Sparkles className="h-3 w-3" /> Align</button>
          <button type="button" title="Reset Template Layout" onClick={() => applyTemplate(activeFormat)} className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[10.5px]"><RotateCcw className="h-3 w-3" /> Reset</button>
          <button type="button" title="Undo (Ctrl+Z)" onClick={() => void handleUndo()} disabled={!canUndo} aria-label="Undo" className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] disabled:opacity-40"><Undo2 className="h-3 w-3" /></button>
          <button type="button" title="Redo (Ctrl+Y)" onClick={() => void handleRedo()} disabled={!canRedo} aria-label="Redo" className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] disabled:opacity-40"><Redo2 className="h-3 w-3" /></button>
          <span className="h-4 w-px bg-[var(--border-hairline)] mx-0.5" />
          <button type="button" aria-label="Zoom out" onClick={() => setZoomPercent((z) => Math.max(25, z - 25))} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface)]"><ZoomOut className="h-3 w-3" /></button>
          <select aria-label="Zoom" value={zoomPercent} onChange={(e) => setZoomPercent(Number(e.target.value))} className="h-7 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-1 font-mono text-[10px] tabular-nums">
            {[25, 50, 75, 100, 125, 150, 200, 250].map((pct) => (
              <option key={pct} value={pct}>{pct}%</option>
            ))}
          </select>
          <button type="button" aria-label="Zoom in" onClick={() => setZoomPercent((z) => Math.min(250, z + 25))} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface)]"><ZoomIn className="h-3 w-3" /></button>
          <button type="button" onClick={() => { setZoomPercent(100); fabricRef.current?.setViewportTransform([1, 0, 0, 1, 0, 0]); fabricRef.current?.renderAll(); }} className="h-7 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[10px] font-medium">Fit</button>
        </div>
      </div>

      {/* Stage Area */}
      <div ref={viewportHostRef} className="flex-1 overflow-auto p-6 flex items-start justify-center min-h-[440px]">
        <div className="inline-flex flex-col mx-auto">
          {showRulers && (
            <div className="flex items-end mb-1" style={{ marginLeft: 24 }}>
              <div className="relative h-4 border-b border-[var(--border-strong)]" style={{ width: displayW }}>
                {xTicks.map((tx) => (
                  <div key={tx} className="absolute bottom-0 border-l border-[var(--border-strong)] text-[9px] font-mono text-[var(--ink-muted)] pl-0.5 leading-none" style={{ left: Math.round(tx * effectiveScale) }}>{tx}</div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-start">
            {showRulers && (
              <div className="relative w-6 shrink-0 border-r border-[var(--border-strong)] mr-1" style={{ height: displayH }}>
                {yTicks.map((ty) => (
                  <div key={ty} className="absolute right-0.5 border-t border-[var(--border-strong)] text-[8px] font-mono text-[var(--ink-muted)] leading-none pt-0.5" style={{ top: Math.round(ty * effectiveScale) }}>{ty}</div>
                ))}
              </div>
            )}

            <div className="relative shadow-2xl shrink-0 bg-white overflow-visible ring-1 ring-black/15" style={{ width: displayW, height: displayH }}>
              {/* Floating Contextual Quick-Action Bar above selected element */}
              {selectedCount > 0 && inspector && (
                <div
                  role="toolbar"
                  aria-label="Selected element quick actions"
                  style={{ left: floatingBarLeft, top: floatingBarTop }}
                  className="surface-glass absolute z-20 flex items-center gap-0.5 rounded-lg border border-[var(--border-strong)] px-1 py-0.5 shadow-lg"
                >
                  <button type="button" title="Duplicate (Ctrl+D)" onClick={() => void handleDuplicate()} className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--surface-subtle)]"><Copy className="h-3 w-3" /></button>
                  <button type="button" title="Group Layers" onClick={() => void executeVectorTool("layer-group")} className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--surface-subtle)]"><Group className="h-3 w-3" /></button>
                  <button type="button" title="Bring to Front" onClick={() => void executeVectorTool("z-front")} className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--surface-subtle)]"><ArrowUpToLine className="h-3 w-3" /></button>
                  <button type="button" title="Flip Horizontal" onClick={() => void executeVectorTool("flip-h")} className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--surface-subtle)]"><FlipHorizontal2 className="h-3 w-3" /></button>
                  <button type="button" title="Lock / Unlock" onClick={() => void executeVectorTool("layer-lock")} className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--surface-subtle)]"><Lock className="h-3 w-3" /></button>
                  <span className="h-3.5 w-px bg-[var(--border-hairline)] mx-0.5" />
                  <button type="button" title="Delete (Del)" onClick={handleDelete} className="inline-flex h-6 w-6 items-center justify-center rounded text-red-500 hover:bg-red-500/10"><Trash2 className="h-3 w-3" /></button>
                </div>
              )}

              <div className="overflow-hidden w-full h-full">
                <div style={{ transform: `scale(${effectiveScale})`, transformOrigin: "top left", width: activeFormat.width, height: activeFormat.height }}>
                  <canvas ref={canvasHostRef} />
                </div>
              </div>

              {showGrid && (
                <svg className="pointer-events-none absolute inset-0 w-full h-full opacity-35" viewBox={`0 0 ${activeFormat.width} ${activeFormat.height}`} preserveAspectRatio="none">
                  <defs>
                    <pattern id="nf-vc-grid" width={gridSize} height={gridSize} patternUnits="userSpaceOnUse">
                      <path d={`M ${gridSize} 0 L 0 0 0 ${gridSize}`} fill="none" stroke="#0284c7" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#nf-vc-grid)" />
                </svg>
              )}

              {showSafeArea && (
                <div className="pointer-events-none absolute inset-[5%] border border-dashed border-amber-500/80" />
              )}

              {showCenterGuides && (
                <>
                  <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px bg-sky-500/60" />
                  <div className="pointer-events-none absolute left-0 right-0 top-1/2 h-px bg-sky-500/60" />
                </>
              )}

              {activeMode === "node-select" && nodeHandles.length > 0 && (
                <svg className="pointer-events-none absolute inset-0 w-full h-full" viewBox={`0 0 ${activeFormat.width} ${activeFormat.height}`} preserveAspectRatio="none">
                  {nodeHandles.map((pt, i) => (
                    <circle key={i} cx={pt.x} cy={pt.y} r={7} fill="#ffffff" stroke="#0284c7" strokeWidth={2.5} />
                  ))}
                </svg>
              )}

              {activeMode === "pen" && penPoints.length > 0 && (
                <svg className="pointer-events-none absolute inset-0 w-full h-full" viewBox={`0 0 ${activeFormat.width} ${activeFormat.height}`} preserveAspectRatio="none">
                  <path d={buildSmoothBezierPath(penPoints, penClosed)} fill="none" stroke={activeSwatch} strokeWidth={Math.max(2, brushWidth)} strokeDasharray="6 4" />
                  {penPoints.map((p, idx) => (
                    <circle key={idx} cx={p.x} cy={p.y} r={5} fill="#0284c7" stroke="#ffffff" strokeWidth={1.5} />
                  ))}
                </svg>
              )}

              {snapGuideX !== null && <div className="pointer-events-none absolute top-0 bottom-0 w-px bg-sky-500" style={{ left: `${snapGuideX}%` }} />}
              {snapGuideY !== null && <div className="pointer-events-none absolute left-0 right-0 h-px bg-sky-500" style={{ top: `${snapGuideY}%` }} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const bottomFormatDock = (
    <div className="flex items-center gap-2 px-3 py-2 overflow-x-auto no-scrollbar text-[10.5px]">
      <span className="font-mono uppercase tracking-wider text-[var(--ink-muted)] shrink-0">Artboards</span>
      <div className="flex items-center gap-1.5 flex-1">
        {FORMAT_PRESETS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFormatId(f.id)}
            className={`shrink-0 rounded-md border px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
              f.id === formatId
                ? "border-[var(--accent-studio)] bg-[var(--accent-studio)] text-[var(--accent-studio-ink)]"
                : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      {errorBanner && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
          {errorBanner}
        </div>
      )}

      <ResizableStudioFrame
        leftPanel={leftDrawer}
        centerStage={centerCanvas}
        rightPanel={rightDrawer}
        bottomDock={bottomFormatDock}
        leftCollapsed={leftCollapsed}
        rightCollapsed={rightCollapsed}
        resetSignal={resetSignal}
      />
    </div>
  );
}
