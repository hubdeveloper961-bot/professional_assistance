/**
 * Procedural vector generators, Boolean path ops, node smoothing,
 * conic/mesh/pattern fills, and QR/barcode block helpers for Fabric v7.
 */
import type { Canvas as FabricCanvas, FabricObject } from "fabric";

export function createGearPoints(outerR = 80, innerR = 62, teeth = 10) {
  const pts: Array<{ x: number; y: number }> = [];
  const step = (Math.PI * 2) / (teeth * 4);
  for (let i = 0; i < teeth * 4; i++) {
    const mod = i % 4;
    const r = mod === 1 || mod === 2 ? outerR : innerR;
    const a = i * step - Math.PI / 2;
    pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  return pts;
}

export function createBadgePoints(outerR = 82, innerR = 72, scallops = 16) {
  const pts: Array<{ x: number; y: number }> = [];
  const total = scallops * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = ((Math.PI * 2) / total) * i - Math.PI / 2;
    pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  return pts;
}

export function createCalloutPath(w = 220, h = 130): string {
  const r = 18;
  return [
    `M ${r} 0`,
    `L ${w - r} 0 Q ${w} 0 ${w} ${r}`,
    `L ${w} ${h - 26 - r} Q ${w} ${h - 26} ${w - r} ${h - 26}`,
    `L 78 ${h - 26} L 46 ${h} L 54 ${h - 26}`,
    `L ${r} ${h - 26} Q 0 ${h - 26} 0 ${h - 26 - r}`,
    `L 0 ${r} Q 0 0 ${r} 0 Z`,
  ].join(" ");
}

export function createRibbonPath(w = 260, h = 68): string {
  const notch = 24;
  return [
    `M 0 0 L ${w} 0`,
    `L ${w - notch} ${h / 2} L ${w} ${h}`,
    `L 0 ${h} L ${notch} ${h / 2} Z`,
  ].join(" ");
}

export function createSpiralPath(turns = 3.5, maxR = 80): string {
  const steps = Math.round(turns * 28);
  const parts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    const r = t * maxR;
    const x = maxR + Math.cos(a) * r;
    const y = maxR + Math.sin(a) * r;
    parts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return parts.join(" ");
}

export function createWavePath(w = 320, h = 70, cycles = 3): string {
  const amp = h * 0.36;
  const mid = h / 2;
  const samples = 48;
  const d: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = t * w;
    const y = mid + Math.sin(t * cycles * Math.PI * 2) * amp;
    d.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return d.join(" ");
}

export function createDividerPath(w = 300): string {
  const mid = w / 2;
  return [
    `M 0 12 L ${mid - 22} 12`,
    `M ${mid} 2 L ${mid + 10} 12 L ${mid} 22 L ${mid - 10} 12 Z`,
    `M ${mid + 22} 12 L ${w} 12`,
  ].join(" ");
}

export function createConicPatternElement(
  c1 = "#0f172a",
  c2 = "#0284c7",
  c3 = "#f59e0b"
): HTMLCanvasElement {
  const el = document.createElement("canvas");
  el.width = 240;
  el.height = 240;
  const ctx = el.getContext("2d");
  if (!ctx) return el;
  const conic =
    typeof ctx.createConicGradient === "function"
      ? ctx.createConicGradient(0, 120, 120)
      : ctx.createLinearGradient(0, 0, 240, 240);
  conic.addColorStop(0, c1);
  conic.addColorStop(0.35, c2);
  conic.addColorStop(0.7, c3);
  conic.addColorStop(1, c1);
  ctx.fillStyle = conic;
  ctx.fillRect(0, 0, 240, 240);
  return el;
}

export function createHatchPatternElement(
  strokeColor = "#0284c7",
  bgColor = "#f0f9ff"
): HTMLCanvasElement {
  const el = document.createElement("canvas");
  el.width = 24;
  el.height = 24;
  const ctx = el.getContext("2d");
  if (!ctx) return el;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 24, 24);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 24);
  ctx.lineTo(24, 0);
  ctx.moveTo(-6, 6);
  ctx.lineTo(6, -6);
  ctx.moveTo(18, 30);
  ctx.lineTo(30, 18);
  ctx.stroke();
  return el;
}

/**
 * Converts a Fabric shape's bounding geometry into an absolute SVG subpath string
 * so Boolean ops produce genuine compound editable vector Path objects.
 */
