"use client";

import { useMemo, useState } from "react";
import { Eye, EyeOff, Link2, Play, Plus, Trash2, Unlink } from "lucide-react";
import type {
  DesignFrame,
  DesignLayer,
  PrototypeFlow,
  PrototypeTransition,
  PrototypeTrigger,
} from "@/src/lib/design/templateHydrator";

export interface WireConnection {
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
}

interface PrototypeFlowCanvasProps {
  frames: DesignFrame[];
  activeFrameId: string;
  flows: PrototypeFlow[];
  selectedLayerId: string | null;
  onSelectFrame: (frameId: string) => void;
  onCreateWire: (sourceFrameId: string, sourceLayerId: string, targetFrameId: string) => void;
  onUpdateWire: (
    sourceFrameId: string,
    sourceLayerId: string,
    patch: Partial<NonNullable<DesignLayer["prototype"]>>
  ) => void;
  onDeleteWire: (sourceFrameId: string, sourceLayerId: string) => void;
  onAddFlow: (startFrameId: string) => void;
  onRenameFlow: (flowId: string, name: string) => void;
  onDeleteFlow: (flowId: string) => void;
  onPlayFlow: (flow: PrototypeFlow) => void;
}

const TRIGGER_LABELS: Record<PrototypeTrigger, string> = {
  click: "Tap",
  hover: "Hover",
  drag: "Drag",
  back: "Back",
  delay: "Delay",
};

const CARD_W = 190;
const CARD_H = 156;
const GAP_X = 68;
const PAD_X = 28;
const PAD_Y = 48;

