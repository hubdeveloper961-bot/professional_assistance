"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { STUDIOS, TOOL_REGISTRY, getLocalizedTool } from "@/data/tools";
import { useAppState } from "@/components/AppStateProvider";
import { StudioIcon } from "@/components/StudioIcon";

export default function FavoritesPage() {
  const { locale, favorites, toggleFavorite, t } = useAppState();

  const items = favorites
    .map((id) => {
      const tool = TOOL_REGISTRY.find((x) => x.id === id);
      if (tool) {
        const loc = getLocalizedTool(tool, locale);
        return {
          id,
          title: loc.title,
          description: loc.description,
          href: tool.href,
          studio: tool.studio,
        };
      }
      if (id.startsWith("studio-")) {
        const slug = id.replace("studio-", "");
        const st = STUDIOS.find((s) => s.slug === slug);
        if (st) {
          return {
            id,
            title: t.studios[st.slug].title,
            description: t.studios[st.slug].short,
            href: `/studio/${st.slug}`,
            studio: st.slug,
          };
        }
      }
      return null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x);

  return (
    <div className="nf-container py-8 sm:py-12 space-y-6">
      <header className="space-y-1">
        <h1 className="font-display nf-section-title font-semibold text-[var(--ink)]">
          {t.pages.favoritesTitle}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--ink-muted)]">{t.common.storedLocally}</p>
      </header>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]/95 p-10 text-center space-y-3">
          <p className="text-sm text-[var(--ink-secondary)]">{t.pages.favoritesEmpty}</p>
          <Link
            href="/all-tools"
            className="inline-flex min-h-10 items-center rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]"
          >
            {t.browseAllTools}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)]/95 p-4"
            >
              <Link href={item.href} className="flex flex-1 min-w-0 items-start gap-3">
                <StudioIcon
                  slug={item.studio}
                  className="h-4 w-4 mt-0.5 shrink-0 text-[var(--ink-secondary)]"
                />
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[var(--ink)] truncate">{item.title}</h2>
                  <p className="text-xs text-[var(--ink-muted)] line-clamp-2">{item.description}</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => toggleFavorite(item.id)}
                aria-label={t.common.removeFavorite}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                <Star className="h-4 w-4 fill-current" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
