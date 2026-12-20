"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getLocalizedTool, type StudioSlug } from "@/data/tools";
import { useAppState } from "@/components/AppStateProvider";
import {
  dispatchToolRouteChange,
  getRelatedToolsFor,
  getToolHref,
  validateToolRegistry,
} from "@/src/lib/navigation/toolRoutes";

let registryAudited = false;

export function RelatedTools({
  studio,
  currentToolId,
  title,
  limit = 6,
  onNavigate,
}: {
  studio: StudioSlug;
  currentToolId?: string;
  title?: string;
  limit?: number;
  onNavigate?: (href: string, toolId: string) => void;
}) {
  const { locale, t } = useAppState();

  const related = useMemo(
    () => getRelatedToolsFor(studio, currentToolId, limit),
    [studio, currentToolId, limit]
  );

  useEffect(() => {
    if (registryAudited || process.env.NODE_ENV === "production") return;
    registryAudited = true;
    const audit = validateToolRegistry();
    if (!audit.valid) {
      console.warn("[NagaFile RelatedTools Registry Audit]", audit.issues);
    }
  }, []);

  if (related.length === 0) return null;

  return (
    <section
      aria-label={title ?? t.common.relatedTools}
      className="relative z-10 pt-6 border-t border-[var(--border-hairline)] space-y-3 pointer-events-auto"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-sm sm:text-base font-semibold text-[var(--ink)]">
          {title ?? t.common.relatedTools}
        </h2>
        <Link
          href="/all-tools"
          data-nf-focusable="true"
          className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] rounded px-1.5 py-0.5"
        >
          {t.common.allStudios} →
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-3 gap-2.5 sm:gap-3 nf-watch-stack">
        {related.map((tool) => {
          const loc = getLocalizedTool(tool, locale);
          const href = getToolHref(tool);
          return (
            <Link
              key={tool.id}
              href={href}
              data-nf-focusable="true"
              onClick={() => {
                // Allow native Next.js navigation (never preventDefault) AND trigger immediate hash/state sync
                dispatchToolRouteChange(href);
                onNavigate?.(href, tool.id);
              }}
              onKeyDown={(e) => {
                if (e.key === " ") {
                  e.preventDefault();
                  (e.currentTarget as HTMLAnchorElement).click();
                }
              }}
              className="group relative z-10 pointer-events-auto flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)]/95 p-3.5 sm:p-4 hover-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--canvas)]"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <span className="block text-sm font-semibold text-[var(--ink)] group-hover:underline underline-offset-4 truncate">
                  {loc.title}
                </span>
                <span className="block text-xs text-[var(--ink-muted)] line-clamp-1">
                  {loc.description}
                </span>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
