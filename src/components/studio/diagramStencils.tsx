"use client";

import React from "react";
import {
  buildEdgePath,
  isContainerNode,
  type DiagramDocument,
  type DiagramNode,
  type EdgeRelationStyle,
} from "@/src/lib/diagrams/diagramSchemas";

/**
 * Complete SVG geometry & marker engine for NagaDiagram System Analysis & Engineering.
 * Shared between live interactive canvas rendering AND standalone SVG/PNG/PDF export
 * so every shape (parallelogram I/O, wavy document, DB cylinder, open-ended DFD store,
 * IEEE logic gates AND/OR/NOT/NAND/NOR/XOR, weak entity, relationship diamond,
 * 3D UML deployment node, BPMN gateway, Gantt bars, PERT cards) matches pixel-for-pixel.
 */

export function isDashedEdge(style: EdgeRelationStyle): boolean {
  return (
    style === "dashed" ||
    style === "include" ||
    style === "extend" ||
    style === "dependency" ||
    style === "return"
  );
}

export function getEdgeMarkers(
  style: EdgeRelationStyle,
  idPrefix: string
): { markerStart?: string; markerEnd?: string } {
  switch (style) {
    case "association":
      return {};
    case "one-to-one":
      return { markerStart: `url(#${idPrefix}-one)`, markerEnd: `url(#${idPrefix}-one)` };
    case "one-to-many":
      return { markerStart: `url(#${idPrefix}-one)`, markerEnd: `url(#${idPrefix}-many)` };
    case "many-to-many":
      return { markerStart: `url(#${idPrefix}-many)`, markerEnd: `url(#${idPrefix}-many)` };
    case "inheritance":
      return { markerEnd: `url(#${idPrefix}-inherit)` };
    case "composition":
      return { markerStart: `url(#${idPrefix}-comp)`, markerEnd: `url(#${idPrefix}-arrow)` };
    case "aggregation":
      return { markerStart: `url(#${idPrefix}-agg)`, markerEnd: `url(#${idPrefix}-arrow)` };
    case "sync":
      return { markerEnd: `url(#${idPrefix}-sync)` };
    case "async":
    case "return":
      return { markerEnd: `url(#${idPrefix}-open)` };
    default:
      return { markerEnd: `url(#${idPrefix}-arrow)` };
  }
}