export function PrototypeFlowCanvas({
  frames,
  activeFrameId,
  flows,
  onSelectFrame,
  onCreateWire,
  onUpdateWire,
  onDeleteWire,
  onAddFlow,
  onRenameFlow,
  onDeleteFlow,
  onPlayFlow,
}: PrototypeFlowCanvasProps) {
  const [showWires, setShowWires] = useState(true);
  const [wiringFrom, setWiringFrom] = useState<{ frameId: string; layerId: string } | null>(null);

  const framePositions = useMemo(() => {
    const pos = new Map<string, { x: number; y: number }>();
    frames.forEach((f, idx) => {
      pos.set(f.id, {
        x: PAD_X + idx * (CARD_W + GAP_X),
        y: PAD_Y,
      });
    });
    return pos;
  }, [frames]);

  const wires = useMemo<WireConnection[]>(() => {
    const out: WireConnection[] = [];
    for (const f of frames) {
      for (const l of f.layers) {
        if (l.prototype && (l.prototype.targetFrameId || l.prototype.trigger === "back")) {
          const target = frames.find((tf) => tf.id === l.prototype!.targetFrameId);
          out.push({
            sourceFrameId: f.id,
            sourceFrameName: f.name,
            sourceLayerId: l.id,
            sourceLayerName: l.name,
            targetFrameId: l.prototype.targetFrameId,
            targetFrameName: target?.name ?? (l.prototype.trigger === "back" ? "Previous Screen" : "Frame"),
            trigger: l.prototype.trigger,
            transition: l.prototype.transition,
            durationMs: l.prototype.durationMs,
            delayMs: l.prototype.delayMs,
          });
        }
      }
    }
    return out;
  }, [frames]);

  const stageW = Math.max(520, PAD_X * 2 + frames.length * CARD_W + Math.max(0, frames.length - 1) * GAP_X);
  const stageH = PAD_Y + CARD_H + 74;

  const beginWireFromFrame = (frame: DesignFrame) => {
    const preferred =
      frame.layers.find((l) => !l.prototype && l.kind !== "line") ?? frame.layers[0];
    if (!preferred) return;
    setWiringFrom({ frameId: frame.id, layerId: preferred.id });
  };

  return (
    <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-3.5 text-xs">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="flex items-center gap-1.5 font-semibold text-[var(--ink)]">
            <Link2 className="h-3.5 w-3.5 text-sky-600" /> Page-to-Page Flow Canvas
          </h3>
          <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 text-[10px] font-mono tabular-nums text-[var(--ink-secondary)]">
            {frames.length} screens · {wires.length} wire{wires.length === 1 ? "" : "s"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {wiringFrom && (
            <button
              type="button"
              onClick={() => setWiringFrom(null)}
              className="rounded-md border border-amber-500/50 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
            >
              Cancel Wire
            </button>
          )}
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
            <Play className="h-3 w-3 text-sky-600 shrink-0" />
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

      {wiringFrom && (
        <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-[11px] text-sky-800 dark:text-sky-200">
          Wiring active — click any target frame card below to connect a new arrow.
        </div>
      )}

      {/* Horizontal Node & Bezier Wire Canvas */}
      <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-zinc-100/80 dark:bg-zinc-900/70">
        <div className="relative" style={{ width: stageW, height: stageH }}>
          {/* SVG Bezier Wires Overlay */}
          {showWires && (
            <svg
              className="pointer-events-none absolute inset-0"
              width={stageW}
              height={stageH}
              style={{ zIndex: 20 }}
            >
              <defs>
                <marker
                  id="naga-wire-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284c7" />
                </marker>
              </defs>
              {wires.map((wire, idx) => {
                const src = framePositions.get(wire.sourceFrameId);
                const dst = framePositions.get(wire.targetFrameId);
                if (!src || !dst) return null;

                const isForward = dst.x >= src.x;
                const yOffset = (idx % 3) * 14 - 10;
                const sx = isForward ? src.x + CARD_W : src.x;
                const sy = src.y + CARD_H * 0.45 + yOffset;
                const tx = isForward ? dst.x : dst.x + CARD_W;
                const ty = dst.y + CARD_H * 0.45 + yOffset;
                const ctrlDist = Math.max(44, Math.abs(tx - sx) * 0.42);
                const path = isForward
                  ? `M ${sx} ${sy} C ${sx + ctrlDist} ${sy}, ${tx - ctrlDist} ${ty}, ${tx} ${ty}`
                  : `M ${sx} ${sy} C ${sx - 40} ${sy + 95}, ${tx + 40} ${ty + 95}, ${tx} ${ty}`;
                const lx = (sx + tx) / 2;
                const ly = isForward ? (sy + ty) / 2 - 8 : Math.max(sy, ty) + 52;

                return (
                  <g key={`${wire.sourceLayerId}-${idx}`}>
                    <path
                      d={path}
                      fill="none"
                      stroke="#0284c7"
                      strokeWidth={2.2}
                      strokeDasharray={wire.trigger === "delay" ? "5 4" : undefined}
                      markerEnd="url(#naga-wire-arrow)"
                    />
                    <rect
                      x={lx - 24}
                      y={ly - 9}
                      width={48}
                      height={16}
                      rx={4}
                      fill="#0284c7"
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
            </svg>
          )}

          {/* Frame Nodes */}
          {frames.map((frame) => {
            const pos = framePositions.get(frame.id)!;
            const isActive = frame.id === activeFrameId;
            const isTargetCandidate = Boolean(wiringFrom && wiringFrom.frameId !== frame.id);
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
                  } else {
                    onSelectFrame(frame.id);
                  }
                }}
                className={`absolute flex flex-col rounded-lg border bg-[var(--surface)] p-2 shadow-sm transition-all cursor-pointer ${
                  isTargetCandidate
                    ? "border-sky-500 ring-2 ring-sky-400/50"
                    : isActive
                      ? "border-[var(--ink)] ring-2 ring-[var(--ink)]/20"
                      : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                }`}
                style={{ left: pos.x, top: pos.y, width: CARD_W, height: CARD_H, zIndex: 10 }}
              >
                {flowBadge && (
                  <div className="pointer-events-none absolute -top-6 left-0 inline-flex items-center gap-1 rounded bg-sky-600 px-1.5 py-0.5 text-[9px] font-bold text-white whitespace-nowrap">
                    ▶ {flowBadge.name.slice(0, 16)}
                  </div>
                )}

                <div className="mb-1 flex items-center justify-between gap-1">
                  <span className="truncate text-[10px] font-semibold text-[var(--ink)]">
                    {frame.name}
                  </span>
                  <button
                    type="button"
                    title="Connect wire from this screen"
                    onClick={(e) => {
                      e.stopPropagation();
                      beginWireFromFrame(frame);
                    }}
                    className="rounded border border-sky-500/40 bg-sky-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-sky-700 dark:text-sky-300"
                  >
                    + Wire
                  </button>
                </div>

                {/* Mini Screen Thumbnail */}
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
                          backgroundColor:
                            l.kind === "text" ? "transparent" : l.fill,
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

                <div className="mt-1 flex items-center justify-between text-[9px] font-mono text-[var(--ink-muted)] tabular-nums">
                  <span>{frame.width}×{frame.height}</span>
                  <span>{frame.layers.filter((l) => l.prototype).length} links</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Editable Wire List */}
      {wires.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Active Connections
          </p>
          <div className="max-h-40 space-y-1 overflow-y-auto">
            {wires.map((wire) => (
              <div
                key={`${wire.sourceFrameId}-${wire.sourceLayerId}`}
                className="flex flex-wrap items-center justify-between gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-1 text-[10px]"
              >
                <span className="truncate font-medium text-[var(--ink)]">
                  {wire.sourceFrameName} · <strong>{wire.sourceLayerName}</strong> → {wire.targetFrameName}
                </span>
                <div className="flex items-center gap-1">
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
                    <option value="click">Tap</option>
                    <option value="hover">Hover</option>
                    <option value="drag">Drag</option>
                    <option value="back">Back</option>
                    <option value="delay">Delay</option>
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
                    <option value="instant">Instant</option>
                    <option value="dissolve">Dissolve</option>
                    <option value="slide-left">Slide Left</option>
                    <option value="slide-right">Slide Right</option>
                    <option value="slide-up">Slide Up</option>
                    <option value="push">Push</option>
                    <option value="smart-animate">Smart Animate</option>
                  </select>
                  <button
                    type="button"
                    aria-label="Delete wire"
                    onClick={() => onDeleteWire(wire.sourceFrameId, wire.sourceLayerId)}
                    className="rounded border border-red-500/30 p-0.5 text-red-600 hover:bg-red-500/10"
                  >
                    <Unlink className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