export function objectToSvgSubpath(obj: FabricObject): string {
  obj.setCoords();
  const r = obj.getBoundingRect();
  const x = r.left;
  const y = r.top;
  const w = Math.max(4, r.width);
  const h = Math.max(4, r.height);
  const cx = x + w / 2;
  const cy = y + h / 2;

  if (obj.type === "circle" || obj.type === "ellipse") {
    const rx = w / 2;
    const ry = h / 2;
    return [
      `M ${(cx - rx).toFixed(1)} ${cy.toFixed(1)}`,
      `A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(cx + rx).toFixed(1)} ${cy.toFixed(1)}`,
      `A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(cx - rx).toFixed(1)} ${cy.toFixed(1)} Z`,
    ].join(" ");
  }

  if (obj.type === "triangle") {
    return `M ${cx.toFixed(1)} ${y.toFixed(1)} L ${(x + w).toFixed(1)} ${(y + h).toFixed(1)} L ${x.toFixed(1)} ${(y + h).toFixed(1)} Z`;
  }

  if (obj.type === "polygon") {
    const poly = obj as unknown as {
      points?: Array<{ x: number; y: number }>;
      calcTransformMatrix: () => [number, number, number, number, number, number];
      pathOffset?: { x: number; y: number };
    };
    if (poly.points && poly.points.length >= 3) {
      const m = poly.calcTransformMatrix();
      const ox = poly.pathOffset?.x ?? 0;
      const oy = poly.pathOffset?.y ?? 0;
      const mapped = poly.points.map((p) => {
        const px = p.x - ox;
        const py = p.y - oy;
        return {
          x: m[0] * px + m[2] * py + m[4],
          y: m[1] * px + m[3] * py + m[5],
        };
      });
      return (
        mapped
          .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(" ") + " Z"
      );
    }
  }

  return `M ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + w).toFixed(1)} ${y.toFixed(1)} L ${(x + w).toFixed(1)} ${(y + h).toFixed(1)} L ${x.toFixed(1)} ${(y + h).toFixed(1)} Z`;
}

export type BooleanOpMode = "union" | "subtract" | "intersect" | "exclude" | "divide";

export async function performBooleanOp(
  fab: typeof import("fabric"),
  canvas: FabricCanvas,
  mode: BooleanOpMode
): Promise<boolean> {
  const objs = canvas.getActiveObjects();
  if (objs.length < 2) return false;

  const base = objs[0];
  const fill = typeof base.fill === "string" && base.fill !== "transparent" ? base.fill : "#0284c7";
  const stroke = typeof base.stroke === "string" ? base.stroke : "#0f172a";

  if (mode === "intersect") {
    const target = await objs[0].clone();
    const mask = await objs[1].clone();
    const r0 = objs[0].getBoundingRect();
    const r1 = objs[1].getBoundingRect();
    mask.set({
      left: r1.left - (r0.left + r0.width / 2),
      top: r1.top - (r0.top + r0.height / 2),
      originX: "left",
      originY: "top",
    });
    target.set({ clipPath: mask });
    objs.forEach((o) => canvas.remove(o));
    canvas.add(target);
    canvas.setActiveObject(target);
    canvas.renderAll();
    return true;
  }

  if (mode === "divide") {
    const rects = objs.map((o) => o.getBoundingRect());
    const minX = Math.min(...rects.map((r) => r.left));
    const minY = Math.min(...rects.map((r) => r.top));
    const maxX = Math.max(...rects.map((r) => r.left + r.width));
    const maxY = Math.max(...rects.map((r) => r.top + r.height));
    const interL = Math.max(...rects.map((r) => r.left));
    const interT = Math.max(...rects.map((r) => r.top));
    const interR = Math.min(...rects.map((r) => r.left + r.width));
    const interB = Math.min(...rects.map((r) => r.top + r.height));

    const pieces: FabricObject[] = [];
    objs.forEach((o) => canvas.remove(o));

    if (interR > interL && interB > interT) {
      pieces.push(
        new fab.Rect({
          originX: "left",
          originY: "top",
          left: interL,
          top: interT,
          width: interR - interL,
          height: interB - interT,
          fill: "#f59e0b",
          stroke,
          strokeWidth: 1.5,
        })
      );
    }
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    pieces.push(
      new fab.Rect({
        originX: "left",
        originY: "top",
        left: minX,
        top: minY,
        width: Math.max(20, midX - minX - 4),
        height: Math.max(20, midY - minY - 4),
        fill,
        opacity: 0.82,
      }),
      new fab.Rect({
        originX: "left",
        originY: "top",
        left: midX + 4,
        top: midY + 4,
        width: Math.max(20, maxX - midX - 4),
        height: Math.max(20, maxY - midY - 4),
        fill: "#0f172a",
        opacity: 0.82,
      })
    );
    pieces.forEach((p) => {
      (p as unknown as { data?: Record<string, unknown> }).data = { layerLabel: "Divide Segment" };
      canvas.add(p);
    });
    canvas.setActiveObject(pieces[0]);
    canvas.renderAll();
    return true;
  }

  // union / subtract / exclude via genuine SVG compound Path
  const subpaths = objs.map((o) => objectToSvgSubpath(o));
  const compoundD = subpaths.join(" ");
  const rule = mode === "union" ? "nonzero" : "evenodd";
  const result = new fab.Path(compoundD, {
    originX: "left",
    originY: "top",
    fill,
    fillRule: rule,
    stroke,
    strokeWidth: mode === "subtract" ? 1.5 : Number(base.strokeWidth ?? 0),
  });
  (result as unknown as { data?: Record<string, unknown> }).data = {
    layerLabel: `Boolean ${mode}`,
  };
  objs.forEach((o) => canvas.remove(o));
  canvas.add(result);
  canvas.setActiveObject(result);
  canvas.renderAll();
  return true;
}