export function DiagramMarkerDefs({ idPrefix }: { idPrefix: string }) {
  return (
    <defs>
      <marker id={`${idPrefix}-arrow`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155" />
      </marker>
      <marker id={`${idPrefix}-sync`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f172a" />
      </marker>
      <marker id={`${idPrefix}-open`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="#334155" strokeWidth="1.8" />
      </marker>
      <marker id={`${idPrefix}-one`} viewBox="0 0 12 12" refX="6" refY="6" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
        <line x1="4" y1="2" x2="4" y2="10" stroke="#334155" strokeWidth="1.8" />
        <line x1="8" y1="2" x2="8" y2="10" stroke="#334155" strokeWidth="1.8" />
      </marker>
      <marker id={`${idPrefix}-many`} viewBox="0 0 14 12" refX="12" refY="6" markerWidth="10" markerHeight="9" orient="auto-start-reverse">
        <path d="M 1 6 L 12 1 M 1 6 L 12 6 M 1 6 L 12 11" fill="none" stroke="#334155" strokeWidth="1.7" />
      </marker>
      <marker id={`${idPrefix}-inherit`} viewBox="0 0 14 12" refX="12" refY="6" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
        <path d="M 1 1 L 12 6 L 1 11 z" fill="#ffffff" stroke="#334155" strokeWidth="1.6" />
      </marker>
      <marker id={`${idPrefix}-comp`} viewBox="0 0 16 12" refX="2" refY="6" markerWidth="12" markerHeight="10" orient="auto-start-reverse">
        <path d="M 1 6 L 8 1 L 15 6 L 8 11 z" fill="#334155" stroke="#334155" strokeWidth="1.4" />
      </marker>
      <marker id={`${idPrefix}-agg`} viewBox="0 0 16 12" refX="2" refY="6" markerWidth="12" markerHeight="10" orient="auto-start-reverse">
        <path d="M 1 6 L 8 1 L 15 6 L 8 11 z" fill="#ffffff" stroke="#334155" strokeWidth="1.6" />
      </marker>
    </defs>
  );
}

function getMarkerDefsXml(idPrefix: string): string {
  return `<defs>
    <marker id="${idPrefix}-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#334155"/></marker>
    <marker id="${idPrefix}-sync" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#0f172a"/></marker>
    <marker id="${idPrefix}-open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="#334155" stroke-width="1.8"/></marker>
    <marker id="${idPrefix}-one" viewBox="0 0 12 12" refX="6" refY="6" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><line x1="4" y1="2" x2="4" y2="10" stroke="#334155" stroke-width="1.8"/><line x1="8" y1="2" x2="8" y2="10" stroke="#334155" stroke-width="1.8"/></marker>
    <marker id="${idPrefix}-many" viewBox="0 0 14 12" refX="12" refY="6" markerWidth="10" markerHeight="9" orient="auto-start-reverse"><path d="M 1 6 L 12 1 M 1 6 L 12 6 M 1 6 L 12 11" fill="none" stroke="#334155" stroke-width="1.7"/></marker>
    <marker id="${idPrefix}-inherit" viewBox="0 0 14 12" refX="12" refY="6" markerWidth="10" markerHeight="10" orient="auto-start-reverse"><path d="M 1 1 L 12 6 L 1 11 z" fill="#ffffff" stroke="#334155" stroke-width="1.6"/></marker>
    <marker id="${idPrefix}-comp" viewBox="0 0 16 12" refX="2" refY="6" markerWidth="12" markerHeight="10" orient="auto-start-reverse"><path d="M 1 6 L 8 1 L 15 6 L 8 11 z" fill="#334155" stroke="#334155" stroke-width="1.4"/></marker>
    <marker id="${idPrefix}-agg" viewBox="0 0 16 12" refX="2" refY="6" markerWidth="12" markerHeight="10" orient="auto-start-reverse"><path d="M 1 6 L 8 1 L 15 6 L 8 11 z" fill="#ffffff" stroke="#334155" stroke-width="1.6"/></marker>
  </defs>`;
}

/** True IEEE logic gate vector paths scaled cleanly to (w, h). */
function getLogicGateSvg(kind: string, w: number, h: number, fill: string, stroke: string): React.ReactNode {
  const lx = 12;
  const rx = w - 16;
  const midY = h / 2;
  const bodyR = (h - 12) / 2;
  const inPins = (
    <>
      <line x1={0} y1={midY - 12} x2={lx + (kind === "gate-or" || kind === "gate-nor" || kind === "gate-xor" ? 6 : 0)} y2={midY - 12} stroke={stroke} strokeWidth={2} />
      <line x1={0} y1={midY + 12} x2={lx + (kind === "gate-or" || kind === "gate-nor" || kind === "gate-xor" ? 6 : 0)} y2={midY + 12} stroke={stroke} strokeWidth={2} />
      <line x1={rx + (kind === "gate-not" || kind === "gate-nand" || kind === "gate-nor" ? 8 : 0)} y1={midY} x2={w} y2={midY} stroke={stroke} strokeWidth={2} />
    </>
  );

  if (kind === "gate-not") {
    return (
      <>
        <line x1={0} y1={midY} x2={16} y2={midY} stroke={stroke} strokeWidth={2} />
        <polygon points={`16,8 ${w - 22},${midY} 16,${h - 8}`} fill={fill} stroke={stroke} strokeWidth={2} />
        <circle cx={w - 16} cy={midY} r={5.5} fill="#ffffff" stroke={stroke} strokeWidth={2} />
        <line x1={w - 10} y1={midY} x2={w} y2={midY} stroke={stroke} strokeWidth={2} />
      </>
    );
  }
  if (kind === "gate-and" || kind === "gate-nand") {
    const endX = rx - bodyR;
    return (
      <>
        {inPins}
        <path
          d={`M ${lx} 6 L ${endX} 6 A ${bodyR} ${bodyR} 0 0 1 ${endX} ${h - 6} L ${lx} ${h - 6} Z`}
          fill={fill}
          stroke={stroke}
          strokeWidth={2}
        />
        {kind === "gate-nand" && <circle cx={rx + 4} cy={midY} r={5} fill="#ffffff" stroke={stroke} strokeWidth={2} />}
      </>
    );
  }
  // OR, NOR, XOR
  return (
    <>
      {inPins}
      {kind === "gate-xor" && (
        <path
          d={`M ${lx - 7} 6 Q ${lx + 6} ${midY} ${lx - 7} ${h - 6}`}
          fill="none"
          stroke={stroke}
          strokeWidth={2}
        />
      )}
      <path
        d={`M ${lx} 6 Q ${w * 0.62} 6 ${rx} ${midY} Q ${w * 0.62} ${h - 6} ${lx} ${h - 6} Q ${lx + 14} ${midY} ${lx} 6 Z`}
        fill={fill}
        stroke={stroke}
        strokeWidth={2}
      />
      {kind === "gate-nor" && <circle cx={rx + 4} cy={midY} r={5} fill="#ffffff" stroke={stroke} strokeWidth={2} />}
    </>
  );
}

export function DiagramNodeShape({
  node,
  editing,
  onChangeLabel,
  onFinishEdit,
}: {
  node: DiagramNode;
  editing: boolean;
  onChangeLabel: (val: string) => void;
  onFinishEdit: () => void;
}) {
  const { w, h, fill, stroke, kind, label, details } = node;

  const inlineInput = (className = "") => (
    <input
      autoFocus
      type="text"
      value={label}
      onPointerDown={(e) => e.stopPropagation()}
      onChange={(e) => onChangeLabel(e.target.value)}
      onBlur={onFinishEdit}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === "Escape") onFinishEdit();
      }}
      className={`rounded border border-sky-500 bg-white px-1 py-0.5 text-center text-[11px] font-bold text-slate-900 focus:outline-none ${className}`}
    />
  );

  // Header/compartment tables (Entity, Weak Entity, UML Class, IPO, PERT)
  if (
    kind === "entity" ||
    kind === "weak-entity" ||
    kind === "uml-class" ||
    kind.startsWith("ipo-") ||
    kind === "pert-node"
  ) {
    const isWeak = kind === "weak-entity";
    return (
      <div
        className={`flex h-full flex-col overflow-hidden rounded-[7px] ${isWeak ? "p-[3px]" : ""}`}
        style={{ background: fill, border: `2px solid ${stroke}` }}
      >
        <div
          className={`flex h-full flex-col overflow-hidden ${isWeak ? "rounded-[4px] border" : ""}`}
          style={isWeak ? { borderColor: stroke } : undefined}
        >
          <div className="px-2 py-1 text-center text-[12px] font-bold text-white" style={{ backgroundColor: stroke }}>
            {editing ? inlineInput("w-full") : label}
          </div>
          <pre className="flex-1 overflow-hidden whitespace-pre-wrap p-2 font-mono text-[10px] leading-snug text-slate-800">
            {details || ""}
          </pre>
        </div>
      </div>
    );
  }

  // UML Activity Start / End / Fork
  if (kind === "uml-activity-start") {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div className="h-full w-full rounded-full" style={{ backgroundColor: stroke }} />
      </div>
    );
  }
  if (kind === "uml-activity-end") {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-full border-[3px] bg-white p-1.5" style={{ borderColor: stroke }}>
        <div className="h-full w-full rounded-full" style={{ backgroundColor: stroke }} />
      </div>
    );
  }
  if (kind === "uml-fork") {
    return <div className="h-full w-full rounded-sm" style={{ backgroundColor: stroke }} />;
  }
  if (kind === "uml-activation") {
    return <div className="h-full w-full rounded-sm border-2" style={{ background: fill, borderColor: stroke }} />;
  }

  // Sequence Lifeline
  if (kind === "lifeline") {
    return (
      <div className="relative flex h-full w-full flex-col items-center">
        <div className="w-full rounded-md border-2 px-2 py-1.5 text-center text-[11px] font-bold text-slate-900" style={{ background: fill, borderColor: stroke }}>
          {editing ? inlineInput("w-full") : label}
        </div>
        <svg width={w} height={Math.max(40, h - 34)} className="pointer-events-none">
          <line x1={w / 2} y1={0} x2={w / 2} y2={h - 34} stroke={stroke} strokeWidth={2} strokeDasharray="6 4" />
          <rect x={w / 2 - 7} y={24} width={14} height={Math.max(24, h - 90)} fill="#bfdbfe" stroke={stroke} strokeWidth={1.5} />
        </svg>
      </div>
    );
  }

  // CAD Drafting Plate with Center Crosshairs
  if (kind === "cad-rect") {
    return (
      <div className="relative h-full w-full">
        <svg width={w} height={h} className="pointer-events-none absolute inset-0 overflow-visible">
          <rect x={1} y={1} width={w - 2} height={h - 2} fill={fill} stroke={stroke} strokeWidth={2.2} />
          <line x1={-10} y1={h / 2} x2={w + 10} y2={h / 2} stroke="#64748b" strokeWidth={1} strokeDasharray="10 4 2 4" />
          <line x1={w / 2} y1={-10} x2={w / 2} y2={h + 10} stroke="#64748b" strokeWidth={1} strokeDasharray="10 4 2 4" />
          <circle cx={24} cy={24} r={7} fill="#ffffff" stroke={stroke} strokeWidth={1.6} />
          <circle cx={w - 24} cy={24} r={7} fill="#ffffff" stroke={stroke} strokeWidth={1.6} />
          <circle cx={24} cy={h - 24} r={7} fill="#ffffff" stroke={stroke} strokeWidth={1.6} />
          <circle cx={w - 24} cy={h - 24} r={7} fill="#ffffff" stroke={stroke} strokeWidth={1.6} />
        </svg>
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-3 text-center">
          {editing ? inlineInput("w-3/4") : (
            <>
              <span className="font-mono text-[11px] font-bold tracking-wide text-slate-900">{label}</span>
              {details && <span className="font-mono text-[9.5px] text-slate-600">{details}</span>}
            </>
          )}
        </div>
      </div>
    );
  }

  // CAD Linear Dimension Line with Extension Ticks & Arrowheads
  if (kind === "dim-linear") {
    const midY = h / 2;
    return (
      <div className="relative h-full w-full">
        <svg width={w} height={h} className="pointer-events-none absolute inset-0 overflow-visible">
          <line x1={2} y1={4} x2={2} y2={h - 4} stroke={stroke} strokeWidth={1.4} />
          <line x1={w - 2} y1={4} x2={w - 2} y2={h - 4} stroke={stroke} strokeWidth={1.4} />
          <line x1={4} y1={midY} x2={w - 4} y2={midY} stroke={stroke} strokeWidth={1.5} />
          <polygon points={`2,${midY} 11,${midY - 4} 11,${midY + 4}`} fill={stroke} />
          <polygon points={`${w - 2},${midY} ${w - 11},${midY - 4} ${w - 11},${midY + 4}`} fill={stroke} />
          <line x1={-3} y1={midY + 5} x2={7} y2={midY - 5} stroke={stroke} strokeWidth={1.6} />
          <line x1={w - 7} y1={midY + 5} x2={w + 3} y2={midY - 5} stroke={stroke} strokeWidth={1.6} />
        </svg>
        <div className="relative z-10 flex h-full w-full items-center justify-center">
          <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums" style={{ color: stroke }}>
            {editing ? inlineInput("w-24") : `${label}${details ? ` ${details}` : ""}`}
          </span>
        </div>
      </div>
    );
  }

  // CAD Radius / Diameter Callout
  if (kind === "dim-radius") {
    const r = Math.min(w * 0.25, h * 0.38);
    const cx = r + 14;
    const cy = h / 2;
    return (
      <div className="relative h-full w-full">
        <svg width={w} height={h} className="pointer-events-none absolute inset-0 overflow-visible">
          <circle cx={cx} cy={cy} r={r} fill={fill} stroke={stroke} strokeWidth={2} />
          <line x1={cx - r - 6} y1={cy} x2={cx + r + 6} y2={cy} stroke="#64748b" strokeWidth={1} strokeDasharray="6 3 2 3" />
          <line x1={cx} y1={cy - r - 6} x2={cx} y2={cy + r + 6} stroke="#64748b" strokeWidth={1} strokeDasharray="6 3 2 3" />
          <line x1={cx + r * 0.65} y1={cy - r * 0.65} x2={cx + r + 24} y2={14} stroke="#0369a1" strokeWidth={1.5} />
          <line x1={cx + r + 24} y1={14} x2={w - 2} y2={14} stroke="#0369a1" strokeWidth={1.5} />
          <circle cx={cx + r * 0.65} cy={cy - r * 0.65} r={2.5} fill="#0369a1" />
        </svg>
        <div className="pointer-events-auto relative z-10 flex h-full w-full flex-col items-end justify-start pr-1 pt-0.5 text-right">
          {editing ? inlineInput("w-20") : (
            <>
              <span className="font-mono text-[10.5px] font-bold text-sky-700">{label}</span>
              {details && <span className="font-mono text-[8.5px] text-slate-600 mt-1">{details}</span>}
            </>
          )}
        </div>
      </div>
    );
  }

  // CAD Angular Dimension Marker
  if (kind === "dim-angle") {
    const ox = 16;
    const oy = h - 14;
    return (
      <div className="relative h-full w-full">
        <svg width={w} height={h} className="pointer-events-none absolute inset-0 overflow-visible">
          <line x1={ox} y1={oy} x2={w - 8} y2={oy} stroke="#0f172a" strokeWidth={2} />
          <line x1={ox} y1={oy} x2={ox + (w - 28) * 0.72} y2={12} stroke="#0f172a" strokeWidth={2} />
          <path d={`M ${ox + 42} ${oy} A 42 42 0 0 0 ${ox + 28} ${oy - 31}`} fill="none" stroke={stroke} strokeWidth={1.6} />
          <polygon points={`${ox + 42},${oy} ${ox + 38},${oy - 7} ${ox + 45},${oy - 7}`} fill={stroke} />
          <polygon points={`${ox + 28},${oy - 31} ${ox + 24},${oy - 23} ${ox + 33},${oy - 25}`} fill={stroke} />
        </svg>
        <div className="relative z-10 flex h-full w-full items-center justify-end pr-2 pt-3">
          <span className="rounded bg-white/95 px-1 font-mono text-[10.5px] font-bold tabular-nums" style={{ color: stroke }}>
            {editing ? inlineInput("w-14") : `${label}${details ? ` ${details}` : ""}`}
          </span>
        </div>
      </div>
    );
  }

  // ISO-style Engineering Title Block
  if (kind === "cad-title-block") {
    const rows = (details || "Scale: 1:1 | Unit: mm\nTol: ±0.5mm").split(/\r?\n/).filter(Boolean);
    return (
      <div className="flex h-full w-full flex-col overflow-hidden border-2 bg-white font-mono text-slate-900" style={{ borderColor: stroke, background: fill }}>
        <div className="flex items-center justify-between border-b-2 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider" style={{ borderColor: stroke, background: "#f1f5f9" }}>
          <span className="truncate">{editing ? inlineInput("w-full") : label}</span>
          <span className="ml-2 shrink-0 text-[9px] text-slate-600">ISO-7200</span>
        </div>
        <div className="grid flex-1 grid-cols-1 divide-y divide-slate-300 text-[9.5px]">
          {rows.map((r, idx) => (
            <div key={idx} className="flex items-center px-2.5 py-0.5 text-slate-700">{r}</div>
          ))}
        </div>
      </div>
    );
  }

  // Custom Vector SVG Shapes
  if (
    kind === "decision" ||
    kind === "relationship" ||
    kind === "bpmn-gateway" ||
    kind === "gantt-milestone" ||
    kind === "io" ||
    kind === "document" ||
    kind === "database" ||
    kind === "delay" ||
    kind === "subprocess" ||
    kind === "dfd-store" ||
    kind === "actor" ||
    kind === "uml-component" ||
    kind === "uml-deployment" ||
    kind.startsWith("gate-")
  ) {
    return (
      <div className="relative h-full w-full">
        <svg width={w} height={h} className="pointer-events-none absolute inset-0 overflow-visible">
          {(kind === "decision" || kind === "relationship" || kind === "bpmn-gateway" || kind === "gantt-milestone") && (
            <>
              <polygon points={`${w / 2},1 ${w - 1},${h / 2} ${w / 2},${h - 1} 1,${h / 2}`} fill={fill} stroke={stroke} strokeWidth={2} />
              {kind === "relationship" && (
                <polygon points={`${w / 2},7 ${w - 10},${h / 2} ${w / 2},${h - 7} 10,${h / 2}`} fill="none" stroke={stroke} strokeWidth={1.2} />
              )}
              {kind === "bpmn-gateway" && (
                <text x={w / 2} y={h / 2 - 12} textAnchor="middle" fontSize={14} fontWeight={700} fill={stroke}>×</text>
              )}
            </>
          )}
          {kind === "io" && (
            <polygon points={`20,1 ${w - 1},1 ${w - 20},${h - 1} 1,${h - 1}`} fill={fill} stroke={stroke} strokeWidth={2} />
          )}
          {kind === "subprocess" && (
            <>
              <rect x={1} y={1} width={w - 2} height={h - 2} rx={6} fill={fill} stroke={stroke} strokeWidth={2} />
              <line x1={14} y1={1} x2={14} y2={h - 1} stroke={stroke} strokeWidth={2} />
              <line x1={w - 14} y1={1} x2={w - 14} y2={h - 1} stroke={stroke} strokeWidth={2} />
            </>
          )}
          {kind === "document" && (
            <path
              d={`M 1 1 L ${w - 1} 1 L ${w - 1} ${h - 14} Q ${w * 0.75} ${h - 2} ${w / 2} ${h - 14} T 1 ${h - 14} Z`}
              fill={fill}
              stroke={stroke}
              strokeWidth={2}
            />
          )}
          {kind === "database" && (
            <>
              <path
                d={`M 1 14 L 1 ${h - 14} A ${w / 2 - 1} 13 0 0 0 ${w - 1} ${h - 14} L ${w - 1} 14 Z`}
                fill={fill}
                stroke={stroke}
                strokeWidth={2}
              />
              <ellipse cx={w / 2} cy={14} rx={w / 2 - 1} ry={13} fill={fill} stroke={stroke} strokeWidth={2} />
            </>
          )}
          {kind === "delay" && (
            <path
              d={`M 1 1 L ${w * 0.62} 1 A ${w * 0.38 - 1} ${h / 2 - 1} 0 0 1 ${w * 0.62} ${h - 1} L 1 ${h - 1} Z`}
              fill={fill}
              stroke={stroke}
              strokeWidth={2}
            />
          )}
          {kind === "dfd-store" && (
            <>
              <rect x={1} y={1} width={w - 2} height={h - 2} fill={fill} stroke="none" />
              <path d={`M ${w - 1} 1 L 1 1 L 1 ${h - 1} L ${w - 1} ${h - 1}`} fill="none" stroke={stroke} strokeWidth={2.2} />
              <line x1={30} y1={1} x2={30} y2={h - 1} stroke={stroke} strokeWidth={2} />
            </>
          )}
          {kind === "actor" && (
            <>
              <circle cx={w / 2} cy={18} r={14} fill="#fff" stroke={stroke} strokeWidth={2.2} />
              <line x1={w / 2} y1={32} x2={w / 2} y2={68} stroke={stroke} strokeWidth={2.2} />
              <line x1={w / 2 - 22} y1={44} x2={w / 2 + 22} y2={44} stroke={stroke} strokeWidth={2.2} />
              <line x1={w / 2} y1={68} x2={w / 2 - 18} y2={90} stroke={stroke} strokeWidth={2.2} />
              <line x1={w / 2} y1={68} x2={w / 2 + 18} y2={90} stroke={stroke} strokeWidth={2.2} />
            </>
          )}
          {kind === "uml-component" && (
            <>
              <rect x={10} y={1} width={w - 11} height={h - 2} rx={4} fill={fill} stroke={stroke} strokeWidth={2} />
              <rect x={1} y={14} width={20} height={12} fill="#ffffff" stroke={stroke} strokeWidth={1.8} />
              <rect x={1} y={36} width={20} height={12} fill="#ffffff" stroke={stroke} strokeWidth={1.8} />
            </>
          )}
          {kind === "uml-deployment" && (
            <>
              <polygon points={`1,14 14,1 ${w - 1},1 ${w - 14},14`} fill="#cbd5e1" stroke={stroke} strokeWidth={1.8} />
              <polygon points={`${w - 14},14 ${w - 1},1 ${w - 1},${h - 14} ${w - 14},${h - 1}`} fill="#94a3b8" stroke={stroke} strokeWidth={1.8} />
              <rect x={1} y={14} width={w - 15} height={h - 15} fill={fill} stroke={stroke} strokeWidth={2} />
            </>
          )}
          {kind.startsWith("gate-") && getLogicGateSvg(kind, w, h, fill, stroke)}
        </svg>

        <div
          className={`relative z-10 flex h-full w-full items-center justify-center px-3 text-center text-[11px] font-bold text-slate-900 ${
            kind === "actor"
              ? "items-end pb-0.5"
              : kind === "database"
                ? "pt-5"
                : kind === "dfd-store"
                  ? "pl-9"
                  : kind === "uml-component"
                    ? "pl-6"
                    : kind === "uml-deployment"
                      ? "pt-3 pr-4"
                      : ""
          }`}
        >
          {editing ? inlineInput("w-full") : <span className={kind.startsWith("gate-") ? "text-[10px]" : ""}>{label}</span>}
        </div>
      </div>
    );
  }

  // Standard Rounded Boxes / Ovals / Circles / Gantt Bar
  const isRound =
    kind === "usecase" ||
    kind === "terminator" ||
    kind === "connector" ||
    kind === "bpmn-event";
  const isPill = kind === "dfd-process" || kind === "uml-state" || kind === "gantt-bar";

  return (
    <div
      className="flex h-full w-full items-center justify-center px-2.5 text-center text-[12px] font-bold text-slate-900"
      style={{
        background: fill,
        border: `2px solid ${stroke}`,
        borderRadius: isRound ? "9999px" : isPill ? "14px" : "8px",
      }}
    >
      {editing ? inlineInput("w-full") : (
        <div className="leading-tight">
          <div>{label}</div>
          {details && (kind === "svc-api" || kind === "net-node") && (
            <div className="font-mono text-[9px] font-normal text-slate-600">{details}</div>
          )}
        </div>
      )}
    </div>
  );
}

