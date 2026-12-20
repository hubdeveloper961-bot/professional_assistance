"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, Star, X } from "lucide-react";
import { STUDIOS, TOOL_REGISTRY, getLocalizedTool, type StudioSlug } from "@/data/tools";
import { useAppState } from "./AppStateProvider";
import { StudioIcon } from "./StudioIcon";

export function AllToolsDirectory() {
  const { locale, t, isFavorite, toggleFavorite } = useAppState();
  const [query, setQuery] = useState("");
  const [activeStudio, setActiveStudio] = useState<"all" | StudioSlug>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOL_REGISTRY.filter((tool) => {
      if (activeStudio !== "all" && tool.studio !== activeStudio) return false;
      if (!q) return true;
      const loc = getLocalizedTool(tool, locale);
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        loc.title.toLowerCase().includes(q) ||
        loc.description.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.includes(q)) ||
        t.studios[tool.studio].title.toLowerCase().includes(q)
      );
    });
  }, [query, activeStudio, t.studios, locale]);

  const visibleStudios = useMemo(
    () =>
      activeStudio === "all"
        ? STUDIOS.filter((s) => filtered.some((tool) => tool.studio === s.slug))
        : STUDIOS.filter((s) => s.slug === activeStudio),
    [activeStudio, filtered]
  );

  return (
    <div className="nf-container py-6 sm:py-10 space-y-6 sm:space-y-8">
      <header className="space-y-2">
        <h1 className="font-display nf-section-title font-semibold text-[var(--ink)]">
          {t.pages.allToolsTitle}
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">{t.pages.allToolsSubtitle}</p>
      </header>

      {/* Search + Studio Filter Controls */}
      <div className="space-y-3">
        <div className="relative max-w-xl">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] ps-10 pe-10 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={t.common.clearSearch}
              className="absolute end-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveStudio("all")}
            className={`min-h-9 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeStudio === "all"
                ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
            }`}
          >
            {t.common.allStudios}
          </button>
          {STUDIOS.map((s) => (
            <button
              key={s.slug}
              type="button"
              onClick={() => setActiveStudio(s.slug)}
              className={`min-h-9 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeStudio === s.slug
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
              }`}
            >
              {t.studios[s.slug].title}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped Directory */}
      {visibleStudios.length > 0 ? (
        <div className="space-y-8">
          {visibleStudios.map((studio) => {
            const tools = filtered.filter((tool) => tool.studio === studio.slug);
            return (
              <section key={studio.slug} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <StudioIcon slug={studio.slug} className="h-4 w-4 text-[var(--ink)] shrink-0" />
                    <h2 className="font-display text-base font-semibold text-[var(--ink)] truncate">
                      {t.studios[studio.slug].title}
                    </h2>
                    <span className="text-xs text-[var(--ink-muted)] tabular-nums">
                      · {studio.toolCount} {t.toolsLabel}
                    </span>
                  </div>
                  <Link
                    href={`/studio/${studio.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] whitespace-nowrap shrink-0"
                  >
                    <span>{t.openStudio}</span>
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 nf-watch-stack">
                  {tools.map((tool) => {
                    const fav = isFavorite(tool.id);
                    const loc = getLocalizedTool(tool, locale);
                    return (
                      <div
                        key={tool.id}
                        className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)]/95 p-3.5 hover-lift"
                      >
                        <Link href={tool.href} className="flex-1 min-w-0 space-y-1">
                          <h3 className="text-sm font-semibold text-[var(--ink)]">{loc.title}</h3>
                          <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                            {loc.description}
                          </p>
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(tool.id)}
                          aria-pressed={fav}
                          aria-label={fav ? t.common.savedFavorite : t.common.saveFavorite}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                        >
                          <Star
                            className={`h-4 w-4 ${fav ? "fill-current text-[var(--ink)]" : ""}`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] px-4 py-12 text-center space-y-1">
          <p className="text-sm font-semibold text-[var(--ink)]">{t.common.noResults}</p>
          <p className="text-xs text-[var(--ink-muted)]">{t.common.noResultsHint}</p>
        </div>
      )}
    </div>
  );
}
