"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Brush,
  Circle as CircleIcon,
  Code2,
  Copy,
  Crop,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileJson,
  FolderOpen,
  Grid,
  ImagePlus,
  Lasso,
  Layers,
  LayoutGrid,
  Lock,
  Minus,
  MousePointer2,
  PaintBucket,
  Pencil,
  Pipette,
  Play,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  Scissors,
  Square,
  Stamp,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  AlertTriangle,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  BLEND_MODES,
  CURVE_PRESETS,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_AUTO_LAYOUT,
  MAGIC_RESIZE_FORMATS,
  STICKER_PACK,
  TEMPLATE_PRESETS,
  applyAutoLayout,
  buildFilterString,
  createLayer,
  exportFrameToSvg,
  generateInspectSnippets,
  hydrateTemplate,
  magicResizeFrame,
  nextDesignId,
  normalizeFrameLayers,
  renderFrameToCanvas,
  resizeFrameWithConstraints,
  type ConstraintAxis,
  type DesignBlendMode,
  type DesignFrame,
  type DesignLayer,
  type DesignProject,
  type DesignToolId,
  type LayerAdjustments,
  type PrototypeFlow,
  type PrototypeTransition,
  type PrototypeTrigger,
  type TemplatePresetId,
} from "@/src/lib/design/templateHydrator";
import {
  DEVICE_PRESET_GROUPS,
  getDevicePreset,
  inferPresetFromLegacyShell,
  type DeviceOrientation,
  type DevicePresetId,
} from "@/src/data/devicePresets";
import {
  WORKSPACE_PROFILES,
  getWorkspaceProfile,
  type StudioWorkspaceId,
} from "@/src/lib/design/workspaceProfiles";
import {
  importNagaWireFile,
  parseNagaWireText,
  serializeNagaWire,
  type NagaWireImportResult,
} from "@/src/lib/design/nagaWireCodec";
import { PrototypeDeviceStage } from "./PrototypeDeviceStage";
import { PrototypeFlowCanvas, type WireConnection } from "./PrototypeFlowCanvas";
import { TRANSITION_LABELS, TransitionPreviewBox } from "./TransitionPreviewBox";
import {
  ALL_CREATIVE_TEMPLATES,
  loadCustomSavedTemplates,
  persistCustomSavedTemplates,
  type CreativeCategoryId,
  type CustomSavedTemplate,
} from "@/src/data/creativeTemplates";
import { CreativeTemplateGallery, type GalleryTab } from "@/src/components/design/CreativeTemplateGallery";

interface BrandKit {
  name: string;
  colors: string[];
  headingFont: string;
  bodyFont: string;
  logoDataUrl: string;
  watermarkText: string;
}

const DEFAULT_BRAND_KIT: BrandKit = {
  name: "My Brand Kit",
  colors: ["#0f172a", "#2563eb", "#0f766e", "#facc15"],
  headingFont: "'Plus Jakarta Sans', 'DM Sans', system-ui, sans-serif",
  bodyFont: "'DM Sans', 'Plus Jakarta Sans', system-ui, sans-serif",
  logoDataUrl: "",
  watermarkText: "nagafile.vercel.app",
};

const BRAND_KIT_STORAGE_KEY = "nagafile-brand-kit-v1";

type PrintPaperId = "a4" | "4r" | "5r" | "6r";

const PRINT_PAPERS: Record<PrintPaperId, { label: string; w: number; h: number }> = {
  a4: { label: "A4 (210×297mm)", w: 210, h: 297 },
  "4r": { label: "4R (102×152mm)", w: 102, h: 152 },
  "5r": { label: "5R (127×178mm)", w: 127, h: 178 },
  "6r": { label: "6R (152×203mm)", w: 152, h: 203 },
};

const TOOL_BUTTONS: Array<{ id: DesignToolId; label: string; icon: typeof MousePointer2 }> = [
  { id: "move", label: "Move", icon: MousePointer2 },
  { id: "crop", label: "Crop", icon: Crop },
  { id: "marquee", label: "Select", icon: Square },
  { id: "lasso", label: "Lasso", icon: Lasso },
  { id: "brush", label: "Brush", icon: Brush },
  { id: "pencil", label: "Pencil", icon: Pencil },
  { id: "eraser", label: "Eraser", icon: Eraser },
  { id: "bucket", label: "Fill", icon: PaintBucket },
  { id: "clone", label: "Clone", icon: Stamp },
  { id: "eyedropper", label: "Pick", icon: Pipette },
  { id: "rect", label: "Rect", icon: Square },
  { id: "circle", label: "Circle", icon: CircleIcon },
  { id: "line", label: "Line", icon: Minus },
  { id: "text", label: "Text", icon: Type },
];

