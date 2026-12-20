"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Lock, Search, Star, X } from "lucide-react";
import {
  POPULAR_TOOL_IDS,
  STUDIOS,
  TOOL_REGISTRY,
  getLocalizedTool,
  getTotalToolCount,
} from "@/data/tools";
import { useAppState } from "./AppStateProvider";
import { StudioIcon } from "./StudioIcon";
import { CeoSpotlight101 } from "./CeoSpotlight101";
import { TypewriterHeadline } from "./TypewriterHeadline";

export function HomePortal() {
  const { locale, t, isFavorite, toggleFavorite } = useAppState();
  const [query, setQuery] = useState("");

  const totalCount = useMemo(() => getTotalToolCount(), []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const studioMatches = STUDIOS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        t.studios[s.slug].title.toLowerCase().includes(q) ||
        s.shortDesc.toLowerCase().includes(q) ||
        s.keywords.some((k) => k.includes(q))
    ).map((s) => ({
      type: "studio" as const,
      id: `studio-${s.slug}`,
      studio: s.slug,
      title: t.studios[s.slug].title,
      description: t.studios[s.slug].short,
      href: `/studio/${s.slug}`,
    }));

    const toolMatches = TOOL_REGISTRY.filter((item) => {
      const loc = getLocalizedTool(item, locale);
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        loc.title.toLowerCase().includes(q) ||
        loc.description.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.includes(q))
      );
    }).map((item) => {
      const loc = getLocalizedTool(item, locale);
      return {
        type: "tool" as const,
        id: item.id,
        studio: item.studio,
        title: loc.title,
        description: loc.description,
        href: item.href,
      };
    });

    return [...studioMatches, ...toolMatches].slice(0, 12);
  }, [query, t.studios, locale]);

  const popularTools = useMemo(
    () =>
      POPULAR_TOOL_IDS.map((id) => TOOL_REGISTRY.find((x) => x.id === id)).filter(
        (x): x is (typeof TOOL_REGISTRY)[number] => !!x
      ),
    []
  );

  return (
    <div className="nf-container py-8 sm:py-14 lg:py-16 space-y-12 sm:space-y-16">
      {/* Hero + Instant Global Search */}
      <section className="mx-auto max-w-4xl text-center space-y-5 sm:space-y-6">
        <div className="inline-flex items-center justify-center gap-2 text-xs text-[var(--ink-muted)]">
          <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>{t.trustLine}</span>
        </div>

        <TypewriterHeadline />

        <p className="mx-auto max-w-2xl text-sm sm:text-base leading-relaxed text-[var(--ink-secondary)]">
          {t.heroSubtitle}
        </p>

        {/* Massive Instant Search Bar */}
        <div className="relative mx-auto max-w-2xl text-start">
          <Search
            className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="h-13 sm:h-15 w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] ps-12 pe-12 text-sm sm:text-base text-[var(--ink)] shadow-[var(--elevation-soft)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={t.common.clearSearch}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] absolute end-2.5 top-1/2 -translate-y-1/2"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {/* Live Search Dropdown */}
          {query.trim().length > 0 && (
            <div className="mt-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-2 shadow-[var(--elevation-lift)] text-start">
              {searchResults.length > 0 ? (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {searchResults.map((hit) => (
                    <li key={hit.id} className="flex items-center justify-between gap-2">
                      <Link
                        href={hit.href}
                        className="flex flex-1 min-w-0 items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-[var(--surface-subtle)] transition-colors"
                      >
                        <StudioIcon
                          slug={hit.studio}
                          className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
                            <span className="truncate">{hit.title}</span>
                            <span className="text-[11px] font-normal text-[var(--ink-muted)] shrink-0">
                              · {hit.type === "studio" ? t.studioTag : t.studios[hit.studio].title}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--ink-muted)] truncate">
                            {hit.description}
                          </p>
                        </div>
                      </Link>
                      {hit.type === "tool" && (
                        <button
                          type="button"
                          onClick={() => toggleFavorite(hit.id)}
                          aria-label={t.common.saveFavorite}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              isFavorite(hit.id) ? "fill-current text-[var(--ink)]" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-4 py-8 text-center">
                  <p className="text-sm font-medium text-[var(--ink)]">{t.common.noResults}</p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">{t.common.noResultsHint}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Popular Quick Actions Strip */}
        <div className="space-y-2.5 pt-1">
          <p className="text-xs font-medium text-[var(--ink-muted)]">{t.popularTitle}</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {popularTools.map((item) => {
              const loc = getLocalizedTool(item, locale);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)]/95 px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap shrink-0"
                >
                  <StudioIcon slug={item.studio} className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>{loc.title}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Student & Stationary / Print-Shop Quick Lanes */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm sm:text-base font-semibold text-[var(--ink)]">
                Student Quick Lane
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                CVs, formal letters, OCR notes, study calculators & video projects.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs nf-watch-stack">
            {[
              { label: "CV & Resume Builder", href: "/studio/docs#cv" },
              { label: "Official Letters (12)", href: "/studio/docs#letters" },
              { label: "Citations & References", href: "/studio/education#citations" },
              { label: "Teacher Exam Builder", href: "/studio/education#exam" },
              { label: "Book Authoring Studio", href: "/studio/education#book" },
              { label: "NagaDiagram Studio", href: "/studio/design?tab=diagram" },
              { label: "NagaWire Prototype", href: "/studio/design?tab=wire" },
              { label: "Offline OCR Scanner", href: "/studio/docs#ocr" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-10 items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 font-medium text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors"
              >
                <span className="truncate">{item.label}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] rtl:rotate-180" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm sm:text-base font-semibold text-[var(--ink)]">
                Stationary & Print-Shop Lane
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Passport sheets, PDF shrink/merge, PDF ↔ PUB & print cards.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs nf-watch-stack">
            {[
              { label: "Passport / ID Print Sheet", href: "/studio/passport#print-sheet-generator" },
              { label: "Compress PDF (KB)", href: "/studio/pdf#pdf-suite/compress-pdf" },
              { label: "Merge & Split PDF", href: "/studio/pdf#pdf-suite/merge-pdf" },
              { label: "PDF ↔ PUB Transfer", href: "/studio/pdf?mode=pub-to-pdf#pub-transfer" },
              { label: "Cards & Certificates", href: "/studio/design?tab=frame#cards" },
              { label: "Poster & Flyer Studio", href: "/studio/design?tab=frame#poster" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-10 items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 font-medium text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors"
              >
                <span className="truncate">{item.label}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] rtl:rotate-180" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Prominent CEO & Founder Spotlight + 101 Instant-Searchable Facts */}
      <CeoSpotlight101 variant="home" />

      {/* 13 Studios Directory Grid */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display nf-section-title font-semibold text-[var(--ink)]">
              {t.studiosTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">
              {t.studiosSubtitle} · <span className="tabular-nums">{totalCount}+</span> {t.toolsLabel}
            </p>
          </div>
          <Link
            href="/all-tools"
            className="inline-flex min-h-10 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.browseAllTools}</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3.5 sm:gap-4 nf-watch-stack">
          {STUDIOS.map((studio) => {
            const loc = t.studios[studio.slug];
            return (
              <Link
                key={studio.slug}
                href={`/studio/${studio.slug}`}
                className="group flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 sm:p-5 hover-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)] transition-colors group-hover:bg-[var(--ink)] group-hover:text-[var(--canvas)]">
                      <StudioIcon slug={studio.slug} className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                      {studio.toolCount} {t.toolsLabel}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-display text-base font-semibold text-[var(--ink)]">
                      {loc.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                      {loc.short}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-hairline)] text-xs text-[var(--ink-muted)]">
                  <span className="truncate">{studio.highlights.slice(0, 2).join(" · ")}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)] transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Quiet Local-First Promise Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[var(--border-hairline)] pt-8 sm:pt-10">
        <div className="space-y-1">
          <h3 className="font-display text-sm font-semibold text-[var(--ink)]">
            {t.home.promiseLocalTitle}
          </h3>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {t.home.promiseLocalDesc}
          </p>
        </div>
        <div className="space-y-1">
          <h3 className="font-display text-sm font-semibold text-[var(--ink)]">
            {t.home.promiseFreeTitle}
          </h3>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {t.home.promiseFreeDesc}
          </p>
        </div>
        <div className="space-y-1">
          <h3 className="font-display text-sm font-semibold text-[var(--ink)]">
            {t.home.promiseScreenTitle}
          </h3>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {t.home.promiseScreenDesc}
          </p>
        </div>
      </section>
    </div>
  );
}
