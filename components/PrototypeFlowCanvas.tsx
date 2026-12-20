"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  LayoutGrid,
  Link2,
  Play,
  Plus,
  Trash2,
  Unlink,
} from "lucide-react";
import type {
  DesignFrame,
  DesignLayer,
  PrototypeFlow,
  PrototypeTransition,
  PrototypeTrigger,
} from "@/src/lib/design/templateHydrator";
import { TRANSITION_LABELS } from "./TransitionPreviewBox";

export interface WireConnection {
  key: string;
  sourceFrameId: string;
  sourceFrameName: string;
  sourceLayerId: string;
  sourceLayerName: string;
  targetFrameId: string;
  targetFrameName: string;
  trigger: PrototypeTrigger;
  transition: PrototypeTransition;
  durationMs: number;
  delayMs?: number;
  isBroken: boolean;
}

interface PrototypeFlowCanvasProps {
  frames: DesignFrame[];
  activeFrameId: string;
  flows: PrototypeFlow[];
  selectedWireKey: string | null;
  onSelectWire: (wire: WireConnection | null) => void;
  onSelectFrame: (frameId: string) => void;
  onCreateWire: (sourceFrameId: string, sourceLayerId: string, targetFrameId: string) => void;
  onUpdateWire: (
    sourceFrameId: string,
    sourceLayerId: string,
    patch: Partial<NonNullable<DesignLayer["prototype"]>>
  ) => void;
  onDeleteWire: (sourceFrameId: string, sourceLayerId: string) => void;
  onAutoArrange: (positions: Record<string, { x: number; y: number }>) => void;
  onAddFlow: (startFrameId: string) => void;
  onRenameFlow: (flowId: string, name: string) => void;
  onDeleteFlow: (flowId: string) => void;
  onPlayFlow: (flow: PrototypeFlow) => void;
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
}

const TRIGGER_LABELS: Record<PrototypeTrigger, string> = {
  click: "Tap/Click",
  hover: "Hover",
  drag: "Swipe",
  back: "Back",
  delay: "After Delay",
};

const CARD_W = 196;
const CARD_H = 160;
const GAP_X = 76;
const GAP_Y = 54;
const PAD_X = 36;
const PAD_Y = 52;

/**
 * NagaWire interactive flow canvas.
 * Supports true pointer-captured wire dragging from any screen card handle
 * onto any other screen card, plus 2-click mobile connect, live Flow Health
 * diagnostics, interactive minimap, and 1-click Auto-Arrange.
 */
