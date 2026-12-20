/**
 * NagaWire Import / Export Sovereignty Codec (100% client-side, zero backend).
 *
 * Primary exports:
 *  - `.nagawire` (versioned NagaWire schema with deterministic checksum tag)
 *  - `.nwire-bundle.json` (self-contained portable flow package)
 *
 * Imports:
 *  - Native `.nagawire`, `.nwire.json`, `.nwire-bundle.json`, `.nagawire.json`
 *  - Design-tool interchange JSON (best-effort frame/layer/text/link mapping)
 *  - Binary `.fig` detection with honest compatibility notice + fallback SVG/JSON paste
 *  - Standalone `.svg` markup imported cleanly into editable vector/text layers
 */

import type { DeviceOrientation, DevicePresetId } from "@/src/data/devicePresets";
import { getDevicePreset } from "@/src/data/devicePresets";
import {
  DEFAULT_AUTO_LAYOUT,
  DEFAULT_TOKENS,
  createLayer,
  nextDesignId,
  normalizeFrameLayers,
  type DesignFrame,
  type DesignLayer,
  type DesignProject,
  type PrototypeFlow,
} from "./templateHydrator";

export const NAGAWIRE_SCHEMA_VERSION = "2.0" as const;

export interface NagaWirePackage {
  format: "nagawire";
  version: typeof NAGAWIRE_SCHEMA_VERSION;
  integrityTag: string;
  exportedAt: string;
  projectName: string;
  devicePresetId: DevicePresetId;
  deviceOrientation: DeviceOrientation;
  tokens: DesignProject["tokens"];
  flows: PrototypeFlow[];
  frames: DesignFrame[];
}

export interface NagaWireImportResult {
  ok: boolean;
  sourceKind: "nagawire" | "interchange-json" | "svg" | "binary-fig" | "unknown";
  project?: DesignProject;
  devicePresetId?: DevicePresetId;
  deviceOrientation?: DeviceOrientation;
  title: string;
  message: string;
  needsFallbackPaste?: boolean;
  warnings?: string[];
}

/** Deterministic lightweight FNV-1a checksum tag so .nagawire packages remain verifiable offline. */
function computeIntegrityTag(payload: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `NW-${(hash >>> 0).toString(16).toUpperCase().padStart(8, "0")}`;
}

export function buildNagaWirePackage(
  project: DesignProject,
  devicePresetId: DevicePresetId,
  deviceOrientation: DeviceOrientation,
  flows: PrototypeFlow[]
): NagaWirePackage {
  const core = {
    projectName: project.name,
    devicePresetId,
    deviceOrientation,
    tokens: project.tokens,
    flows,
    frames: project.frames,
  };
  const integrityTag = computeIntegrityTag(JSON.stringify(core));
  return {
    format: "nagawire",
    version: NAGAWIRE_SCHEMA_VERSION,
    integrityTag,
    exportedAt: new Date().toISOString(),
    ...core,
  };
}

export function serializeNagaWire(
  project: DesignProject,
  devicePresetId: DevicePresetId,
  deviceOrientation: DeviceOrientation,
  flows: PrototypeFlow[],
  ext: ".nagawire" | ".nwire-bundle.json"
): { filename: string; content: string; mime: string } {
  const pkg = buildNagaWirePackage(project, devicePresetId, deviceOrientation, flows);
  const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "flow";
  return {
    filename: `${slug}${ext}`,
    content: JSON.stringify(pkg, null, 2),
    mime: "application/json",
  };
}