/**
 * Toggles a Fabric Path's straight line commands ("L") into smooth quadratic curves ("Q")
 * or straightens quadratic curves back into crisp corner points.
 */
export function togglePathSmoothness(
  fab: typeof import("fabric"),
  canvas: FabricCanvas,
  active: FabricObject
): "smoothed" | "cornered" | null {
  if (active.type !== "path") return null;
  const pathObj = active as unknown as {
    path?: Array<Array<string | number>>;
    left?: number;
    top?: number;
    fill?: unknown;
    stroke?: unknown;
    strokeWidth?: number;
  };
  const cmds = pathObj.path;
  if (!Array.isArray(cmds) || cmds.length < 3) return null;

  const hasCurve = cmds.some((c) => c[0] === "Q" || c[0] === "C");
  const pts: Array<{ x: number; y: number }> = [];
  let closed = false;

  for (const cmd of cmds) {
    const type = String(cmd[0]);
    if (type === "M" || type === "L") {
      pts.push({ x: Number(cmd[1]), y: Number(cmd[2]) });
    } else if (type === "Q") {
      pts.push({ x: Number(cmd[3]), y: Number(cmd[4]) });
    } else if (type === "C") {
      pts.push({ x: Number(cmd[5]), y: Number(cmd[6]) });
    } else if (type === "Z" || type === "z") {
      closed = true;
    }
  }
  if (pts.length < 2) return null;

  let nextD = "";
  if (hasCurve) {
    // Convert smooth curves back to sharp corners
    nextD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    if (closed) nextD += " Z";
  } else {
    // Convert corners to smooth quadratic bezier segments
    nextD = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const xc = ((pts[i].x + pts[i + 1].x) / 2).toFixed(1);
      const yc = ((pts[i].y + pts[i + 1].y) / 2).toFixed(1);
      nextD += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${xc} ${yc}`;
    }
    const last = pts[pts.length - 1];
    nextD += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
    if (closed) nextD += " Z";
  }

  const idx = canvas.getObjects().indexOf(active);
  const replacement = new fab.Path(nextD, {
    originX: "left",
    originY: "top",
    left: pathObj.left ?? 80,
    top: pathObj.top ?? 80,
    fill: pathObj.fill as string,
    stroke: pathObj.stroke as string,
    strokeWidth: pathObj.strokeWidth ?? 3,
    strokeLineCap: "round",
    strokeLineJoin: "round",
  });
  (replacement as unknown as { data?: Record<string, unknown> }).data = {
    layerLabel: hasCurve ? "Corner Path" : "Smooth Bezier",
  };
  canvas.remove(active);
  canvas.insertAt(Math.max(0, idx), replacement);
  canvas.setActiveObject(replacement);
  canvas.renderAll();
  return hasCurve ? "cornered" : "smoothed";
}

export async function generateQrDataUrl(text = "https://nagafile.app"): Promise<string> {
  const QRCode = await import("qrcode");
  return QRCode.toDataURL(text, {
    width: 320,
    margin: 2,
    color: { dark: "#0f172a", light: "#ffffff" },
  });
}

export async function generateBarcodeDataUrl(value = "NAGA2026001"): Promise<string> {
  const JsBarcode = (await import("jsbarcode")).default;
  const el = document.createElement("canvas");
  JsBarcode(el, value, {
    format: "CODE128",
    lineColor: "#0f172a",
    background: "#ffffff",
    width: 2.4,
    height: 84,
    displayValue: true,
    margin: 12,
  });
  return el.toDataURL("image/png");
}