export function PrototypeFlowCanvas({
  frames,
  activeFrameId,
  flows,
  selectedWireKey,
  onSelectWire,
  onSelectFrame,
  onCreateWire,
  onUpdateWire,
  onDeleteWire,
  onAutoArrange,
  onAddFlow,
  onRenameFlow,
  onDeleteFlow,
  onPlayFlow,
  onNotify = () => {},
}: PrototypeFlowCanvasProps) {
  const [showWires, setShowWires] = useState(true);
  const [wiringFrom, setWiringFrom] = useState<{
    frameId: string;
    layerId: string;
    startX: number;
    startY: number;
  } | null>(null);
  const [dragPointer, setDragPointer] = useState<{ x: number; y: number } | null>(null);
  const [hoveredTargetId, setHoveredTargetId] = useState<string | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement>(null);

  // Cancel active wire drag cleanly on Escape
  useEffect(() => {
    if (!wiringFrom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setWiringFrom(null);
        setDragPointer(null);
        setHoveredTargetId(null);
        onNotify("Wire connection canceled.", "info");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [wiringFrom, onNotify]);

  const framePositions = useMemo(() => {
    const pos = new Map<string, { x: number; y: number }>();
    frames.forEach((f, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      pos.set(f.id, {
        x: typeof f.flowX === "number" ? f.flowX : PAD_X + col * (CARD_W + GAP_X),
        y: typeof f.flowY === "number" ? f.flowY : PAD_Y + row * (CARD_H + GAP_Y),
      });
    });
    return pos;
  }, [frames]);

  const wires = useMemo<WireConnection[]>(() => {
    const frameIds = new Set(frames.map((f) => f.id));
    const out: WireConnection[] = [];
    for (const f of frames) {
      for (const l of f.layers) {
        if (l.prototype && (l.prototype.targetFrameId || l.prototype.trigger === "back")) {
          const isBackOnly = l.prototype.trigger === "back" && !l.prototype.targetFrameId;
          const isBroken = !isBackOnly && !frameIds.has(l.prototype.targetFrameId);
          const target = frames.find((tf) => tf.id === l.prototype!.targetFrameId);
          out.push({
            key: `${f.id}::${l.id}`,
            sourceFrameId: f.id,
            sourceFrameName: f.name,
            sourceLayerId: l.id,
            sourceLayerName: l.name,
            targetFrameId: l.prototype.targetFrameId,
            targetFrameName: target?.name ?? (isBackOnly ? "Previous Screen" : "Missing Screen"),
            trigger: l.prototype.trigger,
            transition: l.prototype.transition,
            durationMs: l.prototype.durationMs,
            delayMs: l.prototype.delayMs,
            isBroken,
          });
        }
      }
    }
    return out;
  }, [frames]);

  // Flow Health & Dead-End Checker
  const flowHealth = useMemo(() => {
    const startIds = new Set(flows.map((fl) => fl.startFrameId));
    const incoming = new Set<string>();
    const outgoing = new Map<string, string[]>();
    const brokenWires: WireConnection[] = [];

    for (const w of wires) {
      if (w.isBroken) {
        brokenWires.push(w);
        continue;
      }
      if (w.targetFrameId) {
        incoming.add(w.targetFrameId);
        const list = outgoing.get(w.sourceFrameId) ?? [];
        list.push(w.targetFrameId);
        outgoing.set(w.sourceFrameId, list);
      }
    }

    const deadEnds = frames.filter((f) => (outgoing.get(f.id) ?? []).length === 0 && frames.length > 1);
    const orphans = frames.filter((f) => !startIds.has(f.id) && !incoming.has(f.id) && frames.length > 1);

    // Simple cycle detection (DFS)
    const loops: string[] = [];
    const seen = new Set<string>();
    const stack = new Set<string>();
    const visit = (id: string) => {
      if (stack.has(id)) {
        const name = frames.find((f) => f.id === id)?.name ?? id;
        if (!loops.includes(name)) loops.push(name);
        return;
      }
      if (seen.has(id)) return;
      seen.add(id);
      stack.add(id);
      for (const next of outgoing.get(id) ?? []) visit(next);
      stack.delete(id);
    };
    frames.forEach((f) => visit(f.id));

    return { deadEnds, orphans, loops, brokenWires };
  }, [flows, frames, wires]);

  const bounds = useMemo(() => {
    let maxX = 560;
    let maxY = PAD_Y + CARD_H + 86;
    for (const pos of framePositions.values()) {
      maxX = Math.max(maxX, pos.x + CARD_W + PAD_X + 24);
      maxY = Math.max(maxY, pos.y + CARD_H + 74);
    }
    return { w: maxX, h: maxY };
  }, [framePositions]);

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const el = canvasBoxRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: clientX - rect.left + el.scrollLeft,
      y: clientY - rect.top + el.scrollTop,
    };
  };

  const findFrameAtPoint = (x: number, y: number, excludeFrameId: string): string | null => {
    for (const f of frames) {
      if (f.id === excludeFrameId) continue;
      const p = framePositions.get(f.id);
      if (!p) continue;
      if (x >= p.x - 10 && x <= p.x + CARD_W + 10 && y >= p.y - 10 && y <= p.y + CARD_H + 10) {
        return f.id;
      }
    }
    return null;
  };

  const pickBestLayerForWire = (frame: DesignFrame) =>
    frame.layers.find((l) => !l.prototype && l.kind !== "line") ?? frame.layers[0];

  const handleEdgePointerDown = (e: React.PointerEvent<HTMLButtonElement>, frame: DesignFrame) => {
    e.stopPropagation();
    const layer = pickBestLayerForWire(frame);
    if (!layer) {
      onNotify("Add a layer to this screen before wiring it.", "error");
      return;
    }
    const pos = framePositions.get(frame.id)!;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
    const pt = toCanvasCoords(e.clientX, e.clientY);
    setWiringFrom({
      frameId: frame.id,
      layerId: layer.id,
      startX: pos.x + CARD_W,
      startY: pos.y + CARD_H * 0.5,
    });
    setDragPointer(pt);
    setHoveredTargetId(null);
  };

  const handleEdgePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!wiringFrom) return;
    const pt = toCanvasCoords(e.clientX, e.clientY);
    setDragPointer(pt);
    setHoveredTargetId(findFrameAtPoint(pt.x, pt.y, wiringFrom.frameId));
  };

  const handleEdgePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!wiringFrom) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const pt = toCanvasCoords(e.clientX, e.clientY);
    const targetId = findFrameAtPoint(pt.x, pt.y, wiringFrom.frameId);
    if (targetId) {
      onCreateWire(wiringFrom.frameId, wiringFrom.layerId, targetId);
      setWiringFrom(null);
      setDragPointer(null);
      setHoveredTargetId(null);
    } else if (Math.hypot(pt.x - wiringFrom.startX, pt.y - wiringFrom.startY) > 18) {
      // Dragged and released onto empty space — clear with friendly toast
      setWiringFrom(null);
      setDragPointer(null);
      setHoveredTargetId(null);
      onNotify("Drop the wire directly onto another screen card to connect.", "info");
    }
    // Otherwise it was a short tap/click -> stay in 2-click connect mode for touch users!
  };

  const handleAutoArrange = () => {
    const startId = flows[0]?.startFrameId ?? frames[0]?.id;
    const depth = new Map<string, number>();
    if (startId) {
      const queue: Array<{ id: string; d: number }> = [{ id: startId, d: 0 }];
      depth.set(startId, 0);
      while (queue.length > 0) {
        const cur = queue.shift()!;
        for (const w of wires) {
          if (w.sourceFrameId === cur.id && !w.isBroken && w.targetFrameId && !depth.has(w.targetFrameId)) {
            depth.set(w.targetFrameId, cur.d + 1);
            queue.push({ id: w.targetFrameId, d: cur.d + 1 });
          }
        }
      }
    }
    const colBuckets = new Map<number, string[]>();
    frames.forEach((f, idx) => {
      const col = depth.get(f.id) ?? idx;
      const arr = colBuckets.get(col) ?? [];
      arr.push(f.id);
      colBuckets.set(col, arr);
    });
    const positions: Record<string, { x: number; y: number }> = {};
    let visualCol = 0;
    Array.from(colBuckets.keys())
      .sort((a, b) => a - b)
      .forEach((colKey) => {
        const ids = colBuckets.get(colKey)!;
        ids.forEach((id, rowIdx) => {
          positions[id] = {
            x: PAD_X + visualCol * (CARD_W + GAP_X),
            y: PAD_Y + rowIdx * (CARD_H + GAP_Y),
          };
        });
        visualCol += 1;
      });
    onAutoArrange(positions);
    onNotify("Auto-arranged connected screens onto clean grid.", "success");
  };

  const fixDeadEnd = (frame: DesignFrame) => {
    const layer = pickBestLayerForWire(frame);
    const backTarget = flows[0]?.startFrameId ?? frames.find((f) => f.id !== frame.id)?.id;
    if (!layer || !backTarget || backTarget === frame.id) return;
    onCreateWire(frame.id, layer.id, backTarget);
  };

  const fixOrphan = (frame: DesignFrame) => {
    const srcFrame = frames.find((f) => f.id === activeFrameId && f.id !== frame.id) ?? frames.find((f) => f.id !== frame.id);
    if (!srcFrame) return;
    const layer = pickBestLayerForWire(srcFrame);
    if (!layer) return;
    onCreateWire(srcFrame.id, layer.id, frame.id);
  };

  const healthIssues =
    flowHealth.deadEnds.length + flowHealth.orphans.length + flowHealth.brokenWires.length;

  return (
    <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5 text-xs">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="flex items-center gap-1.5 font-semibold text-[var(--ink)]">
            <Link2 className="h-3.5 w-3.5 text-sky-600" /> NagaWire Flow Canvas
          </h3>
          <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[var(--ink-secondary)]">
            {frames.length} screen{frames.length === 1 ? "" : "s"} · {wires.length} wire{wires.length === 1 ? "" : "s"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {wiringFrom && (
            <button
              type="button"
              onClick={() => {
                setWiringFrom(null);
                setDragPointer(null);
                setHoveredTargetId(null);
              }}
              className="rounded-md border border-amber-500/50 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
            >
              Cancel (Esc)
            </button>
          )}
          <button
            type="button"
            onClick={handleAutoArrange}
            className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 text-[11px] font-medium hover:border-[var(--border-strong)]"
          >
            <LayoutGrid className="h-3 w-3" /> Auto-Arrange
          </button>
          <button
            type="button"
            onClick={() => setShowWires((w) => !w)}
            className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 text-[11px] font-medium hover:border-[var(--border-strong)]"
          >
            {showWires ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            {showWires ? "Hide Wires" : "Show Wires"}
          </button>
          <button
            type="button"
            onClick={() => onAddFlow(activeFrameId)}
            className="inline-flex min-h-7 items-center gap-1 rounded-md border border-dashed border-[var(--border-strong)] px-2 text-[11px] font-medium"
          >
            <Plus className="h-3 w-3" /> Add Flow
          </button>
        </div>
      </div>

      {/* Starting Flows Strip */}
      <div className="flex flex-wrap items-center gap-2 border-y border-[var(--border-hairline)] py-2">
        {flows.map((flow) => (
          <div
            key={flow.id}
            className="flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-[11px]"
          >
            <Play className="h-3 w-3 shrink-0 text-sky-600" />
            <input
              type="text"
              aria-label="Flow name"
              value={flow.name}
              onChange={(e) => onRenameFlow(flow.id, e.target.value)}
              className="w-28 bg-transparent font-semibold text-[var(--ink)] outline-none"
            />
            <button
              type="button"
              onClick={() => onPlayFlow(flow)}
              className="rounded bg-sky-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-sky-700"
            >
              Run
            </button>
            {flows.length > 1 && (
              <button
                type="button"
                aria-label="Delete flow"
                onClick={() => onDeleteFlow(flow.id)}
                className="p-0.5 text-[var(--ink-muted)] hover:text-red-600"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Pointer-Captured Hint */}
      <p className="text-[11px] text-[var(--ink-secondary)]">
        {wiringFrom
          ? "Drag and release (or tap) any highlighted screen card to finish connecting. Press Esc to cancel."
          : "Drag the blue handle on any screen's right edge onto another screen to connect pages, or tap it once then tap the destination."}
      </p>

      {/* Main Node & Bezier Wire Canvas */}
      <div
        ref={canvasBoxRef}
        className="overflow-auto rounded-lg border border-[var(--border-hairline)] bg-zinc-100/80 dark:bg-zinc-900/70"
      >
        <div className="relative select-none" style={{ width: bounds.w, height: bounds.h }}>
          {/* SVG Bezier Wires Overlay */}
          {showWires && (
            <svg
              className="pointer-events-none absolute inset-0"
              width={bounds.w}
              height={bounds.h}
              style={{ zIndex: 20 }}
            >
              <defs>
                <marker
                  id="nagawire-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284c7" />
                </marker>
                <marker
                  id="nagawire-arrow-selected"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
                </marker>
              </defs>

              {wires.map((wire, idx) => {
                if (wire.isBroken) return null;
                const src = framePositions.get(wire.sourceFrameId);
                const dst = framePositions.get(wire.targetFrameId);
                if (!src || !dst) return null;

                const isSelected = wire.key === selectedWireKey;
                const isForward = dst.x >= src.x;
                const yOffset = (idx % 3) * 14 - 10;
                const sx = isForward ? src.x + CARD_W : src.x;
                const sy = src.y + CARD_H * 0.48 + yOffset;
                const tx = isForward ? dst.x : dst.x + CARD_W;
                const ty = dst.y + CARD_H * 0.48 + yOffset;
                const ctrlDist = Math.max(48, Math.abs(tx - sx) * 0.42);
                const path = isForward
                  ? `M ${sx} ${sy} C ${sx + ctrlDist} ${sy}, ${tx - ctrlDist} ${ty}, ${tx} ${ty}`
                  : `M ${sx} ${sy} C ${sx - 44} ${sy + 92}, ${tx + 44} ${ty + 92}, ${tx} ${ty}`;
                const lx = (sx + tx) / 2;
                const ly = isForward ? (sy + ty) / 2 - 8 : Math.max(sy, ty) + 52;
                const stroke = isSelected ? "#10b981" : "#0284c7";

                return (
                  <g
                    key={wire.key}
                    style={{ pointerEvents: "auto", cursor: "pointer" }}
                    onClick={() => onSelectWire(wire)}
                  >
                    <path d={path} fill="none" stroke="transparent" strokeWidth={14} />
                    <path
                      d={path}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={isSelected ? 3.2 : 2.2}
                      strokeDasharray={wire.trigger === "delay" ? "5 4" : undefined}
                      markerEnd={isSelected ? "url(#nagawire-arrow-selected)" : "url(#nagawire-arrow)"}
                    />
                    <rect
                      x={lx - 34}
                      y={ly - 10}
                      width={68}
                      height={18}
                      rx={5}
                      fill={stroke}
                    />
                    <text
                      x={lx}
                      y={ly + 2}
                      textAnchor="middle"
                      fontSize={9}
                      fontWeight={700}
                      fill="#ffffff"
                    >
                      {TRIGGER_LABELS[wire.trigger]}
                    </text>
                  </g>
                );
              })}

              {/* Live Rubber-Band Drag Wire */}
              {wiringFrom && dragPointer && (
                <path
                  d={`M ${wiringFrom.startX} ${wiringFrom.startY} C ${wiringFrom.startX + 60} ${wiringFrom.startY}, ${dragPointer.x - 60} ${dragPointer.y}, ${dragPointer.x} ${dragPointer.y}`}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth={2.8}
                  strokeDasharray="6 4"
                  markerEnd="url(#nagawire-arrow-selected)"
                />
              )}
            </svg>
          )}

          {/* Screen Cards */}
          {frames.map((frame) => {
            const pos = framePositions.get(frame.id)!;
            const isActive = frame.id === activeFrameId;
            const isDropTarget = hoveredTargetId === frame.id;
            const isCandidate = Boolean(wiringFrom && wiringFrom.frameId !== frame.id);
            const flowBadge = flows.find((fl) => fl.startFrameId === frame.id);
            const bgCss = frame.bgGradient
              ? `linear-gradient(${frame.bgGradient.angle}deg, ${frame.bgGradient.from}, ${frame.bgGradient.to})`
              : frame.background;

            return (
              <div
                key={frame.id}
                onClick={() => {
                  if (wiringFrom && wiringFrom.frameId !== frame.id) {
                    onCreateWire(wiringFrom.frameId, wiringFrom.layerId, frame.id);
                    setWiringFrom(null);
                    setDragPointer(null);
                    setHoveredTargetId(null);
                  } else {
                    onSelectFrame(frame.id);
                  }
                }}
                className={`absolute flex flex-col rounded-lg border bg-[var(--surface)] p-2 shadow-sm transition-all cursor-pointer ${
                  isDropTarget
                    ? "border-emerald-500 ring-4 ring-emerald-400/50"
                    : isCandidate
                      ? "border-sky-500 ring-2 ring-sky-400/40"
                      : isActive
                        ? "border-[var(--ink)] ring-2 ring-[var(--ink)]/20"
                        : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                }`}
                style={{ left: pos.x, top: pos.y, width: CARD_W, height: CARD_H, zIndex: 10 }}
              >
                {flowBadge && (
                  <div className="pointer-events-none absolute -top-6 left-0 inline-flex items-center gap-1 rounded bg-sky-600 px-1.5 py-0.5 text-[9px] font-bold text-white whitespace-nowrap">
                    ▶ {flowBadge.name.slice(0, 18)}
                  </div>
                )}

                {isDropTarget && (
                  <div className="pointer-events-none absolute inset-x-0 -bottom-6 text-center">
                    <span className="rounded bg-emerald-600 px-2 py-0.5 text-[9px] font-bold text-white">
                      Release to connect
                    </span>
                  </div>
                )}

                <div className="mb-1 flex items-center justify-between gap-1">
                  <span className="truncate text-[10px] font-semibold text-[var(--ink)]">
                    {frame.name}
                  </span>
                  <span className="font-mono text-[9px] text-[var(--ink-muted)] tabular-nums shrink-0">
                    {frame.width}×{frame.height}
                  </span>
                </div>

                {/* Mini Thumbnail */}
                <div
                  className="relative flex-1 overflow-hidden rounded border border-black/10"
                  style={{ background: bgCss }}
                >
                  {frame.layers
                    .filter((l) => l.visible)
                    .slice(0, 10)
                    .map((l) => (
                      <div
                        key={l.id}
                        style={{
                          position: "absolute",
                          left: `${(l.x / Math.max(1, frame.width)) * 100}%`,
                          top: `${(l.y / Math.max(1, frame.height)) * 100}%`,
                          width: `${Math.max(4, (l.w / Math.max(1, frame.width)) * 100)}%`,
                          height: `${Math.max(4, (l.h / Math.max(1, frame.height)) * 100)}%`,
                          backgroundColor: l.kind === "text" ? "transparent" : l.fill,
                          borderRadius: l.kind === "circle" ? "9999px" : 2,
                          outline: l.prototype ? "1px dashed #10b981" : undefined,
                          overflow: "hidden",
                        }}
                      >
                        {l.kind === "text" && (
                          <span
                            style={{
                              display: "block",
                              fontSize: 6,
                              lineHeight: 1.1,
                              color: l.fill,
                              fontWeight: 700,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {l.text}
                          </span>
                        )}
                      </div>
                    ))}
                </div>

                <div className="mt-1 flex items-center justify-between text-[9px] text-[var(--ink-muted)]">
                  <span>{frame.layers.filter((l) => l.prototype).length} connection(s)</span>
                  <span className="font-medium text-sky-600">Drag handle →</span>
                </div>

                {/* Visible Pointer-Captured Edge Handle (NO raw port jargon) */}
                <button
                  type="button"
                  aria-label={`Drag wire from ${frame.name}`}
                  title={`Drag to connect ${frame.name} to another screen`}
                  onPointerDown={(e) => handleEdgePointerDown(e, frame)}
                  onPointerMove={handleEdgePointerMove}
                  onPointerUp={handleEdgePointerUp}
                  className="absolute -right-3 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-sky-600 text-[11px] font-bold text-white shadow-md hover:scale-110 hover:bg-emerald-600 touch-none cursor-grab active:cursor-grabbing"
                  style={{ zIndex: 30 }}
                >
                  +
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Wire Minimap */}
      {frames.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Wire Minimap
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {frames.map((f) => {
              const hasOut = wires.some((w) => w.sourceFrameId === f.id && !w.isBroken);
              const isAct = f.id === activeFrameId;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSelectFrame(f.id)}
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                    isAct
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : hasOut
                        ? "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                        : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-muted)]"
                  }`}
                >
                  {f.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Flow Health & Dead-End Checker */}
      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-2.5 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink)]">
            {healthIssues === 0 ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            )}
            Flow Health Check
          </span>
          <span className="text-[10px] font-mono tabular-nums text-[var(--ink-muted)]">
            {healthIssues === 0
              ? "All screens reachable & connected"
              : `${healthIssues} issue${healthIssues === 1 ? "" : "s"}`}
          </span>
        </div>

        {flowHealth.brokenWires.map((bw) => (
          <div key={bw.key} className="flex items-center justify-between gap-2 text-[10px] text-red-700 dark:text-red-300">
            <span>Broken link on {bw.sourceFrameName} ({bw.sourceLayerName})</span>
            <button
              type="button"
              onClick={() => onDeleteWire(bw.sourceFrameId, bw.sourceLayerId)}
              className="rounded border border-red-500/40 px-1.5 py-0.5 font-semibold"
            >
              Remove
            </button>
          </div>
        ))}
        {flowHealth.deadEnds.map((de) => (
          <div key={`de-${de.id}`} className="flex items-center justify-between gap-2 text-[10px] text-amber-800 dark:text-amber-300">
            <span>Dead-end: <strong>{de.name}</strong> has no outgoing wire</span>
            <button
              type="button"
              onClick={() => fixDeadEnd(de)}
              className="rounded border border-amber-500/40 px-1.5 py-0.5 font-semibold"
            >
              Add Back Wire
            </button>
          </div>
        ))}
        {flowHealth.orphans.map((or) => (
          <div key={`or-${or.id}`} className="flex items-center justify-between gap-2 text-[10px] text-amber-800 dark:text-amber-300">
            <span>Unreachable: <strong>{or.name}</strong> has no incoming wire</span>
            <button
              type="button"
              onClick={() => fixOrphan(or)}
              className="rounded border border-amber-500/40 px-1.5 py-0.5 font-semibold"
            >
              Link from Active
            </button>
          </div>
        ))}
        {flowHealth.loops.length > 0 && (
          <p className="text-[10px] text-sky-700 dark:text-sky-300">
            Loop detected through: {flowHealth.loops.join(", ")} (valid for navigation cycles).
          </p>
        )}
      </div>

      {/* Editable Wire List (Human labels: Connect From -> Target Screen) */}
      {wires.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Connections (Click to preview motion)
          </p>
          <div className="max-h-44 space-y-1 overflow-y-auto">
            {wires.map((wire) => {
              const isSelected = wire.key === selectedWireKey;
              return (
                <div
                  key={wire.key}
                  onClick={() => onSelectWire(wire)}
                  className={`flex flex-wrap items-center justify-between gap-1.5 rounded-md border px-2 py-1 text-[10px] cursor-pointer ${
                    isSelected
                      ? "border-emerald-500 bg-emerald-500/10"
                      : "border-[var(--border-hairline)] bg-[var(--surface-subtle)]"
                  }`}
                >
                  <span className="truncate font-medium text-[var(--ink)]">
                    <strong>{wire.sourceFrameName}</strong> → {wire.targetFrameName}
                  </span>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <select
                      aria-label="Wire trigger"
                      value={wire.trigger}
                      onChange={(e) =>
                        onUpdateWire(wire.sourceFrameId, wire.sourceLayerId, {
                          trigger: e.target.value as PrototypeTrigger,
                        })
                      }
                      className="rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 py-0.5 text-[10px]"
                    >
                      <option value="click">Tap/Click</option>
                      <option value="hover">Hover</option>
                      <option value="drag">Swipe</option>
                      <option value="back">Back</option>
                      <option value="delay">After Delay</option>
                    </select>
                    <select
                      aria-label="Wire transition"
                      value={wire.transition}
                      onChange={(e) =>
                        onUpdateWire(wire.sourceFrameId, wire.sourceLayerId, {
                          transition: e.target.value as PrototypeTransition,
                        })
                      }
                      className="rounded border border-[var(--border-hairline)] bg-[var(--surface)] px-1 py-0.5 text-[10px]"
                    >
                      {(Object.keys(TRANSITION_LABELS) as PrototypeTransition[]).map((tk) => (
                        <option key={tk} value={tk}>{TRANSITION_LABELS[tk]}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label="Delete wire"
                      onClick={() => {
                        onDeleteWire(wire.sourceFrameId, wire.sourceLayerId);
                        if (isSelected) onSelectWire(null);
                      }}
                      className="rounded border border-red-500/30 p-0.5 text-red-600 hover:bg-red-500/10"
                    >
                      <Unlink className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