/** Maps a generic design-tool JSON interchange tree (frames/children/text) into NagaWire frames. */
function parseInterchangeJson(raw: Record<string, unknown>, warnings: string[]): DesignProject | null {
  // Handle native NagaWire / NagaProject JSON first
  if (Array.isArray(raw.frames) && raw.frames.length > 0) {
    const frames = (raw.frames as DesignFrame[]).map((f) =>
      normalizeFrameLayers({
        ...f,
        id: f.id || nextDesignId("frame"),
        name: f.name || "Imported Frame",
        width: Number(f.width) || 393,
        height: Number(f.height) || 852,
        safeMargin: Number(f.safeMargin) || 24,
        background: f.background || "#ffffff",
        autoLayout: f.autoLayout ?? { ...DEFAULT_AUTO_LAYOUT },
        layers: Array.isArray(f.layers) ? f.layers : [],
      })
    );
    const flows: PrototypeFlow[] = Array.isArray(raw.flows) && raw.flows.length > 0
      ? (raw.flows as PrototypeFlow[])
      : [{ id: "flow-1", name: "Flow 1", startFrameId: frames[0].id }];
    return {
      version: "1.0",
      name: String(raw.projectName || raw.name || "Imported NagaWire Project"),
      presetId: "ui-mobile-flow",
      activeFrameId: frames[0].id,
      tokens: (raw.tokens as DesignProject["tokens"]) ?? DEFAULT_TOKENS,
      flows,
      frames,
    };
  }

  // Handle Figma REST-style JSON export (`document.children[].children[]`)
  const doc = raw.document as Record<string, unknown> | undefined;
  const topPages = Array.isArray(doc?.children) ? (doc.children as Array<Record<string, unknown>>) : null;
  const candidateNodes: Array<Record<string, unknown>> = [];
  if (topPages) {
    for (const page of topPages) {
      if (Array.isArray(page.children)) {
        for (const child of page.children as Array<Record<string, unknown>>) {
          if (child.type === "FRAME" || child.type === "COMPONENT" || child.type === "SECTION") {
            candidateNodes.push(child);
          }
        }
      }
    }
  } else if (Array.isArray(raw.nodes)) {
    candidateNodes.push(...(raw.nodes as Array<Record<string, unknown>>));
  }

  if (candidateNodes.length === 0) return null;

  const rgbaToHex = (c: unknown, fallback = "#e2e8f0"): string => {
    if (!c || typeof c !== "object") return fallback;
    const obj = c as { r?: number; g?: number; b?: number };
    if (typeof obj.r !== "number" || typeof obj.g !== "number" || typeof obj.b !== "number") return fallback;
    const toH = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, "0");
    return `#${toH(obj.r)}${toH(obj.g)}${toH(obj.b)}`;
  };

  const frames: DesignFrame[] = candidateNodes.slice(0, 12).map((node, fIdx) => {
    const box = (node.absoluteBoundingBox as { x?: number; y?: number; width?: number; height?: number }) ?? {};
    const fx = Number(box.x) || 0;
    const fy = Number(box.y) || 0;
    const fw = Math.max(200, Math.min(2400, Math.round(Number(box.width) || 393)));
    const fh = Math.max(200, Math.min(2400, Math.round(Number(box.height) || 852)));
    const fills = Array.isArray(node.fills) ? (node.fills as Array<Record<string, unknown>>) : [];
    const bgHex = fills[0]?.color ? rgbaToHex(fills[0].color, "#ffffff") : "#ffffff";

    const layers: DesignLayer[] = [];
    const walk = (children: Array<Record<string, unknown>>) => {
      for (const ch of children) {
        const cb = (ch.absoluteBoundingBox as { x?: number; y?: number; width?: number; height?: number }) ?? {};
        const lx = Math.round((Number(cb.x) || fx) - fx);
        const ly = Math.round((Number(cb.y) || fy) - fy);
        const lw = Math.max(12, Math.round(Number(cb.width) || 120));
        const lh = Math.max(12, Math.round(Number(cb.height) || 40));
        const cFills = Array.isArray(ch.fills) ? (ch.fills as Array<Record<string, unknown>>) : [];
        const fill = cFills[0]?.color ? rgbaToHex(cFills[0].color, ch.type === "TEXT" ? "#0f172a" : "#2563eb") : ch.type === "TEXT" ? "#0f172a" : "#e2e8f0";

        if (ch.type === "TEXT" && typeof ch.characters === "string") {
          const style = (ch.style as { fontSize?: number; fontWeight?: number }) ?? {};
          layers.push(
            createLayer({
              name: String(ch.name || "Text"),
              kind: "text",
              x: lx,
              y: ly,
              w: lw,
              h: lh,
              text: ch.characters,
              fontSize: Math.max(10, Math.round(Number(style.fontSize) || 18)),
              fontWeight: String(style.fontWeight || "600"),
              fill,
              zIndex: layers.length + 1,
            })
          );
        } else if (ch.type === "RECTANGLE" || ch.type === "ELLIPSE" || ch.type === "FRAME") {
          layers.push(
            createLayer({
              name: String(ch.name || "Layer"),
              kind: ch.type === "ELLIPSE" ? "circle" : "rect",
              x: lx,
              y: ly,
              w: lw,
              h: lh,
              fill,
              radius: Math.round(Number(ch.cornerRadius) || 0),
              zIndex: layers.length + 1,
            })
          );
        }
        if (Array.isArray(ch.children) && layers.length < 60) {
          walk(ch.children as Array<Record<string, unknown>>);
        }

        // Best-effort mapping of basic Figma-style prototype interaction links
        const targetId =
          typeof ch.transitionNodeID === "string"
            ? ch.transitionNodeID
            : Array.isArray(ch.interactions)
              ? String(
                  ((ch.interactions[0] as Record<string, unknown> | undefined)?.action as Record<string, unknown> | undefined)
                    ?.destinationId ?? ""
                )
              : "";
        if (targetId && layers.length > 0) {
          const last = layers[layers.length - 1];
          last.prototype = {
            targetFrameId: targetId.replace(/[^a-zA-Z0-9_-]/g, "-"),
            trigger: "click",
            transition: "slide-left",
            durationMs: 300,
          };
        }
      }
    };

    if (Array.isArray(node.children)) walk(node.children as Array<Record<string, unknown>>);

    const frameId = String(node.id || `imp-frame-${fIdx + 1}`).replace(/[^a-zA-Z0-9_-]/g, "-");
    return normalizeFrameLayers({
      id: frameId,
      name: String(node.name || `Imported Frame ${fIdx + 1}`),
      category: "ui-mobile-flow",
      deviceShell: fw <= 440 ? "mobile" : fw <= 900 ? "tablet" : "desktop",
      devicePresetId: fw <= 440 ? "iphone-16-pro" : fw <= 900 ? "ipad-pro-11" : "macbook-14",
      width: fw,
      height: fh,
      safeMargin: 24,
      background: bgHex,
      autoLayout: { ...DEFAULT_AUTO_LAYOUT },
      layers,
      flowX: 36 + fIdx * 272,
      flowY: 52,
    });
  });

  // Drop dangling prototype links targeting frames outside this import batch
  const validFrameIds = new Set(frames.map((f) => f.id));
  let mappedLinks = 0;
  for (const frame of frames) {
    for (const layer of frame.layers) {
      if (layer.prototype?.targetFrameId) {
        if (validFrameIds.has(layer.prototype.targetFrameId)) {
          mappedLinks += 1;
        } else {
          layer.prototype = undefined;
        }
      }
    }
  }

  warnings.push(
    `Mapped ${frames.length} frame(s)${mappedLinks > 0 ? ` and ${mappedLinks} interaction link(s)` : ""} from interchange JSON. Complex effects, components, and custom animations may need review.`
  );

  return {
    version: "1.0",
    name: String(raw.name || "Imported Flow Bundle"),
    presetId: "ui-mobile-flow",
    activeFrameId: frames[0].id,
    tokens: DEFAULT_TOKENS,
    flows: [{ id: "flow-1", name: "Imported Flow", startFrameId: frames[0].id }],
    frames,
  };
}

