"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, Star } from "lucide-react";
import { type StudioSlug } from "@/data/tools";
import { useAppState } from "./AppStateProvider";
import { StudioIcon } from "./StudioIcon";
import { RelatedTools } from "@/src/components/tools/RelatedTools";

interface ToolLayoutProps {
  toolId: string;
  activeToolId?: string;
  studio: StudioSlug;
  title: string;
  description: string;
  note?: string;
  onSelectRelated?: (href: string, toolId: string) => void;
  children: React.ReactNode;
}

export function ToolLayout({
  toolId,
  activeToolId,
  studio,
  title,
  description,
  note,
  onSelectRelated,
  children,
}: ToolLayoutProps) {
  const { isFavorite, toggleFavorite, recordHistory, t } = useAppState();
  const fav = isFavorite(toolId);

  useEffect(() => {
    recordHistory({
      toolId,
      studio,
      title,
      href: `/studio/${studio}`,
    });
  }, [toolId, studio, title, recordHistory]);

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

      <RelatedTools
        studio={studio}
        currentToolId={activeToolId ?? toolId}
        onNavigate={onSelectRelated}
      />
    </div>
  );
}
