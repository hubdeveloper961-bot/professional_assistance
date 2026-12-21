"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Layers, LayoutTemplate, Network, Play, Share2, SquarePen } from "lucide-react";
import { NagaDesignStudio } from "@/components/NagaDesignStudio";
import { NagaDiagramStudio } from "@/components/NagaDiagramStudio";
import type { StudioWorkspaceId } from "@/src/lib/design/workspaceProfiles";
import type { DiagramTypeId } from "@/src/lib/diagrams/diagramSchemas";

export type UnifiedStudioTab = "frame" | "craft" | "wire" | "diagram";

const FRAME_SUB_MODES: Array<{ id: StudioWorkspaceId; label: string; ext: string }> = [
  { id: "frame", label: "NagaFrame", ext: ".nagaframe.json" },
  { id: "poster", label: "Posters (22+)", ext: ".nagaposter.json" },
  { id: "logo", label: "Logos (22+)", ext: ".nagalogo.json" },
  { id: "banner", label: "Banners (22+)", ext: ".nagabanner.json" },
  { id: "flyer", label: "Flyers", ext: ".nagaflyer.json" },
  { id: "cards", label: "Cards & Certificates", ext: ".nagacard.json" },
];

const UNIFIED_TABS: Array<{
  id: UnifiedStudioTab;
  label: string;
  desc: string;
  icon: typeof LayoutTemplate;
}> = [
  { id: "frame", label: "NagaFrame", desc: "Flyers, Posters, Banners, Cards, Resize & Brand Kit", icon: LayoutTemplate },
  { id: "craft", label: "NagaCraft", desc: "Layers, Masks, Blend Modes, Brush/Clone & Adjustments", icon: Layers },
  { id: "wire", label: "NagaWire", desc: "Screen-to-Screen Flow Wiring & Device Shells", icon: Share2 },
  { id: "diagram", label: "NagaDiagram", desc: "Use Case, ERD, UML, Flowchart, DFD, IPO, BPMN & Engineering", icon: Network },
];

const VALID_DIAGRAM_HASHES: DiagramTypeId[] = [
  "flowchart",
  "erd",
  "uml",
  "usecase",
  "dfd",
  "ipo",
  "swimlane",
  "engineering",
];

function tabFromWorkspace(ws?: StudioWorkspaceId): UnifiedStudioTab {
  if (ws === "wire") return "wire";
  if (ws === "craft") return "craft";
  if (ws === "frame" || ws === "poster" || ws === "logo" || ws === "flyer" || ws === "banner" || ws === "cards") return "frame";
  return "craft";
}

function normalizeDiagramParam(raw: string | null | undefined): DiagramTypeId | undefined {
  if (!raw) return undefined;
  const clean = raw.trim().toLowerCase().replace(/_/g, "-");
  if (clean === "use-case" || clean === "usecase") return "usecase";
  if (VALID_DIAGRAM_HASHES.includes(clean as DiagramTypeId)) return clean as DiagramTypeId;
  return undefined;
}