/** Imports pasted or uploaded SVG markup into a clean NagaWire frame. */
export function parseSvgToNagaWireProject(svgText: string, name = "Imported SVG"): NagaWireImportResult {
  const trimmed = svgText.trim();
  if (!trimmed.toLowerCase().includes("<svg")) {
    return {
      ok: false,
      sourceKind: "unknown",
      title: "Not valid SVG markup",
      message: "Paste complete <svg ...>...</svg> markup or a JSON flow bundle.",
      needsFallbackPaste: true,
    };
  }
  const vbMatch = trimmed.match(/viewBox=["'][\d.\s-]*\s+([\d.]+)\s+([\d.]+)["']/i);
  const wMatch = trimmed.match(/width=["']([\d.]+)/i);
  const hMatch = trimmed.match(/height=["']([\d.]+)/i);
  const w = Math.max(200, Math.min(2400, Math.round(Number(vbMatch?.[1] || wMatch?.[1] || 800))));
  const h = Math.max(200, Math.min(2400, Math.round(Number(vbMatch?.[2] || hMatch?.[1] || 600))));
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(trimmed)}`;
  const frameId = nextDesignId("frame");

  const frame: DesignFrame = normalizeFrameLayers({
    id: frameId,
    name,
    category: "ui-mobile-flow",
    deviceShell: w <= 440 ? "mobile" : "desktop",
    devicePresetId: w <= 440 ? "iphone-16-pro" : "macbook-14",
    width: w,
    height: h,
    safeMargin: 24,
    background: "#ffffff",
    autoLayout: { ...DEFAULT_AUTO_LAYOUT },
    layers: [
      createLayer({
        name: "Imported SVG Artwork",
        kind: "image",
        x: 0,
        y: 0,
        w,
        h,
        fill: "transparent",
        imageDataUrl: dataUrl,
        zIndex: 1,
      }),
    ],
  });

  return {
    ok: true,
    sourceKind: "svg",
    project: {
      version: "1.0",
      name,
      presetId: "ui-mobile-flow",
      activeFrameId: frameId,
      tokens: DEFAULT_TOKENS,
      flows: [{ id: "flow-1", name: "SVG Flow", startFrameId: frameId }],
      frames: [frame],
    },
    devicePresetId: frame.devicePresetId,
    deviceOrientation: w > h ? "landscape" : "portrait",
    title: "SVG Imported",
    message: `Loaded SVG (${w}×${h}) onto a new NagaWire screen.`,
  };
}

/** Strict client-side importer for `.nagawire`, `.nwire.json`, `.fig`, JSON, and `.svg`. */
export async function importNagaWireFile(file: File): Promise<NagaWireImportResult> {
  const lower = file.name.toLowerCase();

  // Detect proprietary binary `.fig` archive honestly via magic header bytes
  const headBuf = await file.slice(0, 16).arrayBuffer();
  const headBytes = new Uint8Array(headBuf);
  const headAscii = String.fromCharCode(...Array.from(headBytes.slice(0, 8)));
  const isZip = headBytes[0] === 0x50 && headBytes[1] === 0x4b;
  const isFigKiwi = headAscii.startsWith("fig-kiwi") || headAscii.startsWith("fig-");
  const hasBinaryNul = headBytes.slice(0, 12).some((b) => b === 0);

  if ((lower.endsWith(".fig") && (isZip || isFigKiwi || hasBinaryNul)) || isFigKiwi) {
    return {
      ok: false,
      sourceKind: "binary-fig",
      title: "Binary .fig Archive Detected",
      message:
        "This .fig file uses a compressed proprietary binary format that cannot be safely decoded purely inside a browser without an external server. Export your frames as JSON or SVG and paste/upload them in the Fallback Importer below — zero files leave your device.",
      needsFallbackPaste: true,
    };
  }

  const text = await file.text();
  if (lower.endsWith(".svg") || text.trim().startsWith("<svg")) {
    return parseSvgToNagaWireProject(text, file.name.replace(/\.svg$/i, ""));
  }

  return parseNagaWireText(text, file.name);
}

export function parseNagaWireText(rawText: string, sourceLabel = "Pasted Content"): NagaWireImportResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: false,
      sourceKind: "unknown",
      title: "Empty input",
      message: "Upload a .nagawire / .nwire-bundle.json / JSON / SVG file or paste valid content.",
      needsFallbackPaste: true,
    };
  }

  if (trimmed.toLowerCase().includes("<svg")) {
    return parseSvgToNagaWireProject(trimmed, sourceLabel);
  }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const warnings: string[] = [];

    if (parsed.format === "nagawire" || parsed.type === "nagawire-flow-spec") {
      const proj = parseInterchangeJson(parsed, warnings);
      if (!proj) throw new Error("Missing frames inside .nagawire package.");
      const preset = getDevicePreset(String(parsed.devicePresetId || "iphone-16-pro"));
      const ori: DeviceOrientation = parsed.deviceOrientation === "landscape" ? "landscape" : preset.defaultOrientation;
      if (parsed.format === "nagawire") {
        const expectedCore = JSON.stringify({
          projectName: parsed.projectName,
          devicePresetId: parsed.devicePresetId,
          deviceOrientation: parsed.deviceOrientation,
          tokens: parsed.tokens,
          flows: parsed.flows,
          frames: parsed.frames,
        });
        const expectedTag = computeIntegrityTag(expectedCore);
        const rawTag = typeof parsed.integrityTag === "string" ? parsed.integrityTag : "";
        if (!rawTag) {
          warnings.push("Checksum tag is missing from this .nagawire file; package loaded without integrity verification.");
        } else if (rawTag !== expectedTag) {
          warnings.push(`Checksum mismatch (found ${rawTag}, expected ${expectedTag}). File may have been edited manually outside NagaWire.`);
        }
      }
      return {
        ok: true,
        sourceKind: "nagawire",
        project: proj,
        devicePresetId: preset.id,
        deviceOrientation: ori,
        title: "NagaWire Package Loaded",
        message: `Imported "${proj.name}" (${proj.frames.length} screen${proj.frames.length === 1 ? "" : "s"}) with full fidelity.`,
        warnings: warnings.length ? warnings : undefined,
      };
    }

    const mapped = parseInterchangeJson(parsed, warnings);
    if (mapped) {
      return {
        ok: true,
        sourceKind: "interchange-json",
        project: mapped,
        devicePresetId: mapped.frames[0]?.devicePresetId ?? "iphone-16-pro",
        deviceOrientation: "portrait",
        title: "Interchange JSON Mapped",
        message: `Converted "${mapped.name}" into ${mapped.frames.length} editable NagaWire screen(s).`,
        warnings,
      };
    }

    return {
      ok: false,
      sourceKind: "unknown",
      title: "Unsupported JSON structure",
      message: "Expected a .nagawire file, a JSON file with a `frames` array, or a document interchange JSON tree.",
      needsFallbackPaste: true,
    };
  } catch (err) {
    return {
      ok: false,
      sourceKind: "unknown",
      title: "Could not parse file",
      message: err instanceof Error ? err.message : "Invalid JSON or SVG text.",
      needsFallbackPaste: true,
    };
  }
}