export function NagaDesignStudio({
  onNotify = () => {},
  initialWorkspace = "craft",
  embeddedInUnified = false,
  protoTriggerCount = 0,
  onProtoClosed,
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
  initialWorkspace?: StudioWorkspaceId;
  embeddedInUnified?: boolean;
  protoTriggerCount?: number;
  onProtoClosed?: () => void;
}) {
  const initialProfile = getWorkspaceProfile(initialWorkspace);
  const [project, setProject] = useState<DesignProject>(() => hydrateTemplate(initialProfile.defaultPreset));
  const [undoStack, setUndoStack] = useState<DesignProject[]>([]);
  const [redoStack, setRedoStack] = useState<DesignProject[]>([]);

  const [mode, setMode] = useState<StudioWorkspaceId>(initialWorkspace);
  const prevInitialWorkspaceRef = useRef<StudioWorkspaceId>(initialWorkspace);
  const activeProfile = getWorkspaceProfile(mode);
  const [showInspect, setShowInspect] = useState(false);
  const [selectedWireKey, setSelectedWireKey] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<DesignToolId>("move");
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(0.6);
  const [showGrid, setShowGrid] = useState(true);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showRulers, setShowRulers] = useState(true);
  const [brushColor, setBrushColor] = useState("#2563eb");
  const [brushSize, setBrushSize] = useState(14);
  const [printPaper, setPrintPaper] = useState<PrintPaperId>("a4");
  const [errorBanner, setErrorBanner] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [pasteImportText, setPasteImportText] = useState("");
  const [importDiag, setImportDiag] = useState<NagaWireImportResult | null>(null);

  // Interactive selections & clone stamp state
  const [marqueeRect, setMarqueeRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [lassoPoints, setLassoPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [cloneSource, setCloneSource] = useState<{ x: number; y: number } | null>(null);

  // Explicit device preset state (single source of truth — NEVER derived from window.innerWidth!)
  const [devicePresetId, setDevicePresetId] = useState<DevicePresetId>("iphone-16-pro");
  const [deviceOrientation, setDeviceOrientation] = useState<DeviceOrientation>("portrait");

  // Local Brand Kit (persisted locally in localStorage) & left panel sub-tab
  const [leftTab, setLeftTab] = useState<"layers" | "stickers" | "brand" | "resize">(initialProfile.defaultLeftTab);
  const [brandKit, setBrandKit] = useState<BrandKit>(DEFAULT_BRAND_KIT);
  const [newBrandColor, setNewBrandColor] = useState("#2563eb");

  // Expanded Template Gallery & user-saved templates
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [customTemplates, setCustomTemplates] = useState<CustomSavedTemplate[]>([]);
  const lastLoadedSnapshotRef = useRef<DesignProject | null>(null);

  useEffect(() => {
    const saved = loadCustomSavedTemplates();
    if (saved.length > 0) {
      const raf = window.requestAnimationFrame(() => setCustomTemplates(saved));
      return () => window.cancelAnimationFrame(raf);
    }
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(BRAND_KIT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<BrandKit>;
        const raf = window.requestAnimationFrame(() =>
          setBrandKit((prev) => ({
            ...prev,
            ...parsed,
            colors: Array.isArray(parsed.colors) && parsed.colors.length > 0 ? parsed.colors : prev.colors,
          }))
        );
        return () => window.cancelAnimationFrame(raf);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const updateBrandKit = useCallback((patch: Partial<BrandKit>) => {
    setBrandKit((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(BRAND_KIT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  // Prototype player state
  const [playingProto, setPlayingProto] = useState(false);
  const [protoFrameId, setProtoFrameId] = useState<string>("");
  const [protoPrevFrameId, setProtoPrevFrameId] = useState<string | null>(null);
  const [protoHistory, setProtoHistory] = useState<string[]>([]);
  const [protoAnim, setProtoAnim] = useState<PrototypeTransition>("instant");
  const [protoDurationMs, setProtoDurationMs] = useState<number>(320);
  const [activeFlowId, setActiveFlowId] = useState<string>("flow-1");
  const prevProtoTriggerRef = useRef<number>(protoTriggerCount);

  const stageCanvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    kind: "move" | "resize" | "draw" | "marquee" | "lasso" | "clone";
    layerId?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    rasterCanvas?: HTMLCanvasElement;
    rasterCtx?: CanvasRenderingContext2D | null;
    snapshot?: DesignProject;
  } | null>(null);

  const activeFrame = useMemo(
    () => project.frames.find((f) => f.id === project.activeFrameId) ?? project.frames[0],
    [project.frames, project.activeFrameId]
  );

  const selectedLayer = useMemo(
    () => activeFrame.layers.find((l) => l.id === selectedLayerId) ?? null,
    [activeFrame.layers, selectedLayerId]
  );

  const commit = useCallback((updater: (prev: DesignProject) => DesignProject, recordUndo = true) => {
    setProject((prev) => {
      const next = updater(prev);
      if (recordUndo) {
        setUndoStack((u) => [...u.slice(-24), prev]);
        setRedoStack([]);
      }
      return next;
    });
  }, []);

  const updateActiveFrame = useCallback(
    (updater: (frame: DesignFrame) => DesignFrame, recordUndo = true) => {
      commit((prev) => ({
        ...prev,
        frames: prev.frames.map((f) => (f.id === prev.activeFrameId ? normalizeFrameLayers(updater(f)) : f)),
      }), recordUndo);
    },
    [commit]
  );

  const updateSelectedLayer = useCallback(
    (patch: Partial<DesignLayer>, recordUndo = true) => {
      if (!selectedLayerId) return;
      updateActiveFrame((frame) => {
        const target = frame.layers.find((l) => l.id === selectedLayerId);
        const masterId = target?.isMaster ? target.id : null;
        return {
          ...frame,
          layers: frame.layers.map((l) => {
            if (l.id === selectedLayerId) return { ...l, ...patch };
            // Propagate master fill/radius changes cleanly to un-overridden instances
            if (masterId && l.masterId === masterId && patch.fill !== undefined && l.fill === target?.fill) {
              return { ...l, fill: patch.fill };
            }
            return l;
          }),
        };
      }, recordUndo);
    },
    [selectedLayerId, updateActiveFrame]
  );

  const handleUndo = () => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const prev = u[u.length - 1];
      setRedoStack((r) => [...r.slice(-24), project]);
      setProject(prev);
      return u.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setUndoStack((u) => [...u.slice(-24), project]);
      setProject(next);
      return r.slice(0, -1);
    });
  };

  const loadTemplate = (presetId: TemplatePresetId) => {
    const hydrated = hydrateTemplate(presetId);
    lastLoadedSnapshotRef.current = JSON.parse(JSON.stringify(hydrated)) as DesignProject;
    setProject(hydrated);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedLayerId(null);
    setMarqueeRect(null);
    setLassoPoints([]);
    const f = hydrated.frames[0];
    const nextPresetId = f.devicePresetId ?? inferPresetFromLegacyShell(f.deviceShell, f.width, f.height);
    const nextPreset = getDevicePreset(nextPresetId);
    setDevicePresetId(nextPreset.id);
    setDeviceOrientation(nextPreset.defaultOrientation);
    const autoZoom = Math.min(0.85, 620 / Math.max(f.width, f.height * 0.85));
    setZoom(Math.max(0.28, Number(autoZoom.toFixed(2))));
    onNotify(`Loaded grid-locked ${f.name}.`, "success");
  };

  const loadCustomProject = (incoming: DesignProject, label: string, cloneMode: boolean, category: CreativeCategoryId) => {
    const copy = JSON.parse(JSON.stringify(incoming)) as DesignProject;
    if (cloneMode) {
      copy.name = label;
      copy.frames = copy.frames.map((fr, idx) => ({
        ...fr,
        id: nextDesignId(`frame-${idx}`),
        layers: fr.layers.map((l) => ({ ...l, id: nextDesignId("layer") })),
      }));
      copy.activeFrameId = copy.frames[0].id;
    }
    lastLoadedSnapshotRef.current = JSON.parse(JSON.stringify(copy)) as DesignProject;
    setProject(copy);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedLayerId(null);
    setMarqueeRect(null);
    setLassoPoints([]);
    const f = copy.frames[0];
    const autoZoom = Math.min(0.85, 620 / Math.max(f.width, f.height * 0.85));
    setZoom(Math.max(0.28, Number(autoZoom.toFixed(2))));
    setGalleryOpen(false);
    if (category === "poster" || category === "logo" || category === "banner") {
      setMode(category);
    }
    onNotify(`${cloneMode ? "Cloned" : "Loaded"} ${label}.`, "success");
  };

  const handleSaveCurrentTemplate = (name: string, category: CreativeCategoryId) => {
    const snapshot = JSON.parse(JSON.stringify(project)) as DesignProject;
    const item: CustomSavedTemplate = {
      id: `ctpl-${Date.now()}`,
      name,
      category,
      createdAt: new Date().toISOString(),
      project: snapshot,
    };
    const next = [item, ...customTemplates];
    setCustomTemplates(next);
    persistCustomSavedTemplates(next);
    onNotify(`Saved "${name}" to your custom template library.`, "success");
  };

  const handleDeleteCustomTemplate = (id: string) => {
    const next = customTemplates.filter((item) => item.id !== id);
    setCustomTemplates(next);
    persistCustomSavedTemplates(next);
    onNotify("Removed saved template.", "info");
  };

  const cloneActiveFrame = () => {
    const clonedId = nextDesignId("frame");
    const clonedFrame: DesignFrame = {
      ...(JSON.parse(JSON.stringify(activeFrame)) as DesignFrame),
      id: clonedId,
      name: `${activeFrame.name} Copy`,
      layers: activeFrame.layers.map((l) => ({ ...l, id: nextDesignId("layer") })),
    };
    commit((prev) => ({
      ...prev,
      activeFrameId: clonedId,
      frames: [...prev.frames, clonedFrame],
    }));
    setSelectedLayerId(null);
    onNotify(`Cloned "${activeFrame.name}".`, "success");
  };

  const zoomFit = () => {
    const autoZoom = Math.min(0.95, 620 / Math.max(activeFrame.width, activeFrame.height * 0.85));
    setZoom(Math.max(0.25, Number(autoZoom.toFixed(2))));
  };

  const projectPresetRef = useRef(project.presetId);
  useEffect(() => {
    projectPresetRef.current = project.presetId;
  }, [project.presetId]);

  const switchWorkspace = (nextId: StudioWorkspaceId) => {
    const profile = getWorkspaceProfile(nextId);
    setMode(nextId);
    setLeftTab(profile.defaultLeftTab);
    setShowInspect(false);
    setActiveTool("move");
    if (!profile.allowedPresets.includes(projectPresetRef.current)) {
      loadTemplate(profile.defaultPreset);
    }
  };

  useEffect(() => {
    if (prevInitialWorkspaceRef.current !== initialWorkspace) {
      prevInitialWorkspaceRef.current = initialWorkspace;
      const profile = getWorkspaceProfile(initialWorkspace);
      const raf = window.requestAnimationFrame(() => {
        setMode(initialWorkspace);
        setLeftTab(profile.defaultLeftTab);
        setShowInspect(false);
        setActiveTool("move");
        if (!profile.allowedPresets.includes(projectPresetRef.current)) {
          const hydrated = hydrateTemplate(profile.defaultPreset);
          setProject(hydrated);
          setUndoStack([]);
          setRedoStack([]);
          setSelectedLayerId(null);
          const f = hydrated.frames[0];
          const nextPresetId = f.devicePresetId ?? inferPresetFromLegacyShell(f.deviceShell, f.width, f.height);
          const nextPreset = getDevicePreset(nextPresetId);
          setDevicePresetId(nextPreset.id);
          setDeviceOrientation(nextPreset.defaultOrientation);
          const autoZoom = Math.min(0.85, 620 / Math.max(f.width, f.height * 0.85));
          setZoom(Math.max(0.28, Number(autoZoom.toFixed(2))));
        }
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [initialWorkspace]);

  const resetTemplate = () => {
    if (lastLoadedSnapshotRef.current) {
      const restored = JSON.parse(JSON.stringify(lastLoadedSnapshotRef.current)) as DesignProject;
      setProject(restored);
      setUndoStack([]);
      setRedoStack([]);
      setSelectedLayerId(null);
      onNotify(`Reset "${restored.name}" to clean layout.`, "info");
      return;
    }
    loadTemplate(project.presetId);
  };

  const addNewFrame = () => {
    const newId = nextDesignId("frame");
    const newFrame: DesignFrame = {
      ...activeFrame,
      id: newId,
      name: `Screen ${project.frames.length + 1}`,
      layers: [
        createLayer({
          name: "Heading",
          kind: "text",
          x: activeFrame.safeMargin,
          y: activeFrame.safeMargin + 40,
          w: activeFrame.width - activeFrame.safeMargin * 2,
          h: 64,
          text: `Frame ${project.frames.length + 1}`,
          fontSize: 40,
          fontWeight: "700",
          fill: activeFrame.background === "#0f172a" ? "#ffffff" : "#0f172a",
          zIndex: 1,
        }),
      ],
    };
    commit((prev) => ({
      ...prev,
      activeFrameId: newId,
      frames: [...prev.frames, newFrame],
    }));
    setSelectedLayerId(null);
  };

  // Layer creation helpers
  const addLayer = (kind: DesignLayer["kind"]) => {
    const cx = Math.round(activeFrame.width / 2 - 110);
    const cy = Math.round(activeFrame.height / 2 - 60);
    const nextZ = activeFrame.layers.length + 1;
    const isDark = activeFrame.background.toLowerCase().startsWith("#0") || activeFrame.background.toLowerCase().startsWith("#1");
    let layer: DesignLayer;
    if (kind === "text") {
      layer = createLayer({ name: `Text ${nextZ}`, kind: "text", x: cx, y: cy, w: 320, h: 64, text: "Edit text", fontSize: 38, fontWeight: "700", fill: isDark ? "#ffffff" : "#0f172a", zIndex: nextZ });
    } else if (kind === "circle") {
      layer = createLayer({ name: `Circle ${nextZ}`, kind: "circle", x: cx, y: cy, w: 180, h: 180, fill: brushColor, zIndex: nextZ });
    } else if (kind === "line") {
      layer = createLayer({ name: `Line ${nextZ}`, kind: "line", x: cx, y: cy, w: 260, h: 6, fill: brushColor, zIndex: nextZ });
    } else {
      layer = createLayer({ name: `Rectangle ${nextZ}`, kind: "rect", x: cx, y: cy, w: 240, h: 140, fill: brushColor, radius: 14, zIndex: nextZ });
    }
    updateActiveFrame((frame) => applyAutoLayout({ ...frame, layers: [...frame.layers, layer] }));
    setSelectedLayerId(layer.id);
  };

  const handleUploadImageLayer = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) {
      setErrorBanner("Choose a valid image file (PNG, JPG, WEBP, or GIF).");
      return;
    }
    setErrorBanner("");
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxW = activeFrame.width * 0.65;
        const maxH = activeFrame.height * 0.65;
        const scale = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.max(40, Math.round(img.width * scale));
        const h = Math.max(40, Math.round(img.height * scale));
        const layer = createLayer({
          name: file.name.slice(0, 22),
          kind: "image",
          x: Math.round((activeFrame.width - w) / 2),
          y: Math.round((activeFrame.height - h) / 2),
          w,
          h,
          fill: "transparent",
          imageDataUrl: url,
          zIndex: activeFrame.layers.length + 1,
        });
        updateActiveFrame((frame) => ({ ...frame, layers: [...frame.layers, layer] }));
        setSelectedLayerId(layer.id);
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
  };

  const duplicateLayer = (id: string) => {
    updateActiveFrame((frame) => {
      const target = frame.layers.find((l) => l.id === id);
      if (!target) return frame;
      const copy: DesignLayer = {
        ...target,
        id: nextDesignId("layer"),
        name: `${target.name} Copy`,
        x: target.x + 24,
        y: target.y + 24,
        zIndex: frame.layers.length + 1,
        isMaster: false,
      };
      return { ...frame, layers: [...frame.layers, copy] };
    });
  };

  const reorderLayer = (id: string, dir: 1 | -1) => {
    updateActiveFrame((frame) => {
      const sorted = [...frame.layers].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((l) => l.id === id);
      const swap = idx + dir;
      if (idx < 0 || swap < 0 || swap >= sorted.length) return frame;
      const temp = sorted[idx];
      sorted[idx] = sorted[swap];
      sorted[swap] = temp;
      return { ...frame, layers: sorted.map((l, i) => ({ ...l, zIndex: i + 1 })) };
    });
  };

  const mergeLayerDown = async () => {
    if (!selectedLayer) return;
    const sorted = [...activeFrame.layers].sort((a, b) => a.zIndex - b.zIndex);
    const idx = sorted.findIndex((l) => l.id === selectedLayer.id);
    if (idx <= 0) {
      setErrorBanner("Select a layer above another layer to merge down.");
      return;
    }
    const lower = sorted[idx - 1];
    const tmpFrame: DesignFrame = { ...activeFrame, background: "transparent", bgGradient: undefined, layers: [lower, selectedLayer] };
    const canvas = await renderFrameToCanvas(tmpFrame);
    const merged: DesignLayer = createLayer({
      name: `${lower.name} + ${selectedLayer.name}`,
      kind: "raster",
      x: 0,
      y: 0,
      w: activeFrame.width,
      h: activeFrame.height,
      fill: "transparent",
      imageDataUrl: canvas.toDataURL("image/png"),
      zIndex: lower.zIndex,
    });
    updateActiveFrame((frame) => ({
      ...frame,
      layers: [...frame.layers.filter((l) => l.id !== lower.id && l.id !== selectedLayer.id), merged],
    }));
    setSelectedLayerId(merged.id);
    onNotify("Merged layers down into raster layer.", "success");
  };

  const flattenFrame = async () => {
    const canvas = await renderFrameToCanvas(activeFrame);
    const flat: DesignLayer = createLayer({
      name: "Flattened Canvas",
      kind: "raster",
      x: 0,
      y: 0,
      w: activeFrame.width,
      h: activeFrame.height,
      fill: "transparent",
      imageDataUrl: canvas.toDataURL("image/png"),
      zIndex: 1,
    });
    updateActiveFrame((frame) => ({ ...frame, layers: [flat] }));
    setSelectedLayerId(flat.id);
    onNotify("Flattened frame into single layer.", "success");
  };

  const makeComponent = () => {
    if (!selectedLayer) return;
    updateSelectedLayer({ isMaster: true, masterId: undefined });
    onNotify(`"${selectedLayer.name}" marked as Master Component.`, "success");
  };

  const spawnInstance = () => {
    if (!selectedLayer || !selectedLayer.isMaster) return;
    const inst: DesignLayer = {
      ...selectedLayer,
      id: nextDesignId("inst"),
      name: `${selectedLayer.name} Instance`,
      x: selectedLayer.x + 28,
      y: selectedLayer.y + 28,
      isMaster: false,
      masterId: selectedLayer.id,
      zIndex: activeFrame.layers.length + 1,
    };
    updateActiveFrame((frame) => ({ ...frame, layers: [...frame.layers, inst] }));
    setSelectedLayerId(inst.id);
  };

  const detachInstance = () => {
    if (!selectedLayer || !selectedLayer.masterId) return;
    updateSelectedLayer({ masterId: undefined });
    onNotify("Detached component instance.", "info");
  };

  const applyCropToMarquee = () => {
    if (!marqueeRect || marqueeRect.w < 30 || marqueeRect.h < 30) {
      setErrorBanner("Use the Select (Marquee) tool to drag a crop region first.");
      return;
    }
    const c = marqueeRect;
    updateActiveFrame((frame) => ({
      ...frame,
      width: Math.round(c.w),
      height: Math.round(c.h),
      layers: frame.layers.map((l) => ({ ...l, x: Math.round(l.x - c.x), y: Math.round(l.y - c.y) })),
    }));
    setMarqueeRect(null);
    setActiveTool("move");
    onNotify(`Cropped frame to ${Math.round(c.w)}×${Math.round(c.h)}px.`, "success");
  };

  // Convert pointer event into frame coordinates
  const toFrameCoords = (e: React.PointerEvent) => {
    const el = stageCanvasRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
    };
  };

  const ensureRasterLayer = (): DesignLayer => {
    if (selectedLayer && selectedLayer.kind === "raster" && !selectedLayer.locked) return selectedLayer;
    const raster = createLayer({
      name: `Paint Layer ${activeFrame.layers.length + 1}`,
      kind: "raster",
      x: 0,
      y: 0,
      w: activeFrame.width,
      h: activeFrame.height,
      fill: "transparent",
      zIndex: activeFrame.layers.length + 1,
    });
    updateActiveFrame((frame) => ({ ...frame, layers: [...frame.layers, raster] }), false);
    setSelectedLayerId(raster.id);
    return raster;
  };

  const handleCanvasPointerDown = async (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode === "wire") return;
    const pt = toFrameCoords(e);

    // Eyedropper samples real rendered pixel
    if (activeTool === "eyedropper") {
      const rendered = await renderFrameToCanvas(activeFrame);
      const ctx = rendered.getContext("2d");
      if (ctx) {
        const px = ctx.getImageData(Math.max(0, Math.min(rendered.width - 1, Math.round(pt.x))), Math.max(0, Math.min(rendered.height - 1, Math.round(pt.y))), 1, 1).data;
        const hex = `#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
        setBrushColor(hex);
        if (selectedLayer) updateSelectedLayer({ fill: hex });
        onNotify(`Picked color ${hex.toUpperCase()}`, "info");
      }
      return;
    }

    // Paint Bucket fills selected layer or frame background
    if (activeTool === "bucket") {
      if (selectedLayer) updateSelectedLayer({ fill: brushColor });
      else updateActiveFrame((f) => ({ ...f, background: brushColor, bgGradient: undefined }));
      return;
    }

    // Clone Stamp Alt+Click sets source sample point
    if (activeTool === "clone" && e.altKey) {
      setCloneSource(pt);
      onNotify(`Clone source set at (${Math.round(pt.x)}, ${Math.round(pt.y)}). Drag to paint.`, "info");
      return;
    }

    // Quick shape/text placement
    if (activeTool === "rect" || activeTool === "circle" || activeTool === "line" || activeTool === "text") {
      const layer = createLayer({
        name: `${activeTool.toUpperCase()} ${activeFrame.layers.length + 1}`,
        kind: activeTool,
        x: Math.round(pt.x - 90),
        y: Math.round(pt.y - 40),
        w: activeTool === "line" ? 220 : activeTool === "text" ? 260 : 180,
        h: activeTool === "line" ? 6 : activeTool === "text" ? 56 : 120,
        fill: activeTool === "text" ? "#0f172a" : brushColor,
        text: activeTool === "text" ? "New Text" : undefined,
        fontSize: activeTool === "text" ? 34 : undefined,
        radius: activeTool === "rect" ? 12 : 0,
        zIndex: activeFrame.layers.length + 1,
      });
      updateActiveFrame((f) => ({ ...f, layers: [...f.layers, layer] }));
      setSelectedLayerId(layer.id);
      setActiveTool("move");
      return;
    }

    if (activeTool === "marquee" || activeTool === "crop") {
      setMarqueeRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
      dragRef.current = { kind: "marquee", startX: pt.x, startY: pt.y, origX: pt.x, origY: pt.y, origW: 0, origH: 0 };
      return;
    }

    if (activeTool === "lasso") {
      setLassoPoints([pt]);
      dragRef.current = { kind: "lasso", startX: pt.x, startY: pt.y, origX: 0, origY: 0, origW: 0, origH: 0 };
      return;
    }

    // Brush / Pencil / Eraser / Clone painting
    if (activeTool === "brush" || activeTool === "pencil" || activeTool === "eraser" || activeTool === "clone") {
      if (activeTool === "clone" && !cloneSource) {
        setErrorBanner("Hold Alt and click on the canvas first to set a Clone Stamp sample point.");
        return;
      }
      const snapshot = project;
      const target = ensureRasterLayer();
      const rc = document.createElement("canvas");
      rc.width = activeFrame.width;
      rc.height = activeFrame.height;
      const rctx = rc.getContext("2d");
      if (rctx && target.imageDataUrl) {
        await new Promise<void>((res) => {
          const img = new Image();
          img.onload = () => {
            rctx.drawImage(img, 0, 0, rc.width, rc.height);
            res();
          };
          img.onerror = () => res();
          img.src = target.imageDataUrl!;
        });
      }
      if (rctx) {
        if (activeTool === "clone") {
          const composite = await renderFrameToCanvas(activeFrame);
          const cctx = composite.getContext("2d");
          if (cctx && cloneSource) {
            rctx.save();
            rctx.beginPath();
            rctx.arc(pt.x, pt.y, brushSize, 0, Math.PI * 2);
            rctx.clip();
            rctx.drawImage(composite, cloneSource.x - brushSize, cloneSource.y - brushSize, brushSize * 2, brushSize * 2, pt.x - brushSize, pt.y - brushSize, brushSize * 2, brushSize * 2);
            rctx.restore();
          }
        } else {
          rctx.lineCap = activeTool === "pencil" ? "butt" : "round";
          rctx.lineJoin = "round";
          rctx.strokeStyle = activeTool === "eraser" ? "#000000" : brushColor;
          rctx.lineWidth = activeTool === "pencil" ? Math.max(2, Math.round(brushSize * 0.35)) : brushSize;
          rctx.globalCompositeOperation = activeTool === "eraser" ? "destination-out" : "source-over";
          rctx.beginPath();
          rctx.moveTo(pt.x, pt.y);
          rctx.lineTo(pt.x + 0.5, pt.y + 0.5);
          rctx.stroke();
        }
      }
      dragRef.current = {
        kind: activeTool === "clone" ? "clone" : "draw",
        layerId: target.id,
        startX: pt.x,
        startY: pt.y,
        origX: 0,
        origY: 0,
        origW: 0,
        origH: 0,
        rasterCanvas: rc,
        rasterCtx: rctx,
        snapshot,
      };
      updateActiveFrame((f) => ({
        ...f,
        layers: f.layers.map((l) => (l.id === target.id ? { ...l, imageDataUrl: rc.toDataURL("image/png") } : l)),
      }), false);
      return;
    }

    // Clicked empty background in Move tool
    if (e.target === e.currentTarget) {
      setSelectedLayerId(null);
    }
  };

  const handleLayerPointerDown = (e: React.PointerEvent, layer: DesignLayer, handle: "move" | "resize") => {
    if (mode === "wire" || activeTool !== "move" || layer.locked) return;
    e.stopPropagation();
    const pt = toFrameCoords(e);
    setSelectedLayerId(layer.id);
    dragRef.current = {
      kind: handle,
      layerId: layer.id,
      startX: pt.x,
      startY: pt.y,
      origX: layer.x,
      origY: layer.y,
      origW: layer.w,
      origH: layer.h,
      snapshot: project,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const pt = toFrameCoords(e);
    const snap = (v: number) => (snapToGrid ? Math.round(v / 8) * 8 : Math.round(v));

    if (d.kind === "marquee") {
      setMarqueeRect({
        x: Math.min(d.startX, pt.x),
        y: Math.min(d.startY, pt.y),
        w: Math.abs(pt.x - d.startX),
        h: Math.abs(pt.y - d.startY),
      });
      return;
    }

    if (d.kind === "lasso") {
      setLassoPoints((prev) => [...prev, pt]);
      return;
    }

    if (d.kind === "draw" && d.rasterCtx && d.rasterCanvas && d.layerId) {
      d.rasterCtx.lineTo(pt.x, pt.y);
      d.rasterCtx.stroke();
      const url = d.rasterCanvas.toDataURL("image/png");
      updateActiveFrame((f) => ({
        ...f,
        layers: f.layers.map((l) => (l.id === d.layerId ? { ...l, imageDataUrl: url } : l)),
      }), false);
      return;
    }

    if (d.kind === "move" && d.layerId) {
      const nx = snap(d.origX + (pt.x - d.startX));
      const ny = snap(d.origY + (pt.y - d.startY));
      updateActiveFrame((f) => ({
        ...f,
        layers: f.layers.map((l) => (l.id === d.layerId ? { ...l, x: nx, y: ny } : l)),
      }), false);
      return;
    }

    if (d.kind === "resize" && d.layerId) {
      const nw = Math.max(20, snap(d.origW + (pt.x - d.startX)));
      const nh = Math.max(16, snap(d.origH + (pt.y - d.startY)));
      updateActiveFrame((f) => ({
        ...f,
        layers: f.layers.map((l) => (l.id === d.layerId ? { ...l, w: nw, h: nh } : l)),
      }), false);
    }
  };

  const handleCanvasPointerUp = () => {
    const d = dragRef.current;
    if (d?.snapshot) {
      setUndoStack((u) => [...u.slice(-24), d.snapshot!]);
      setRedoStack([]);
    }
    dragRef.current = null;
  };

  // Exports
  const exportRaster = async (fmt: "png" | "jpeg" | "webp") => {
    try {
      const canvas = await renderFrameToCanvas(activeFrame);
      const mime = fmt === "jpeg" ? "image/jpeg" : fmt === "webp" ? "image/webp" : "image/png";
      const dataUrl = canvas.toDataURL(mime, 0.94);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `nagafile-${activeFrame.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${fmt === "jpeg" ? "jpg" : fmt}`;
      a.click();
      onNotify(`Exported ${fmt.toUpperCase()} (${activeFrame.width}×${activeFrame.height}px).`, "success");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Export failed.");
    }
  };

  const exportSvg = () => {
    const svg = exportFrameToSvg(activeFrame);
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nagafile-${activeFrame.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Exported standalone SVG.", "success");
  };

  const exportPdf = async () => {
    const canvas = await renderFrameToCanvas(activeFrame);
    const orient = activeFrame.width >= activeFrame.height ? "l" : "p";
    const doc = new jsPDF({ orientation: orient, unit: "px", format: [activeFrame.width, activeFrame.height] });
    doc.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, activeFrame.width, activeFrame.height);
    doc.save(`nagafile-${activeFrame.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`);
    onNotify("Exported PDF.", "success");
  };

  const exportPrintSheet = async () => {
    const canvas = await renderFrameToCanvas(activeFrame);
    const imgData = canvas.toDataURL("image/png");
    const paper = PRINT_PAPERS[printPaper];
    const presetMeta = TEMPLATE_PRESETS.find((p) => p.id === activeFrame.category);
    const cols = presetMeta?.printSheetCols ?? (printPaper === "a4" ? 2 : 1);
    const rows = presetMeta?.printSheetRows ?? (printPaper === "a4" ? 2 : 1);
    const doc = new jsPDF({ orientation: "p", unit: "mm", format: [paper.w, paper.h] });
    const margin = 8;
    const gap = 4;
    const cw = (paper.w - margin * 2 - gap * (cols - 1)) / cols;
    const ch = (paper.h - margin * 2 - gap * (rows - 1)) / rows;
    const ratio = activeFrame.width / activeFrame.height;
    let dw = cw;
    let dh = cw / ratio;
    if (dh > ch) {
      dh = ch;
      dw = ch * ratio;
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = margin + c * (cw + gap) + (cw - dw) / 2;
        const y = margin + r * (ch + gap) + (ch - dh) / 2;
        doc.addImage(imgData, "PNG", x, y, dw, dh);
        doc.setDrawColor(160);
        doc.setLineDashPattern([1, 1], 0);
        doc.rect(x, y, dw, dh);
      }
    }
    doc.save(`nagafile-print-sheet-${printPaper}.pdf`);
    onNotify(`Generated ${paper.label} print sheet (${cols * rows} copies).`, "success");
  };

  // Multi-flow normalized list
  const projectFlows: PrototypeFlow[] =
    project.flows && project.flows.length > 0
      ? project.flows
      : [{ id: "flow-1", name: "Flow 1", startFrameId: project.frames[0]?.id ?? activeFrame.id }];

  const triggerDownloadText = (filename: string, content: string, mime = "application/json") => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportProjectJson = () => {
    if (mode === "wire") {
      exportPrototypeJson();
      return;
    }
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "project";
    const filename = `${slug}${activeProfile.saveExt}`;
    const payload = {
      ...project,
      format: "naga-workspace",
      workspace: mode,
      version: "2.0",
      exportedAt: new Date().toISOString(),
    };
    triggerDownloadText(filename, JSON.stringify(payload, null, 2));
    onNotify(`Saved ${filename} locally.`, "success");
  };

  const importProjectJson = (file: File | undefined) => {
    if (!file) return;
    if (mode === "wire" || file.name.toLowerCase().endsWith(".nagawire") || file.name.toLowerCase().endsWith(".fig") || file.name.toLowerCase().endsWith(".svg")) {
      void handleNagaWireFileImport(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as DesignProject & {
          format?: string;
          workspace?: StudioWorkspaceId;
        };
        if (!parsed.frames || !Array.isArray(parsed.frames) || parsed.frames.length === 0) {
          throw new Error(`Invalid ${activeProfile.saveExt} file.`);
        }
        if (parsed.format === "naga-workspace" && parsed.workspace && parsed.workspace !== mode) {
          const sourceProfile = getWorkspaceProfile(parsed.workspace);
          throw new Error(
            `This file belongs to ${sourceProfile.label} (${sourceProfile.saveExt}), not ${activeProfile.label} (${activeProfile.saveExt}). Switch to ${sourceProfile.label} to open it safely with zero cross-workspace leakage.`
          );
        }
        setProject(parsed);
        setSelectedLayerId(null);
        setErrorBanner("");
        onNotify(`Loaded project "${parsed.name}".`, "success");
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : "Could not read project JSON.");
      }
    };
    reader.readAsText(file);
  };

  const exportPrototypeJson = () => {
    const pkg = serializeNagaWire(project, devicePresetId, deviceOrientation, projectFlows, ".nagawire");
    void navigator.clipboard?.writeText(pkg.content).catch(() => {});
    triggerDownloadText(pkg.filename, pkg.content, pkg.mime);
    onNotify(`Exported & copied ${pkg.filename} (checksummed).`, "success");
  };

  const exportNagaWireBundle = () => {
    const pkg = serializeNagaWire(project, devicePresetId, deviceOrientation, projectFlows, ".nwire-bundle.json");
    triggerDownloadText(pkg.filename, pkg.content, pkg.mime);
    onNotify(`Exported ${pkg.filename} portable flow bundle.`, "success");
  };

  const applyImportResult = (result: NagaWireImportResult) => {
    setImportDiag(result);
    if (result.ok && result.project) {
      setProject(result.project);
      setUndoStack([]);
      setRedoStack([]);
      setSelectedLayerId(null);
      setSelectedWireKey(null);
      if (result.devicePresetId) setDevicePresetId(result.devicePresetId);
      if (result.deviceOrientation) setDeviceOrientation(result.deviceOrientation);
      setMode("wire");
      setErrorBanner("");
      onNotify(result.message, "success");
      if (!result.warnings?.length) setImportModalOpen(false);
    } else if (result.sourceKind === "binary-fig") {
      setImportModalOpen(true);
    }
  };

  const handleNagaWireFileImport = async (file: File | undefined) => {
    if (!file) return;
    const result = await importNagaWireFile(file);
    applyImportResult(result);
  };

  const handleNagaWirePasteImport = () => {
    const result = parseNagaWireText(pasteImportText, "Pasted NagaWire Import");
    applyImportResult(result);
  };

  const exportStandaloneHtmlSnapshot = () => {
    const safeData = JSON.stringify({
      name: project.name,
      devicePresetId,
      deviceOrientation,
      startFrameId: projectFlows[0]?.startFrameId ?? activeFrame.id,
      frames: project.frames,
    }).replace(/</g, "\\u003c");
    const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${project.name} — NagaWire Snapshot</title>
<style>
body{margin:0;background:#0f172a;color:#fff;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;padding:16px;box-sizing:border-box}
.bar{display:flex;gap:8px;align-items:center;margin-bottom:12px;font-size:13px}
button{background:#1e293b;color:#fff;border:1px solid #475569;border-radius:8px;padding:6px 12px;cursor:pointer}
.stage{position:relative;overflow:hidden;border-radius:18px;border:10px solid #18181b;box-shadow:0 24px 60px rgba(0,0,0,.55);transition:all .32s ease}
</style></head>
<body>
<div class="bar"><strong id="ttl"></strong><button id="backBtn" style="display:none">← Back</button><button id="rstBtn">Restart</button></div>
<div id="stage" class="stage"></div>
<script>
const D=${safeData};let cur=D.startFrameId;const hist=[];
const esc=s=>String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
function draw(){const f=D.frames.find(x=>x.id===cur)||D.frames[0];if(!f)return;
document.getElementById("ttl").textContent=f.name+" ("+D.devicePresetId+")";
document.getElementById("backBtn").style.display=hist.length?"inline-block":"none";
const s=document.getElementById("stage");const scale=Math.min(1,520/f.height,(innerWidth-48)/f.width);
s.style.width=Math.round(f.width*scale)+"px";s.style.height=Math.round(f.height*scale)+"px";
s.style.background=f.bgGradient?"linear-gradient("+f.bgGradient.angle+"deg,"+f.bgGradient.from+","+f.bgGradient.to+")":f.background;
s.innerHTML='<div style="position:relative;width:'+f.width+'px;height:'+f.height+'px;transform:scale('+scale+');transform-origin:top left">'+
f.layers.filter(l=>l.visible).sort((a,b)=>a.zIndex-b.zIndex).map(l=>{
const p=l.prototype;const click=p?' data-t="'+esc(p.targetFrameId)+'" data-tr="'+esc(p.trigger)+'" style="cursor:pointer;':' style="';
const bg=(l.kind==="rect"||l.kind==="circle"||l.kind==="line")?l.fill:"transparent";
const inner=l.kind==="text"?esc(l.text):((l.kind==="image"||l.kind==="raster")&&l.imageDataUrl?'<img src="'+l.imageDataUrl+'" style="width:100%;height:100%;object-fit:cover"/>':'');
return '<div'+click+'position:absolute;left:'+l.x+'px;top:'+l.y+'px;width:'+l.w+'px;height:'+l.h+'px;opacity:'+l.opacity+';background:'+bg+';color:'+l.fill+';font-size:'+(l.fontSize||24)+'px;font-weight:'+(l.fontWeight||600)+';line-height:'+(l.lineHeight||1.25)+';text-align:'+(l.textAlign||"left")+';white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;overflow:hidden;box-sizing:border-box;border-radius:'+(l.kind==="circle"?"9999px":l.radius+"px")+'">'+inner+'</div>';
}).join("")+'</div>';
s.querySelectorAll("[data-t]").forEach(el=>{el.onclick=()=>{const tr=el.getAttribute("data-tr");if(tr==="back"&&hist.length){cur=hist.pop();}else{hist.push(cur);cur=el.getAttribute("data-t");}draw();};});
}
document.getElementById("backBtn").onclick=()=>{if(hist.length){cur=hist.pop();draw();}};
document.getElementById("rstBtn").onclick=()=>{hist.length=0;cur=D.startFrameId;draw();};
draw();
</script></body></html>`;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-nagawire-snapshot.html`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Downloaded standalone offline HTML flow snapshot.", "success");
  };

  // Explicit hardware preset lookup (never falls back to Desktop)
  const activeDevicePreset = useMemo(() => getDevicePreset(devicePresetId), [devicePresetId]);

  const handleSelectDevicePreset = (nextId: DevicePresetId) => {
    const preset = getDevicePreset(nextId);
    setDevicePresetId(preset.id);
    setDeviceOrientation(preset.defaultOrientation);
    updateActiveFrame((f) => ({ ...f, devicePresetId: preset.id }), false);
    onNotify(`Prototype shell set to ${preset.shortLabel}.`, "info");
  };

  // Prototype player navigation
  const startPrototypePlayer = (startFrameOverride?: string, flowIdOverride?: string) => {
    const targetStart = startFrameOverride ?? activeFrame.id;
    setProtoPrevFrameId(null);
    setProtoFrameId(targetStart);
    setProtoHistory([]);
    setProtoAnim("instant");
    setProtoDurationMs(300);
    if (flowIdOverride) setActiveFlowId(flowIdOverride);
    setPlayingProto(true);
  };

  useEffect(() => {
    if (protoTriggerCount > prevProtoTriggerRef.current) {
      prevProtoTriggerRef.current = protoTriggerCount;
      const raf = window.requestAnimationFrame(() => {
        const targetStart = activeFrame?.id || project.frames[0]?.id || "";
        if (!targetStart) return;
        setProtoPrevFrameId(null);
        setProtoFrameId(targetStart);
        setProtoHistory([]);
        setProtoAnim("instant");
        setProtoDurationMs(300);
        setPlayingProto(true);
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [protoTriggerCount, activeFrame?.id, project.frames]);

  const restartCurrentFlow = () => {
    const flow = projectFlows.find((fl) => fl.id === activeFlowId) ?? projectFlows[0];
    setProtoPrevFrameId(null);
    setProtoHistory([]);
    setProtoAnim("dissolve");
    setProtoDurationMs(260);
    setProtoFrameId(flow?.startFrameId ?? activeFrame.id);
  };

  const navigateProto = useCallback(
    (targetId: string, transition: PrototypeTransition, trigger: PrototypeTrigger, durationMs = 320) => {
      if (trigger === "back") {
        setProtoHistory((h) => {
          const prevId = h[h.length - 1];
          if (prevId) {
            setProtoPrevFrameId(protoFrameId);
            setProtoAnim(transition);
            setProtoDurationMs(durationMs);
            setProtoFrameId(prevId);
            return h.slice(0, -1);
          }
          return h;
        });
        return;
      }
      if (!project.frames.some((f) => f.id === targetId)) return;
      setProtoPrevFrameId(protoFrameId);
      setProtoAnim(transition);
      setProtoDurationMs(durationMs);
      setProtoHistory((h) => [...h, protoFrameId]);
      setProtoFrameId(targetId);
    },
    [project.frames, protoFrameId]
  );

  // Page-to-Page Wire CRUD handlers
  const handleCreateWire = (sourceFrameId: string, sourceLayerId: string, targetFrameId: string) => {
    commit((prev) => ({
      ...prev,
      frames: prev.frames.map((f) =>
        f.id !== sourceFrameId
          ? f
          : {
              ...f,
              layers: f.layers.map((l) =>
                l.id !== sourceLayerId
                  ? l
                  : {
                      ...l,
                      prototype: {
                        targetFrameId,
                        trigger: "click",
                        transition: "slide-left",
                        durationMs: 320,
                      },
                    }
              ),
            }
      ),
    }));
    setSelectedWireKey(`${sourceFrameId}::${sourceLayerId}`);
    onNotify("Connected NagaWire arrow between screens.", "success");
  };

  const handleAutoArrangeFlow = (positions: Record<string, { x: number; y: number }>) => {
    commit((prev) => ({
      ...prev,
      frames: prev.frames.map((f) =>
        positions[f.id] ? { ...f, flowX: positions[f.id].x, flowY: positions[f.id].y } : f
      ),
    }));
  };

  const handleSelectWire = (wire: WireConnection | null) => {
    if (!wire) {
      setSelectedWireKey(null);
      return;
    }
    setSelectedWireKey(wire.key);
    commit((prev) => ({ ...prev, activeFrameId: wire.sourceFrameId }), false);
    setSelectedLayerId(wire.sourceLayerId);
  };

  const handleUpdateWire = (
    sourceFrameId: string,
    sourceLayerId: string,
    patch: Partial<NonNullable<DesignLayer["prototype"]>>
  ) => {
    commit((prev) => ({
      ...prev,
      frames: prev.frames.map((f) =>
        f.id !== sourceFrameId
          ? f
          : {
              ...f,
              layers: f.layers.map((l) =>
                l.id !== sourceLayerId || !l.prototype
                  ? l
                  : { ...l, prototype: { ...l.prototype, ...patch } }
              ),
            }
      ),
    }));
  };

  const handleDeleteWire = (sourceFrameId: string, sourceLayerId: string) => {
    commit((prev) => ({
      ...prev,
      frames: prev.frames.map((f) =>
        f.id !== sourceFrameId
          ? f
          : {
              ...f,
              layers: f.layers.map((l) => (l.id !== sourceLayerId ? l : { ...l, prototype: undefined })),
            }
      ),
    }));
  };

  const handleAddFlow = (startFrameId: string) => {
    const newFlow: PrototypeFlow = {
      id: nextDesignId("flow"),
      name: `Flow ${projectFlows.length + 1}`,
      startFrameId,
    };
    commit((prev) => ({ ...prev, flows: [...projectFlows, newFlow] }));
  };

  const handleRenameFlow = (flowId: string, name: string) => {
    commit((prev) => ({
      ...prev,
      flows: projectFlows.map((fl) => (fl.id === flowId ? { ...fl, name } : fl)),
    }), false);
  };

  const handleDeleteFlow = (flowId: string) => {
    commit((prev) => ({
      ...prev,
      flows: projectFlows.filter((fl) => fl.id !== flowId),
    }));
  };

  const handleMagicResize = (formatId: string) => {
    const fmt = MAGIC_RESIZE_FORMATS.find((m) => m.id === formatId);
    if (!fmt) return;
    const resized = magicResizeFrame(activeFrame, fmt);
    commit((prev) => ({
      ...prev,
      activeFrameId: resized.id,
      frames: [...prev.frames, resized],
    }));
    setDevicePresetId(fmt.devicePresetId);
    setSelectedLayerId(null);
    onNotify(`Duplicated frame to ${fmt.label} (${fmt.width}×${fmt.height}).`, "success");
  };

  const handleAddSticker = (stickerId: string) => {
    const sticker = STICKER_PACK.find((s) => s.id === stickerId);
    if (!sticker) return;
    const added = sticker.build(activeFrame.width, activeFrame.height, activeFrame.layers.length + 1);
    updateActiveFrame((frame) => ({ ...frame, layers: [...frame.layers, ...added] }));
    setSelectedLayerId(added[0]?.id ?? null);
    onNotify(`Inserted ${sticker.label}.`, "success");
  };

  const handleUploadBrandLogo = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => updateBrandKit({ logoDataUrl: String(reader.result) });
    reader.readAsDataURL(file);
  };

  const applyBrandWatermark = () => {
    if (!brandKit.watermarkText.trim()) return;
    const layer = createLayer({
      name: "Brand Watermark",
      kind: "text",
      x: activeFrame.safeMargin,
      y: activeFrame.height - activeFrame.safeMargin - 30,
      w: activeFrame.width - activeFrame.safeMargin * 2,
      h: 28,
      text: brandKit.watermarkText,
      fontSize: Math.max(14, Math.round(activeFrame.width * 0.02)),
      fontWeight: "600",
      fontFamily: brandKit.bodyFont,
      fill: brandKit.colors[0] ?? "#0f172a",
      textAlign: "right",
      opacity: 0.55,
      zIndex: activeFrame.layers.length + 1,
    });
    updateActiveFrame((frame) => ({ ...frame, layers: [...frame.layers, layer] }));
    setSelectedLayerId(layer.id);
  };

  const placeBrandLogo = () => {
    if (!brandKit.logoDataUrl) return;
    const size = Math.max(64, Math.min(140, Math.round(activeFrame.width * 0.14)));
    const layer = createLayer({
      name: "Brand Logo",
      kind: "image",
      x: activeFrame.safeMargin,
      y: activeFrame.safeMargin,
      w: size,
      h: size,
      fill: "transparent",
      imageDataUrl: brandKit.logoDataUrl,
      zIndex: activeFrame.layers.length + 1,
    });
    updateActiveFrame((frame) => ({ ...frame, layers: [...frame.layers, layer] }));
    setSelectedLayerId(layer.id);
  };

  const copySnippet = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(""), 1600);
  };

  const inspectSnippets = selectedLayer ? generateInspectSnippets(selectedLayer, activeFrame) : null;
  const protoLinks = activeFrame.layers.filter((l) => l.prototype?.targetFrameId || l.prototype?.trigger === "back");
  const protoFrame = project.frames.find((f) => f.id === protoFrameId) ?? activeFrame;
  const protoPrevFrame = protoPrevFrameId ? project.frames.find((f) => f.id === protoPrevFrameId) ?? null : null;

  const sortedLayersTopDown = useMemo(
    () => [...activeFrame.layers].sort((a, b) => b.zIndex - a.zIndex),
    [activeFrame.layers]
  );

  // Sync ruler tick marks cleanly
  const rulerTicks = useMemo(() => {
    const step = 100;
    const xTicks: number[] = [];
    const yTicks: number[] = [];
    for (let x = 0; x <= activeFrame.width; x += step) xTicks.push(x);
    for (let y = 0; y <= activeFrame.height; y += step) yTicks.push(y);
    return { xTicks, yTicks };
  }, [activeFrame.height, activeFrame.width]);

  // Clear selection if layer deleted in undo
  useEffect(() => {
    if (selectedLayerId && !activeFrame.layers.some((l) => l.id === selectedLayerId)) {
      const raf = window.requestAnimationFrame(() => setSelectedLayerId(null));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [activeFrame.layers, selectedLayerId]);

  const bgCss = activeFrame.bgGradient
    ? `linear-gradient(${activeFrame.bgGradient.angle}deg, ${activeFrame.bgGradient.from}, ${activeFrame.bgGradient.to})`
    : activeFrame.background;

  return (
    <div className="space-y-4">
      {/* 3-Step Flow & Strict Mode Separation Bar (hidden when rendered inside NagaUnifiedStudio) */}
      {!embeddedInUnified && (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--ink-secondary)]">
          <span><strong className="text-[var(--ink)]">1.</strong> Pick Mode & Template</span>
          <span className="text-[var(--ink-muted)]">·</span>
          <span><strong className="text-[var(--ink)]">2.</strong> Edit / Wire</span>
          <span className="text-[var(--ink-muted)]">·</span>
          <span><strong className="text-[var(--ink)]">3.</strong> Preview & Export</span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {WORKSPACE_PROFILES.map((wp) => (
            <button
              key={wp.id}
              type="button"
              onClick={() => switchWorkspace(wp.id)}
              title={wp.description}
              className={`min-h-8 rounded-lg border px-2.5 text-[11px] font-semibold whitespace-nowrap ${
                mode === wp.id
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {wp.shortLabel}
            </button>
          ))}
          <button
            type="button"
            onClick={() => startPrototypePlayer(activeFrame.id)}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <Play className="h-3.5 w-3.5" /> Play
          </button>
        </div>
      </div>
      )}

      {errorBanner && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
          <span>{errorBanner}</span>
          <button type="button" onClick={() => setErrorBanner("")} aria-label="Dismiss error"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Template Picker & Frame Switcher (Filtered to Active Isolated Workspace) */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGalleryOpen((o) => !o)}
              className={`inline-flex min-h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                galleryOpen
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink)] hover:border-[var(--ink)]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Templates ({ALL_CREATIVE_TEMPLATES.length + customTemplates.length})
            </button>
            {TEMPLATE_PRESETS.filter((p) => activeProfile.allowedPresets.includes(p.id)).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => loadTemplate(p.id)}
                className={`min-h-7 rounded-md border px-2 text-[11px] font-medium whitespace-nowrap ${
                  project.presetId === p.id
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                    : "border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="hidden sm:inline font-mono text-[10px] text-[var(--ink-muted)]">Save: {activeProfile.saveExt}</span>
            <button
              type="button"
              onClick={() => handleSaveCurrentTemplate(project.name || "Custom Design", mode === "logo" || mode === "banner" ? mode : "poster")}
              className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 text-[11px] font-medium hover:border-[var(--border-strong)] whitespace-nowrap"
            >
              <BookmarkPlus className="h-3 w-3" aria-hidden="true" /> Save Template
            </button>
            <button type="button" onClick={cloneActiveFrame} className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 text-[11px] font-medium hover:border-[var(--border-strong)] whitespace-nowrap">
              <Copy className="h-3 w-3" aria-hidden="true" /> Clone
            </button>
            <button type="button" onClick={resetTemplate} className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-strong)] px-2.5 text-[11px] font-medium hover:bg-[var(--surface-subtle)] whitespace-nowrap">
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset Clean Grid
            </button>
          </div>
        </div>

        {/* Multi-Frame Artboards Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {project.frames.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  commit((prev) => ({ ...prev, activeFrameId: f.id }), false);
                  setSelectedLayerId(null);
                }}
                className={`min-h-7 rounded-md border px-2.5 text-[11px] font-medium tabular-nums ${
                  f.id === activeFrame.id
                    ? "border-[var(--ink)] bg-[var(--surface-subtle)] text-[var(--ink)]"
                    : "border-[var(--border-hairline)] text-[var(--ink-muted)]"
                }`}
              >
                {f.name} ({f.width}×{f.height})
              </button>
            ))}
            <button type="button" onClick={addNewFrame} className="inline-flex min-h-7 items-center gap-1 rounded-md border border-dashed border-[var(--border-strong)] px-2 text-[11px] font-medium">
              <Plus className="h-3 w-3" /> New Frame
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button type="button" onClick={() => setShowGrid((g) => !g)} className={`inline-flex h-7 items-center gap-1 rounded border px-2 ${showGrid ? "border-[var(--ink)] font-semibold" : "border-[var(--border-hairline)] text-[var(--ink-muted)]"}`}>
              <Grid className="h-3 w-3" /> Grid
            </button>
            <button type="button" onClick={() => setSnapToGrid((s) => !s)} className={`inline-flex h-7 items-center rounded border px-2 ${snapToGrid ? "border-[var(--ink)] font-semibold" : "border-[var(--border-hairline)] text-[var(--ink-muted)]"}`}>
              Snap {snapToGrid ? "On" : "Off"}
            </button>
            <button type="button" onClick={() => setShowRulers((r) => !r)} className={`inline-flex h-7 items-center rounded border px-2 ${showRulers ? "border-[var(--ink)] font-semibold" : "border-[var(--border-hairline)] text-[var(--ink-muted)]"}`}>
              Rulers
            </button>
            <button type="button" onClick={() => setZoom((z) => Math.max(0.2, Number((z - 0.1).toFixed(2))))} aria-label="Zoom out" className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)] hover:border-[var(--border-strong)]">
              <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <select aria-label="Zoom level" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-mono text-[11px] tabular-nums">
              {[0.25, 0.3, 0.45, 0.6, 0.75, 1, 1.25, 1.5].map((z) => (
                <option key={z} value={z}>{Math.round(z * 100)}%</option>
              ))}
            </select>
            <button type="button" onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))} aria-label="Zoom in" className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)] hover:border-[var(--border-strong)]">
              <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={zoomFit} className="inline-flex h-7 items-center rounded border border-[var(--border-hairline)] px-2 text-[11px] font-medium hover:border-[var(--border-strong)]">
              Fit
            </button>
            <button type="button" onClick={handleUndo} disabled={undoStack.length === 0} aria-label="Undo" className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)] disabled:opacity-40"><Undo2 className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={handleRedo} disabled={redoStack.length === 0} aria-label="Redo" className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)] disabled:opacity-40"><Redo2 className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => window.print()} aria-label="Print design" className="inline-flex h-7 items-center gap-1 rounded border border-[var(--border-hairline)] px-2 text-[11px] font-medium hover:border-[var(--border-strong)]">
              <Printer className="h-3 w-3" aria-hidden="true" /> Print
            </button>
          </div>
        </div>
      </div>

      {/* Expandable 66+ Deterministic Template Library */}
      <CreativeTemplateGallery
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        defaultTab={(mode === "poster" || mode === "logo" || mode === "banner" ? mode : "all") as GalleryTab}
        activeProjectName={project.name}
        customTemplates={customTemplates}
        onUseTemplate={loadCustomProject}
        onSaveCurrentTemplate={handleSaveCurrentTemplate}
        onDeleteCustomTemplate={handleDeleteCustomTemplate}
      />

      {/* Main Separated 3-Pane Studio Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT PANE: Tool Rail (NagaCraft / Print), Brand/Resize (NagaFrame), Layers */}
        <div className="xl:col-span-3 space-y-3">
          {/* Mode-Specific Left Card (Strict Workspace Isolation) */}
          {!activeProfile.showToolRail && !activeProfile.showFlowCanvas && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-[var(--ink)]">{activeProfile.label}</h3>
                <span className="font-mono text-[10px] text-[var(--ink-muted)]">{activeProfile.saveExt}</span>
              </div>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                {activeProfile.description} Click text on the canvas to edit directly, or upload an image layer below.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeProfile.allowedPresets.map((pid) => (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => loadTemplate(pid)}
                    className={`rounded border px-2 py-1 text-[10px] font-medium capitalize ${
                      project.presetId === pid
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                        : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {pid.replace("-", " ")}
                  </button>
                ))}
              </div>
              <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-2 py-1.5 text-[11px] font-medium hover:bg-[var(--surface-subtle)]">
                <ImagePlus className="h-3.5 w-3.5" /> Add Photo / Logo
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => { handleUploadImageLayer(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            </div>
          )}

          {activeProfile.showFlowCanvas && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-[var(--ink)]">NagaWire Quick Guide</h3>
                <span className="font-mono text-[10px] text-[var(--ink-muted)]">.nagawire</span>
              </div>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                1. Drag the blue edge handle from one screen to another.<br />
                2. Click any wire to preview its motion before playing.<br />
                3. Pick an exact iPhone, Android, Tablet, Watch, or Desktop shell on the right.
              </p>
              <button
                type="button"
                onClick={() => {
                  setImportDiag(null);
                  setImportModalOpen(true);
                }}
                className="inline-flex w-full min-h-8 items-center justify-center gap-1.5 rounded-lg border border-sky-500/50 bg-sky-500/10 px-2.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300"
              >
                <Upload className="h-3.5 w-3.5" /> Import .nagawire / .fig / SVG
              </button>
            </div>
          )}

          {activeProfile.showToolRail && (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[var(--ink)]">{activeProfile.label} Tools</h3>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--border-hairline)] px-2 py-0.5 text-[11px] hover:border-[var(--border-strong)]">
                <ImagePlus className="h-3 w-3" /> Image
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => { handleUploadImageLayer(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 xl:grid-cols-4 gap-1">
              {TOOL_BUTTONS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTool(id)}
                  title={label}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-md border py-1.5 text-[10px] font-medium ${
                    activeTool === id
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            {(activeTool === "brush" || activeTool === "pencil" || activeTool === "eraser" || activeTool === "clone" || activeTool === "bucket") && (
              <div className="flex items-center gap-2 border-t border-[var(--border-hairline)] pt-2">
                <input type="color" value={brushColor} onChange={(e) => setBrushColor(e.target.value)} className="h-7 w-9 rounded border border-[var(--border-hairline)]" />
                <input type="range" min={2} max={48} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="flex-1 accent-[var(--ink)]" />
                <span className="font-mono text-[10px] tabular-nums">{brushSize}px</span>
              </div>
            )}
            {activeTool === "crop" && marqueeRect && marqueeRect.w > 20 && (
              <button type="button" onClick={applyCropToMarquee} className="inline-flex min-h-8 w-full items-center justify-center gap-1 rounded-lg bg-[var(--ink)] text-xs font-semibold text-[var(--canvas)]">
                <Scissors className="h-3.5 w-3.5" /> Apply Crop ({Math.round(marqueeRect.w)}×{Math.round(marqueeRect.h)})
              </button>
            )}
            {activeTool === "clone" && (
              <p className="text-[10px] text-[var(--ink-muted)]">
                {cloneSource ? `Sample: (${Math.round(cloneSource.x)}, ${Math.round(cloneSource.y)}) · Drag to heal/clone` : "Alt+Click canvas to set Clone Stamp source."}
              </p>
            )}
          </div>
          )}

          {/* Tabbed Workspace Panel: Layers / Stickers / Brand Kit / Magic Resize */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 space-y-2.5 text-xs">
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1 text-[10px] font-semibold">
              {(
                [
                  { id: "layers", label: "Layers" },
                  { id: "stickers", label: "Stickers" },
                  { id: "brand", label: "Brand" },
                  { id: "resize", label: "Resize" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeftTab(t.id)}
                  className={`rounded-md py-1 ${
                    leftTab === t.id
                      ? "bg-[var(--ink)] text-[var(--canvas)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {leftTab === "layers" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 font-semibold text-[var(--ink)]"><Layers className="h-3.5 w-3.5" /> Layers ({activeFrame.layers.length})</h3>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => addLayer("rect")} title="Add Rect" className="rounded border border-[var(--border-hairline)] p-1"><Square className="h-3 w-3" /></button>
                    <button type="button" onClick={() => addLayer("circle")} title="Add Circle" className="rounded border border-[var(--border-hairline)] p-1"><CircleIcon className="h-3 w-3" /></button>
                    <button type="button" onClick={() => addLayer("text")} title="Add Text" className="rounded border border-[var(--border-hairline)] p-1"><Type className="h-3 w-3" /></button>
                  </div>
                </div>

                <div className="max-h-56 overflow-y-auto space-y-1">
                  {sortedLayersTopDown.map((l) => {
                    const isSel = l.id === selectedLayerId;
                    return (
                      <div
                        key={l.id}
                        onClick={() => setSelectedLayerId(l.id)}
                        className={`flex cursor-pointer items-center justify-between gap-1 rounded-md border px-2 py-1.5 text-[11px] ${
                          isSel
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                            : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)]"
                        }`}
                      >
                        <span className="truncate font-medium">
                          {l.isMaster ? "◆ " : l.masterId ? "◇ " : ""}{l.name}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button type="button" aria-label="Toggle visibility" onClick={() => updateActiveFrame((f) => ({ ...f, layers: f.layers.map((x) => (x.id === l.id ? { ...x, visible: !x.visible } : x)) }))} className="p-0.5 opacity-80 hover:opacity-100">
                            {l.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          </button>
                          <button type="button" aria-label="Toggle lock" onClick={() => updateActiveFrame((f) => ({ ...f, layers: f.layers.map((x) => (x.id === l.id ? { ...x, locked: !x.locked } : x)) }))} className="p-0.5 opacity-80 hover:opacity-100">
                            {l.locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {selectedLayer && (
                  <div className="grid grid-cols-3 gap-1 border-t border-[var(--border-hairline)] pt-2 text-[10px]">
                    <button type="button" onClick={() => reorderLayer(selectedLayer.id, 1)} className="inline-flex items-center justify-center gap-0.5 rounded border border-[var(--border-hairline)] py-1"><ArrowUp className="h-3 w-3" /> Up</button>
                    <button type="button" onClick={() => reorderLayer(selectedLayer.id, -1)} className="inline-flex items-center justify-center gap-0.5 rounded border border-[var(--border-hairline)] py-1"><ArrowDown className="h-3 w-3" /> Down</button>
                    <button type="button" onClick={() => duplicateLayer(selectedLayer.id)} className="inline-flex items-center justify-center gap-0.5 rounded border border-[var(--border-hairline)] py-1"><Copy className="h-3 w-3" /> Dup</button>
                    <button type="button" onClick={() => void mergeLayerDown()} className="rounded border border-[var(--border-hairline)] py-1">Merge</button>
                    <button type="button" onClick={() => void flattenFrame()} className="rounded border border-[var(--border-hairline)] py-1">Flatten</button>
                    <button type="button" onClick={() => { updateActiveFrame((f) => ({ ...f, layers: f.layers.filter((x) => x.id !== selectedLayer.id) })); setSelectedLayerId(null); }} className="inline-flex items-center justify-center gap-0.5 rounded border border-red-500/40 py-1 text-red-600"><Trash2 className="h-3 w-3" /> Del</button>
                  </div>
                )}
              </div>
            )}

            {leftTab === "stickers" && (
              <div className="space-y-2">
                <p className="text-[11px] text-[var(--ink-secondary)]">Click any badge, ribbon, frame, callout, or QR placeholder to drop onto the canvas.</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {STICKER_PACK.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleAddSticker(s.id)}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-2 text-left text-[11px] font-medium hover:border-[var(--border-strong)]"
                    >
                      <span className="block font-semibold text-[var(--ink)]">{s.label}</span>
                      <span className="text-[10px] capitalize text-[var(--ink-muted)]">{s.category}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {leftTab === "brand" && (
              <div className="space-y-2.5 text-[11px]">
                <input
                  type="text"
                  aria-label="Brand kit name"
                  value={brandKit.name}
                  onChange={(e) => updateBrandKit({ name: e.target.value })}
                  className="w-full min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-semibold"
                />
                <div className="space-y-1">
                  <span className="block text-[10px] text-[var(--ink-muted)]">Saved Brand Colors (local)</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {brandKit.colors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        title={`Apply ${c}`}
                        onClick={() => {
                          setBrushColor(c);
                          if (selectedLayer) updateSelectedLayer({ fill: c });
                        }}
                        className="h-6 w-6 rounded border border-[var(--border-strong)]"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <input type="color" value={newBrandColor} onChange={(e) => setNewBrandColor(e.target.value)} className="h-6 w-7 rounded border border-[var(--border-hairline)]" />
                    <button
                      type="button"
                      onClick={() => {
                        if (!brandKit.colors.includes(newBrandColor)) {
                          updateBrandKit({ colors: [...brandKit.colors, newBrandColor].slice(-10) });
                        }
                      }}
                      className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px]"
                    >
                      + Save
                    </button>
                  </div>
                </div>
                <label className="block">
                  <span className="block text-[10px] text-[var(--ink-muted)]">Heading Font Pairing</span>
                  <select
                    value={brandKit.headingFont}
                    onChange={(e) => {
                      updateBrandKit({ headingFont: e.target.value });
                      if (selectedLayer?.kind === "text") updateSelectedLayer({ fontFamily: e.target.value });
                    }}
                    className="w-full min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 text-[11px]"
                  >
                    <option value="Inter, system-ui, sans-serif">Modern Sans (Inter)</option>
                    <option value="Georgia, 'Times New Roman', serif">Editorial Serif (Georgia)</option>
                    <option value="'JetBrains Mono', ui-monospace, monospace">Tech Mono</option>
                    <option value="'Trebuchet MS', system-ui, sans-serif">Friendly Display</option>
                  </select>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--border-hairline)] px-2 py-1 text-[10px]">
                    <ImagePlus className="h-3 w-3" /> Logo
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => { handleUploadBrandLogo(e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                  {brandKit.logoDataUrl && (
                    <button type="button" onClick={placeBrandLogo} className="rounded border border-[var(--border-strong)] px-2 py-1 text-[10px] font-medium">
                      Place Logo
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    aria-label="Watermark text"
                    value={brandKit.watermarkText}
                    onChange={(e) => updateBrandKit({ watermarkText: e.target.value })}
                    className="min-w-0 flex-1 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 py-1 text-[10px]"
                  />
                  <button type="button" onClick={applyBrandWatermark} className="rounded border border-[var(--border-strong)] px-2 py-1 text-[10px] font-medium shrink-0">
                    Watermark
                  </button>
                </div>
              </div>
            )}

            {leftTab === "resize" && (
              <div className="space-y-1.5">
                <p className="text-[11px] text-[var(--ink-secondary)]">Duplicate this design into another size while keeping safe margins:</p>
                <div className="max-h-60 space-y-1 overflow-y-auto">
                  {MAGIC_RESIZE_FORMATS.map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => handleMagicResize(fmt.id)}
                      className="flex w-full items-center justify-between rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-1.5 text-[11px] hover:border-[var(--border-strong)]"
                    >
                      <span className="font-medium text-[var(--ink)]">{fmt.label}</span>
                      <span className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">{fmt.width}×{fmt.height}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Design Tokens */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 space-y-2 text-xs">
            <h3 className="font-semibold text-[var(--ink)]">Design Tokens</h3>
            <div className="flex flex-wrap gap-1.5">
              {project.tokens.colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  title={`Apply ${c}`}
                  onClick={() => {
                    setBrushColor(c);
                    if (selectedLayer) updateSelectedLayer({ fill: c });
                  }}
                  className="h-6 w-6 rounded-md border border-[var(--border-strong)]"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-1">
              {project.tokens.radii.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => selectedLayer && updateSelectedLayer({ radius: r })}
                  className="rounded border border-[var(--border-hairline)] px-2 py-0.5 font-mono text-[10px] hover:border-[var(--border-strong)]"
                >
                  r={r >= 999 ? "full" : r}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER STAGE: Interactive Canvas + Rulers + Device Shell + Prototype Arrows */}
        <div className="xl:col-span-6 space-y-3">
          <div className="overflow-auto rounded-xl border border-[var(--border-hairline)] bg-zinc-200/70 dark:bg-zinc-900 p-4 min-h-[460px] flex flex-col items-center justify-center">
            <div className="relative inline-block">
              {/* Top Ruler */}
              {showRulers && (
                <div className="ms-5 flex h-5 overflow-hidden border-b border-zinc-400/50 bg-zinc-100 dark:bg-zinc-800 text-[9px] font-mono text-zinc-500 tabular-nums" style={{ width: Math.round(activeFrame.width * zoom) }}>
                  {rulerTicks.xTicks.map((tx) => (
                    <div key={tx} className="shrink-0 border-s border-zinc-400/40 ps-0.5" style={{ width: Math.round(100 * zoom) }}>
                      {tx}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex">
                {/* Left Ruler */}
                {showRulers && (
                  <div className="w-5 overflow-hidden border-e border-zinc-400/50 bg-zinc-100 dark:bg-zinc-800 text-[8px] font-mono text-zinc-500 tabular-nums" style={{ height: Math.round(activeFrame.height * zoom) }}>
                    {rulerTicks.yTicks.map((ty) => (
                      <div key={ty} className="border-t border-zinc-400/40 pt-0.5 text-center" style={{ height: Math.round(100 * zoom) }}>
                        {ty}
                      </div>
                    ))}
                  </div>
                )}

                {/* Explicit Device Shell Wrapper (strictly keyed by devicePresetId — never falls back to desktop) */}
                <div
                  key={`${activeDevicePreset.id}-${deviceOrientation}`}
                  className="transition-all shadow-2xl"
                  style={{
                    backgroundColor: activeDevicePreset.frameColor,
                    padding: Math.max(4, Math.round(activeDevicePreset.bezelPx * 0.7)),
                    borderRadius: activeDevicePreset.shellRadius >= 9999 ? 9999 : Math.round(activeDevicePreset.shellRadius * 0.45),
                  }}
                >
                  <div
                    ref={stageCanvasRef}
                    onPointerDown={(e) => void handleCanvasPointerDown(e)}
                    onPointerMove={handleCanvasPointerMove}
                    onPointerUp={handleCanvasPointerUp}
                    className="relative overflow-hidden select-none"
                    style={{
                      width: Math.round(activeFrame.width * zoom),
                      height: Math.round(activeFrame.height * zoom),
                      background: bgCss,
                      cursor: activeTool === "move" ? "default" : activeTool === "eyedropper" ? "crosshair" : "crosshair",
                    }}
                  >
                    {/* Safe Margin & Pixel Grid */}
                    {showGrid && (
                      <>
                        <div
                          className="pointer-events-none absolute inset-0 opacity-25"
                          style={{
                            backgroundImage: "linear-gradient(to right, rgba(148,163,184,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.35) 1px, transparent 1px)",
                            backgroundSize: `${Math.max(8, Math.round(32 * zoom))}px ${Math.max(8, Math.round(32 * zoom))}px`,
                          }}
                        />
                        <div
                          className="pointer-events-none absolute border border-dashed border-sky-400/40"
                          style={{
                            left: activeFrame.safeMargin * zoom,
                            top: activeFrame.safeMargin * zoom,
                            right: activeFrame.safeMargin * zoom,
                            bottom: activeFrame.safeMargin * zoom,
                          }}
                        />
                      </>
                    )}

                    {/* Scaled Normalized Layer Stack */}
                    <div
                      style={{
                        width: activeFrame.width,
                        height: activeFrame.height,
                        transform: `scale(${zoom})`,
                        transformOrigin: "top left",
                        position: "relative",
                      }}
                    >
                      {activeFrame.layers
                        .filter((l) => l.visible)
                        .sort((a, b) => a.zIndex - b.zIndex)
                        .map((l) => {
                          const isSel = l.id === selectedLayerId;
                          const filterStr = buildFilterString(l.adjustments);
                          return (
                            <div
                              key={l.id}
                              onPointerDown={(e) => handleLayerPointerDown(e, l, "move")}
                              onDoubleClick={() => {
                                if (l.kind === "text") setSelectedLayerId(l.id);
                              }}
                              style={{
                                position: "absolute",
                                left: l.x,
                                top: l.y,
                                width: l.w,
                                height: l.h,
                                zIndex: l.zIndex,
                                opacity: l.opacity,
                                mixBlendMode: l.blendMode,
                                transform: l.rotation ? `rotate(${l.rotation}deg)` : undefined,
                                filter: filterStr,
                                boxShadow: l.shadow ? "0 12px 30px rgba(15,23,42,0.28)" : undefined,
                                outline: isSel ? "2px solid #0ea5e9" : mode === "wire" && l.prototype ? "2px dashed #10b981" : undefined,
                                overflow: l.clipMask ? "hidden" : "visible",
                                borderRadius: l.kind === "circle" ? "9999px" : l.radius,
                                background:
                                  l.kind === "rect" || l.kind === "circle" || l.kind === "line" ? l.fill : "transparent",
                                border:
                                  l.strokeWidth > 0 && l.stroke !== "transparent" && l.kind !== "text"
                                    ? `${l.strokeWidth}px solid ${l.stroke}`
                                    : undefined,
                                cursor: l.locked ? "not-allowed" : "move",
                              }}
                            >
                              {l.kind === "text" && (
                                <div
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    color: l.fill,
                                    fontSize: l.fontSize || 24,
                                    fontWeight: l.fontWeight || "600",
                                    fontFamily: l.fontFamily || "'Plus Jakarta Sans', 'DM Sans', system-ui, sans-serif",
                                    lineHeight: l.lineHeight || 1.25,
                                    letterSpacing: l.letterSpacing ? `${l.letterSpacing}px` : undefined,
                                    textAlign: l.textAlign || "left",
                                    whiteSpace: "pre-wrap",
                                    overflowWrap: "anywhere",
                                    wordBreak: "break-word",
                                    overflow: "hidden",
                                    boxSizing: "border-box",
                                    WebkitTextStroke:
                                      l.textStroke && l.textStrokeWidth
                                        ? `${l.textStrokeWidth}px ${l.textStroke}`
                                        : undefined,
                                  }}
                                >
                                  {l.text}
                                </div>
                              )}
                              {(l.kind === "image" || l.kind === "raster") && l.imageDataUrl && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={l.imageDataUrl}
                                  alt={l.name}
                                  draggable={false}
                                  style={{ width: "100%", height: "100%", objectFit: l.kind === "image" ? "cover" : "fill", pointerEvents: "none" }}
                                />
                              )}
                              {/* NagaWire Flow Tag */}
                              {mode === "wire" && l.prototype?.targetFrameId && (
                                <div className="pointer-events-none absolute -top-6 right-0 rounded bg-emerald-600 px-1.5 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">
                                  → {project.frames.find((f) => f.id === l.prototype?.targetFrameId)?.name ?? "Frame"}
                                </div>
                              )}
                              {/* Corner Resize Handle */}
                              {isSel && !l.locked && mode !== "wire" && (
                                <div
                                  onPointerDown={(e) => handleLayerPointerDown(e, l, "resize")}
                                  style={{
                                    position: "absolute",
                                    right: -8,
                                    bottom: -8,
                                    width: 16,
                                    height: 16,
                                    backgroundColor: "#0ea5e9",
                                    border: "2px solid #ffffff",
                                    borderRadius: 4,
                                    cursor: "nwse-resize",
                                  }}
                                />
                              )}
                            </div>
                          );
                        })}

                      {/* Spacing Measurement Readout */}
                      {selectedLayer && mode !== "wire" && (
                        <div
                          className="pointer-events-none absolute rounded bg-sky-600 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white whitespace-nowrap"
                          style={{ left: Math.max(0, selectedLayer.x), top: Math.max(0, selectedLayer.y - 26), zIndex: 999 }}
                        >
                          L:{selectedLayer.x} T:{selectedLayer.y} · {selectedLayer.w}×{selectedLayer.h}
                        </div>
                      )}

                      {/* Marquee / Crop Overlay */}
                      {marqueeRect && marqueeRect.w > 2 && (
                        <div
                          className="pointer-events-none absolute border-2 border-dashed border-sky-400 bg-sky-400/10"
                          style={{ left: marqueeRect.x, top: marqueeRect.y, width: marqueeRect.w, height: marqueeRect.h, zIndex: 998 }}
                        />
                      )}

                      {/* Lasso Path Overlay */}
                      {lassoPoints.length > 1 && (
                        <svg className="pointer-events-none absolute inset-0" width={activeFrame.width} height={activeFrame.height} style={{ zIndex: 997 }}>
                          <polyline
                            points={lassoPoints.map((p) => `${p.x},${p.y}`).join(" ")}
                            fill="rgba(14,165,233,0.12)"
                            stroke="#0ea5e9"
                            strokeWidth={2}
                            strokeDasharray="6 4"
                          />
                        </svg>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Dedicated NagaWire Pointer-Captured Flow Canvas (NagaWire mode only) */}
          {mode === "wire" && (
            <PrototypeFlowCanvas
              frames={project.frames}
              activeFrameId={activeFrame.id}
              flows={projectFlows}
              selectedWireKey={selectedWireKey}
              onSelectWire={handleSelectWire}
              onSelectFrame={(id) => {
                commit((prev) => ({ ...prev, activeFrameId: id }), false);
                setSelectedLayerId(null);
              }}
              onCreateWire={handleCreateWire}
              onUpdateWire={handleUpdateWire}
              onDeleteWire={handleDeleteWire}
              onAutoArrange={handleAutoArrangeFlow}
              onAddFlow={handleAddFlow}
              onRenameFlow={handleRenameFlow}
              onDeleteFlow={handleDeleteFlow}
              onPlayFlow={(flow) => startPrototypePlayer(flow.startFrameId, flow.id)}
              onNotify={onNotify}
            />
          )}

          {/* Export & Sovereignty Bar (Workspace-Aware) */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            {activeProfile.showFlowCanvas ? (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={exportPrototypeJson} className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[var(--ink)] px-3 font-semibold text-[var(--canvas)]" title="Primary native NagaWire format with checksum">
                    <Download className="h-3.5 w-3.5" /> .nagawire
                  </button>
                  <button type="button" onClick={exportNagaWireBundle} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-sky-500/50 bg-sky-500/10 px-2.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300" title="Export portable JSON bundle">
                    .nwire-bundle.json
                  </button>
                  <button type="button" onClick={exportStandaloneHtmlSnapshot} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-2.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    HTML Snapshot
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={exportSvg} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]">SVG</button>
                  <button type="button" onClick={() => void exportRaster("png")} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]">PNG</button>
                  <button type="button" onClick={() => void exportPdf()} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]">PDF</button>
                  <button
                    type="button"
                    onClick={() => {
                      setImportDiag(null);
                      setImportModalOpen(true);
                    }}
                    className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 text-[11px] font-semibold"
                  >
                    <Upload className="h-3.5 w-3.5" /> Import
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => void exportRaster("png")} className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[var(--ink)] px-3 font-semibold text-[var(--canvas)]"><Download className="h-3.5 w-3.5" /> PNG</button>
                  <button type="button" onClick={() => void exportRaster("jpeg")} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 font-medium">JPG</button>
                  <button type="button" onClick={() => void exportRaster("webp")} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 font-medium">WEBP</button>
                  <button type="button" onClick={exportSvg} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 font-medium">SVG</button>
                  <button type="button" onClick={() => void exportPdf()} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 font-medium">PDF</button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <select aria-label="Print sheet paper" value={printPaper} onChange={(e) => setPrintPaper(e.target.value as PrintPaperId)} className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px]">
                    {(Object.keys(PRINT_PAPERS) as PrintPaperId[]).map((k) => (
                      <option key={k} value={k}>{PRINT_PAPERS[k].label}</option>
                    ))}
                  </select>
                  <button type="button" onClick={() => void exportPrintSheet()} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 font-medium"><Printer className="h-3.5 w-3.5" /> Print Sheet</button>
                  <button type="button" onClick={exportProjectJson} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]" title={`Save as ${activeProfile.saveExt}`}><FileJson className="h-3.5 w-3.5" /> Save {activeProfile.saveExt}</button>
                  <label className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-[11px]" title={`Open ${activeProfile.saveExt}`}>
                    <FolderOpen className="h-3.5 w-3.5" /> Open
                    <input type="file" accept=".json,.nagawire,.fig,.svg" className="sr-only" onChange={(e) => { importProjectJson(e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                </div>
              </>
            )}
          </div>
        </div>

        {/* RIGHT PANE: Context Inspector (Design / Prototype / Dev Inspect) */}
        <div className="xl:col-span-3 space-y-3 text-xs">
          {/* NAGAWIRE INSPECTOR */}
          {mode === "wire" && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5 space-y-3">
              <h3 className="font-semibold text-[var(--ink)]">NagaWire Flow Inspector</h3>

              <label className="block">
                <span className="block mb-1 text-[var(--ink-secondary)]">Device Preset (Exact Shell)</span>
                <select
                  value={devicePresetId}
                  onChange={(e) => handleSelectDevicePreset(e.target.value as DevicePresetId)}
                  className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
                >
                  {DEVICE_PRESET_GROUPS.map((group) => (
                    <optgroup key={group.category} label={group.label}>
                      {group.items.map((preset) => (
                        <option key={preset.id} value={preset.id}>{preset.label}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>

              {activeDevicePreset.supportsRotation && (
                <div className="flex gap-1.5">
                  {(["portrait", "landscape"] as DeviceOrientation[]).map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() => setDeviceOrientation(ori)}
                      className={`flex-1 min-h-7 rounded-md border text-[11px] font-medium capitalize ${
                        deviceOrientation === ori
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                          : "border-[var(--border-hairline)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {ori}
                    </button>
                  ))}
                </div>
              )}

              {selectedLayer ? (
                <div className="space-y-2 border-t border-[var(--border-hairline)] pt-2.5">
                  <p className="font-medium text-[var(--ink)]">Link from: {selectedLayer.name}</p>
                  <label className="block">
                    <span className="block mb-1 text-[var(--ink-secondary)]">Target Frame</span>
                    <select
                      value={selectedLayer.prototype?.targetFrameId ?? ""}
                      onChange={(e) => {
                        const targetFrameId = e.target.value;
                        if (!targetFrameId) updateSelectedLayer({ prototype: undefined });
                        else
                          updateSelectedLayer({
                            prototype: {
                              targetFrameId,
                              trigger: selectedLayer.prototype?.trigger ?? "click",
                              transition: selectedLayer.prototype?.transition ?? "slide-left",
                              durationMs: selectedLayer.prototype?.durationMs ?? 320,
                              delayMs: selectedLayer.prototype?.delayMs ?? 1200,
                            },
                          });
                      }}
                      className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
                    >
                      <option value="">None</option>
                      {project.frames.map((f) => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  </label>
                  {selectedLayer.prototype && (
                    <>
                      <label className="block">
                        <span className="block mb-1 text-[var(--ink-secondary)]">Trigger</span>
                        <select
                          value={selectedLayer.prototype.trigger}
                          onChange={(e) => updateSelectedLayer({ prototype: { ...selectedLayer.prototype!, trigger: e.target.value as PrototypeTrigger } })}
                          className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
                        >
                          <option value="click">On Click / Tap</option>
                          <option value="hover">On Hover</option>
                          <option value="drag">On Drag / Swipe</option>
                          <option value="back">Navigate Back</option>
                          <option value="delay">After Delay (ms)</option>
                        </select>
                      </label>
                      {selectedLayer.prototype.trigger === "delay" && (
                        <label className="block">
                          <span className="block mb-1 text-[var(--ink-secondary)]">Delay (ms)</span>
                          <input
                            type="number"
                            min={200}
                            max={15000}
                            step={100}
                            value={selectedLayer.prototype.delayMs ?? 1200}
                            onChange={(e) => updateSelectedLayer({ prototype: { ...selectedLayer.prototype!, delayMs: Number(e.target.value) } })}
                            className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono text-xs"
                          />
                        </label>
                      )}
                      <label className="block">
                        <span className="block mb-1 text-[var(--ink-secondary)]">Transition</span>
                        <select
                          value={selectedLayer.prototype.transition}
                          onChange={(e) => updateSelectedLayer({ prototype: { ...selectedLayer.prototype!, transition: e.target.value as PrototypeTransition } })}
                          className="w-full min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
                        >
                          {(Object.keys(TRANSITION_LABELS) as PrototypeTransition[]).map((tk) => (
                            <option key={tk} value={tk}>{TRANSITION_LABELS[tk]}</option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="block mb-1 text-[var(--ink-secondary)]">Duration ({selectedLayer.prototype.durationMs}ms)</span>
                        <input
                          type="range"
                          min={120}
                          max={1200}
                          step={40}
                          value={selectedLayer.prototype.durationMs}
                          onChange={(e) => updateSelectedLayer({ prototype: { ...selectedLayer.prototype!, durationMs: Number(e.target.value) } }, false)}
                          className="w-full accent-[var(--ink)]"
                        />
                      </label>

                      {/* Live Mini-Animation Preview Box before launching full Device Player */}
                      <TransitionPreviewBox
                        sourceName={activeFrame.name}
                        targetName={
                          project.frames.find((f) => f.id === selectedLayer.prototype?.targetFrameId)?.name ??
                          "Previous Screen"
                        }
                        transition={selectedLayer.prototype.transition}
                        durationMs={selectedLayer.prototype.durationMs}
                      />
                    </>
                  )}
                </div>
              ) : (
                <p className="text-[var(--ink-muted)]">Select any layer or drag a blue handle on the NagaWire Flow Canvas to connect screens.</p>
              )}

              <div className="border-t border-[var(--border-hairline)] pt-2">
                <p className="text-[11px] text-[var(--ink-muted)] tabular-nums">{protoLinks.length} hotspot{protoLinks.length === 1 ? "" : "s"} on this frame · {activeDevicePreset.shortLabel}</p>
              </div>
              <button type="button" onClick={() => startPrototypePlayer(activeFrame.id)} className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 font-semibold text-white">
                <Play className="h-3.5 w-3.5" /> Open {activeDevicePreset.shortLabel} Player
              </button>
            </div>
          )}

          {/* DEV INSPECT TOGGLE & PANEL (Inside NagaCraft / NagaFrame) */}
          {activeProfile.showInspectToggle && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 space-y-2">
              <button
                type="button"
                onClick={() => setShowInspect((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-semibold text-[var(--ink)]"
              >
                <span className="inline-flex items-center gap-1.5"><Code2 className="h-3.5 w-3.5" /> Dev Inspect (CSS / Tailwind)</span>
                <span className="text-[10px] text-[var(--ink-muted)]">{showInspect ? "Hide" : "Show"}</span>
              </button>
              {showInspect && (
                inspectSnippets ? (
                  <div className="space-y-2 pt-1">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-[var(--ink-secondary)]">CSS</span>
                        <button type="button" onClick={() => copySnippet("css", inspectSnippets.css)} className="text-[11px] underline">{copiedKey === "css" ? "Copied" : "Copy"}</button>
                      </div>
                      <pre className="max-h-40 overflow-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2 font-mono text-[10px]">{inspectSnippets.css}</pre>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-[var(--ink-secondary)]">Tailwind Hints</span>
                        <button type="button" onClick={() => copySnippet("tw", inspectSnippets.tailwind)} className="text-[11px] underline">{copiedKey === "tw" ? "Copied" : "Copy"}</button>
                      </div>
                      <pre className="overflow-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2 font-mono text-[10px]">{inspectSnippets.tailwind}</pre>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-[var(--ink-muted)]">Select a layer to inspect CSS & Tailwind tokens.</p>
                )
              )}
            </div>
          )}

          {/* DESIGN PANEL (Print & Promo / NagaFrame / NagaCraft Props) */}
          {mode !== "wire" && (
            <>
              {/* Frame Auto-Layout & Size */}
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 space-y-2.5">
                <h3 className="font-semibold text-[var(--ink)]">Frame & Auto-Layout</h3>
                <div className="grid grid-cols-2 gap-1.5">
                  <label>
                    <span className="block text-[10px] text-[var(--ink-muted)]">Width</span>
                    <input
                      type="number"
                      min={180}
                      max={2400}
                      value={activeFrame.width}
                      onChange={(e) => updateActiveFrame((f) => resizeFrameWithConstraints(f, Number(e.target.value), f.height))}
                      className="w-full min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-mono text-[11px]"
                    />
                  </label>
                  <label>
                    <span className="block text-[10px] text-[var(--ink-muted)]">Height</span>
                    <input
                      type="number"
                      min={180}
                      max={2400}
                      value={activeFrame.height}
                      onChange={(e) => updateActiveFrame((f) => resizeFrameWithConstraints(f, f.width, Number(e.target.value)))}
                      className="w-full min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-mono text-[11px]"
                    />
                  </label>
                </div>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeFrame.autoLayout.enabled}
                    onChange={(e) =>
                      updateActiveFrame((f) =>
                        applyAutoLayout({
                          ...f,
                          autoLayout: { ...(f.autoLayout ?? DEFAULT_AUTO_LAYOUT), enabled: e.target.checked },
                        })
                      )
                    }
                  />
                  <span>Enable Auto-Layout Stack</span>
                </label>
                {activeFrame.autoLayout.enabled && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={activeFrame.autoLayout.direction}
                      onChange={(e) => updateActiveFrame((f) => applyAutoLayout({ ...f, autoLayout: { ...f.autoLayout, direction: e.target.value as "row" | "column" } }))}
                      className="min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 text-[11px]"
                    >
                      <option value="column">Column</option>
                      <option value="row">Row</option>
                    </select>
                    <select
                      value={activeFrame.autoLayout.sizing}
                      onChange={(e) => updateActiveFrame((f) => applyAutoLayout({ ...f, autoLayout: { ...f.autoLayout, sizing: e.target.value as "hug" | "fill" } }))}
                      className="min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 text-[11px]"
                    >
                      <option value="fill">Fill</option>
                      <option value="hug">Hug</option>
                    </select>
                    <input type="number" min={0} max={120} value={activeFrame.autoLayout.gap} onChange={(e) => updateActiveFrame((f) => applyAutoLayout({ ...f, autoLayout: { ...f.autoLayout, gap: Number(e.target.value) } }))} placeholder="Gap" className="min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-mono text-[11px]" />
                    <input type="number" min={0} max={120} value={activeFrame.autoLayout.padding} onChange={(e) => updateActiveFrame((f) => applyAutoLayout({ ...f, autoLayout: { ...f.autoLayout, padding: Number(e.target.value) } }))} placeholder="Pad" className="min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-mono text-[11px]" />
                  </div>
                )}
              </div>

              {/* Selected Layer Properties */}
              {selectedLayer && (
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 space-y-2.5 max-h-[540px] overflow-y-auto">
                  <input
                    type="text"
                    aria-label="Layer name"
                    value={selectedLayer.name}
                    onChange={(e) => updateSelectedLayer({ name: e.target.value }, false)}
                    className="w-full min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 font-semibold text-xs"
                  />

                  {/* Component Controls */}
                  <div className="flex flex-wrap gap-1">
                    {!selectedLayer.isMaster && !selectedLayer.masterId && (
                      <button type="button" onClick={makeComponent} className="rounded border border-[var(--border-hairline)] px-2 py-0.5 text-[10px] hover:border-[var(--border-strong)]">◆ Make Component</button>
                    )}
                    {selectedLayer.isMaster && (
                      <button type="button" onClick={spawnInstance} className="rounded border border-[var(--border-strong)] px-2 py-0.5 text-[10px] font-medium">+ Spawn Instance</button>
                    )}
                    {selectedLayer.masterId && (
                      <button type="button" onClick={detachInstance} className="rounded border border-[var(--border-hairline)] px-2 py-0.5 text-[10px]">Detach Instance</button>
                    )}
                  </div>

                  {/* Transform */}
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                    <label>X <input type="number" value={selectedLayer.x} onChange={(e) => updateSelectedLayer({ x: Number(e.target.value) })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 py-0.5" /></label>
                    <label>Y <input type="number" value={selectedLayer.y} onChange={(e) => updateSelectedLayer({ y: Number(e.target.value) })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 py-0.5" /></label>
                    <label>W <input type="number" value={selectedLayer.w} onChange={(e) => updateSelectedLayer({ w: Number(e.target.value) })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 py-0.5" /></label>
                    <label>H <input type="number" value={selectedLayer.h} onChange={(e) => updateSelectedLayer({ h: Number(e.target.value) })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 py-0.5" /></label>
                  </div>

                  {/* Blend Mode & Opacity */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <label>
                      <span className="block text-[10px] text-[var(--ink-muted)]">Blend Mode</span>
                      <select
                        value={selectedLayer.blendMode}
                        onChange={(e) => updateSelectedLayer({ blendMode: e.target.value as DesignBlendMode })}
                        className="w-full min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 text-[11px]"
                      >
                        {BLEND_MODES.map((bm) => (
                          <option key={bm} value={bm}>{bm}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span className="block text-[10px] text-[var(--ink-muted)]">Rotation ({selectedLayer.rotation}°)</span>
                      <input type="range" min={-180} max={180} value={selectedLayer.rotation} onChange={(e) => updateSelectedLayer({ rotation: Number(e.target.value) }, false)} className="w-full accent-[var(--ink)]" />
                    </label>
                  </div>

                  <label className="block">
                    <div className="flex justify-between text-[10px]"><span>Opacity</span><span className="font-mono tabular-nums">{Math.round(selectedLayer.opacity * 100)}%</span></div>
                    <input type="range" min={0.05} max={1} step={0.05} value={selectedLayer.opacity} onChange={(e) => updateSelectedLayer({ opacity: Number(e.target.value) }, false)} className="w-full accent-[var(--ink)]" />
                  </label>

                  {/* Constraints */}
                  <div className="grid grid-cols-2 gap-1.5 border-t border-[var(--border-hairline)] pt-2">
                    <label>
                      <span className="block text-[10px] text-[var(--ink-muted)]">H-Constraint</span>
                      <select value={selectedLayer.constraints.horizontal} onChange={(e) => updateSelectedLayer({ constraints: { ...selectedLayer.constraints, horizontal: e.target.value as ConstraintAxis } })} className="w-full min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 text-[11px]">
                        <option value="start">Left</option>
                        <option value="end">Right</option>
                        <option value="center">Center</option>
                        <option value="stretch">Stretch</option>
                      </select>
                    </label>
                    <label>
                      <span className="block text-[10px] text-[var(--ink-muted)]">V-Constraint</span>
                      <select value={selectedLayer.constraints.vertical} onChange={(e) => updateSelectedLayer({ constraints: { ...selectedLayer.constraints, vertical: e.target.value as ConstraintAxis } })} className="w-full min-h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 text-[11px]">
                        <option value="start">Top</option>
                        <option value="end">Bottom</option>
                        <option value="center">Center</option>
                        <option value="stretch">Stretch</option>
                      </select>
                    </label>
                  </div>

                  {/* Fill / Stroke / Flags */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-2">
                    <input type="color" value={selectedLayer.fill.startsWith("#") ? selectedLayer.fill : "#2563eb"} onChange={(e) => updateSelectedLayer({ fill: e.target.value })} className="h-7 w-10 rounded border border-[var(--border-hairline)]" />
                    <label className="inline-flex items-center gap-1 text-[10px]"><input type="checkbox" checked={selectedLayer.shadow} onChange={(e) => updateSelectedLayer({ shadow: e.target.checked })} /> Shadow</label>
                    <label className="inline-flex items-center gap-1 text-[10px]"><input type="checkbox" checked={selectedLayer.clipMask} onChange={(e) => updateSelectedLayer({ clipMask: e.target.checked })} /> Clip Mask</label>
                  </div>

                  {/* Text Controls */}
                  {selectedLayer.kind === "text" && (
                    <div className="space-y-1.5 border-t border-[var(--border-hairline)] pt-2">
                      <textarea rows={2} value={selectedLayer.text || ""} onChange={(e) => updateSelectedLayer({ text: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] p-1.5 text-xs" />
                      <div className="grid grid-cols-3 gap-1 font-mono text-[10px]">
                        <label>Size<input type="number" min={10} max={180} value={selectedLayer.fontSize || 24} onChange={(e) => updateSelectedLayer({ fontSize: Number(e.target.value) })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 py-0.5" /></label>
                        <label>Track<input type="number" min={-4} max={20} value={selectedLayer.letterSpacing || 0} onChange={(e) => updateSelectedLayer({ letterSpacing: Number(e.target.value) })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 py-0.5" /></label>
                        <label>Lead<input type="number" min={0.8} max={3} step={0.1} value={selectedLayer.lineHeight || 1.2} onChange={(e) => updateSelectedLayer({ lineHeight: Number(e.target.value) })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 py-0.5" /></label>
                      </div>
                    </div>
                  )}

                  {/* NagaCraft Adjustments & Filters (isolated to NagaCraft) */}
                  {activeProfile.showAdjustments && (
                  <div className="space-y-1.5 border-t border-[var(--border-hairline)] pt-2">
                    <span className="font-semibold text-[var(--ink)]">Adjustments & Filters</span>
                    <div className="flex flex-wrap gap-1">
                      {CURVE_PRESETS.map((cp) => (
                        <button
                          key={cp.id}
                          type="button"
                          onClick={() => updateSelectedLayer({ adjustments: { ...DEFAULT_ADJUSTMENTS, ...cp.patch } })}
                          className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] hover:border-[var(--border-strong)]"
                        >
                          {cp.label}
                        </button>
                      ))}
                    </div>
                    {(
                      [
                        { key: "brightness", label: "Brightness", min: -80, max: 80 },
                        { key: "contrast", label: "Contrast", min: -80, max: 80 },
                        { key: "saturation", label: "Saturation", min: -100, max: 100 },
                        { key: "hue", label: "Hue", min: -180, max: 180 },
                        { key: "temperature", label: "Temperature", min: -100, max: 100 },
                        { key: "blur", label: "Gaussian Blur", min: 0, max: 16 },
                        { key: "motionBlur", label: "Motion Blur", min: 0, max: 16 },
                        { key: "pixelate", label: "Pixelate", min: 1, max: 20 },
                      ] as Array<{ key: keyof LayerAdjustments; label: string; min: number; max: number }>
                    ).map((s) => (
                      <label key={s.key} className="block">
                        <div className="flex justify-between text-[10px]">
                          <span>{s.label}</span>
                          <span className="font-mono tabular-nums">{String(selectedLayer.adjustments[s.key] ?? 0)}</span>
                        </div>
                        <input
                          type="range"
                          min={s.min}
                          max={s.max}
                          value={Number(selectedLayer.adjustments[s.key] ?? 0)}
                          onChange={(e) =>
                            updateSelectedLayer({ adjustments: { ...selectedLayer.adjustments, [s.key]: Number(e.target.value) } }, false)
                          }
                          className="w-full accent-[var(--ink)]"
                        />
                      </label>
                    ))}
                    <div className="flex gap-3 text-[10px] pt-1">
                      <label className="inline-flex items-center gap-1"><input type="checkbox" checked={selectedLayer.adjustments.grayscale} onChange={(e) => updateSelectedLayer({ adjustments: { ...selectedLayer.adjustments, grayscale: e.target.checked } })} /> Grayscale</label>
                      <label className="inline-flex items-center gap-1"><input type="checkbox" checked={selectedLayer.adjustments.invert} onChange={(e) => updateSelectedLayer({ adjustments: { ...selectedLayer.adjustments, invert: e.target.checked } })} /> Invert</label>
                    </div>
                  </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Interactive Hardware-Accurate Prototype Presentation Player Modal */}
      {playingProto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Interactive Prototype Player"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-zinc-950/90 p-3 backdrop-blur-md"
          onClick={() => {
            setPlayingProto(false);
            onProtoClosed?.();
          }}
        >
          {/* Top Player Controls (explicit devicePresetId — NEVER falls back to Desktop) */}
          <div
            className="mb-3 flex max-w-4xl flex-wrap items-center justify-center gap-2 rounded-xl border border-white/15 bg-zinc-900/90 px-3 py-2 text-xs text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <select
              aria-label="Prototype device preset"
              value={devicePresetId}
              onChange={(e) => handleSelectDevicePreset(e.target.value as DevicePresetId)}
              className="min-h-7 rounded-md border border-white/25 bg-zinc-800 px-2 text-xs text-white"
            >
              {DEVICE_PRESET_GROUPS.map((group) => (
                <optgroup key={group.category} label={group.label}>
                  {group.items.map((preset) => (
                    <option key={preset.id} value={preset.id}>{preset.label}</option>
                  ))}
                </optgroup>
              ))}
            </select>

            {activeDevicePreset.supportsRotation && (
              <button
                type="button"
                onClick={() => setDeviceOrientation((o) => (o === "portrait" ? "landscape" : "portrait"))}
                className="min-h-7 rounded-md border border-white/25 px-2 text-[11px] capitalize hover:bg-white/10"
              >
                ↻ {deviceOrientation}
              </button>
            )}

            <span className="hidden sm:inline opacity-75">· {protoFrame.name} ({protoAnim})</span>

            {projectFlows.length > 1 && (
              <select
                aria-label="Select starting flow"
                value={activeFlowId}
                onChange={(e) => {
                  const fl = projectFlows.find((x) => x.id === e.target.value);
                  if (fl) startPrototypePlayer(fl.startFrameId, fl.id);
                }}
                className="min-h-7 rounded-md border border-sky-400/40 bg-sky-950/60 px-2 text-[11px] text-sky-200"
              >
                {projectFlows.map((fl) => (
                  <option key={fl.id} value={fl.id}>{fl.name}</option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={restartCurrentFlow}
              className="inline-flex min-h-7 items-center gap-1 rounded-md border border-white/25 px-2 text-[11px] hover:bg-white/10"
            >
              <RotateCcw className="h-3 w-3" /> Restart
            </button>

            {protoHistory.length > 0 && (
              <button
                type="button"
                onClick={() => navigateProto("", "slide-right", "back")}
                className="min-h-7 rounded-md border border-white/25 px-2 text-[11px] hover:bg-white/10"
              >
                ← Back
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setPlayingProto(false);
                onProtoClosed?.();
              }}
              className="min-h-7 rounded-md border border-white/25 p-1 hover:bg-white/10"
              aria-label="Close player"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <PrototypeDeviceStage
              key={`${activeDevicePreset.id}-${deviceOrientation}`}
              preset={activeDevicePreset}
              orientation={deviceOrientation}
              frame={protoFrame}
              prevFrame={protoPrevFrame}
              transition={protoAnim}
              transitionDurationMs={protoDurationMs}
              onNavigate={navigateProto}
              maxHeight={620}
              interactive
            />
          </div>
        </div>
      )}

      {/* NagaWire Import Sovereignty Modal (.nagawire / .nwire-bundle.json / SVG / .fig Detection) */}
      {importModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setImportModalOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 shadow-2xl space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[var(--ink)]">Import into NagaWire</h2>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                  100% client-side. Files never leave your browser. Accepts <code className="font-mono">.nagawire</code>, <code className="font-mono">.nwire-bundle.json</code>, interchange JSON, <code className="font-mono">.svg</code>, and checks binary <code className="font-mono">.fig</code> archives.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                aria-label="Close import dialog"
                className="rounded-lg border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--surface-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-6 text-center hover:border-sky-500">
              <Upload className="h-6 w-6 text-sky-600 dark:text-sky-400" />
              <span className="font-semibold text-[var(--ink)]">Choose .nagawire, .json, .svg, or .fig file</span>
              <span className="text-[11px] text-[var(--ink-muted)]">Binary .fig files are detected locally with an honest compatibility notice</span>
              <input
                type="file"
                accept=".nagawire,.json,.fig,.svg"
                className="sr-only"
                onChange={(e) => {
                  void handleNagaWireFileImport(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>

            {importDiag && (
              <div
                role="status"
                className={`rounded-xl border p-3 space-y-1 ${
                  importDiag.ok
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                    : "border-amber-500/50 bg-amber-500/10 text-amber-900 dark:text-amber-200"
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  {!importDiag.ok && <AlertTriangle className="h-4 w-4 shrink-0" />}
                  <span>{importDiag.title}</span>
                </div>
                <p className="text-[11px] leading-relaxed">{importDiag.message}</p>
                {importDiag.warnings && importDiag.warnings.length > 0 && (
                  <ul className="list-disc pl-4 pt-1 text-[11px] space-y-0.5">
                    {importDiag.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="space-y-1.5 border-t border-[var(--border-hairline)] pt-3">
              <label htmlFor="nagawire-paste-fallback" className="block font-semibold text-[var(--ink)]">
                Fallback Importer: Paste JSON Flow or SVG Markup
              </label>
              <textarea
                id="nagawire-paste-fallback"
                value={pasteImportText}
                onChange={(e) => setPasteImportText(e.target.value)}
                rows={5}
                placeholder='Paste .nagawire JSON, interchange JSON, or <svg viewBox="0 0 393 852">...</svg>'
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] p-2.5 font-mono text-[11px]"
              />
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="min-h-8 rounded-lg border border-[var(--border-hairline)] px-3 font-medium"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleNagaWirePasteImport}
                  className="min-h-8 rounded-lg bg-[var(--ink)] px-3 font-semibold text-[var(--canvas)]"
                >
                  Import Pasted Content
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
