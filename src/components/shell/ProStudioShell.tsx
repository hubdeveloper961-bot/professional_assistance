"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Download,
  Film,
  GraduationCap,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  PenTool,
  Presentation,
  RotateCcw,
  Search,
  Sun,
} from "lucide-react";
import { useAppState } from "@/components/AppStateProvider";
import { QuickCommandModal } from "./QuickCommandModal";

export type StudioWorkspaceKey = "design" | "vector" | "media" | "slides" | "exams";

interface ProStudioBarProps {
  activeWorkspace: StudioWorkspaceKey;
  defaultProjectTitle?: string;
  onExport?: () => void;
  exportLabel?: string;
  previewMode?: boolean;
  onTogglePreview?: () => void;
  leftCollapsed?: boolean;
  onToggleLeft?: () => void;
  rightCollapsed?: boolean;
  onToggleRight?: () => void;
  onResetLayout?: () => void;
}

const WORKSPACES: Array<{
  key: StudioWorkspaceKey;
  label: string;
  href: string;
  icon: typeof LayoutTemplate;
}> = [
  { key: "design", label: "Design", href: "/studio/design", icon: LayoutTemplate },
  { key: "vector", label: "Vector", href: "/studio/design?tab=canvas", icon: PenTool },
  { key: "media", label: "Video/Audio", href: "/studio/media", icon: Film },
  { key: "slides", label: "Slides/Docs", href: "/studio/docs?tab=publishing", icon: Presentation },
  { key: "exams", label: "Exams/GPA", href: "/studio/education?tab=gpa", icon: GraduationCap },
];

const TITLE_STORAGE_PREFIX = "nagafile-project-title-";

export function ProStudioBar({
  activeWorkspace,
  defaultProjectTitle = "Untitled Studio Project",
  onExport,
  exportLabel = "Export",
  previewMode = false,
  onTogglePreview,
  leftCollapsed = false,
  onToggleLeft,
  rightCollapsed = false,
  onToggleRight,
  onResetLayout,
}: ProStudioBarProps) {
  const { isDark, toggleTheme } = useAppState();
  const [title, setTitle] = useState(defaultProjectTitle);
  const [savedLabel, setSavedLabel] = useState("Saved locally");
  const [cmdOpen, setCmdOpen] = useState(false);

  // Restore saved project title per workspace
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const stored = localStorage.getItem(TITLE_STORAGE_PREFIX + activeWorkspace);
        if (stored && stored.trim()) setTitle(stored);
        else setTitle(defaultProjectTitle);
      } catch {
        setTitle(defaultProjectTitle);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeWorkspace, defaultProjectTitle]);

  const handleTitleChange = (next: string) => {
    setTitle(next);
    setSavedLabel("Saving…");
    try {
      localStorage.setItem(TITLE_STORAGE_PREFIX + activeWorkspace, next);
      setTimeout(() => setSavedLabel("Saved locally"), 180);
    } catch {
      setSavedLabel("Local only");
    }
  };

  const handleReset = useCallback(() => {
    onResetLayout?.();
    setSavedLabel("Layout reset");
    setTimeout(() => setSavedLabel("Saved locally"), 1200);
  }, [onResetLayout]);

  // Global keyboard shortcuts: Ctrl/Cmd+K, Ctrl/Cmd+Shift+F (Preview), Ctrl/Cmd+\ (Toggle panels)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        onTogglePreview?.();
      } else if ((e.metaKey || e.ctrlKey) && e.key === "\\" && !inInput) {
        e.preventDefault();
        onToggleLeft?.();
        onToggleRight?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onToggleLeft, onTogglePreview, onToggleRight]);

  return (
    <>
      <div className="surface-glass mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] px-3 py-2 print:hidden">
        {/* Left: Inline Project Title + Saved status */}
        <div className="flex items-center gap-2 min-w-0">
          <input
            aria-label="Project title"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            className="h-8 w-40 sm:w-52 rounded-md border border-transparent bg-transparent px-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--border-hairline)] focus:border-[var(--border-strong)] focus:bg-[var(--surface)] focus:outline-none truncate"
          />
          <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] whitespace-nowrap">
            <Check className="h-3 w-3 text-emerald-500" /> {savedLabel}
          </span>
        </div>

        {/* Center: Unified Workspace Switcher */}
        <nav
          aria-label="Creative studio workspaces"
          className="flex items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5 overflow-x-auto no-scrollbar max-w-full"
        >
          {WORKSPACES.map((ws) => {
            const Icon = ws.icon;
            const active = ws.key === activeWorkspace;
            return (
              <Link
                key={ws.key}
                href={ws.href}
                className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? "bg-[var(--surface)] text-[var(--ink)] shadow-xs border border-[var(--border-hairline)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon className="h-3 w-3" />
                {ws.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Command Search, Panel Toggles, Reset Layout, Preview, Theme, Export */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            title="Quick Command Search (Ctrl+K)"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-[11px] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Search</span>
            <kbd className="hidden xl:inline font-mono text-[9.5px] opacity-60">Ctrl K</kbd>
          </button>

          {onToggleLeft && (
            <button
              type="button"
              onClick={onToggleLeft}
              title="Toggle Left Drawer (Ctrl+\)"
              aria-label="Toggle Left Drawer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            >
              {leftCollapsed ? <PanelLeftOpen className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
            </button>
          )}

          {onToggleRight && (
            <button
              type="button"
              onClick={onToggleRight}
              title="Toggle Right Inspector (Ctrl+\)"
              aria-label="Toggle Right Inspector"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            >
              {rightCollapsed ? <PanelRightOpen className="h-3.5 w-3.5" /> : <PanelRightClose className="h-3.5 w-3.5" />}
            </button>
          )}

          {onResetLayout && (
            <button
              type="button"
              onClick={handleReset}
              title="Reset Workspace Layout"
              aria-label="Reset Workspace Layout"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Reset Layout</span>
            </button>
          )}

          {onTogglePreview && (
            <button
              type="button"
              onClick={onTogglePreview}
              title="Preview / Present Mode (Ctrl+Shift+F)"
              aria-label="Preview / Present Mode"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                previewMode
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              }`}
            >
              {previewMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Studio"}
            aria-label="Toggle theme"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          {onExport && (
            <button
              type="button"
              onClick={onExport}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--accent-studio)] px-3 text-[11px] font-semibold text-[var(--accent-studio-ink)] hover:opacity-90 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              {exportLabel}
            </button>
          )}
        </div>
      </div>

      <QuickCommandModal
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onResetLayout={handleReset}
        onTogglePreview={() => onTogglePreview?.()}
      />
    </>
  );
}
