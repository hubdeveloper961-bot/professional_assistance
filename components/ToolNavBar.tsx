"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Clapperboard,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  Palette,
  Pin,
  QrCode,
} from "lucide-react";
import type { Locale, Translations } from "@/lib/i18n";
import type { ToolId } from "@/lib/types";
import {
  ALL_TOOL_IDS,
  TOOL_CATEGORIES,
  TOOL_NAV_COPY,
  getCategoryForTool,
  getQuickAccessTools,
  type ToolCategoryId,
} from "@/lib/toolNav";

interface ToolNavBarProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  pinnedTools: ToolId[];
  recentTools: ToolId[];
  onTogglePin: (tool: ToolId) => void;
  locale: Locale;
  t: Translations;
}

const TAB_SPRING = { type: "spring" as const, stiffness: 520, damping: 40, mass: 0.72 };

function CategoryIcon({ id, className }: { id: ToolCategoryId | "all"; className?: string }) {
  switch (id) {
    case "documents":
      return <FileText className={className} aria-hidden="true" />;
    case "photos":
      return <ImageIcon className={className} aria-hidden="true" />;
    case "creative":
      return <Palette className={className} aria-hidden="true" />;
    case "media":
      return <Clapperboard className={className} aria-hidden="true" />;
    case "utilities":
      return <QrCode className={className} aria-hidden="true" />;
    case "all":
      return <LayoutGrid className={className} aria-hidden="true" />;
  }
}

/**
 * Zero-overflow wrapped category navigation bar with 4 categories + All view,
 * responsive mobile 2-column grid (no clipped horizontal strip),
 * and up to 4 Pinned / Recent quick-access chips.
 */
export function ToolNavBar({
  activeTool,
  onSelectTool,
  pinnedTools,
  recentTools,
  onTogglePin,
  locale,
  t,
}: ToolNavBarProps) {
  const navCopy = TOOL_NAV_COPY[locale];
  const activeToolCategory = getCategoryForTool(activeTool);
  const [browseOverride, setBrowseOverride] = useState<{
    view: ToolCategoryId | "all";
    forTool: ToolId;
  } | null>(null);

  const selectedView: ToolCategoryId | "all" =
    browseOverride && (browseOverride.view === "all" || browseOverride.forTool === activeTool)
      ? browseOverride.view
      : activeToolCategory;

  const visibleTools: ToolId[] =
    selectedView === "all"
      ? ALL_TOOL_IDS
      : TOOL_CATEGORIES.find((c) => c.id === selectedView)?.tools ?? ALL_TOOL_IDS;

  const quickAccess = getQuickAccessTools(pinnedTools, recentTools, 4);
  const isCurrentPinned = pinnedTools.includes(activeTool);

  const handleCategoryClick = (view: ToolCategoryId | "all") => {
    setBrowseOverride({ view, forTool: activeTool });
  };

  const handleToolSelect = (tool: ToolId) => {
    if (selectedView !== "all") {
      setBrowseOverride(null);
    }
    onSelectTool(tool);
  };

  return (
    <div className="space-y-2.5">
      {/* Row 1: Category Bar (5 items total: 4 categories + All). Fits cleanly with zero horizontal scroll */}
      <div
        role="tablist"
        aria-label={navCopy.categoriesAria}
        className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/90 p-1 sm:flex sm:flex-wrap sm:items-center"
      >
        {TOOL_CATEGORIES.map((cat) => {
          const isSelected = selectedView === cat.id;
          const containsActive = activeToolCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleCategoryClick(cat.id)}
              className={`relative inline-flex h-10 sm:h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg px-3 text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] sm:flex-none ${
                isSelected
                  ? "text-[var(--ink)]"
                  : containsActive
                  ? "text-[var(--ink)]/90 hover:text-[var(--ink)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="activeToolCategoryBg"
                  transition={TAB_SPRING}
                  className="absolute inset-0 rounded-[7px] bg-[var(--surface)] border border-[var(--border-hairline)] shadow-[0_1px_3px_rgba(0,0,0,0.06)]"
                />
              )}
              <CategoryIcon id={cat.id} className="relative z-10 h-3.5 w-3.5 shrink-0 opacity-80" />
              <span className="relative z-10 truncate">{cat.labels[locale]}</span>
              <span className="relative z-10 hidden sm:inline font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                {cat.tools.length}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          role="tab"
          aria-selected={selectedView === "all"}
          onClick={() => handleCategoryClick("all")}
          className={`relative sm:ml-auto inline-flex h-10 sm:h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
            selectedView === "all"
              ? "text-[var(--ink)]"
              : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
          }`}
        >
          {selectedView === "all" && (
            <motion.span
              layoutId="activeToolCategoryBg"
              transition={TAB_SPRING}
              className="absolute inset-0 rounded-[7px] bg-[var(--surface)] border border-[var(--border-hairline)] shadow-[0_1px_3px_rgba(0,0,0,0.06)]"
            />
          )}
          <CategoryIcon id="all" className="relative z-10 h-3.5 w-3.5 shrink-0 opacity-80" />
          <span className="relative z-10">{navCopy.allTools}</span>
          <span className="relative z-10 font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
            {ALL_TOOL_IDS.length}
          </span>
        </button>
      </div>

      {/* Row 2: Tools inside active category (or all 13 wrapped cleanly, zero clipping) */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={selectedView}
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -2 }}
          transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
          role="tablist"
          aria-label={navCopy.toolsAria}
          className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center"
        >
          {visibleTools.map((id) => {
            const isActive = activeTool === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleToolSelect(id)}
                className={`relative inline-flex h-10 sm:h-9 min-w-0 items-center justify-center rounded-lg border px-3 text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                  isActive
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)] shadow-[0_2px_8px_-4px_rgba(9,9,11,0.35)] dark:shadow-none"
                    : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                }`}
              >
                <span className="truncate">{t.tools[id].shortLabel}</span>
              </button>
            );
          })}
        </motion.div>
      </AnimatePresence>

      {/* Row 3: Pinned / Recent Quick-Access Bar (up to 4 chips + 1-click Pin toggle) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-[var(--ink-muted)] mr-0.5">
            {navCopy.quickAccess}
          </span>
          {quickAccess.map(({ id, isPinned }) => {
            const isActive = activeTool === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTool(id)}
                className={`inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                  isActive
                    ? "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink)]"
                    : "border-transparent bg-[var(--surface-subtle)]/65 text-[var(--ink-secondary)] hover:border-[var(--border-hairline)] hover:text-[var(--ink)]"
                }`}
              >
                {isPinned && (
                  <Pin className="h-2.5 w-2.5 shrink-0 opacity-75" aria-hidden="true" />
                )}
                <span>{t.tools[id].shortLabel}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onTogglePin(activeTool)}
          aria-pressed={isCurrentPinned}
          className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
            isCurrentPinned
              ? "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)]"
              : "border-[var(--border-hairline)] bg-transparent text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          }`}
        >
          <Pin
            className={`h-3 w-3 shrink-0 ${isCurrentPinned ? "fill-current" : ""}`}
            aria-hidden="true"
          />
          <span>{isCurrentPinned ? navCopy.unpinCurrent : navCopy.pinCurrent}</span>
        </button>
      </div>
    </div>
  );
}
