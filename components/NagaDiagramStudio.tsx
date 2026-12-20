"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Download,
  FileJson,
  FolderOpen,
  LayoutGrid,
  LayoutTemplate,
  Plus,
  Redo2,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import {
  DIAGRAM_TYPES,
  EDGE_STYLE_OPTIONS,
  analyzeDiagramHealth,
  buildEdgePath,
  exportDiagramToMermaid,
  importMermaidToDiagram,
  isContainerNode,
  nextDiagramId,
  type CadUnit,
  type DiagramDocument,
  type DiagramEdge,
  type DiagramNode,
  type DiagramTypeId,
  type EdgeRelationStyle,
  type EdgeRoutingMode,
  type StencilItem,
} from "@/src/lib/diagrams/diagramSchemas";
import {
  DIAGRAM_STARTER_TEMPLATES,
  autoArrangeDiagramGrid,
  cloneTemplateDocument,
  getDiagramTemplateById,
  getTemplatesForDiagramType,
  type DiagramStarterTemplate,
} from "@/src/data/diagramStarterTemplates";
import {
  DiagramMarkerDefs,
  DiagramNodeShape,
  exportFullDiagramToSvg,
  getEdgeMarkers,
  isDashedEdge,
} from "@/src/components/studio/diagramStencils";

export function NagaDiagramStudio({
  onNotify = () => {},
  embeddedInUnified = false,
  initialDiagramType,
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
  embeddedInUnified?: boolean;
  initialDiagramType?: DiagramTypeId;
}) {
  const initialStarter = getTemplatesForDiagramType(initialDiagramType ?? "flowchart")[0] ?? DIAGRAM_STARTER_TEMPLATES[0];
  const [activeTemplateId, setActiveTemplateId] = useState<string>(initialStarter.id);
  const [doc, setDoc] = useState<DiagramDocument>(() => cloneTemplateDocument(initialStarter));
  const [undoStack, setUndoStack] = useState<DiagramDocument[]>([]);
  const [redoStack, setRedoStack] = useState<DiagramDocument[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(0.88);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [defaultRouting, setDefaultRouting] = useState<EdgeRoutingMode>("orthogonal");
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [mermaidOpen, setMermaidOpen] = useState(false);
  const [mermaidText, setMermaidText] = useState("");
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [templateQuery, setTemplateQuery] = useState("");
  const [checkHighlight, setCheckHighlight] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [guides, setGuides] = useState<{ x: number | null; y: number | null }>({ x: null, y: null });

  const dragRef = useRef<{
    nodeId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    snapshot: DiagramDocument;
  } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const checkPanelRef = useRef<HTMLDivElement>(null);

  const commit = useCallback((updater: (prev: DiagramDocument) => DiagramDocument, recordUndo = true) => {
    setDoc((prev) => {
      const next = updater(prev);
      if (recordUndo) {
        setUndoStack((u) => [...u.slice(-24), prev]);
        setRedoStack([]);
      }
      return next;
    });
  }, []);

  const loadTemplate = useCallback((template: DiagramStarterTemplate, notify = true, keepUndo = false) => {
    const fresh = cloneTemplateDocument(template);
    setActiveTemplateId(template.id);
    if (keepUndo) {
      commit(() => fresh, true);
    } else {
      setDoc(fresh);
      setUndoStack([]);
      setRedoStack([]);
    }
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setEditingNodeId(null);
    setConnectFromId(null);
    setGuides({ x: null, y: null });
    setTemplatesModalOpen(false);
    setErrorBanner("");
    if (notify) onNotify(`Loaded template "${template.title}".`, "success");
  }, [commit, onNotify]);

  const switchDiagramType = useCallback((type: DiagramTypeId, notify = true) => {
    const first = getTemplatesForDiagramType(type)[0] ?? DIAGRAM_STARTER_TEMPLATES[0];
    loadTemplate(first, notify, false);
  }, [loadTemplate]);

  const handleResetTemplate = () => {
    const tpl = getDiagramTemplateById(activeTemplateId) ?? getTemplatesForDiagramType(doc.diagramType)[0];
    if (!tpl) return;
    loadTemplate(tpl, false, true);
    onNotify(`Reset to "${tpl.title}".`, "info");
  };

  const handleAutoArrange = () => {
    commit((prev) => autoArrangeDiagramGrid(prev), true);
    onNotify("Auto-arranged diagram nodes onto a clean grid.", "success");
  };

  const handleStructuralCheck = () => {
    setCheckHighlight(true);
    checkPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const issues = analyzeDiagramHealth(doc);
    if (issues.length === 0) {
      onNotify("Structural Check passed — clean diagram with zero issues.", "success");
    } else {
      onNotify(`Structural Check found ${issues.length} suggestion(s).`, "info");
    }
    window.setTimeout(() => setCheckHighlight(false), 1800);
  };

  useEffect(() => {
    const validIds = DIAGRAM_TYPES.map((t) => t.id);
    const applyHash = () => {
      const hash = window.location.hash.replace(/^#/, "").toLowerCase() as DiagramTypeId;
      if (validIds.includes(hash)) {
        switchDiagramType(hash, false);
      }
    };
    const raf = window.requestAnimationFrame(applyHash);
    window.addEventListener("hashchange", applyHash);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", applyHash);
    };
  }, [switchDiagramType]);

  const prevInitDiagramRef = useRef<DiagramTypeId | undefined>(initialDiagramType);
  useEffect(() => {
    if (initialDiagramType && prevInitDiagramRef.current !== initialDiagramType) {
      prevInitDiagramRef.current = initialDiagramType;
      const raf = window.requestAnimationFrame(() => switchDiagramType(initialDiagramType, false));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [initialDiagramType, switchDiagramType]);

  const handleUndo = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const prev = u[u.length - 1];
      setRedoStack((r) => [...r.slice(-24), doc]);
      setDoc(prev);
      return u.slice(0, -1);
    });
  }, [doc]);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setUndoStack((u) => [...u.slice(-24), doc]);
      setDoc(next);
      return r.slice(0, -1);
    });
  }, [doc]);

  const addStencilNode = (stencil: StencilItem) => {
    const offset = (doc.nodes.length % 6) * 24;
    const node: DiagramNode = {
      id: nextDiagramId("n"),
      kind: stencil.kind,
      label: stencil.defaultText,
      details: stencil.defaultDetails,
      x: Math.round(110 + offset),
      y: Math.round(80 + offset),
      w: stencil.w,
      h: stencil.h,
      fill: stencil.fill,
      stroke: stencil.stroke,
    };
    commit((prev) => ({ ...prev, nodes: [...prev.nodes, node] }));
    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
  };

  const connectNodes = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const style: EdgeRelationStyle =
      doc.diagramType === "erd"
        ? "one-to-many"
        : doc.diagramType === "usecase"
          ? "association"
          : doc.diagramType === "uml"
            ? "dependency"
            : "arrow";
    const edge: DiagramEdge = {
      id: nextDiagramId("e"),
      from: fromId,
      to: toId,
      label: doc.diagramType === "erd" ? "1:N" : doc.diagramType === "dfd" ? "data flow" : "",
      style,
      routing: defaultRouting,
    };
    commit((prev) => ({ ...prev, edges: [...prev.edges, edge] }));
    setSelectedEdgeId(edge.id);
    setSelectedNodeId(null);
    setConnectFromId(null);
    onNotify("Connected diagram nodes.", "success");
  };

  const toStageCoords = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / zoom,
      y: (clientY - rect.top) / zoom,
    };
  };

  const handleNodePointerDown = (e: React.PointerEvent, node: DiagramNode) => {
    e.stopPropagation();
    if (connectFromId && connectFromId !== node.id) {
      connectNodes(connectFromId, node.id);
      return;
    }
    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
    const pt = toStageCoords(e.clientX, e.clientY);
    dragRef.current = {
      nodeId: node.id,
      startX: pt.x,
      startY: pt.y,
      origX: node.x,
      origY: node.y,
      snapshot: doc,
    };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const pt = toStageCoords(e.clientX, e.clientY);
    const activeNode = doc.nodes.find((n) => n.id === d.nodeId);
    let nx = d.origX + (pt.x - d.startX);
    let ny = d.origY + (pt.y - d.startY);
    let snapGuideX: number | null = null;
    let snapGuideY: number | null = null;

    if (snapToGrid) {
      nx = Math.round(nx / 10) * 10;
      ny = Math.round(ny / 10) * 10;
    }

    if (activeNode) {
      const tol = 8;
      const activeCx = nx + activeNode.w / 2;
      const activeCy = ny + activeNode.h / 2;
      for (const other of doc.nodes) {
        if (other.id === d.nodeId || isContainerNode(other.kind)) continue;
        const otherCx = other.x + other.w / 2;
        const otherCy = other.y + other.h / 2;
        if (snapGuideX === null && Math.abs(activeCx - otherCx) <= tol) {
          nx = Math.round(otherCx - activeNode.w / 2);
          snapGuideX = otherCx;
        } else if (snapGuideX === null && Math.abs(nx - other.x) <= tol) {
          nx = other.x;
          snapGuideX = other.x;
        }
        if (snapGuideY === null && Math.abs(activeCy - otherCy) <= tol) {
          ny = Math.round(otherCy - activeNode.h / 2);
          snapGuideY = otherCy;
        } else if (snapGuideY === null && Math.abs(ny - other.y) <= tol) {
          ny = other.y;
          snapGuideY = other.y;
        }
      }
    }

    nx = Math.max(0, Math.min(doc.canvasW - 40, nx));
    ny = Math.max(0, Math.min(doc.canvasH - 40, ny));
    setGuides({ x: snapGuideX, y: snapGuideY });
    setDoc((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === d.nodeId ? { ...n, x: nx, y: ny } : n)),
    }));
  };

  const handleStagePointerUp = () => {
    setGuides({ x: null, y: null });
    if (dragRef.current) {
      const snap = dragRef.current.snapshot;
      setUndoStack((u) => [...u.slice(-24), snap]);
      setRedoStack([]);
      dragRef.current = null;
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        setConnectFromId(null);
        setEditingNodeId(null);
        return;
      }

      if (inInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedNodeId) {
          e.preventDefault();
          commit((p) => ({
            ...p,
            nodes: p.nodes.filter((n) => n.id !== selectedNodeId),
            edges: p.edges.filter((edge) => edge.from !== selectedNodeId && edge.to !== selectedNodeId),
          }));
          setSelectedNodeId(null);
        } else if (selectedEdgeId) {
          e.preventDefault();
          commit((p) => ({
            ...p,
            edges: p.edges.filter((edge) => edge.id !== selectedEdgeId),
          }));
          setSelectedEdgeId(null);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commit, handleRedo, handleUndo, selectedEdgeId, selectedNodeId]);

  const typeMeta = useMemo(
    () => DIAGRAM_TYPES.find((t) => t.id === doc.diagramType) ?? DIAGRAM_TYPES[0],
    [doc.diagramType]
  );

  const categoryTemplates = useMemo(
    () => getTemplatesForDiagramType(doc.diagramType),
    [doc.diagramType]
  );

  const filteredAllTemplates = useMemo(() => {
    const q = templateQuery.trim().toLowerCase();
    if (!q) return DIAGRAM_STARTER_TEMPLATES;
    return DIAGRAM_STARTER_TEMPLATES.filter(
      (tpl) =>
        tpl.title.toLowerCase().includes(q) ||
        tpl.subtitle.toLowerCase().includes(q) ||
        tpl.diagramType.toLowerCase().includes(q) ||
        tpl.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  }, [templateQuery]);

  const selectedNode = doc.nodes.find((n) => n.id === selectedNodeId) ?? null;
  const selectedEdge = doc.edges.find((e) => e.id === selectedEdgeId) ?? null;
  const healthIssues = useMemo(() => analyzeDiagramHealth(doc), [doc]);

  const bgNodes = doc.nodes.filter((n) => isContainerNode(n.kind));
  const fgNodes = doc.nodes.filter((n) => !isContainerNode(n.kind));

  const downloadBlob = (content: BlobPart, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    downloadBlob(
      JSON.stringify(doc, null, 2),
      `${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "diagram"}.nagadiagram.json`,
      "application/json"
    );
    onNotify("Saved .nagadiagram.json file.", "success");
  };

  const importJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as DiagramDocument & { format?: string };
        if (parsed.format && parsed.format !== "nagadiagram") {
          throw new Error(
            `Unsupported file format ("${parsed.format}"). Please select a .nagadiagram.json file.`
          );
        }
        if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
          throw new Error("Invalid .nagadiagram.json file — missing nodes or edges arrays.");
        }
        setDoc({
          ...parsed,
          format: "nagadiagram",
          version: "2.0",
          canvasW: Number(parsed.canvasW) || 980,
          canvasH: Number(parsed.canvasH) || 580,
        });
        setUndoStack([]);
        setRedoStack([]);
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
        setEditingNodeId(null);
        setErrorBanner("");
        onNotify(`Loaded diagram "${parsed.title || "Untitled"}".`, "success");
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : "Could not read diagram JSON.");
      }
    };
    reader.readAsText(file);
  };

  const exportSvg = () => {
    const svg = exportFullDiagramToSvg(doc);
    downloadBlob(svg, `${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "diagram"}.svg`, "image/svg+xml");
    onNotify("Exported SVG diagram.", "success");
  };

  const renderSvgToPng = async (): Promise<HTMLCanvasElement> => {
    const svg = exportFullDiagramToSvg(doc);
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    const canvas = document.createElement("canvas");
    canvas.width = doc.canvasW * 2;
    canvas.height = doc.canvasH * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable in this browser.");
    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve();
      };
      img.onerror = () => reject(new Error("Could not rasterize diagram SVG for export. Try exporting as SVG."));
      img.src = url;
    });
    return canvas;
  };

  const exportPng = async () => {
    try {
      setErrorBanner("");
      const canvas = await renderSvgToPng();
      canvas.toBlob((blob) => {
        if (!blob) {
          setErrorBanner("Failed to encode PNG image.");
          return;
        }
        downloadBlob(blob, `${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "diagram"}.png`, "image/png");
        onNotify("Exported high-resolution PNG.", "success");
      }, "image/png");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Could not export PNG diagram.");
    }
  };

  const exportPdf = async () => {
    try {
      setErrorBanner("");
      const canvas = await renderSvgToPng();
      const imgData = canvas.toDataURL("image/png");
      const landscape = doc.canvasW >= doc.canvasH;
      const pdf = new jsPDF({ orientation: landscape ? "l" : "p", unit: "mm", format: "a4" });
      const pw = pdf.internal.pageSize.getWidth();
      const ph = pdf.internal.pageSize.getHeight();
      const pad = 12;
      const scale = Math.min((pw - pad * 2) / doc.canvasW, (ph - pad * 2) / doc.canvasH);
      const dw = doc.canvasW * scale;
      const dh = doc.canvasH * scale;
      pdf.addImage(imgData, "PNG", (pw - dw) / 2, (ph - dh) / 2, dw, dh);
      pdf.save(`${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "diagram"}.pdf`);
      onNotify("Exported A4 PDF diagram.", "success");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Could not export PDF diagram.");
    }
  };

  const openMermaidDialog = () => {
    setMermaidText(exportDiagramToMermaid(doc));
    setMermaidOpen(true);
  };

  const applyMermaidImport = () => {
    if (!mermaidText.trim()) return;
    const imported = importMermaidToDiagram(mermaidText, doc.diagramType);
    commit(() => imported);
    setMermaidOpen(false);
    onNotify(`Imported Mermaid syntax (${imported.nodes.length} nodes).`, "success");
  };

  return (
    <div className="space-y-4">
      {/* 3-Step Flow Header (hidden when unified shell already displays it) */}
      {!embeddedInUnified && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--ink-secondary)]">
            <span><strong className="text-[var(--ink)]">1.</strong> Pick Diagram Suite</span>
            <span className="text-[var(--ink-muted)]">·</span>
            <span><strong className="text-[var(--ink)]">2.</strong> Add Stencils & Connect</span>
            <span className="text-[var(--ink-muted)]">·</span>
            <span><strong className="text-[var(--ink)]">3.</strong> Validate & Export</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="text"
              aria-label="Diagram title"
              value={doc.title}
              onChange={(e) => commit((p) => ({ ...p, title: e.target.value }), false)}
              className="h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-semibold"
            />
            <button type="button" onClick={openMermaidDialog} className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[var(--border-strong)] px-2.5 text-[11px] font-medium whitespace-nowrap">
              <Code2 className="h-3.5 w-3.5" /> Mermaid
            </button>
          </div>
        </div>
      )}

      {errorBanner && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs text-red-700 dark:text-red-300">
          <span>{errorBanner}</span>
          <button type="button" onClick={() => setErrorBanner("")} aria-label="Dismiss error"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Diagram Type Switcher (All 8 Suites) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3">
        <div className="flex flex-wrap gap-1.5">
          {DIAGRAM_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => switchDiagramType(t.id)}
              className={`min-h-8 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                doc.diagramType === t.id
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {t.shortLabel}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {embeddedInUnified && (
            <input
              type="text"
              aria-label="Diagram title"
              value={doc.title}
              onChange={(e) => commit((p) => ({ ...p, title: e.target.value }), false)}
              className="h-7 w-40 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px] font-semibold"
            />
          )}
          <button type="button" onClick={() => setSnapToGrid((s) => !s)} className={`inline-flex h-7 items-center gap-1 rounded border px-2 whitespace-nowrap ${snapToGrid ? "border-[var(--ink)] font-semibold" : "border-[var(--border-hairline)] text-[var(--ink-muted)]"}`}>
            Snap
          </button>
          <select aria-label="Default connector routing" value={defaultRouting} onChange={(e) => setDefaultRouting(e.target.value as EdgeRoutingMode)} className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 text-[11px]">
            <option value="orthogonal">Orthogonal</option>
            <option value="curved">Curved</option>
            <option value="straight">Straight</option>
          </select>
          <select aria-label="Zoom" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-mono text-[11px] tabular-nums">
            {[0.5, 0.7, 0.88, 1, 1.2].map((z) => (
              <option key={z} value={z}>{Math.round(z * 100)}%</option>
            ))}
          </select>
          <button type="button" onClick={handleUndo} disabled={undoStack.length === 0} aria-label="Undo" className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)] disabled:opacity-40"><Undo2 className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={handleRedo} disabled={redoStack.length === 0} aria-label="Redo" className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--border-hairline)] disabled:opacity-40"><Redo2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>

      {/* CAD Dimensioning Scale, Unit & Tolerance Bar (Engineering Suite) */}
      {doc.diagramType === "engineering" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-sky-500/5 px-3.5 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-sky-800 dark:text-sky-300">
              CAD Spec
            </span>
            <label className="inline-flex items-center gap-1.5 text-[11px]">
              <span className="text-[var(--ink-muted)]">Scale</span>
              <select
                value={doc.cadMeta?.scale ?? "1:2"}
                onChange={(e) =>
                  commit((p) => ({
                    ...p,
                    cadMeta: {
                      scale: e.target.value,
                      unit: p.cadMeta?.unit ?? "mm",
                      tolerance: p.cadMeta?.tolerance ?? "±0.5mm",
                    },
                  }))
                }
                className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-mono text-[11px]"
              >
                {["1:1", "1:2", "1:5", "1:10", "1:25", "1:50", "1:100"].map((sc) => (
                  <option key={sc} value={sc}>{sc}</option>
                ))}
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5 text-[11px]">
              <span className="text-[var(--ink-muted)]">Unit</span>
              <select
                value={doc.cadMeta?.unit ?? "mm"}
                onChange={(e) =>
                  commit((p) => ({
                    ...p,
                    cadMeta: {
                      scale: p.cadMeta?.scale ?? "1:2",
                      unit: e.target.value as CadUnit,
                      tolerance: p.cadMeta?.tolerance ?? "±0.5mm",
                    },
                  }))
                }
                className="h-7 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 font-mono text-[11px]"
              >
                {(["mm", "cm", "m", "in", "px"] as CadUnit[]).map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5 text-[11px]">
              <span className="text-[var(--ink-muted)]">Tolerance</span>
              <input
                type="text"
                value={doc.cadMeta?.tolerance ?? "±0.5mm"}
                onChange={(e) =>
                  commit(
                    (p) => ({
                      ...p,
                      cadMeta: {
                        scale: p.cadMeta?.scale ?? "1:2",
                        unit: p.cadMeta?.unit ?? "mm",
                        tolerance: e.target.value,
                      },
                    }),
                    false
                  )
                }
                className="h-7 w-24 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 font-mono text-[11px]"
              />
            </label>
          </div>
          <span className="font-mono text-[10.5px] font-semibold text-sky-900 dark:text-sky-200 tabular-nums">
            SCALE {doc.cadMeta?.scale ?? "1:2"} · {doc.cadMeta?.unit ?? "mm"} · {doc.cadMeta?.tolerance ?? "±0.5mm"}
          </span>
        </div>
      )}

      {/* Starter Template Gallery Strip + Quick Diagram Actions (Load / Reset / Auto-Arrange / Structural Check) */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <LayoutTemplate className="h-3.5 w-3.5 text-[var(--ink)] shrink-0" />
            <span className="font-semibold text-[var(--ink)]">{typeMeta.shortLabel} Starter Templates ({categoryTemplates.length})</span>
            <button
              type="button"
              onClick={() => setTemplatesModalOpen(true)}
              className="rounded border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium hover:bg-[var(--surface-subtle)]"
            >
              Browse All {DIAGRAM_STARTER_TEMPLATES.length}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={handleResetTemplate}
              className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 font-medium hover:border-[var(--border-strong)] whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" /> Reset Template
            </button>
            <button
              type="button"
              onClick={handleAutoArrange}
              className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 font-medium hover:border-[var(--border-strong)] whitespace-nowrap"
            >
              <LayoutGrid className="h-3 w-3" /> Auto-Arrange Grid
            </button>
            <button
              type="button"
              onClick={handleStructuralCheck}
              className={`inline-flex min-h-7 items-center gap-1 rounded-md border px-2.5 font-semibold whitespace-nowrap ${
                healthIssues.length === 0
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              Structural Check ({healthIssues.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {categoryTemplates.map((tpl) => {
            const isActive = tpl.id === activeTemplateId;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => loadTemplate(tpl, true, true)}
                className={`flex flex-col items-start gap-1 rounded-lg border p-2.5 text-left transition-colors ${
                  isActive
                    ? "border-[var(--ink)] bg-[var(--surface)] ring-1 ring-[var(--ink)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--ink)] leading-snug">{tpl.title}</span>
                  <span className={`rounded px-1.5 py-0.5 text-[9.5px] font-semibold shrink-0 ${
                    isActive
                      ? "bg-[var(--ink)] text-[var(--canvas)]"
                      : "bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                  }`}>
                    {isActive ? "Active" : "Load"}
                  </span>
                </div>
                <p className="text-[10.5px] leading-snug text-[var(--ink-muted)] line-clamp-2">{tpl.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 3-Pane NagaDiagram Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT PANE: Stencils */}
        <div className="xl:col-span-2 space-y-3 text-xs">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 space-y-2">
            <h3 className="font-semibold text-[var(--ink)]">{typeMeta.shortLabel} Stencils</h3>
            <p className="text-[10px] leading-relaxed text-[var(--ink-muted)]">{typeMeta.description}</p>
            <div className="max-h-[380px] overflow-y-auto space-y-1.5 pt-1 pr-0.5">
              {typeMeta.stencils.map((st) => (
                <button
                  key={`${st.kind}-${st.label}`}
                  type="button"
                  onClick={() => addStencilNode(st)}
                  className="flex w-full items-center justify-between gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-1.5 text-left text-[11px] font-medium hover:border-[var(--border-strong)]"
                >
                  <span className="truncate">
                    {st.group ? <span className="text-[var(--ink-muted)] font-normal mr-1">{st.group} ·</span> : null}
                    {st.label}
                  </span>
                  <Plus className="h-3 w-3 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          <div
            ref={checkPanelRef}
            className={`rounded-xl border bg-[var(--surface)] p-3 space-y-1.5 transition-colors ${
              checkHighlight ? "border-sky-500 ring-2 ring-sky-500/30" : "border-[var(--border-hairline)]"
            }`}
          >
            <h3 className="inline-flex items-center gap-1 font-semibold text-[var(--ink)]">
              {healthIssues.length === 0 ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />}
              Structural Check
            </h3>
            {healthIssues.length === 0 ? (
              <p className="text-[10px] text-emerald-700 dark:text-emerald-300">Clean diagram structure.</p>
            ) : (
              <div className="space-y-1">
                {healthIssues.map((iss) => (
                  <div key={iss.id} className="rounded border border-amber-500/30 bg-amber-500/10 p-1.5 text-[10px] text-amber-800 dark:text-amber-200 space-y-1">
                    <p>{iss.message}</p>
                    {iss.fixKind === "remove-edge" && iss.targetId && (
                      <button type="button" onClick={() => commit((p) => ({ ...p, edges: p.edges.filter((e) => e.id !== iss.targetId) }))} className="underline font-semibold">
                        Remove edge
                      </button>
                    )}
                    {iss.fixKind === "label-edge" && iss.targetId && (
                      <button type="button" onClick={() => commit((p) => ({ ...p, edges: p.edges.map((e) => (e.id === iss.targetId ? { ...e, label: "flow" } : e)) }))} className="underline font-semibold">
                        Add label
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CENTER STAGE: Interactive Vector Canvas */}
        <div className="xl:col-span-7 space-y-3">
          {connectFromId && (
            <div className="flex items-center justify-between rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs text-sky-800 dark:text-sky-200">
              <span>Click any destination node to draw connector (Esc to cancel).</span>
              <button type="button" onClick={() => setConnectFromId(null)} className="font-semibold underline">Cancel</button>
            </div>
          )}

          <div className="overflow-auto rounded-xl border border-[var(--border-hairline)] bg-white dark:bg-zinc-900 p-3 min-h-[460px]">
            <div
              ref={stageRef}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUp}
              onClick={() => {
                setSelectedNodeId(null);
                setSelectedEdgeId(null);
              }}
              className="relative select-none"
              style={{
                width: Math.round(doc.canvasW * zoom),
                height: Math.round(doc.canvasH * zoom),
                backgroundImage: snapToGrid
                  ? "radial-gradient(circle, rgba(148,163,184,0.45) 1px, transparent 1px)"
                  : undefined,
                backgroundSize: `${Math.round(20 * zoom)}px ${Math.round(20 * zoom)}px`,
              }}
            >
              <div
                style={{
                  width: doc.canvasW,
                  height: doc.canvasH,
                  transform: `scale(${zoom})`,
                  transformOrigin: "top left",
                  position: "relative",
                }}
              >
                {/* SVG Connector Layer + Alignment Snap Guides */}
                <svg className="pointer-events-none absolute inset-0" width={doc.canvasW} height={doc.canvasH} style={{ zIndex: 10 }}>
                  <DiagramMarkerDefs idPrefix="nd-live" />
                  {guides.x !== null && (
                    <line x1={guides.x} y1={0} x2={guides.x} y2={doc.canvasH} stroke="#0284c7" strokeWidth={1.2} strokeDasharray="4 3" />
                  )}
                  {guides.y !== null && (
                    <line x1={0} y1={guides.y} x2={doc.canvasW} y2={guides.y} stroke="#0284c7" strokeWidth={1.2} strokeDasharray="4 3" />
                  )}
                  {doc.edges.map((e) => {
                    const from = doc.nodes.find((n) => n.id === e.from);
                    const to = doc.nodes.find((n) => n.id === e.to);
                    if (!from || !to) return null;
                    const { d, lx, ly } = buildEdgePath(from, to, e.routing);
                    const isSel = e.id === selectedEdgeId;
                    const dashed = isDashedEdge(e.style);
                    const { markerStart, markerEnd } = getEdgeMarkers(e.style, "nd-live");
                    const labelW = e.label ? Math.max(60, Math.round(e.label.length * 6.5 + 16)) : 0;
                    return (
                      <g
                        key={e.id}
                        style={{ pointerEvents: "auto", cursor: "pointer" }}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setSelectedEdgeId(e.id);
                          setSelectedNodeId(null);
                        }}
                      >
                        <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                        <path
                          d={d}
                          fill="none"
                          stroke={isSel ? "#0284c7" : "#334155"}
                          strokeWidth={isSel ? 3 : 2}
                          strokeDasharray={dashed ? "6 4" : undefined}
                          markerStart={markerStart}
                          markerEnd={markerEnd}
                        />
                        {e.label && (
                          <>
                            <rect x={lx - labelW / 2} y={ly - 10} width={labelW} height={18} rx={4} fill={isSel ? "#0284c7" : "#ffffff"} stroke="#94a3b8" />
                            <text x={lx} y={ly + 3} textAnchor="middle" fontSize={10} fontWeight={600} fill={isSel ? "#ffffff" : "#0f172a"}>
                              {e.label}
                            </text>
                          </>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Background Container Nodes (Boundaries, Scopes, Swimlanes, Subnets) */}
                {bgNodes.map((n) => (
                  <div
                    key={n.id}
                    onPointerDown={(e) => handleNodePointerDown(e, n)}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setSelectedNodeId(n.id);
                      setEditingNodeId(n.id);
                    }}
                    style={{
                      position: "absolute",
                      left: n.x,
                      top: n.y,
                      width: n.w,
                      height: n.h,
                      background: n.fill,
                      border: `2px ${n.kind === "boundary" || n.kind === "system-scope" || n.kind === "net-subnet" ? "dashed" : "solid"} ${selectedNodeId === n.id ? "#0284c7" : n.stroke}`,
                      borderRadius: 10,
                      padding: 10,
                      zIndex: 2,
                      cursor: "move",
                    }}
                  >
                    {editingNodeId === n.id ? (
                      <input
                        autoFocus
                        type="text"
                        value={n.label}
                        onPointerDown={(e) => e.stopPropagation()}
                        onChange={(e) => commit((p) => ({ ...p, nodes: p.nodes.map((x) => (x.id === n.id ? { ...x, label: e.target.value } : x)) }), false)}
                        onBlur={() => setEditingNodeId(null)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === "Escape") setEditingNodeId(null);
                        }}
                        className="rounded border border-sky-500 bg-white px-1.5 py-0.5 text-xs font-bold text-slate-900 focus:outline-none"
                      />
                    ) : (
                      <span style={{ fontSize: 12, fontWeight: 700, color: n.stroke }}>{n.label}</span>
                    )}
                  </div>
                ))}

                {/* Foreground Stencil Nodes (Shared SVG Geometry) */}
                {fgNodes.map((n) => {
                  const isSel = n.id === selectedNodeId;
                  const isCandidate = Boolean(connectFromId && connectFromId !== n.id);
                  return (
                    <div
                      key={n.id}
                      onPointerDown={(e) => handleNodePointerDown(e, n)}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setSelectedNodeId(n.id);
                        setEditingNodeId(n.id);
                      }}
                      style={{
                        position: "absolute",
                        left: n.x,
                        top: n.y,
                        width: n.w,
                        height: n.h,
                        zIndex: 20,
                        cursor: isCandidate ? "crosshair" : "move",
                        outline: isCandidate ? "2px dashed #10b981" : isSel ? "2px solid #0284c7" : undefined,
                        outlineOffset: 2,
                        borderRadius: 6,
                      }}
                    >
                      <DiagramNodeShape
                        node={n}
                        editing={editingNodeId === n.id}
                        onChangeLabel={(val) =>
                          commit((p) => ({ ...p, nodes: p.nodes.map((x) => (x.id === n.id ? { ...x, label: val } : x)) }), false)
                        }
                        onFinishEdit={() => setEditingNodeId(null)}
                      />

                      {/* Quick Connect Handle */}
                      <button
                        type="button"
                        aria-label={`Connect from ${n.label}`}
                        title="Click to connect to another node"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setConnectFromId(n.id);
                        }}
                        className="absolute -right-2.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-sky-600 text-[10px] font-bold text-white shadow hover:bg-emerald-600"
                      >
                        +
                      </button>
                    </div>
                  );
                })}

                {doc.cadMeta && (
                  <div className="pointer-events-none absolute bottom-3 left-3 z-30 rounded border border-slate-400 bg-slate-100/95 px-2.5 py-1 font-mono text-[10.5px] font-bold text-slate-900">
                    SCALE {doc.cadMeta.scale} | UNIT: {doc.cadMeta.unit} | TOL: {doc.cadMeta.tolerance}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Minimap Strip */}
          {doc.nodes.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1.5 text-[11px]">
              <span className="font-semibold text-[var(--ink-muted)] shrink-0">Diagram Minimap</span>
              <div className="flex flex-wrap items-center gap-1">
                {doc.nodes.map((n) => {
                  const isSel = n.id === selectedNodeId;
                  return (
                    <button
                      key={`mini-${n.id}`}
                      type="button"
                      onClick={() => {
                        setSelectedNodeId(n.id);
                        setSelectedEdgeId(null);
                      }}
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                        isSel
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                          : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      {n.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Export Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => void exportPng()} className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[var(--ink)] px-3 font-semibold text-[var(--canvas)]">
                <Download className="h-3.5 w-3.5" /> PNG
              </button>
              <button type="button" onClick={exportSvg} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 font-medium">SVG</button>
              <button type="button" onClick={() => void exportPdf()} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 font-medium">PDF</button>
              <button type="button" onClick={openMermaidDialog} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 font-medium text-sky-700 dark:text-sky-300">
                Mermaid
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={exportJson} className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[11px]">
                <FileJson className="h-3.5 w-3.5" /> .nagadiagram.json
              </button>
              <label className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-[11px]">
                <FolderOpen className="h-3.5 w-3.5" /> Open
                <input type="file" accept=".json" className="sr-only" onChange={(e) => { importJson(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            </div>
          </div>
        </div>

        {/* RIGHT PANE: Node / Edge Inspector */}
        <div className="xl:col-span-3 space-y-3 text-xs">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5 space-y-2.5">
            <h3 className="font-semibold text-[var(--ink)]">Inspector</h3>
            {selectedNode ? (
              <div className="space-y-2">
                <label className="block">
                  <span className="block text-[10px] text-[var(--ink-muted)]">Label</span>
                  <input
                    type="text"
                    value={selectedNode.label}
                    onChange={(e) => commit((p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === selectedNode.id ? { ...n, label: e.target.value } : n)) }), false)}
                    className="w-full min-h-8 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs font-semibold"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] text-[var(--ink-muted)]">Attributes / PK / FK / Methods / PERT</span>
                  <textarea
                    rows={4}
                    value={selectedNode.details || ""}
                    onChange={(e) => commit((p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === selectedNode.id ? { ...n, details: e.target.value } : n)) }), false)}
                    className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] p-2 font-mono text-[11px]"
                    placeholder="e.g., PK id : INT"
                  />
                </label>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                  <label>W <input type="number" min={20} max={920} value={selectedNode.w} onChange={(e) => commit((p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === selectedNode.id ? { ...n, w: Number(e.target.value) } : n)) }))} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 py-0.5 tabular-nums" /></label>
                  <label>H <input type="number" min={14} max={720} value={selectedNode.h} onChange={(e) => commit((p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === selectedNode.id ? { ...n, h: Number(e.target.value) } : n)) }))} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1.5 py-0.5 tabular-nums" /></label>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input type="color" value={selectedNode.fill} onChange={(e) => commit((p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === selectedNode.id ? { ...n, fill: e.target.value } : n)) }))} className="h-7 w-9 rounded border border-[var(--border-hairline)]" />
                  <button type="button" onClick={() => setConnectFromId(selectedNode.id)} className="flex-1 rounded border border-sky-500/40 bg-sky-500/10 py-1.5 font-semibold text-sky-700 dark:text-sky-300">
                    Connect →
                  </button>
                  <button
                    type="button"
                    aria-label="Delete node"
                    onClick={() => {
                      commit((p) => ({
                        ...p,
                        nodes: p.nodes.filter((n) => n.id !== selectedNode.id),
                        edges: p.edges.filter((e) => e.from !== selectedNode.id && e.to !== selectedNode.id),
                      }));
                      setSelectedNodeId(null);
                    }}
                    className="rounded border border-red-500/40 p-1.5 text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : selectedEdge ? (
              <div className="space-y-2">
                <label className="block">
                  <span className="block text-[10px] text-[var(--ink-muted)]">Edge Label</span>
                  <input
                    type="text"
                    value={selectedEdge.label}
                    onChange={(e) => commit((p) => ({ ...p, edges: p.edges.map((x) => (x.id === selectedEdge.id ? { ...x, label: e.target.value } : x)) }), false)}
                    className="w-full min-h-8 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] text-[var(--ink-muted)]">Relation Style (All 15 Typed Connectors)</span>
                  <select
                    value={selectedEdge.style}
                    onChange={(e) => commit((p) => ({ ...p, edges: p.edges.map((x) => (x.id === selectedEdge.id ? { ...x, style: e.target.value as EdgeRelationStyle } : x)) }))}
                    className="w-full min-h-8 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
                  >
                    {EDGE_STYLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="block text-[10px] text-[var(--ink-muted)]">Routing</span>
                  <select
                    value={selectedEdge.routing}
                    onChange={(e) => commit((p) => ({ ...p, edges: p.edges.map((x) => (x.id === selectedEdge.id ? { ...x, routing: e.target.value as EdgeRoutingMode } : x)) }))}
                    className="w-full min-h-8 rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-xs"
                  >
                    <option value="orthogonal">Orthogonal (Elbow)</option>
                    <option value="curved">Curved</option>
                    <option value="straight">Straight</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    commit((p) => ({ ...p, edges: p.edges.filter((x) => x.id !== selectedEdge.id) }));
                    setSelectedEdgeId(null);
                  }}
                  className="inline-flex min-h-8 w-full items-center justify-center gap-1 rounded border border-red-500/40 text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Connector
                </button>
              </div>
            ) : (
              <p className="text-[var(--ink-muted)] leading-relaxed">
                Select any node or connector to edit labels, PK/FK attributes, UML relations, Crow&apos;s Foot cardinality, or routing. Double-click any shape to rename inline.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* All 21 Starter Templates Modal */}
      {templatesModalOpen && (
        <div role="dialog" aria-modal="true" aria-label="Browse all starter templates" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setTemplatesModalOpen(false)}>
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col gap-3 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[var(--ink)]">
                  System Analysis &amp; Engineering Starter Templates ({DIAGRAM_STARTER_TEMPLATES.length})
                </h3>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  Click any blueprint to load an editable diagram with stencils and typed connectors.
                </p>
              </div>
              <button type="button" onClick={() => setTemplatesModalOpen(false)} aria-label="Close templates" className="rounded-lg p-1.5 hover:bg-[var(--surface-subtle)]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={templateQuery}
                onChange={(e) => setTemplateQuery(e.target.value)}
                placeholder="Search templates (e.g., ERD, Attendance, Sequence, Logic, Zero-Trust, Payroll)..."
                className="w-full min-h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] pl-9 pr-3 text-xs focus:outline-none focus:border-[var(--ink)]"
              />
            </div>

            <div className="grid flex-1 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 overflow-y-auto pr-1">
              {filteredAllTemplates.map((tpl) => {
                const isActive = tpl.id === activeTemplateId;
                const suiteLabel = DIAGRAM_TYPES.find((t) => t.id === tpl.diagramType)?.shortLabel ?? tpl.diagramType;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => loadTemplate(tpl, true, true)}
                    className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-colors ${
                      isActive
                        ? "border-[var(--ink)] bg-[var(--surface-subtle)] ring-1 ring-[var(--ink)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-secondary)]">
                        {suiteLabel}
                      </span>
                      <span className="text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                        {isActive ? "Active" : "Load →"}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[var(--ink)]">{tpl.title}</div>
                    <p className="text-[10.5px] leading-snug text-[var(--ink-muted)]">{tpl.subtitle}</p>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {tpl.tags.map((tag) => (
                        <span key={tag} className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 text-[9.5px] text-[var(--ink-secondary)]">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
              {filteredAllTemplates.length === 0 && (
                <div className="col-span-full py-10 text-center text-xs text-[var(--ink-muted)]">
                  No starter templates match &ldquo;{templateQuery}&rdquo;.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mermaid Import / Export Modal */}
      {mermaidOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setMermaidOpen(false)}>
          <div className="w-full max-w-xl space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--ink)]">Mermaid Text Import / Export</h3>
              <button type="button" onClick={() => setMermaidOpen(false)} aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <textarea
              rows={10}
              value={mermaidText}
              onChange={(e) => setMermaidText(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 font-mono text-xs"
            />
            <div className="flex flex-wrap justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(mermaidText).catch(() => {});
                  onNotify("Copied Mermaid syntax to clipboard.", "success");
                }}
                className="min-h-8 rounded-lg border border-[var(--border-strong)] px-3 font-medium"
              >
                Copy Mermaid
              </button>
              <button type="button" onClick={applyMermaidImport} className="min-h-8 rounded-lg bg-[var(--ink)] px-3 font-semibold text-[var(--canvas)]">
                Import to Canvas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