export function NagaUnifiedStudio({
  onNotify = () => {},
  initialTab,
  initialWorkspace,
  initialDiagramType,
}: {
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
  initialTab?: UnifiedStudioTab;
  initialWorkspace?: StudioWorkspaceId;
  initialDiagramType?: DiagramTypeId;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab")?.toLowerCase() ?? null;
  const presetParam = searchParams.get("preset")?.toLowerCase() ?? null;
  const stencilParam = searchParams.get("stencil")?.toLowerCase() ?? null;

  const diagramFromParams =
    normalizeDiagramParam(tabParam) ??
    normalizeDiagramParam(presetParam) ??
    normalizeDiagramParam(stencilParam) ??
    initialDiagramType;

  const resolvedStartTab: UnifiedStudioTab =
    tabParam === "frame" || tabParam === "craft" || tabParam === "wire" || tabParam === "diagram"
      ? tabParam
      : diagramFromParams
        ? "diagram"
        : initialTab ?? tabFromWorkspace(initialWorkspace);

  const [activeTab, setActiveTab] = useState<UnifiedStudioTab>(resolvedStartTab);
  const [frameSubMode, setFrameSubMode] = useState<StudioWorkspaceId>(() => {
    if (presetParam && ["frame", "poster", "logo", "flyer", "banner", "cards"].includes(presetParam)) {
      return presetParam as StudioWorkspaceId;
    }
    return initialWorkspace && ["frame", "poster", "logo", "flyer", "banner", "cards"].includes(initialWorkspace)
      ? initialWorkspace
      : "frame";
  });
  const [studioMode, setStudioMode] = useState<"edit" | "prototype">("edit");
  const [protoOpenSignal, setProtoOpenSignal] = useState(0);
  const [diagramInitType, setDiagramInitType] = useState<DiagramTypeId | undefined>(diagramFromParams);

  // Live URL-to-state sync for ?tab=, ?preset=, ?stencil=, and #hash
  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.replace(/^#/, "").toLowerCase();
      const paramDiag =
        normalizeDiagramParam(tabParam) ??
        normalizeDiagramParam(presetParam) ??
        normalizeDiagramParam(stencilParam) ??
        normalizeDiagramParam(hash);

      if (tabParam === "frame" || tabParam === "craft" || tabParam === "wire" || tabParam === "diagram") {
        setActiveTab(tabParam);
        if (tabParam === "frame") {
          const sub =
            presetParam && ["frame", "poster", "logo", "flyer", "banner", "cards"].includes(presetParam)
              ? presetParam
              : ["frame", "poster", "logo", "flyer", "banner", "cards"].includes(hash)
                ? hash
                : undefined;
          if (sub) setFrameSubMode(sub as StudioWorkspaceId);
        }
        if (tabParam === "diagram" && paramDiag) {
          setDiagramInitType(paramDiag);
        }
        return;
      }

      if (paramDiag || hash === "diagram" || initialTab === "diagram") {
        setActiveTab("diagram");
        if (paramDiag) setDiagramInitType(paramDiag);
        else if (initialDiagramType) setDiagramInitType(initialDiagramType);
      } else if (hash === "wire" || hash === "prototype") {
        setActiveTab("wire");
      } else if (hash === "craft") {
        setActiveTab("craft");
      } else if (["frame", "poster", "logo", "flyer", "banner", "cards"].includes(hash)) {
        setActiveTab("frame");
        setFrameSubMode(hash as StudioWorkspaceId);
      }
    };
    const raf = window.requestAnimationFrame(sync);
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, [tabParam, presetParam, stencilParam, initialTab, initialDiagramType]);

  const handleSelectTab = (next: UnifiedStudioTab) => {
    setActiveTab(next);
    if (next === "diagram") setStudioMode("edit");
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", next);
      router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
    } catch {
      // ignore navigation errors in static contexts
    }
  };

  const handleToggleStudioMode = (nextMode: "edit" | "prototype") => {
    if (nextMode === "prototype") {
      if (activeTab === "diagram") {
        setActiveTab("wire");
      }
      setStudioMode("prototype");
      setProtoOpenSignal((c) => c + 1);
    } else {
      setStudioMode("edit");
    }
  };

  const currentDesignWorkspace: StudioWorkspaceId =
    activeTab === "wire" ? "wire" : activeTab === "craft" ? "craft" : frameSubMode;

  return (
    <div className="space-y-4">
      {/* SINGLE UNIFIED TOP SWITCHER + EDIT / PROTOTYPE TOGGLE */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* 4-Suite Single Top Switcher */}
          <div role="tablist" aria-label="Unified Studio Suite" className="flex flex-wrap items-center gap-1.5">
            {UNIFIED_TABS.map((tab) => {
              const Icon = tab.icon;
              const isAct = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isAct}
                  type="button"
                  title={tab.desc}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isAct
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Built-In Edit <-> Prototype Toggle Inside the Same Shell */}
          <div className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => handleToggleStudioMode("edit")}
              className={`inline-flex min-h-8 items-center gap-1 rounded-md px-2.5 font-semibold whitespace-nowrap shrink-0 ${
                studioMode === "edit"
                  ? "bg-[var(--ink)] text-[var(--canvas)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              <SquarePen className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => handleToggleStudioMode("prototype")}
              className={`inline-flex min-h-8 items-center gap-1 rounded-md px-2.5 font-semibold whitespace-nowrap shrink-0 ${
                studioMode === "prototype"
                  ? "bg-emerald-700 text-white"
                  : "text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10"
              }`}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Prototype
            </button>
          </div>
        </div>

        {/* 3-Step Flow + Isolated Save Format Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[var(--ink-secondary)]">
            <span><strong className="text-[var(--ink)]">1.</strong> Upload / Template</span>
            <span className="text-[var(--ink-muted)]">·</span>
            <span><strong className="text-[var(--ink)]">2.</strong> Edit / Wire / Preset</span>
            <span className="text-[var(--ink-muted)]">·</span>
            <span><strong className="text-[var(--ink)]">3.</strong> Preview & Export</span>
          </div>

          {activeTab === "frame" ? (
            <div className="flex flex-wrap items-center gap-1">
              {FRAME_SUB_MODES.map((sm) => (
                <button
                  key={sm.id}
                  type="button"
                  onClick={() => setFrameSubMode(sm.id)}
                  title={`Save format: ${sm.ext}`}
                  className={`min-h-7 rounded-md border px-2 text-[11px] font-medium whitespace-nowrap ${
                    frameSubMode === sm.id
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                      : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {sm.label}
                </button>
              ))}
            </div>
          ) : (
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">
              {activeTab === "craft"
                ? "Isolated export: .nagacraft.json"
                : activeTab === "wire"
                  ? "Primary export: .nagawire · .nwire-bundle.json"
                  : "Isolated export: .nagadiagram.json · Mermaid"}
            </span>
          )}
        </div>
      </div>

      {/* Render Active Workspace Inside the Same Unified Shell */}
      {activeTab === "diagram" ? (
        <NagaDiagramStudio
          onNotify={onNotify}
          embeddedInUnified
          initialDiagramType={diagramInitType}
        />
      ) : (
        <NagaDesignStudio
          onNotify={onNotify}
          initialWorkspace={currentDesignWorkspace}
          embeddedInUnified
          protoTriggerCount={protoOpenSignal}
          onProtoClosed={() => setStudioMode("edit")}
        />
      )}
    </div>
  );
}
