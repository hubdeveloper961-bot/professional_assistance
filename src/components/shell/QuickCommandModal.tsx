"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Compass,
  FileText,
  Film,
  GraduationCap,
  Layers,
  LayoutTemplate,
  Moon,
  PenTool,
  Presentation,
  RotateCcw,
  Search,
  Sun,
  X,
} from "lucide-react";
import { VECTOR_TOOLS_100 } from "@/src/lib/design/vectorToolsRegistry";
import { PRESENTATION_TEMPLATES } from "@/src/lib/office/presentationTemplates";

interface CommandEntry {
  id: string;
  group: string;
  label: string;
  hint: string;
  href?: string;
  action?: () => void;
  icon: typeof Compass;
}

export function QuickCommandModal({
  open,
  onClose,
  isDark,
  onToggleTheme,
  onResetLayout,
  onTogglePreview,
}: {
  open: boolean;
  onClose: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onResetLayout: () => void;
  onTogglePreview: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      setQuery("");
      inputRef.current?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const entries = useMemo<CommandEntry[]>(() => {
    const workspaces: CommandEntry[] = [
      { id: "ws-design", group: "Workspaces", label: "Design Studio (Templates & Brand)", hint: "Frame · Poster · Logo · Banner", href: "/studio/design", icon: LayoutTemplate },
      { id: "ws-vector", group: "Workspaces", label: "Vector Canvas (100 Tools)", hint: "Fabric v7 · Boolean · Bezier · QR", href: "/studio/design?tab=canvas", icon: PenTool },
      { id: "ws-media", group: "Workspaces", label: "Video & Audio Studio (36 Tools)", hint: "Timeline · Filters · Subtitles", href: "/studio/media", icon: Film },
      { id: "ws-docs", group: "Workspaces", label: "Slides, Docs & Publishing (108 Decks)", hint: "PPTX · DOCX · PDF · DTP", href: "/studio/docs?tab=publishing", icon: Presentation },
      { id: "ws-word", group: "Workspaces", label: "CV, Resume & Letters Builder", hint: "36 Document Templates", href: "/studio/docs?tab=career", icon: FileText },
      { id: "ws-edu", group: "Workspaces", label: "Exams & Uncapped GPA Calculator", hint: "Custom Scales · Any Max GPA", href: "/studio/education?tab=gpa", icon: GraduationCap },
      { id: "ws-pdf", group: "Workspaces", label: "PDF Studio (45 Tools)", hint: "Merge · Split · Rotate · Watermark", href: "/studio/pdf", icon: Layers },
    ];

    const quickActions: CommandEntry[] = [
      {
        id: "act-theme",
        group: "Studio Actions",
        label: isDark ? "Switch to Light Mode" : "Switch to Dark Studio",
        hint: "Theme toggle",
        action: onToggleTheme,
        icon: isDark ? Sun : Moon,
      },
      {
        id: "act-reset",
        group: "Studio Actions",
        label: "Reset Workspace Layout",
        hint: "Restore panels & widths",
        action: onResetLayout,
        icon: RotateCcw,
      },
      {
        id: "act-preview",
        group: "Studio Actions",
        label: "Toggle Preview / Present Mode",
        hint: "Ctrl+Shift+F",
        action: onTogglePreview,
        icon: Compass,
      },
    ];

    const q = query.trim().toLowerCase();
    if (!q) return [...workspaces, ...quickActions];

    const matchedVector: CommandEntry[] = VECTOR_TOOLS_100.filter(
      (t) => t.label.toLowerCase().includes(q) || t.keywords.toLowerCase().includes(q)
    )
      .slice(0, 8)
      .map((t) => ({
        id: `vt-${t.id}`,
        group: "Vector Tools",
        label: t.label,
        hint: `Tool #${t.index}`,
        href: "/studio/design?tab=canvas",
        icon: PenTool,
      }));

    const matchedDecks: CommandEntry[] = PRESENTATION_TEMPLATES.filter(
      (d) => d.title.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)
    )
      .slice(0, 6)
      .map((d) => ({
        id: `deck-${d.id}`,
        group: "Presentation Decks",
        label: d.title,
        hint: d.category,
        href: "/studio/docs?tab=publishing",
        icon: Presentation,
      }));

    return [
      ...[...workspaces, ...quickActions].filter(
        (e) =>
          e.label.toLowerCase().includes(q) ||
          e.hint.toLowerCase().includes(q) ||
          e.group.toLowerCase().includes(q)
      ),
      ...matchedVector,
      ...matchedDecks,
    ];
  }, [isDark, onResetLayout, onTogglePreview, onToggleTheme, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 backdrop-blur-xs pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Command Search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--border-hairline)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--ink-muted)] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace, 100 vector tools, 108 decks, or action…"
            className="flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
          {entries.map((entry) => {
            const Icon = entry.icon;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  if (entry.action) entry.action();
                  else if (entry.href) router.push(entry.href);
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 text-[var(--ink-secondary)] shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--ink)] truncate">{entry.label}</p>
                    <p className="text-[10.5px] text-[var(--ink-muted)] truncate">
                      {entry.group} · {entry.hint}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" />
              </button>
            );
          })}
          {entries.length === 0 && (
            <p className="py-8 text-center text-xs text-[var(--ink-muted)]">
              No matching workspaces, tools, or decks.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
