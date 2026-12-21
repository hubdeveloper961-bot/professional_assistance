"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bold,
  ChevronsDown,
  ChevronsUp,
  Circle as CircleIcon,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileJson,
  FlipHorizontal2,
  FlipVertical2,
  FolderOpen,
  Grid3x3,
  Group as GroupIcon,
  Hand,
  Hexagon,
  ImagePlus,
  Italic,
  LayoutTemplate,
  Lock,
  Minus,
  MousePointer2,
  PenTool,
  Pencil,
  Printer,
  Redo2,
  RotateCcw,
  RotateCw,
  Ruler,
  Sparkles,
  Square,
  Star,
  Trash2,
  Type,
  Undo2,
  Ungroup,
  Unlock,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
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

type ActiveTool = "select" | "pen" | "brush" | "eraser" | "pan";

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

export function DesignCanvasStudio({
  onNotify = () => {},
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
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
  const [activeTool, setActiveTool] = useState<ActiveTool>("select");
  const [showBorder, setShowBorder] = useState(false);
  const [bgColor, setBgColor] = useState("#faf6ef");
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [gridSize, setGridSize] = useState(40);
  const [showRulers, setShowRulers] = useState(true);
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [fitScale, setFitScale] = useState<number>(0.55);
  const [layers, setLayers] = useState<LayerInfo[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedCount, setSelectedCount] = useState<number>(0);
  const [selIsGroup, setSelIsGroup] = useState(false);
  const [selIsCurvedText, setSelIsCurvedText] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");
  const [snapGuideX, setSnapGuideX] = useState<number | null>(null);
  const [snapGuideY, setSnapGuideY] = useState<number | null>(null);

  // Brush / Pen / Eraser settings
  const [brushColor, setBrushColor] = useState("#0f172a");
  const [brushWidth, setBrushWidth] = useState(4);
  const [penPoints, setPenPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [penStrokeColor, setPenStrokeColor] = useState("#0f172a");
  const [penFillColor, setPenFillColor] = useState("transparent");
  const [penClosed, setPenClosed] = useState(false);

  // Selected object style state
  const [selIsText, setSelIsText] = useState(false);
  const [selFill, setSelFill] = useState("#0f172a");
  const [selStroke, setSelStroke] = useState("#0f172a");
  const [selStrokeWidth, setSelStrokeWidth] = useState(0);
  const [selOpacity, setSelOpacity] = useState(1);
  const [selAngle, setSelAngle] = useState(0);
  const [selBlendMode, setSelBlendMode] = useState<GlobalCompositeOperation>("source-over");
  const [selLocked, setSelLocked] = useState(false);

  // Text & Curved Text state
  const [selFontFamily, setSelFontFamily] = useState(FONT_OPTIONS[0]);
  const [selFontSize, setSelFontSize] = useState(44);
  const [selFontWeight, setSelFontWeight] = useState("700");
  const [selItalic, setSelItalic] = useState(false);
  const [selCharSpacing, setSelCharSpacing] = useState(0);
  const [selLineHeight, setSelLineHeight] = useState(1.18);
  const [selShadowEnabled, setSelShadowEnabled] = useState(false);
  const [selShadowColor, setSelShadowColor] = useState("#000000");
  const [selShadowBlur, setSelShadowBlur] = useState(8);

  // Curved text config when selected or creating
  const [curvedTextDraft, setCurvedTextDraft] = useState<CurvedTextConfig>({
    text: "CURVED BADGE TEXT",
    radius: 170,
    fontSize: 32,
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

  const effectiveScale = Math.max(0.12, Math.min(2.5, fitScale * (zoomPercent / 100)));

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
      setSelIsGroup(false);
      setSelIsCurvedText(false);
      return;
    }

    const idx = objs.indexOf(active);
    setSelectedIndex(idx >= 0 ? idx : null);
    setSelIsGroup(active.type === "group");
    const isCurved = Boolean(active.data?.isCurvedText && active.data?.curvedConfig);
    setSelIsCurvedText(isCurved);
    if (isCurved && active.data?.curvedConfig) {
      setCurvedTextDraft({ ...active.data.curvedConfig });
    }

    const isTxt =
      active.type === "textbox" ||
      active.type === "text" ||
      active.type === "i-text";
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
    setSelLocked(Boolean(active.lockMovementX && active.lockMovementY));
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
    (fmt: FormatPreset, preserveHistory = false) => {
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
      if (!preserveHistory) {
        historyRef.current = [];
        redoRef.current = [];
      }
      pushHistory();
      refreshLayersAndSelection();
    },
    [pushHistory, refreshLayersAndSelection]
  );

  // Measure container and compute deterministic Fit scale
  useEffect(() => {
    const host = viewportHostRef.current;
    if (!host) return;
    const updateScale = () => {
      const availW = Math.max(240, host.clientWidth - (showRulers ? 56 : 32));
      const availH = Math.max(260, Math.min(620, window.innerHeight * 0.64));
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
          if (!restoringRef.current) {
            refreshLayersAndSelection();
          }
        });
        c.on("object:removed", () => {
          if (!restoringRef.current) {
            refreshLayersAndSelection();
          }
        });
        c.on("path:created", (e) => {
          if (e.path) {
            (e.path as TaggedObject).data = { layerLabel: "Brush Stroke" };
            pushHistory();
            refreshLayersAndSelection();
          }
        });

        setReady(true);
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : "Could not initialize vector canvas."
        );
      }
    })();

    return () => {
      disposed = true;
      fabricRef.current?.dispose();
      fabricRef.current = null;
    };
  }, [pushHistory, refreshLayersAndSelection]);

  // Sync Snap-to-Grid & Alignment Guides on drag
  useEffect(() => {
    const c = fabricRef.current;
    if (!c) return;
    const handleMoving = (e: { target?: FabricObject }) => {
      const t = e.target;
      if (!t || activeTool !== "select") return;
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
  }, [snapEnabled, showGrid, gridSize, activeTool, ready]);

  // Populate initial & format-switch deterministic templates
  useEffect(() => {
    if (!ready) return;
    applyTemplate(activeFormat);
  }, [ready, activeFormat, applyTemplate]);

  // Sync active tool mode (Select / Brush / Pen / Eraser / Pan)
  useEffect(() => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;

    c.isDrawingMode = activeTool === "brush";
    c.selection = activeTool === "select";
    c.skipTargetFind = activeTool === "pen" || activeTool === "pan";
    c.defaultCursor =
      activeTool === "pan"
        ? "grab"
        : activeTool === "pen"
          ? "crosshair"
          : activeTool === "eraser"
            ? "cell"
            : "default";

    if (activeTool === "brush") {
      const brush = new fab.PencilBrush(c);
      brush.color = brushColor;
      brush.width = brushWidth;
      c.freeDrawingBrush = brush;
    }

    const onDown = (opt: { e: MouseEvent | TouchEvent; target?: FabricObject }) => {
      if (activeTool === "pan") {
        const ev = "touches" in opt.e ? opt.e.touches[0] : opt.e;
        if (!ev) return;
        panStateRef.current = { active: true, lastX: ev.clientX, lastY: ev.clientY };
        return;
      }
      if (activeTool === "eraser" && opt.target) {
        c.remove(opt.target);
        c.discardActiveObject();
        c.renderAll();
        pushHistory();
        refreshLayersAndSelection();
        return;
      }
      if (activeTool === "pen") {
        const pt = c.getScenePoint(opt.e);
        setPenPoints((prev) => [...prev, { x: pt.x, y: pt.y }]);
      }
    };

    const onMove = (opt: { e: MouseEvent | TouchEvent }) => {
      if (activeTool === "pan" && panStateRef.current.active) {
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
  }, [activeTool, brushColor, brushWidth, effectiveScale, pushHistory, refreshLayersAndSelection, ready]);

  // Undo / Redo helpers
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
    const current = historyRef.current.pop()!;
    redoRef.current.push(current);
    const prev = historyRef.current[historyRef.current.length - 1];
    await restoreJson(prev);
  }, [restoreJson]);

  const handleRedo = useCallback(async () => {
    const next = redoRef.current.pop();
    if (!next) return;
    historyRef.current.push(next);
    await restoreJson(next);
  }, [restoreJson]);

  // Duplicate / Delete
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

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (inInput) return;

      const c = fabricRef.current;
      const active = c?.getActiveObject() as { isEditing?: boolean } | undefined;
      if (active?.isEditing) return;

      if (e.key === "Escape") {
        setPenPoints([]);
        setActiveTool("select");
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (c?.getActiveObjects().length) {
          e.preventDefault();
          handleDelete();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) void handleRedo();
        else void handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        void handleRedo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        void handleDuplicate();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleDelete, handleDuplicate, handleRedo, handleUndo]);

  // Commit Pen / Bezier path
  const commitPenPath = () => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab || penPoints.length < 2) {
      setPenPoints([]);
      return;
    }
    const d = buildSmoothBezierPath(penPoints, penClosed);
    const pathObj = new fab.Path(d, {
      originX: "left",
      originY: "top",
      fill: penClosed && penFillColor !== "transparent" ? penFillColor : "transparent",
      stroke: penStrokeColor,
      strokeWidth: Math.max(2, brushWidth),
      strokeLineCap: "round",
      strokeLineJoin: "round",
    });
    (pathObj as TaggedObject).data = { layerLabel: "Bezier Path" };
    c.add(pathObj);
    c.setActiveObject(pathObj);
    c.renderAll();
    setPenPoints([]);
    setActiveTool("select");
    pushHistory();
    refreshLayersAndSelection();
    onNotify("Committed smooth bezier path.", "success");
  };

  // Add Text / Curved Text / Image / Shapes
  const addTextNode = (kind: "heading" | "body") => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;
    const isHeading = kind === "heading";
    const tb = new fab.Textbox(isHeading ? "Headline Text" : "Double-click to edit paragraph copy", {
      originX: "left",
      originY: "top",
      splitByGrapheme: true,
      left: Math.round(activeFormat.width * 0.1),
      top: Math.round(activeFormat.height * (isHeading ? 0.25 : 0.42)),
      width: Math.round(activeFormat.width * 0.8),
      fontSize: isHeading ? 58 : 28,
      fontWeight: isHeading ? "800" : "400",
      fontFamily: FONT_OPTIONS[0],
      fill: bgColor === "#0f172a" ? "#ffffff" : "#0f172a",
      lineHeight: 1.18,
    });
    c.add(tb);
    c.setActiveObject(tb);
    c.renderAll();
    setActiveTool("select");
    pushHistory();
    refreshLayersAndSelection();
  };

  const addCurvedText = () => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;
    const color = bgColor === "#0f172a" ? "#ffffff" : "#0f172a";
    const cfg: CurvedTextConfig = { ...curvedTextDraft, fill: color };
    const grp = buildCurvedTextGroup(
      fab,
      cfg,
      Math.round(activeFormat.width / 2 - cfg.radius),
      Math.round(activeFormat.height / 2 - cfg.radius / 2)
    );
    normalizeObjectToCanvas(grp, activeFormat.width, activeFormat.height, { margin: 20 });
    c.add(grp);
    c.setActiveObject(grp);
    c.renderAll();
    setActiveTool("select");
    pushHistory();
    refreshLayersAndSelection();
    onNotify("Added editable curved/arc text.", "success");
  };

  const updateSelectedCurvedText = (patch: Partial<CurvedTextConfig>) => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    const active = c?.getActiveObject() as TaggedObject | undefined;
    if (!c || !fab || !active?.data?.isCurvedText) return;
    const nextCfg: CurvedTextConfig = { ...curvedTextDraft, ...patch };
    setCurvedTextDraft(nextCfg);
    const left = active.left ?? activeFormat.width / 2 - nextCfg.radius;
    const top = active.top ?? activeFormat.height / 2 - nextCfg.radius / 2;
    const angle = active.angle ?? 0;
    const idx = c.getObjects().indexOf(active);
    const replacement = buildCurvedTextGroup(fab, nextCfg, left, top);
    replacement.set({ angle });
    c.remove(active);
    c.insertAt(Math.max(0, idx), replacement);
    c.setActiveObject(replacement);
    c.renderAll();
    pushHistory();
    refreshLayersAndSelection();
  };

  const addShape = (
    shape: "rect" | "rounded-rect" | "circle" | "ellipse" | "triangle" | "polygon" | "star" | "line" | "arrow"
  ) => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;
    const cx = Math.round(activeFormat.width / 2);
    const cy = Math.round(activeFormat.height / 2);
    const fill = "#0284c7";
    let obj: FabricObject;

    if (shape === "rect") {
      obj = new fab.Rect({ originX: "left", originY: "top", left: cx - 100, top: cy - 65, width: 200, height: 130, fill });
    } else if (shape === "rounded-rect") {
      obj = new fab.Rect({ originX: "left", originY: "top", left: cx - 105, top: cy - 65, width: 210, height: 130, rx: 24, ry: 24, fill });
    } else if (shape === "circle") {
      obj = new fab.Circle({ originX: "left", originY: "top", left: cx - 75, top: cy - 75, radius: 75, fill });
    } else if (shape === "ellipse") {
      obj = new fab.Ellipse({ originX: "left", originY: "top", left: cx - 105, top: cy - 60, rx: 105, ry: 60, fill });
    } else if (shape === "triangle") {
      obj = new fab.Triangle({ originX: "left", originY: "top", left: cx - 80, top: cy - 75, width: 160, height: 150, fill });
    } else if (shape === "polygon") {
      obj = new fab.Polygon(createPolygonPoints(80, 6), { originX: "left", originY: "top", left: cx - 80, top: cy - 80, fill });
    } else if (shape === "star") {
      obj = new fab.Polygon(createStarPoints(88, 38, 5), { originX: "left", originY: "top", left: cx - 88, top: cy - 88, fill: "#f59e0b" });
    } else if (shape === "arrow") {
      obj = new fab.Path(buildArrowPath(220, 26), {
        originX: "left",
        originY: "top",
        left: cx - 110,
        top: cy - 14,
        fill: "transparent",
        stroke: bgColor === "#0f172a" ? "#ffffff" : "#0f172a",
        strokeWidth: 6,
        strokeLineCap: "round",
        strokeLineJoin: "round",
      });
    } else {
      obj = new fab.Line([cx - 120, cy, cx + 120, cy], {
        originX: "left",
        originY: "top",
        stroke: bgColor === "#0f172a" ? "#ffffff" : "#0f172a",
        strokeWidth: 5,
      });
    }

    (obj as TaggedObject).data = { layerLabel: shape.replace("-", " ") };
    c.add(obj);
    c.setActiveObject(obj);
    c.renderAll();
    setActiveTool("select");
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
        stroke: bgColor === "#0f172a" ? "#38bdf8" : "#0f172a",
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

  // Recovery: Auto-Align / Snap to Grid & Bounds Clamp
  const autoAlignAndSnapAll = () => {
    const c = fabricRef.current;
    if (!c) return;
    c.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const cw = c.getWidth();
    const ch = c.getHeight();
    for (const obj of c.getObjects()) {
      if ((obj as TaggedObject).data?.isBorder) continue;
      normalizeObjectToCanvas(obj, cw, ch, {
        margin: 16,
        snapStep: showGrid ? gridSize : 8,
      });
    }
    c.renderAll();
    pushHistory();
    refreshLayersAndSelection();
    onNotify("Auto-aligned all layers inside safe bounds & snapped to grid.", "success");
  };

  // Background helpers
  const applyBgPreset = (preset: BgPreset) => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;
    if (preset.mode === "solid") {
      c.backgroundColor = preset.c1;
    } else {
      c.backgroundColor = new fab.Gradient({
        type: "linear",
        coords: { x1: 0, y1: 0, x2: activeFormat.width, y2: activeFormat.height },
        colorStops: [
          { offset: 0, color: preset.c1 },
          { offset: 1, color: preset.c2 },
        ],
      });
    }
    setBgColor(preset.c1);
    c.renderAll();
    pushHistory();
  };

  const handleCustomBg = (hex: string) => {
    const c = fabricRef.current;
    if (!c) return;
    setBgColor(hex);
    c.backgroundColor = hex;
    c.renderAll();
    pushHistory();
  };

  // Object mutations
  const updateActive = (props: Record<string, unknown>) => {
    const c = fabricRef.current;
    const active = c?.getActiveObject();
    if (!c || !active) return;
    active.set(props);
    active.setCoords();
    c.renderAll();
    refreshLayersAndSelection();
    pushHistory();
  };

  const toggleShadow = async (enabled: boolean, color = selShadowColor, blur = selShadowBlur) => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    const active = c?.getActiveObject();
    if (!c || !fab || !active) return;
    active.set({
      shadow: enabled
        ? new fab.Shadow({ color, blur, offsetX: 3, offsetY: 3 })
        : null,
    });
    setSelShadowEnabled(enabled);
    setSelShadowColor(color);
    setSelShadowBlur(blur);
    c.renderAll();
    pushHistory();
  };

  const flipActive = (axis: "x" | "y") => {
    const c = fabricRef.current;
    const active = c?.getActiveObject();
    if (!c || !active) return;
    if (axis === "x") active.set({ flipX: !active.flipX });
    else active.set({ flipY: !active.flipY });
    active.setCoords();
    c.renderAll();
    pushHistory();
  };

  const rotateBy = (delta: number) => {
    const c = fabricRef.current;
    const active = c?.getActiveObject();
    if (!c || !active) return;
    const next = Math.round(((active.angle ?? 0) + delta) % 360);
    active.set({ angle: next });
    active.setCoords();
    setSelAngle(next);
    c.renderAll();
    pushHistory();
  };

  const toggleLock = () => {
    const c = fabricRef.current;
    const active = c?.getActiveObject();
    if (!c || !active) return;
    const next = !(active.lockMovementX && active.lockMovementY);
    active.set({
      lockMovementX: next,
      lockMovementY: next,
      lockScalingX: next,
      lockScalingY: next,
      lockRotation: next,
    });
    setSelLocked(next);
    c.renderAll();
    refreshLayersAndSelection();
    pushHistory();
  };

  const toggleLayerVisibility = (index: number) => {
    const c = fabricRef.current;
    const obj = c?.getObjects()[index];
    if (!c || !obj) return;
    obj.set({ visible: obj.visible === false });
    if (obj.visible === false && c.getActiveObject() === obj) c.discardActiveObject();
    c.renderAll();
    refreshLayersAndSelection();
    pushHistory();
  };

  const handleGroup = () => {
    const c = fabricRef.current;
    const fab = fabricModRef.current;
    if (!c || !fab) return;
    const objs = c.getActiveObjects();
    if (objs.length < 2) {
      onNotify("Select 2+ objects (Shift+click or drag marquee) to group.", "info");
      return;
    }
    c.discardActiveObject();
    objs.forEach((o) => c.remove(o));
    const grp = new fab.Group(objs);
    (grp as TaggedObject).data = { layerLabel: `Group (${objs.length})` };
    c.add(grp);
    c.setActiveObject(grp);
    c.renderAll();
    pushHistory();
    refreshLayersAndSelection();
    onNotify("Grouped selected objects.", "success");
  };

  const handleUngroup = () => {
    const c = fabricRef.current;
    const active = c?.getActiveObject() as FabricGroup | undefined;
    if (!c || !active || active.type !== "group") return;
    const children = active.removeAll();
    c.remove(active);
    children.forEach((ch) => {
      ch.setCoords();
      c.add(ch);
    });
    c.discardActiveObject();
    c.renderAll();
    pushHistory();
    refreshLayersAndSelection();
    onNotify("Ungrouped items onto canvas.", "success");
  };

  const handleZOrder = (op: "front" | "forward" | "backward" | "back") => {
    const c = fabricRef.current;
    const active = c?.getActiveObject();
    if (!c || !active) return;
    if (op === "front") c.bringObjectToFront(active);
    else if (op === "forward") c.bringObjectForward(active);
    else if (op === "backward") c.sendObjectBackwards(active);
    else c.sendObjectToBack(active);
    c.renderAll();
    pushHistory();
    refreshLayersAndSelection();
  };

  const alignObjects = (mode: "left" | "center" | "right" | "top" | "middle" | "bottom") => {
    const c = fabricRef.current;
    const active = c?.getActiveObject();
    if (!c || !active) return;
    const cw = c.getWidth();
    const ch = c.getHeight();
    const rect = active.getBoundingRect();
    let dx = 0;
    let dy = 0;
    if (mode === "left") dx = 24 - rect.left;
    else if (mode === "center") dx = cw / 2 - (rect.left + rect.width / 2);
    else if (mode === "right") dx = cw - 24 - (rect.left + rect.width);
    else if (mode === "top") dy = 24 - rect.top;
    else if (mode === "middle") dy = ch / 2 - (rect.top + rect.height / 2);
    else if (mode === "bottom") dy = ch - 24 - (rect.top + rect.height);
    active.set({ left: (active.left ?? 0) + dx, top: (active.top ?? 0) + dy });
    active.setCoords();
    c.renderAll();
    pushHistory();
    refreshLayersAndSelection();
  };

  const distributeObjects = (axis: "h" | "v") => {
    const c = fabricRef.current;
    if (!c) return;
    const objs = c.getActiveObjects();
    if (objs.length < 3) {
      onNotify("Select 3+ objects to distribute evenly.", "info");
      return;
    }
    const sorted = [...objs].sort((a, b) =>
      axis === "h"
        ? a.getBoundingRect().left - b.getBoundingRect().left
        : a.getBoundingRect().top - b.getBoundingRect().top
    );
    const first = sorted[0].getBoundingRect();
    const last = sorted[sorted.length - 1].getBoundingRect();
    if (axis === "h") {
      const totalSpan = last.left + last.width - first.left;
      const sumW = sorted.reduce((acc, o) => acc + o.getBoundingRect().width, 0);
      const gap = (totalSpan - sumW) / (sorted.length - 1);
      let cursor = first.left + first.width + gap;
      for (let i = 1; i < sorted.length - 1; i++) {
        const r = sorted[i].getBoundingRect();
        sorted[i].set({ left: (sorted[i].left ?? 0) + (cursor - r.left) });
        sorted[i].setCoords();
        cursor += r.width + gap;
      }
    } else {
      const totalSpan = last.top + last.height - first.top;
      const sumH = sorted.reduce((acc, o) => acc + o.getBoundingRect().height, 0);
      const gap = (totalSpan - sumH) / (sorted.length - 1);
      let cursor = first.top + first.height + gap;
      for (let i = 1; i < sorted.length - 1; i++) {
        const r = sorted[i].getBoundingRect();
        sorted[i].set({ top: (sorted[i].top ?? 0) + (cursor - r.top) });
        sorted[i].setCoords();
        cursor += r.height + gap;
      }
    }
    c.renderAll();
    pushHistory();
    refreshLayersAndSelection();
    onNotify(`Distributed ${objs.length} items ${axis === "h" ? "horizontally" : "vertically"}.`, "success");
  };

  // Exports & JSON Import
  const exportRaster = (format: "png" | "jpeg" | "webp") => {
    const c = fabricRef.current;
    if (!c) return;
    c.discardActiveObject();
    c.renderAll();
    const dataUrl = c.toDataURL({
      format,
      quality: format === "png" ? 1 : 0.94,
      multiplier: 2,
    });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `nagafile-${activeFormat.id}.${format === "jpeg" ? "jpg" : format}`;
    a.click();
    onNotify(`Exported ${format.toUpperCase()} (${activeFormat.width * 2}×${activeFormat.height * 2}px).`, "success");
  };

  const exportSvg = () => {
    const c = fabricRef.current;
    if (!c) return;
    c.discardActiveObject();
    c.renderAll();
    const svg = c.toSVG();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nagafile-${activeFormat.id}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Exported vector SVG.", "success");
  };

  const exportProjectJson = () => {
    const c = fabricRef.current;
    if (!c) return;
    const payload = {
      version: 2,
      formatId: activeFormat.id,
      width: activeFormat.width,
      height: activeFormat.height,
      bgColor,
      canvas: c.toObject(["data", "selectable", "evented"]),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nagafile-${activeFormat.id}.canvas.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Saved JSON project state.", "success");
  };

  const importProjectJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const c = fabricRef.current;
      if (!c) return;
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          formatId?: DesignCategoryId;
          width?: number;
          height?: number;
          bgColor?: string;
          canvas?: Record<string, unknown>;
        };
        const targetJson = parsed.canvas ?? parsed;
        if (parsed.formatId && FORMAT_PRESETS.some((f) => f.id === parsed.formatId)) {
          setFormatId(parsed.formatId);
        }
        restoringRef.current = true;
        if (parsed.width && parsed.height) {
          c.setDimensions({ width: parsed.width, height: parsed.height });
        }
        await c.loadFromJSON(targetJson);
        c.setViewportTransform([1, 0, 0, 1, 0, 0]);
        for (const obj of c.getObjects()) {
          obj.setCoords();
        }
        if (parsed.bgColor) setBgColor(parsed.bgColor);
        c.renderAll();
        restoringRef.current = false;
        pushHistory();
        refreshLayersAndSelection();
        onNotify("Imported JSON canvas project.", "success");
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
    const img = c.toDataURL({ format: "png", multiplier: 2 });
    const landscape = activeFormat.width > activeFormat.height;
    const doc = new jsPDF({
      orientation: landscape ? "landscape" : "portrait",
      unit: "pt",
      format: [activeFormat.width, activeFormat.height],
    });
    doc.addImage(img, "PNG", 0, 0, activeFormat.width, activeFormat.height);
    doc.save(`nagafile-${activeFormat.id}.pdf`);
    onNotify("Exported print-ready PDF.", "success");
  };

  const exportPrintSheet = () => {
    const c = fabricRef.current;
    if (!c) return;
    c.discardActiveObject();
    c.renderAll();
    const img = c.toDataURL({ format: "png", multiplier: 2 });
    const cols = activeFormat.printSheetCols ?? 2;
    const rows = activeFormat.printSheetRows ?? 2;
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageW = 210;
    const pageH = 297;
    const margin = 12;
    const gap = 6;
    const slotW = (pageW - margin * 2 - gap * (cols - 1)) / cols;
    const slotH = (pageH - margin * 2 - gap * (rows - 1)) / rows;
    const ratio = activeFormat.width / activeFormat.height;
    const drawW = Math.min(slotW, slotH * ratio);
    const drawH = drawW / ratio;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = margin + col * (slotW + gap) + (slotW - drawW) / 2;
        const y = margin + r * (slotH + gap) + (slotH - drawH) / 2;
        doc.addImage(img, "PNG", x, y, drawW, drawH);
      }
    }
    doc.save(`nagafile-${activeFormat.id}-print-sheet.pdf`);
    onNotify("Exported A4 tiled print sheet PDF.", "success");
  };

  const resetZoomAndPan = () => {
    setZoomPercent(100);
    const c = fabricRef.current;
    if (c) {
      c.setViewportTransform([1, 0, 0, 1, 0, 0]);
      c.renderAll();
    }
  };

  const displayW = Math.round(activeFormat.width * effectiveScale);
  const displayH = Math.round(activeFormat.height * effectiveScale);
  const rulerStepPx = activeFormat.width > 1000 ? 200 : 100;
  const xTicks = Array.from(
    { length: Math.floor(activeFormat.width / rulerStepPx) + 1 },
    (_, i) => i * rulerStepPx
  );
  const yTicks = Array.from(
    { length: Math.floor(activeFormat.height / rulerStepPx) + 1 },
    (_, i) => i * rulerStepPx
  );

  return (
    <div className="space-y-4">
      {errorBanner && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
          {errorBanner}
        </div>
      )}

      {/* Top Format + Recovery Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <LayoutTemplate className="h-4 w-4 text-[var(--ink-secondary)] shrink-0" />
          <select
            aria-label="Template Format"
            value={formatId}
            onChange={(e) => setFormatId(e.target.value as DesignCategoryId)}
            className="min-h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 text-xs font-medium text-[var(--ink)]"
          >
            {FORMAT_PRESETS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label} ({f.width}×{f.height})
              </option>
            ))}
          </select>
          <span className="hidden md:inline text-[11px] text-[var(--ink-muted)]">
            {activeFormat.note}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={autoAlignAndSnapAll}
            title="Snap all layers inside safe bounds"
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[11px] font-medium hover:bg-[var(--surface-subtle)] whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" /> Auto-Align
          </button>
          <button
            type="button"
            onClick={() => {
              applyTemplate(activeFormat);
              onNotify("Reset template to clean deterministic layout.", "info");
            }}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[11px] font-medium hover:bg-[var(--surface-subtle)] whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Layout
          </button>
          <button
            type="button"
            onClick={() => void handleUndo()}
            disabled={!canUndo}
            aria-label="Undo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void handleRedo()}
            disabled={!canRedo}
            aria-label="Redo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left/Center Toolbars + Canvas Viewport */}
        <div className="xl:col-span-8 space-y-2.5">
          {/* Primary Vector, Shape, Drawing & Text Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 py-2">
            {/* Mode Tools */}
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: "select", label: "Select & Multi-select", icon: MousePointer2 },
                  { id: "pan", label: "Pan Canvas", icon: Hand },
                  { id: "pen", label: "Pen / Bezier Path", icon: PenTool },
                  { id: "brush", label: "Freehand Brush", icon: Pencil },
                  { id: "eraser", label: "Object Eraser", icon: Eraser },
                ] as Array<{ id: ActiveTool; label: string; icon: typeof MousePointer2 }>
              ).map((t) => {
                const Icon = t.icon;
                const isAct = activeTool === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    aria-label={t.label}
                    onClick={() => setActiveTool(t.id)}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                      isAct
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                        : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}

              <span className="mx-1 h-5 w-px bg-[var(--border-hairline)]" />

              {/* Shapes */}
              <button type="button" title="Rectangle" aria-label="Add rectangle" onClick={() => addShape("rect")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><Square className="h-3.5 w-3.5" /></button>
              <button type="button" title="Rounded Rectangle" aria-label="Add rounded rectangle" onClick={() => addShape("rounded-rect")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[10px] font-bold">Rx</button>
              <button type="button" title="Circle" aria-label="Add circle" onClick={() => addShape("circle")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><CircleIcon className="h-3.5 w-3.5" /></button>
              <button type="button" title="Ellipse" aria-label="Add ellipse" onClick={() => addShape("ellipse")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[10px] font-bold">El</button>
              <button type="button" title="Line" aria-label="Add line" onClick={() => addShape("line")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><Minus className="h-3.5 w-3.5" /></button>
              <button type="button" title="Arrow" aria-label="Add arrow" onClick={() => addShape("arrow")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><ArrowRight className="h-3.5 w-3.5" /></button>
              <button type="button" title="Hexagon Polygon" aria-label="Add polygon" onClick={() => addShape("polygon")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><Hexagon className="h-3.5 w-3.5" /></button>
              <button type="button" title="Star" aria-label="Add star" onClick={() => addShape("star")} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><Star className="h-3.5 w-3.5" /></button>

              <span className="mx-1 h-5 w-px bg-[var(--border-hairline)]" />

              {/* Text & Media */}
              <button type="button" onClick={() => addTextNode("heading")} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2 text-[11px] font-semibold hover:bg-[var(--surface-subtle)]"><Type className="h-3.5 w-3.5" /> Heading</button>
              <button type="button" onClick={() => addTextNode("body")} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px] hover:bg-[var(--surface-subtle)]">Body</button>
              <button type="button" onClick={addCurvedText} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px] hover:bg-[var(--surface-subtle)]">Arc Text</button>
              <label className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px] font-medium hover:bg-[var(--surface-subtle)]">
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
              <button type="button" onClick={toggleBorder} className={`min-h-8 rounded-lg border px-2 text-[11px] font-medium ${showBorder ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)]"}`}>Border</button>
            </div>
          </div>

          {/* Contextual Bar: Pen / Brush / Zoom / Guides */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1.5 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              {activeTool === "brush" && (
                <>
                  <span className="font-medium text-[var(--ink-secondary)]">Brush:</span>
                  <input type="color" value={brushColor} onChange={(e) => setBrushColor(e.target.value)} className="h-6 w-7 rounded border border-[var(--border-hairline)]" />
                  <input type="range" min={1} max={32} value={brushWidth} onChange={(e) => setBrushWidth(Number(e.target.value))} className="w-20 accent-[var(--ink)]" />
                  <span className="font-mono tabular-nums">{brushWidth}px</span>
                </>
              )}
              {activeTool === "pen" && (
                <>
                  <span className="font-medium text-[var(--ink-secondary)]">
                    Pen ({penPoints.length} pts): click canvas
                  </span>
                  <input type="color" value={penStrokeColor} onChange={(e) => setPenStrokeColor(e.target.value)} title="Stroke" className="h-6 w-7 rounded border border-[var(--border-hairline)]" />
                  <select
                    value={penFillColor}
                    onChange={(e) => setPenFillColor(e.target.value)}
                    className="h-6 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 text-[10px]"
                  >
                    <option value="transparent">No Fill</option>
                    <option value="#0284c7">Sky Fill</option>
                    <option value="#0f172a">Ink Fill</option>
                    <option value="#f59e0b">Amber Fill</option>
                  </select>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input type="checkbox" checked={penClosed} onChange={(e) => setPenClosed(e.target.checked)} /> Close
                  </label>
                  <button type="button" onClick={commitPenPath} className="rounded bg-[var(--ink)] px-2 py-0.5 text-[10px] font-semibold text-[var(--canvas)]">Finish</button>
                  <button type="button" onClick={() => setPenPoints([])} className="rounded border border-[var(--border-hairline)] px-2 py-0.5 text-[10px]">Cancel</button>
                </>
              )}
              {activeTool === "eraser" && (
                <span className="text-[var(--ink-secondary)]">Click any object or brush stroke on canvas to erase it.</span>
              )}
              {activeTool === "pan" && (
                <span className="text-[var(--ink-secondary)]">Drag canvas to pan viewport. Click Fit to re-center.</span>
              )}
              {activeTool === "select" && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => setShowGrid((g) => !g)} className={`inline-flex h-7 items-center gap-1 rounded border px-2 ${showGrid ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)] bg-[var(--surface)]"}`}><Grid3x3 className="h-3 w-3" /> Grid</button>
                  {showGrid && (
                    <select value={gridSize} onChange={(e) => setGridSize(Number(e.target.value))} className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 font-mono text-[10px]">
                      <option value={20}>20px</option>
                      <option value={40}>40px</option>
                      <option value={80}>80px</option>
                    </select>
                  )}
                  <button type="button" onClick={() => setSnapEnabled((s) => !s)} className={`h-7 rounded border px-2 ${snapEnabled ? "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)]" : "border-[var(--border-hairline)] text-[var(--ink-muted)]"}`}>Snap {snapEnabled ? "On" : "Off"}</button>
                  <button type="button" onClick={() => setShowRulers((r) => !r)} className={`inline-flex h-7 items-center gap-1 rounded border px-2 ${showRulers ? "border-[var(--border-strong)] bg-[var(--surface)]" : "border-[var(--border-hairline)] text-[var(--ink-muted)]"}`}><Ruler className="h-3 w-3" /> Rulers</button>
                </div>
              )}
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Zoom out" onClick={() => setZoomPercent((z) => Math.max(25, z - 25))} className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)] bg-[var(--surface)]"><ZoomOut className="h-3 w-3" /></button>
              <select
                aria-label="Zoom percentage"
                value={zoomPercent}
                onChange={(e) => setZoomPercent(Number(e.target.value))}
                className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 font-mono text-[10px] tabular-nums"
              >
                {[25, 50, 75, 100, 125, 150, 200, 250].map((pct) => (
                  <option key={pct} value={pct}>{pct}%</option>
                ))}
              </select>
              <button type="button" aria-label="Zoom in" onClick={() => setZoomPercent((z) => Math.min(250, z + 25))} className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)] bg-[var(--surface)]"><ZoomIn className="h-3 w-3" /></button>
              <button type="button" onClick={resetZoomAndPan} className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[10px] font-medium">Fit</button>
            </div>
          </div>

          {/* Scaled Interactive Fabric Viewport + Rulers + Grid + Bezier Preview */}
          <div
            ref={viewportHostRef}
            className="overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4 min-h-[340px]"
          >
            <div className="inline-flex flex-col mx-auto">
              {/* Top X Ruler */}
              {showRulers && (
                <div className="flex items-end mb-1" style={{ marginLeft: 24 }}>
                  <div className="relative h-4 border-b border-[var(--border-strong)]" style={{ width: displayW }}>
                    {xTicks.map((tx) => (
                      <div
                        key={tx}
                        className="absolute bottom-0 border-l border-[var(--border-strong)] text-[9px] font-mono text-[var(--ink-muted)] pl-0.5 leading-none"
                        style={{ left: Math.round(tx * effectiveScale) }}
                      >
                        {tx}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-start">
                {/* Left Y Ruler */}
                {showRulers && (
                  <div className="relative w-6 shrink-0 border-r border-[var(--border-strong)] mr-1" style={{ height: displayH }}>
                    {yTicks.map((ty) => (
                      <div
                        key={ty}
                        className="absolute right-0.5 border-t border-[var(--border-strong)] text-[8px] font-mono text-[var(--ink-muted)] leading-none pt-0.5"
                        style={{ top: Math.round(ty * effectiveScale) }}
                      >
                        {ty}
                      </div>
                    ))}
                  </div>
                )}

                {/* Canvas Frame */}
                <div
                  className="relative shadow-lg shrink-0 bg-white overflow-hidden"
                  style={{ width: displayW, height: displayH }}
                >
                  <div
                    style={{
                      transform: `scale(${effectiveScale})`,
                      transformOrigin: "top left",
                      width: activeFormat.width,
                      height: activeFormat.height,
                    }}
                  >
                    <canvas ref={canvasHostRef} />
                  </div>

                  {/* Grid Overlay */}
                  {showGrid && (
                    <svg
                      className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
                      viewBox={`0 0 ${activeFormat.width} ${activeFormat.height}`}
                      preserveAspectRatio="none"
                    >
                      <defs>
                        <pattern
                          id="nf-canvas-grid"
                          width={gridSize}
                          height={gridSize}
                          patternUnits="userSpaceOnUse"
                        >
                          <path
                            d={`M ${gridSize} 0 L 0 0 0 ${gridSize}`}
                            fill="none"
                            stroke="#0284c7"
                            strokeWidth="1"
                          />
                        </pattern>
                      </defs>
                      <rect width="100%" height="100%" fill="url(#nf-canvas-grid)" />
                    </svg>
                  )}

                  {/* Active Pen / Bezier Live Preview */}
                  {activeTool === "pen" && penPoints.length > 0 && (
                    <svg
                      className="pointer-events-none absolute inset-0 w-full h-full"
                      viewBox={`0 0 ${activeFormat.width} ${activeFormat.height}`}
                      preserveAspectRatio="none"
                    >
                      <path
                        d={buildSmoothBezierPath(penPoints, penClosed)}
                        fill={penClosed && penFillColor !== "transparent" ? penFillColor : "none"}
                        fillOpacity={0.25}
                        stroke={penStrokeColor}
                        strokeWidth={Math.max(2, brushWidth)}
                        strokeDasharray="6 4"
                      />
                      {penPoints.map((p, idx) => (
                        <circle key={idx} cx={p.x} cy={p.y} r={5} fill="#0284c7" stroke="#ffffff" strokeWidth={1.5} />
                      ))}
                    </svg>
                  )}

                  {/* Snap Center Guides */}
                  {snapGuideX !== null && (
                    <div className="pointer-events-none absolute top-0 bottom-0 w-px bg-sky-500" style={{ left: `${snapGuideX}%` }} />
                  )}
                  {snapGuideY !== null && (
                    <div className="pointer-events-none absolute left-0 right-0 h-px bg-sky-500" style={{ top: `${snapGuideY}%` }} />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Background, Properties, Curved Text, Align/Group, Layers, Export */}
        <div className="xl:col-span-4 space-y-3 text-xs">
          {/* Background */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5 space-y-2">
            <h3 className="font-semibold text-[var(--ink)]">Background & Gradients</h3>
            <div className="grid grid-cols-4 gap-1.5">
              {BG_PRESETS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  title={bg.label}
                  onClick={() => applyBgPreset(bg)}
                  className="h-7 rounded-md border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                  style={{
                    background: bg.mode === "gradient" ? `linear-gradient(135deg, ${bg.c1}, ${bg.c2})` : bg.c1,
                  }}
                />
              ))}
              <label className="flex h-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] text-[10px] font-medium">
                Pick
                <input type="color" value={bgColor} onChange={(e) => handleCustomBg(e.target.value)} className="sr-only" />
              </label>
            </div>
          </div>

          {/* Selection Transform / Align / Distribute / Group */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-[var(--ink)]">Transform & Properties</h3>
              {selectedCount > 0 && (
                <div className="flex items-center gap-1">
                  <button type="button" title="Duplicate" aria-label="Duplicate" onClick={() => void handleDuplicate()} className="p-1 rounded border border-[var(--border-hairline)]"><Copy className="h-3.5 w-3.5" /></button>
                  <button type="button" title="Lock/Unlock" aria-label="Lock or unlock" onClick={toggleLock} className="p-1 rounded border border-[var(--border-hairline)]">{selLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}</button>
                  <button type="button" title="Delete" aria-label="Delete" onClick={handleDelete} className="p-1 rounded border border-red-500/40 text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              )}
            </div>

            {selectedCount === 0 ? (
              <p className="text-[11px] text-[var(--ink-muted)]">
                Select any object (or drag a marquee box to multi-select) to transform, group, align, blend, or edit typography.
              </p>
            ) : (
              <div className="space-y-2.5">
                {/* Align & Distribute */}
                <div className="space-y-1">
                  <span className="text-[10px] text-[var(--ink-muted)]">Align & Distribute</span>
                  <div className="grid grid-cols-6 gap-1">
                    <button type="button" title="Align Left" onClick={() => alignObjects("left")} className="flex h-7 items-center justify-center rounded border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><AlignStartVertical className="h-3.5 w-3.5" /></button>
                    <button type="button" title="Align Center X" onClick={() => alignObjects("center")} className="flex h-7 items-center justify-center rounded border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><AlignCenterHorizontal className="h-3.5 w-3.5" /></button>
                    <button type="button" title="Align Right" onClick={() => alignObjects("right")} className="flex h-7 items-center justify-center rounded border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><AlignEndVertical className="h-3.5 w-3.5" /></button>
                    <button type="button" title="Align Top" onClick={() => alignObjects("top")} className="flex h-7 items-center justify-center rounded border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><AlignStartHorizontal className="h-3.5 w-3.5" /></button>
                    <button type="button" title="Align Middle Y" onClick={() => alignObjects("middle")} className="flex h-7 items-center justify-center rounded border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><AlignCenterVertical className="h-3.5 w-3.5" /></button>
                    <button type="button" title="Align Bottom" onClick={() => alignObjects("bottom")} className="flex h-7 items-center justify-center rounded border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"><AlignEndHorizontal className="h-3.5 w-3.5" /></button>
                  </div>
                  <div className="grid grid-cols-4 gap-1 pt-1">
                    <button type="button" onClick={handleGroup} disabled={selectedCount < 2} className="inline-flex h-7 items-center justify-center gap-1 rounded border border-[var(--border-hairline)] text-[10px] disabled:opacity-40"><GroupIcon className="h-3 w-3" /> Group</button>
                    <button type="button" onClick={handleUngroup} disabled={!selIsGroup} className="inline-flex h-7 items-center justify-center gap-1 rounded border border-[var(--border-hairline)] text-[10px] disabled:opacity-40"><Ungroup className="h-3 w-3" /> Ungroup</button>
                    <button type="button" onClick={() => distributeObjects("h")} disabled={selectedCount < 3} className="h-7 rounded border border-[var(--border-hairline)] text-[10px] disabled:opacity-40">Dist H</button>
                    <button type="button" onClick={() => distributeObjects("v")} disabled={selectedCount < 3} className="h-7 rounded border border-[var(--border-hairline)] text-[10px] disabled:opacity-40">Dist V</button>
                  </div>
                </div>

                {/* Flip, Rotate, Z-Order */}
                <div className="grid grid-cols-4 gap-1">
                  <button type="button" title="Flip Horizontal" onClick={() => flipActive("x")} className="inline-flex h-7 items-center justify-center gap-1 rounded border border-[var(--border-hairline)] text-[10px]"><FlipHorizontal2 className="h-3 w-3" /> H</button>
                  <button type="button" title="Flip Vertical" onClick={() => flipActive("y")} className="inline-flex h-7 items-center justify-center gap-1 rounded border border-[var(--border-hairline)] text-[10px]"><FlipVertical2 className="h-3 w-3" /> V</button>
                  <button type="button" title="Rotate -90°" onClick={() => rotateBy(-90)} className="inline-flex h-7 items-center justify-center rounded border border-[var(--border-hairline)]"><RotateCcw className="h-3 w-3" /></button>
                  <button type="button" title="Rotate +90°" onClick={() => rotateBy(90)} className="inline-flex h-7 items-center justify-center rounded border border-[var(--border-hairline)]"><RotateCw className="h-3 w-3" /></button>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  <button type="button" title="Bring to Front" onClick={() => handleZOrder("front")} className="inline-flex h-7 items-center justify-center gap-0.5 rounded border border-[var(--border-hairline)] text-[10px]"><ChevronsUp className="h-3 w-3" /> Front</button>
                  <button type="button" title="Bring Forward" onClick={() => handleZOrder("forward")} className="inline-flex h-7 items-center justify-center gap-0.5 rounded border border-[var(--border-hairline)] text-[10px]"><ArrowUp className="h-3 w-3" /> Fwd</button>
                  <button type="button" title="Send Backward" onClick={() => handleZOrder("backward")} className="inline-flex h-7 items-center justify-center gap-0.5 rounded border border-[var(--border-hairline)] text-[10px]"><ArrowDown className="h-3 w-3" /> Back</button>
                  <button type="button" title="Send to Back" onClick={() => handleZOrder("back")} className="inline-flex h-7 items-center justify-center gap-0.5 rounded border border-[var(--border-hairline)] text-[10px]"><ChevronsDown className="h-3 w-3" /> End</button>
                </div>

                {/* Fill, Stroke, Width, Angle */}
                <div className="grid grid-cols-3 gap-1.5">
                  <label>
                    <span className="block mb-0.5 text-[10px] text-[var(--ink-muted)]">Fill</span>
                    <input type="color" value={selFill} onChange={(e) => updateActive({ fill: e.target.value })} className="h-7 w-full rounded border border-[var(--border-hairline)]" />
                  </label>
                  <label>
                    <span className="block mb-0.5 text-[10px] text-[var(--ink-muted)]">Stroke</span>
                    <input type="color" value={selStroke} onChange={(e) => updateActive({ stroke: e.target.value })} className="h-7 w-full rounded border border-[var(--border-hairline)]" />
                  </label>
                  <label>
                    <span className="block mb-0.5 text-[10px] text-[var(--ink-muted)]">Stroke W</span>
                    <input type="number" min={0} max={24} value={selStrokeWidth} onChange={(e) => updateActive({ strokeWidth: Math.max(0, Number(e.target.value) || 0) })} className="h-7 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 font-mono text-[11px]" />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label>
                    <span className="block mb-0.5 text-[10px] text-[var(--ink-muted)]">Angle (°)</span>
                    <input type="number" value={selAngle} onChange={(e) => updateActive({ angle: Number(e.target.value) || 0 })} className="h-7 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 font-mono text-[11px]" />
                  </label>
                  <label>
                    <span className="block mb-0.5 text-[10px] text-[var(--ink-muted)]">Blend Mode</span>
                    <select value={selBlendMode} onChange={(e) => updateActive({ globalCompositeOperation: e.target.value })} className="h-7 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1 text-[11px]">
                      {BLEND_MODES.map((m) => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block">
                  <div className="flex justify-between mb-0.5 text-[10px]">
                    <span className="text-[var(--ink-muted)]">Opacity</span>
                    <span className="font-mono tabular-nums">{Math.round(selOpacity * 100)}%</span>
                  </div>
                  <input type="range" min={0.05} max={1} step={0.05} value={selOpacity} onChange={(e) => updateActive({ opacity: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                </label>

                {/* Shadow */}
                <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2">
                  <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                    <input type="checkbox" checked={selShadowEnabled} onChange={(e) => void toggleShadow(e.target.checked)} />
                    Shadow
                  </label>
                  {selShadowEnabled && (
                    <div className="flex items-center gap-1.5">
                      <input type="color" value={selShadowColor} onChange={(e) => void toggleShadow(true, e.target.value, selShadowBlur)} className="h-6 w-7 rounded border border-[var(--border-hairline)]" />
                      <input type="range" min={0} max={32} value={selShadowBlur} onChange={(e) => void toggleShadow(true, selShadowColor, Number(e.target.value))} className="w-16 accent-[var(--ink)]" />
                    </div>
                  )}
                </div>

                {/* Curved / Arc Text Editor */}
                {selIsCurvedText && (
                  <div className="space-y-2 border-t border-[var(--border-hairline)] pt-2">
                    <span className="text-[11px] font-semibold text-[var(--ink)]">Curved / Arc Text</span>
                    <input value={curvedTextDraft.text} onChange={(e) => updateSelectedCurvedText({ text: e.target.value })} className="h-7 w-full rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px]" />
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[10px]">
                        Radius ({curvedTextDraft.radius}px)
                        <input type="range" min={60} max={420} value={curvedTextDraft.radius} onChange={(e) => updateSelectedCurvedText({ radius: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                      </label>
                      <label className="text-[10px]">
                        Size ({curvedTextDraft.fontSize}px)
                        <input type="range" min={14} max={96} value={curvedTextDraft.fontSize} onChange={(e) => updateSelectedCurvedText({ fontSize: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                      </label>
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-[10px] cursor-pointer">
                      <input type="checkbox" checked={Boolean(curvedTextDraft.reverse)} onChange={(e) => updateSelectedCurvedText({ reverse: e.target.checked })} />
                      Flip Arc Direction (Bottom curve)
                    </label>
                  </div>
                )}

                {/* Typography Controls */}
                {selIsText && (
                  <div className="space-y-2 border-t border-[var(--border-hairline)] pt-2">
                    <select value={selFontFamily} onChange={(e) => updateActive({ fontFamily: e.target.value })} className="w-full min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11px]">
                      {FONT_OPTIONS.map((f) => (
                        <option key={f} value={f}>{f.split(",")[0].replace(/'/g, "")}</option>
                      ))}
                    </select>
                    <div className="flex flex-wrap items-center gap-1">
                      <input type="number" min={10} max={240} value={selFontSize} onChange={(e) => updateActive({ fontSize: Math.max(10, Number(e.target.value) || 12) })} className="w-16 h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 font-mono text-[11px]" />
                      <select value={selFontWeight} onChange={(e) => updateActive({ fontWeight: e.target.value })} className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1 text-[10px]">
                        <option value="400">400</option>
                        <option value="600">600</option>
                        <option value="700">700</option>
                        <option value="800">800</option>
                        <option value="900">900</option>
                      </select>
                      <button type="button" onClick={() => updateActive({ fontWeight: selFontWeight === "700" || selFontWeight === "800" ? "400" : "700" })} className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)]"><Bold className="h-3 w-3" /></button>
                      <button type="button" onClick={() => updateActive({ fontStyle: selItalic ? "normal" : "italic" })} className={`inline-flex h-7 w-7 items-center justify-center rounded border ${selItalic ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]" : "border-[var(--border-hairline)]"}`}><Italic className="h-3 w-3" /></button>
                      <button type="button" onClick={() => updateActive({ textAlign: "left" })} className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)]"><AlignLeft className="h-3 w-3" /></button>
                      <button type="button" onClick={() => updateActive({ textAlign: "center" })} className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)]"><AlignCenter className="h-3 w-3" /></button>
                      <button type="button" onClick={() => updateActive({ textAlign: "right" })} className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)]"><AlignRight className="h-3 w-3" /></button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <label>
                        Letter Spacing ({selCharSpacing})
                        <input type="range" min={-50} max={400} step={10} value={selCharSpacing} onChange={(e) => updateActive({ charSpacing: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                      </label>
                      <label>
                        Line Height ({selLineHeight.toFixed(2)})
                        <input type="range" min={0.8} max={2.4} step={0.05} value={selLineHeight} onChange={(e) => updateActive({ lineHeight: Number(e.target.value) })} className="w-full accent-[var(--ink)]" />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Layers Panel */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5 space-y-2">
            <h3 className="font-semibold text-[var(--ink)]">Layers ({layers.length})</h3>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {[...layers].reverse().map((l) => (
                <div
                  key={l.index}
                  className={`flex items-center justify-between gap-1 rounded-md border px-2 py-1 text-[11px] ${
                    selectedIndex === l.index
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)]"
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
                    aria-label={l.visible ? "Hide layer" : "Show layer"}
                    onClick={() => toggleLayerVisibility(l.index)}
                    className="p-0.5 opacity-80 hover:opacity-100"
                  >
                    {l.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  </button>
                  {l.locked && <Lock className="h-3 w-3 shrink-0 opacity-80" />}
                </div>
              ))}
            </div>
          </div>

          {/* Import / Export */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5 space-y-2">
            <h3 className="font-semibold text-[var(--ink)]">Import, Export & Print</h3>
            <div className="grid grid-cols-3 gap-1.5">
              <button type="button" onClick={() => exportRaster("png")} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg bg-[var(--ink)] px-2 text-[11px] font-semibold text-[var(--canvas)]"><Download className="h-3 w-3" /> PNG</button>
              <button type="button" onClick={() => exportRaster("jpeg")} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-strong)] px-2 text-[11px] font-medium"><Download className="h-3 w-3" /> JPG</button>
              <button type="button" onClick={() => exportRaster("webp")} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-strong)] px-2 text-[11px] font-medium"><Download className="h-3 w-3" /> WebP</button>
              <button type="button" onClick={exportSvg} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-strong)] px-2 text-[11px] font-medium"><Download className="h-3 w-3" /> SVG</button>
              <button type="button" onClick={exportPdf} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-strong)] px-2 text-[11px] font-medium"><Download className="h-3 w-3" /> PDF</button>
              <button type="button" onClick={exportPrintSheet} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-strong)] px-2 text-[11px] font-medium"><Printer className="h-3 w-3" /> Sheet</button>
              <button type="button" onClick={exportProjectJson} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]"><FileJson className="h-3 w-3" /> Save JSON</button>
              <label className="inline-flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]">
                <FolderOpen className="h-3 w-3" /> Load JSON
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
              <button type="button" onClick={() => window.print()} className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]"><Printer className="h-3 w-3" /> Print</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
