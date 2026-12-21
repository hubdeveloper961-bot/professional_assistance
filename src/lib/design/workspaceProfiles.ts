/**
 * Strict workspace isolation profiles for NagaFile Creative Design.
 * Every studio mode keeps its own dedicated export extension, default template,
 * visible toolset, and import guard so workspaces never leak across each other.
 */

import type { TemplatePresetId } from "./templateHydrator";

export type StudioWorkspaceId =
  | "poster"
  | "logo"
  | "flyer"
  | "banner"
  | "cards"
  | "frame"
  | "craft"
  | "wire";

export interface WorkspaceProfile {
  id: StudioWorkspaceId;
  label: string;
  shortLabel: string;
  description: string;
  saveExt: string;
  defaultPreset: TemplatePresetId;
  allowedPresets: TemplatePresetId[];
  primaryExports: Array<"png" | "jpg" | "webp" | "svg" | "pdf" | "print-sheet" | "nagawire" | "nwire-bundle" | "html-snapshot">;
  showToolRail: boolean;
  showAdjustments: boolean;
  showFlowCanvas: boolean;
  showInspectToggle: boolean;
  defaultLeftTab: "layers" | "stickers" | "brand" | "resize";
}

export const WORKSPACE_PROFILES: WorkspaceProfile[] = [
  {
    id: "poster",
    label: "Poster Studio",
    shortLabel: "Poster",
    description: "Grid-locked event, academic & campaign posters.",
    saveExt: ".nagaposter.json",
    defaultPreset: "poster",
    allowedPresets: ["poster", "event-poster", "invitation", "meme"],
    primaryExports: ["pdf", "png", "jpg", "print-sheet"],
    showToolRail: false,
    showAdjustments: false,
    showFlowCanvas: false,
    showInspectToggle: false,
    defaultLeftTab: "layers",
  },
  {
    id: "logo",
    label: "Logo Studio",
    shortLabel: "Logo",
    description: "Wordmarks, monograms, badges, emblems & geometric marks.",
    saveExt: ".nagalogo.json",
    defaultPreset: "logo",
    allowedPresets: ["logo", "business-card", "social-post"],
    primaryExports: ["svg", "png", "pdf", "webp"],
    showToolRail: false,
    showAdjustments: false,
    showFlowCanvas: false,
    showInspectToggle: false,
    defaultLeftTab: "layers",
  },
  {
    id: "flyer",
    label: "Flyer Studio",
    shortLabel: "Flyer",
    description: "Single A5/A4 flyers & print-shop multi-up sheets.",
    saveExt: ".nagaflyer.json",
    defaultPreset: "flyer",
    allowedPresets: ["flyer", "newsletter", "poster", "event-poster"],
    primaryExports: ["pdf", "print-sheet", "png", "jpg"],
    showToolRail: false,
    showAdjustments: false,
    showFlowCanvas: false,
    showInspectToggle: false,
    defaultLeftTab: "layers",
  },
  {
    id: "banner",
    label: "Banner Studio",
    shortLabel: "Banner",
    description: "Wide hero banners, YouTube thumbnails & social headers.",
    saveExt: ".nagabanner.json",
    defaultPreset: "banner",
    allowedPresets: ["banner", "pitch-slide", "youtube-thumb", "social-post", "whatsapp-status"],
    primaryExports: ["webp", "png", "jpg", "svg"],
    showToolRail: false,
    showAdjustments: false,
    showFlowCanvas: false,
    showInspectToggle: false,
    defaultLeftTab: "stickers",
  },
  {
    id: "cards",
    label: "Cards & Certificates",
    shortLabel: "Cards",
    description: "Business cards, ID cards, resumes & official certificates with cut guides.",
    saveExt: ".nagacard.json",
    defaultPreset: "business-card",
    allowedPresets: ["business-card", "id-card", "certificate", "resume-a4", "invitation"],
    primaryExports: ["pdf", "print-sheet", "png"],
    showToolRail: false,
    showAdjustments: false,
    showFlowCanvas: false,
    showInspectToggle: false,
    defaultLeftTab: "layers",
  },
  {
    id: "frame",
    label: "NagaFrame",
    shortLabel: "NagaFrame",
    description: "Rapid layouts, templates, Magic Resize, Brand Kit & print sheets.",
    saveExt: ".nagaframe.json",
    defaultPreset: "social-post",
    allowedPresets: ["social-post", "whatsapp-status", "youtube-thumb", "pitch-slide", "collage", "meme", "poster", "event-poster", "logo", "flyer", "newsletter", "resume-a4", "banner"],
    primaryExports: ["png", "jpg", "webp", "pdf", "print-sheet", "svg"],
    showToolRail: false,
    showAdjustments: false,
    showFlowCanvas: false,
    showInspectToggle: false,
    defaultLeftTab: "resize",
  },
  {
    id: "craft",
    label: "NagaCraft",
    shortLabel: "NagaCraft",
    description: "Pure pixel & layer engine: blend modes, masks, brush/clone/heal & filters.",
    saveExt: ".nagacraft.json",
    defaultPreset: "poster",
    allowedPresets: ["poster", "event-poster", "logo", "flyer", "newsletter", "resume-a4", "pitch-slide", "banner", "business-card", "id-card", "certificate", "invitation", "social-post", "whatsapp-status", "youtube-thumb", "meme", "collage"],
    primaryExports: ["png", "jpg", "webp", "svg", "pdf"],
    showToolRail: true,
    showAdjustments: true,
    showFlowCanvas: false,
    showInspectToggle: true,
    defaultLeftTab: "layers",
  },
  {
    id: "wire",
    label: "NagaWire",
    shortLabel: "NagaWire",
    description: "Auto-Layout, multi-screen UI wiring, live motion preview, Dev Inspect & device playback.",
    saveExt: ".nagawire",
    defaultPreset: "ui-mobile-flow",
    allowedPresets: ["ui-mobile-flow", "ui-watch"],
    primaryExports: ["nagawire", "nwire-bundle", "html-snapshot", "svg", "png", "pdf"],
    showToolRail: false,
    showAdjustments: false,
    showFlowCanvas: true,
    showInspectToggle: true,
    defaultLeftTab: "layers",
  },
];

export function getWorkspaceProfile(id: StudioWorkspaceId): WorkspaceProfile {
  return WORKSPACE_PROFILES.find((p) => p.id === id) ?? WORKSPACE_PROFILES[5];
}
