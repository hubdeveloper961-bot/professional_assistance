"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, Star } from "lucide-react";
import { getLocalizedTool, getToolsByStudio, type StudioSlug } from "@/data/tools";
import { useAppState } from "./AppStateProvider";
import { StudioIcon } from "./StudioIcon";

interface ToolLayoutProps {
  toolId: string;
  studio: StudioSlug;
  title: string;
  description: string;
  note?: string;
  children: React.ReactNode;
}

export function ToolLayout({
  toolId,
  studio,
  title,
  description,
  note,
  children,
}: ToolLayoutProps) {
  const { locale, isFavorite, toggleFavorite, recordHistory, t } = useAppState();
  const fav = isFavorite(toolId);

  useEffect(() => {
    recordHistory({
      toolId,
      studio,
      title,
      href: `/studio/${studio}`,
    });
  }, [toolId, studio, title, recordHistory]);

  const related = getToolsByStudio(studio).slice(0, 6);

  return (
    <div className="nf-container py-5 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)]">
          <Link
            href="/"
            className="inline-flex items-center gap-1 hover:text-[var(--ink)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t.common.backToHome}</span>
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/all-tools" className="hover:text-[var(--ink)] transition-colors">
            {t.common.allStudios}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-[var(--ink)] font-medium">{t.studios[studio].title}</span>
        </div>

        <button
          type="button"
          onClick={() => toggleFavorite(toolId)}
          aria-pressed={fav}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            fav
              ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
              : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          }`}
        >
          <Star className={`h-3.5 w-3.5 ${fav ? "fill-current" : ""}`} aria-hidden="true" />
          <span>{fav ? t.common.savedFavorite : t.common.saveFavorite}</span>
        </button>
      </div>

      <header className="space-y-2 pb-4 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)]">
            <StudioIcon slug={studio} className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display nf-section-title font-semibold text-[var(--ink)]">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">{description}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[var(--ink-muted)]">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.common.freeLocalBadge}</span>
          {note && (
            <>
              <span aria-hidden="true">·</span>
              <span>{note}</span>
            </>
          )}
        </div>
      </header>

      <section className="min-w-0">{children}</section>

      {related.length > 0 && (
        <section className="pt-6 border-t border-[var(--border-hairline)] space-y-3">
          <h2 className="font-display text-sm font-semibold text-[var(--ink)]">
            {t.common.relatedTools}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {related.map((tool) => {
              const loc = getLocalizedTool(tool, locale);
              return (
                <Link
                  key={tool.id}
                  href={tool.href}
                  className="flex flex-col gap-0.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)]/95 p-3 hover-lift"
                >
                  <span className="text-sm font-medium text-[var(--ink)]">{loc.title}</span>
                  <span className="text-xs text-[var(--ink-muted)] line-clamp-1">
                    {loc.description}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
