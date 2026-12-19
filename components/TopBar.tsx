"use client";

import { Moon, Sun } from "lucide-react";
import type { ToolId } from "@/lib/types";
import { SITE_NAME } from "@/lib/seo";

interface TopBarProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function TopBar({
  activeTool,
  onSelectTool,
  isDark,
  onToggleTheme,
}: TopBarProps) {
  const selectAndScroll = (e: React.MouseEvent<HTMLAnchorElement>, tool: ToolId) => {
    e.preventDefault();
    onSelectTool(tool);
    document.getElementById("zana")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--border-hairline)] bg-[var(--canvas)]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#pdf"
          onClick={(e) => selectAndScroll(e, "pdf")}
          className="font-display text-lg font-semibold tracking-tight text-[var(--ink)] whitespace-nowrap shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
        >
          {SITE_NAME}
        </a>

        <nav
          aria-label="Urambazaji mkuu"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          <a
            href="#pdf"
            onClick={(e) => selectAndScroll(e, "pdf")}
            className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
              activeTool === "pdf"
                ? "text-[var(--ink)] border-[var(--ink)]"
                : "text-[var(--ink-secondary)] border-transparent hover:text-[var(--ink)]"
            }`}
          >
            Geuza PDF
          </a>
          <a
            href="#picha"
            onClick={(e) => selectAndScroll(e, "picha")}
            className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
              activeTool === "picha"
                ? "text-[var(--ink)] border-[var(--ink)]"
                : "text-[var(--ink-secondary)] border-transparent hover:text-[var(--ink)]"
            }`}
          >
            Badili Picha
          </a>
          <a
            href="#banana"
            onClick={(e) => selectAndScroll(e, "banana")}
            className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
              activeTool === "banana"
                ? "text-[var(--ink)] border-[var(--ink)]"
                : "text-[var(--ink-secondary)] border-transparent hover:text-[var(--ink)]"
            }`}
          >
            Banana Faili
          </a>
          <a
            href="#maswali"
            className="whitespace-nowrap shrink-0 py-1 text-[var(--ink-secondary)] border-b border-transparent hover:text-[var(--ink)] transition-colors"
          >
            Maswali
          </a>
        </nav>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? "Badili kwenda mwanga" : "Badili kwenda giza"}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
        >
          {isDark ? (
            <>
              <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Mwanga</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Giza</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
