"use client";

import { useMemo, useState } from "react";
import { BookmarkPlus, Copy, LayoutGrid, Search, Trash2, X } from "lucide-react";
import {
  ALL_CREATIVE_TEMPLATES,
  CREATIVE_CATEGORY_COUNTS,
  type CreativeCategoryId,
  type CreativeTemplateDef,
  type CustomSavedTemplate,
} from "@/src/data/creativeTemplates";
import type { DesignProject } from "@/src/lib/design/templateHydrator";

export type GalleryTab = "all" | CreativeCategoryId | "saved";

interface CreativeTemplateGalleryProps {
  open: boolean;
  onClose: () => void;
  defaultTab?: GalleryTab;
  activeProjectName?: string;
  customTemplates: CustomSavedTemplate[];
  onUseTemplate: (project: DesignProject, label: string, cloneMode: boolean, category: CreativeCategoryId) => void;
  onSaveCurrentTemplate: (name: string, category: CreativeCategoryId) => void;
  onDeleteCustomTemplate: (id: string) => void;
}

function TemplateMiniPreview({ tpl }: { tpl: CreativeTemplateDef }) {
  const isPoster = tpl.category === "poster";
  const isLogo = tpl.category === "logo";
  const isLight =
    tpl.bg.toLowerCase() === "#ffffff" ||
    tpl.bg.toLowerCase() === "#f8fafc" ||
    tpl.bg.toLowerCase() === "#f4f4f5" ||
    tpl.bg.toLowerCase() === "#faf8f5" ||
    tpl.bg.toLowerCase() === "#fafaf9" ||
    tpl.bg.toLowerCase() === "#faf6f0" ||
    tpl.bg.toLowerCase() === "#f8f7f4" ||
    tpl.bg.toLowerCase() === "#ecfdf5" ||
    tpl.bg.toLowerCase() === "#f0fdf4" ||
    tpl.bg.toLowerCase() === "#f0fdfa" ||
    tpl.bg.toLowerCase() === "#eff6ff" ||
    tpl.bg.toLowerCase() === "#fefce8";

  const bgStyle = tpl.bgGradient
    ? `linear-gradient(${tpl.bgGradient.angle}deg, ${tpl.bgGradient.from}, ${tpl.bgGradient.to})`
    : tpl.bg;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-lg border ${
        isLight ? "border-zinc-200" : "border-white/10"
      } ${isPoster ? "aspect-[2/3] max-h-44" : isLogo ? "aspect-square max-h-36" : "aspect-[16/7]"}`}
      style={{ background: bgStyle }}
    >
      {/* Top accent strip */}
      <div className="h-1.5 w-full" style={{ backgroundColor: tpl.accent }} />

      {isLogo ? (
        <div className="flex h-[calc(100%-6px)] flex-col items-center justify-center gap-1.5 px-3 text-center">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-extrabold tracking-tight"
            style={{
              backgroundColor: tpl.accent === "#ffffff" ? tpl.ink : tpl.accent,
              color: tpl.accent === "#facc15" || tpl.accent === "#38bdf8" || tpl.accent === "#ffffff" ? "#09090b" : "#ffffff",
            }}
          >
            {tpl.previewSubtitle.slice(0, 3)}
          </div>
          <p
            className="max-w-full truncate text-[10px] font-extrabold tracking-[0.14em]"
            style={{ color: tpl.ink }}
          >
            {tpl.previewTitle}
          </p>
        </div>
      ) : isPoster ? (
        <div className="flex h-[calc(100%-6px)] flex-col justify-between p-3">
          <div className="space-y-1">
            <p className="truncate text-[8px] font-bold tracking-[0.14em] opacity-70" style={{ color: tpl.ink }}>
              {tpl.previewSubtitle}
            </p>
            <p
              className="line-clamp-3 text-xs font-extrabold leading-tight"
              style={{ color: tpl.ink, overflowWrap: "anywhere" }}
            >
              {tpl.previewTitle}
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="h-10 rounded-md opacity-20" style={{ backgroundColor: tpl.ink }} />
            <div className="flex items-center justify-between gap-2">
              <div className="h-1.5 w-14 rounded-full opacity-35" style={{ backgroundColor: tpl.ink }} />
              <div className="h-4 w-12 rounded" style={{ backgroundColor: tpl.accent }} />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex h-[calc(100%-6px)] items-center justify-between gap-3 px-3.5 py-2">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate text-[8px] font-bold tracking-[0.14em] opacity-70" style={{ color: tpl.ink }}>
              {tpl.previewSubtitle}
            </p>
            <p
              className="line-clamp-2 text-[11px] font-extrabold leading-tight"
              style={{ color: tpl.ink, overflowWrap: "anywhere" }}
            >
              {tpl.previewTitle}
            </p>
          </div>
          <div
            className="h-6 w-12 shrink-0 rounded-md"
            style={{ backgroundColor: tpl.accent }}
          />
        </div>
      )}
    </div>
  );
}

export function CreativeTemplateGallery({
  open,
  onClose,
  defaultTab = "all",
  activeProjectName,
  customTemplates,
  onUseTemplate,
  onSaveCurrentTemplate,
  onDeleteCustomTemplate,
}: CreativeTemplateGalleryProps) {
  const [tab, setTab] = useState<GalleryTab>(defaultTab);
  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [saveName, setSaveName] = useState("");
  const [saveCategory, setSaveCategory] = useState<CreativeCategoryId>(
    defaultTab === "logo" || defaultTab === "banner" ? defaultTab : "poster"
  );

  const availableTags = useMemo(() => {
    const base =
      tab === "all" || tab === "saved"
        ? ALL_CREATIVE_TEMPLATES
        : ALL_CREATIVE_TEMPLATES.filter((t) => t.category === tab);
    const set = new Set<string>();
    base.forEach((t) => set.add(t.subcategory));
    return ["all", ...Array.from(set)];
  }, [tab]);

  const filteredBuiltIn = useMemo(() => {
    if (tab === "saved") return [];
    const q = query.trim().toLowerCase();
    return ALL_CREATIVE_TEMPLATES.filter((t) => {
      if (tab !== "all" && t.category !== tab) return false;
      if (tagFilter !== "all" && t.subcategory !== tagFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.subcategory.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tags.some((tg) => tg.toLowerCase().includes(q))
      );
    });
  }, [tab, query, tagFilter]);

  const filteredSaved = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customTemplates.filter((item) => {
      if (tab !== "saved" && tab !== "all" && item.category !== tab) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [customTemplates, tab, query]);

  if (!open) return null;

  const tabs: Array<{ id: GalleryTab; label: string; count: number }> = [
    { id: "all", label: "All Templates", count: ALL_CREATIVE_TEMPLATES.length },
    { id: "poster", label: "Posters", count: CREATIVE_CATEGORY_COUNTS.poster },
    { id: "logo", label: "Logos", count: CREATIVE_CATEGORY_COUNTS.logo },
    { id: "banner", label: "Banners", count: CREATIVE_CATEGORY_COUNTS.banner },
    { id: "saved", label: "Saved", count: customTemplates.length },
  ];

  const handleSave = () => {
    const trimmed = saveName.trim() || `${activeProjectName || "Custom Design"} Copy`;
    onSaveCurrentTemplate(trimmed, saveCategory);
    setSaveName("");
    setTab("saved");
  };

  return (
    <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div>
          <h2 className="inline-flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            <span>Deterministic Template Library</span>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            {ALL_CREATIVE_TEMPLATES.length} grid-locked templates across Posters, Logos &amp; Banners — zero overflow, instant edit.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Close</span>
        </button>
      </div>

      {/* Category Tabs + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setTagFilter("all");
              }}
              className={`min-h-8 rounded-md px-3 text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                tab === item.id
                  ? "bg-[var(--ink)] text-[var(--canvas)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              {item.label} ({item.count})
            </button>
          ))}
        </div>

        <label className="relative flex w-full items-center lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events, logo, banner, minimal..."
            className="min-h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] pl-9 pr-3 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
          />
        </label>
      </div>

      {/* Subcategory Filters + Save Current Bar */}
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-3 xl:flex-row xl:items-center xl:justify-between">
        {tab !== "saved" ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {availableTags.map((tg) => (
              <button
                key={tg}
                type="button"
                onClick={() => setTagFilter(tg)}
                className={`min-h-7 rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  tagFilter === tg
                    ? "border-[var(--ink)] bg-[var(--surface-subtle)] text-[var(--ink)]"
                    : "border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {tg === "all" ? "All styles" : tg}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--ink-secondary)]">
            Your custom templates are stored locally in this browser.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            placeholder="Name current canvas..."
            className="min-h-8 w-44 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2.5 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
          />
          <select
            aria-label="Template category"
            value={saveCategory}
            onChange={(e) => setSaveCategory(e.target.value as CreativeCategoryId)}
            className="min-h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-2 text-xs text-[var(--ink)]"
          >
            <option value="poster">Poster</option>
            <option value="logo">Logo</option>
            <option value="banner">Banner</option>
          </select>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] whitespace-nowrap shrink-0"
          >
            <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Save Current
          </button>
        </div>
      </div>

      {/* Saved Templates Grid */}
      {(tab === "saved" || (tab === "all" && filteredSaved.length > 0)) && (
        <div className="space-y-2.5">
          {tab === "all" && (
            <h3 className="text-xs font-semibold text-[var(--ink)]">Saved Custom Templates</h3>
          )}
          {filteredSaved.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--border-strong)] p-6 text-center text-xs text-[var(--ink-secondary)]">
              No saved templates yet. Customize any design on the canvas and click <strong>Save Current</strong> to reuse it anytime.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {filteredSaved.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3"
                >
                  <div className="space-y-1">
                    <p className="truncate text-xs font-semibold text-[var(--ink)]">{item.name}</p>
                    <p className="text-[11px] text-[var(--ink-muted)] capitalize">
                      {item.category} · {item.project.frames[0]?.width}×{item.project.frames[0]?.height}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUseTemplate(item.project, item.name, false, item.category)}
                      className="min-h-8 flex-1 rounded-md bg-[var(--ink)] px-2.5 text-[11px] font-semibold text-[var(--canvas)] hover:opacity-90"
                    >
                      Use
                    </button>
                    <button
                      type="button"
                      onClick={() => onUseTemplate(item.project, `${item.name} Copy`, true, item.category)}
                      title="Clone as editable copy"
                      className="inline-flex min-h-8 items-center justify-center rounded-md border border-[var(--border-strong)] px-2 text-[var(--ink)] hover:border-[var(--ink)]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomTemplate(item.id)}
                      title="Delete saved template"
                      className="inline-flex min-h-8 items-center justify-center rounded-md border border-[var(--border-hairline)] px-2 text-red-600 hover:border-red-500/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Built-in Templates Grid */}
      {tab !== "saved" && (
        filteredBuiltIn.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--border-strong)] p-6 text-center text-xs text-[var(--ink-secondary)]">
            No templates match your search. Clear the filter to browse all {ALL_CREATIVE_TEMPLATES.length} layouts.
          </div>
        ) : (
          <div className="grid max-h-[540px] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredBuiltIn.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col justify-between gap-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] p-2.5 transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="space-y-2">
                  <TemplateMiniPreview tpl={tpl} />
                  <div className="space-y-0.5 px-0.5">
                    <p className="truncate text-xs font-semibold text-[var(--ink)]">{tpl.name}</p>
                    <p className="truncate text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {tpl.subcategory} · {tpl.aspectLabel} · {tpl.width}×{tpl.height}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUseTemplate(tpl.build(), tpl.name, false, tpl.category)}
                    className="min-h-8 flex-1 rounded-md bg-[var(--ink)] px-2.5 text-[11px] font-semibold text-[var(--canvas)] hover:opacity-90 whitespace-nowrap"
                  >
                    Use Template
                  </button>
                  <button
                    type="button"
                    onClick={() => onUseTemplate(tpl.build(), `${tpl.name} Copy`, true, tpl.category)}
                    title="Clone and edit copy"
                    className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[var(--border-strong)] px-2 text-[11px] font-medium text-[var(--ink)] hover:border-[var(--ink)] whitespace-nowrap"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    Clone
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