/** Generates standalone SVG markup matching every live stencil shape & marker. */
export function exportFullDiagramToSvg(doc: DiagramDocument): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const bgNodes = doc.nodes.filter((n) => isContainerNode(n.kind));
  const fgNodes = doc.nodes.filter((n) => !isContainerNode(n.kind));

  const renderNode = (n: DiagramNode) => {
    const cx = n.x + n.w / 2;
    const cy = n.y + n.h / 2;
    if (isContainerNode(n.kind)) {
      const dash = n.kind === "boundary" || n.kind === "system-scope" || n.kind === "net-subnet" ? ` stroke-dasharray="6 4"` : "";
      return `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="10" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"${dash}/><text x="${n.x + 14}" y="${n.y + 22}" font-size="12" font-weight="700" fill="${n.stroke}" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "uml-activity-start") {
      return `<circle cx="${cx}" cy="${cy}" r="${Math.min(n.w, n.h) / 2}" fill="${n.stroke}"/>`;
    }
    if (n.kind === "uml-activity-end") {
      const r = Math.min(n.w, n.h) / 2;
      return `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff" stroke="${n.stroke}" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="${Math.max(4, r - 6)}" fill="${n.stroke}"/></g>`;
    }
    if (n.kind === "uml-fork") {
      return `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="2" fill="${n.stroke}"/>`;
    }
    if (n.kind === "uml-activation") {
      return `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="2" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/>`;
    }
    if (n.kind === "lifeline") {
      return `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="34" rx="6" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx}" y="${n.y + 21}" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text><line x1="${cx}" y1="${n.y + 34}" x2="${cx}" y2="${n.y + n.h}" stroke="${n.stroke}" stroke-width="2" stroke-dasharray="6 4"/><rect x="${cx - 7}" y="${n.y + 56}" width="14" height="${Math.max(24, n.h - 90)}" fill="#bfdbfe" stroke="${n.stroke}" stroke-width="1.5"/></g>`;
    }
    if (n.kind === "cad-rect") {
      return `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2.2"/><line x1="${n.x - 10}" y1="${cy}" x2="${n.x + n.w + 10}" y2="${cy}" stroke="#64748b" stroke-width="1" stroke-dasharray="10 4 2 4"/><line x1="${cx}" y1="${n.y - 10}" x2="${cx}" y2="${n.y + n.h + 10}" stroke="#64748b" stroke-width="1" stroke-dasharray="10 4 2 4"/><circle cx="${n.x + 24}" cy="${n.y + 24}" r="7" fill="#fff" stroke="${n.stroke}" stroke-width="1.6"/><circle cx="${n.x + n.w - 24}" cy="${n.y + 24}" r="7" fill="#fff" stroke="${n.stroke}" stroke-width="1.6"/><circle cx="${n.x + 24}" cy="${n.y + n.h - 24}" r="7" fill="#fff" stroke="${n.stroke}" stroke-width="1.6"/><circle cx="${n.x + n.w - 24}" cy="${n.y + n.h - 24}" r="7" fill="#fff" stroke="${n.stroke}" stroke-width="1.6"/><text x="${cx}" y="${cy}" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a" font-family="monospace">${esc(n.label)}</text>${n.details ? `<text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="9.5" fill="#475569" font-family="monospace">${esc(n.details)}</text>` : ""}</g>`;
    }
    if (n.kind === "dim-linear") {
      const txt = `${n.label}${n.details ? ` ${n.details}` : ""}`;
      const lw = Math.max(46, Math.round(txt.length * 7 + 14));
      return `<g><line x1="${n.x + 2}" y1="${n.y + 4}" x2="${n.x + 2}" y2="${n.y + n.h - 4}" stroke="${n.stroke}" stroke-width="1.4"/><line x1="${n.x + n.w - 2}" y1="${n.y + 4}" x2="${n.x + n.w - 2}" y2="${n.y + n.h - 4}" stroke="${n.stroke}" stroke-width="1.4"/><line x1="${n.x + 4}" y1="${cy}" x2="${n.x + n.w - 4}" y2="${cy}" stroke="${n.stroke}" stroke-width="1.5"/><polygon points="${n.x + 2},${cy} ${n.x + 11},${cy - 4} ${n.x + 11},${cy + 4}" fill="${n.stroke}"/><polygon points="${n.x + n.w - 2},${cy} ${n.x + n.w - 11},${cy - 4} ${n.x + n.w - 11},${cy + 4}" fill="${n.stroke}"/><rect x="${cx - lw / 2}" y="${cy - 9}" width="${lw}" height="18" rx="3" fill="#ffffff"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${n.stroke}" font-family="monospace">${esc(txt)}</text></g>`;
    }
    if (n.kind === "dim-radius") {
      const r = Math.min(n.w * 0.25, n.h * 0.38);
      const rcx = n.x + r + 14;
      const rcy = cy;
      return `<g><circle cx="${rcx}" cy="${rcy}" r="${r}" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><line x1="${rcx - r - 6}" y1="${rcy}" x2="${rcx + r + 6}" y2="${rcy}" stroke="#64748b" stroke-width="1" stroke-dasharray="6 3 2 3"/><line x1="${rcx}" y1="${rcy - r - 6}" x2="${rcx}" y2="${rcy + r + 6}" stroke="#64748b" stroke-width="1" stroke-dasharray="6 3 2 3"/><line x1="${rcx + r * 0.65}" y1="${rcy - r * 0.65}" x2="${rcx + r + 24}" y2="${n.y + 14}" stroke="#0369a1" stroke-width="1.5"/><line x1="${rcx + r + 24}" y1="${n.y + 14}" x2="${n.x + n.w - 2}" y2="${n.y + 14}" stroke="#0369a1" stroke-width="1.5"/><text x="${n.x + n.w - 4}" y="${n.y + 10}" text-anchor="end" font-size="10.5" font-weight="700" fill="#0369a1" font-family="monospace">${esc(n.label)}</text>${n.details ? `<text x="${n.x + n.w - 4}" y="${n.y + 28}" text-anchor="end" font-size="8.5" fill="#475569" font-family="monospace">${esc(n.details)}</text>` : ""}</g>`;
    }
    if (n.kind === "dim-angle") {
      const ox = n.x + 16;
      const oy = n.y + n.h - 14;
      const txt = `${n.label}${n.details ? ` ${n.details}` : ""}`;
      return `<g><line x1="${ox}" y1="${oy}" x2="${n.x + n.w - 8}" y2="${oy}" stroke="#0f172a" stroke-width="2"/><line x1="${ox}" y1="${oy}" x2="${ox + (n.w - 28) * 0.72}" y2="${n.y + 12}" stroke="#0f172a" stroke-width="2"/><path d="M ${ox + 42} ${oy} A 42 42 0 0 0 ${ox + 28} ${oy - 31}" fill="none" stroke="${n.stroke}" stroke-width="1.6"/><text x="${n.x + n.w - 8}" y="${cy + 14}" text-anchor="end" font-size="10.5" font-weight="700" fill="${n.stroke}" font-family="monospace">${esc(txt)}</text></g>`;
    }
    if (n.kind === "cad-title-block") {
      const rows = (n.details || "").split(/\r?\n/).filter(Boolean).map((line, i) => `<text x="${n.x + 10}" y="${n.y + 46 + i * 18}" font-size="10" fill="#334155" font-family="monospace">${esc(line)}</text>`).join("");
      return `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><rect x="${n.x}" y="${n.y}" width="${n.w}" height="28" fill="#f1f5f9" stroke="${n.stroke}" stroke-width="1.8"/><text x="${n.x + 10}" y="${n.y + 18}" font-size="10.5" font-weight="700" fill="#0f172a" font-family="monospace">${esc(n.label)}</text>${rows}</g>`;
    }
    if (n.kind === "decision" || n.kind === "relationship" || n.kind === "bpmn-gateway" || n.kind === "gantt-milestone") {
      const inner = n.kind === "relationship"
        ? `<polygon points="${cx},${n.y + 7} ${n.x + n.w - 10},${cy} ${cx},${n.y + n.h - 7} ${n.x + 10},${cy}" fill="none" stroke="${n.stroke}" stroke-width="1.2"/>`
        : n.kind === "bpmn-gateway"
          ? `<text x="${cx}" y="${cy - 10}" text-anchor="middle" font-size="14" font-weight="700" fill="${n.stroke}">×</text>`
          : "";
      return `<g><polygon points="${cx},${n.y} ${n.x + n.w},${cy} ${cx},${n.y + n.h} ${n.x},${cy}" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/>${inner}<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "io") {
      return `<g><polygon points="${n.x + 20},${n.y} ${n.x + n.w},${n.y} ${n.x + n.w - 20},${n.y + n.h} ${n.x},${n.y + n.h}" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "subprocess") {
      return `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="6" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><line x1="${n.x + 14}" y1="${n.y}" x2="${n.x + 14}" y2="${n.y + n.h}" stroke="${n.stroke}" stroke-width="2"/><line x1="${n.x + n.w - 14}" y1="${n.y}" x2="${n.x + n.w - 14}" y2="${n.y + n.h}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "document") {
      return `<g><path d="M ${n.x} ${n.y} L ${n.x + n.w} ${n.y} L ${n.x + n.w} ${n.y + n.h - 14} Q ${n.x + n.w * 0.75} ${n.y + n.h} ${cx} ${n.y + n.h - 14} T ${n.x} ${n.y + n.h - 14} Z" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx}" y="${cy}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "database") {
      return `<g><path d="M ${n.x} ${n.y + 14} L ${n.x} ${n.y + n.h - 14} A ${n.w / 2} 13 0 0 0 ${n.x + n.w} ${n.y + n.h - 14} L ${n.x + n.w} ${n.y + 14} Z" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><ellipse cx="${cx}" cy="${n.y + 14}" rx="${n.w / 2}" ry="13" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "delay") {
      return `<g><path d="M ${n.x} ${n.y} L ${n.x + n.w * 0.62} ${n.y} A ${n.w * 0.38} ${n.h / 2} 0 0 1 ${n.x + n.w * 0.62} ${n.y + n.h} L ${n.x} ${n.y + n.h} Z" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx - 6}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "dfd-store") {
      return `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" fill="${n.fill}"/><path d="M ${n.x + n.w} ${n.y} L ${n.x} ${n.y} L ${n.x} ${n.y + n.h} L ${n.x + n.w} ${n.y + n.h}" fill="none" stroke="${n.stroke}" stroke-width="2.2"/><line x1="${n.x + 30}" y1="${n.y}" x2="${n.x + 30}" y2="${n.y + n.h}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx + 12}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "actor") {
      return `<g stroke="${n.stroke}" stroke-width="2.2" fill="none"><circle cx="${cx}" cy="${n.y + 18}" r="14" fill="#fff"/><line x1="${cx}" y1="${n.y + 32}" x2="${cx}" y2="${n.y + 70}"/><line x1="${cx - 22}" y1="${n.y + 44}" x2="${cx + 22}" y2="${n.y + 44}"/><line x1="${cx}" y1="${n.y + 70}" x2="${cx - 18}" y2="${n.y + 92}"/><line x1="${cx}" y1="${n.y + 70}" x2="${cx + 18}" y2="${n.y + 92}"/><text x="${cx}" y="${n.y + n.h - 2}" text-anchor="middle" stroke="none" fill="#0f172a" font-size="12" font-weight="700" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "uml-component") {
      return `<g><rect x="${n.x + 10}" y="${n.y}" width="${n.w - 10}" height="${n.h}" rx="4" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><rect x="${n.x}" y="${n.y + 14}" width="20" height="12" fill="#fff" stroke="${n.stroke}" stroke-width="1.8"/><rect x="${n.x}" y="${n.y + 36}" width="20" height="12" fill="#fff" stroke="${n.stroke}" stroke-width="1.8"/><text x="${cx + 10}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "uml-deployment") {
      return `<g><polygon points="${n.x},${n.y + 14} ${n.x + 14},${n.y} ${n.x + n.w},${n.y} ${n.x + n.w - 14},${n.y + 14}" fill="#cbd5e1" stroke="${n.stroke}" stroke-width="1.8"/><polygon points="${n.x + n.w - 14},${n.y + 14} ${n.x + n.w},${n.y} ${n.x + n.w},${n.y + n.h - 14} ${n.x + n.w - 14},${n.y + n.h}" fill="#94a3b8" stroke="${n.stroke}" stroke-width="1.8"/><rect x="${n.x}" y="${n.y + 14}" width="${n.w - 14}" height="${n.h - 14}" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx - 7}" y="${cy + 10}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind.startsWith("gate-")) {
      const lx = n.x + 12;
      const rx = n.x + n.w - 16;
      const r = (n.h - 12) / 2;
      const bubble = n.kind === "gate-nand" || n.kind === "gate-nor" || n.kind === "gate-not"
        ? `<circle cx="${rx + 4}" cy="${cy}" r="5" fill="#ffffff" stroke="${n.stroke}" stroke-width="2"/>` : "";
      const body = n.kind === "gate-not"
        ? `<polygon points="${n.x + 16},${n.y + 8} ${n.x + n.w - 22},${cy} ${n.x + 16},${n.y + n.h - 8}" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/>`
        : n.kind === "gate-and" || n.kind === "gate-nand"
          ? `<path d="M ${lx} ${n.y + 6} L ${rx - r} ${n.y + 6} A ${r} ${r} 0 0 1 ${rx - r} ${n.y + n.h - 6} L ${lx} ${n.y + n.h - 6} Z" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/>`
          : `${n.kind === "gate-xor" ? `<path d="M ${lx - 7} ${n.y + 6} Q ${lx + 6} ${cy} ${lx - 7} ${n.y + n.h - 6}" fill="none" stroke="${n.stroke}" stroke-width="2"/>` : ""}<path d="M ${lx} ${n.y + 6} Q ${n.x + n.w * 0.62} ${n.y + 6} ${rx} ${cy} Q ${n.x + n.w * 0.62} ${n.y + n.h - 6} ${lx} ${n.y + n.h - 6} Q ${lx + 14} ${cy} ${lx} ${n.y + 6} Z" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/>`;
      return `<g><line x1="${n.x}" y1="${cy - 12}" x2="${lx + 6}" y2="${cy - 12}" stroke="${n.stroke}" stroke-width="2"/><line x1="${n.x}" y1="${cy + 12}" x2="${lx + 6}" y2="${cy + 12}" stroke="${n.stroke}" stroke-width="2"/><line x1="${rx}" y1="${cy}" x2="${n.x + n.w}" y2="${cy}" stroke="${n.stroke}" stroke-width="2"/>${body}${bubble}<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "usecase" || n.kind === "terminator" || n.kind === "connector" || n.kind === "bpmn-event") {
      return `<g><ellipse cx="${cx}" cy="${cy}" rx="${n.w / 2}" ry="${n.h / 2}" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
    }
    if (n.kind === "entity" || n.kind === "weak-entity" || n.kind === "uml-class" || n.kind.startsWith("ipo-") || n.kind === "pert-node") {
      const rows = (n.details || "")
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line, i) => `<text x="${n.x + 12}" y="${n.y + 52 + i * 16}" font-size="11" fill="#334155" font-family="monospace">${esc(line)}</text>`)
        .join("");
      const doubleBox = n.kind === "weak-entity"
        ? `<rect x="${n.x + 4}" y="${n.y + 4}" width="${n.w - 8}" height="${n.h - 8}" rx="5" fill="none" stroke="${n.stroke}" stroke-width="1.2"/>`
        : "";
      return `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/>${doubleBox}<rect x="${n.x}" y="${n.y}" width="${n.w}" height="32" rx="8" fill="${n.stroke}"/><text x="${cx}" y="${n.y + 21}" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff" font-family="sans-serif">${esc(n.label)}</text>${rows}</g>`;
    }
    return `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8" fill="${n.fill}" stroke="${n.stroke}" stroke-width="2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${esc(n.label)}</text></g>`;
  };

  const edgeSvg = doc.edges
    .map((e) => {
      const from = doc.nodes.find((n) => n.id === e.from);
      const to = doc.nodes.find((n) => n.id === e.to);
      if (!from || !to) return "";
      const { d, lx, ly } = buildEdgePath(from, to, e.routing);
      const dash = isDashedEdge(e.style) ? ` stroke-dasharray="6 4"` : "";
      const { markerStart, markerEnd } = getEdgeMarkers(e.style, "nd");
      const mStart = markerStart ? ` marker-start="${markerStart}"` : "";
      const mEnd = markerEnd ? ` marker-end="${markerEnd}"` : "";
      const lblW = Math.max(60, Math.round(e.label.length * 6.5 + 16));
      const lbl = e.label
        ? `<rect x="${lx - lblW / 2}" y="${ly - 10}" width="${lblW}" height="18" rx="4" fill="#ffffff" stroke="#cbd5e1"/><text x="${lx}" y="${ly + 3}" text-anchor="middle" font-size="10" font-weight="600" fill="#0f172a" font-family="sans-serif">${esc(e.label)}</text>`
        : "";
      return `<g><path d="${d}" fill="none" stroke="#334155" stroke-width="2"${dash}${mStart}${mEnd}/>${lbl}</g>`;
    })
    .join("\n  ");

  const cadBadge = doc.cadMeta
    ? `<g><rect x="14" y="${doc.canvasH - 34}" width="310" height="22" rx="4" fill="#f1f5f9" stroke="#94a3b8"/><text x="24" y="${doc.canvasH - 19}" font-size="10.5" font-weight="700" fill="#0f172a" font-family="monospace">SCALE ${esc(doc.cadMeta.scale)}  |  UNIT: ${esc(doc.cadMeta.unit)}  |  TOL: ${esc(doc.cadMeta.tolerance)}</text></g>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${doc.canvasW}" height="${doc.canvasH}" viewBox="0 0 ${doc.canvasW} ${doc.canvasH}">\n  ${getMarkerDefsXml("nd")}\n  <rect width="100%" height="100%" fill="#ffffff"/>\n  ${bgNodes.map(renderNode).join("\n  ")}\n  ${edgeSvg}\n  ${fgNodes.map(renderNode).join("\n  ")}\n  ${cadBadge}\n</svg>`;
}
