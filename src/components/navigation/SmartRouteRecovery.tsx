"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Compass,
  Grid,
  Home,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { matchBrokenRoute } from "@/src/lib/navigation/routeMatcher";
import { dispatchToolRouteChange } from "@/src/lib/navigation/toolRoutes";
import { StudioIcon } from "@/components/StudioIcon";

const STUDENT_RESCUE_LINKS = [
  { label: "CV & Resume Builder", href: "/studio/docs?tab=cv" },
  { label: "Citations & References", href: "/studio/education?tab=citations" },
  { label: "Teacher Exam Builder", href: "/studio/education?tab=exam" },
  { label: "Book Authoring Studio", href: "/studio/education?tab=book" },
  { label: "NagaDiagram Studio", href: "/studio/diagrams?tab=flowchart" },
  { label: "NagaWire Prototype", href: "/studio/design?tab=wire" },
];

const STATIONARY_RESCUE_LINKS = [
  { label: "Compress PDF (Target KB)", href: "/studio/pdf#pdf-suite/compress-pdf" },
  { label: "Merge & Split PDF", href: "/studio/pdf#pdf-suite/merge-pdf" },
  { label: "PDF ↔ PUB Transfer", href: "/studio/pdf?mode=pub-to-pdf#pub-transfer" },
  { label: "Passport Print Sheet", href: "/studio/passport#print-sheet-generator" },
  { label: "Official Letters (12)", href: "/studio/docs?tab=letters" },
  { label: "Cards & Flyers (NagaFrame)", href: "/studio/design?tab=frame&preset=cards" },
];

export function SmartRouteRecovery({
  attemptedPath,
  contextHint,
}: {
  attemptedPath?: string;
  contextHint?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const sourcePath = attemptedPath || pathname || "";

  const [searchQuery, setSearchQuery] = useState("");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [cancelled, setCancelled] = useState(false);

  const activeQuery = searchQuery.trim() || sourcePath;
  const matches = useMemo(() => matchBrokenRoute(activeQuery, 6), [activeQuery]);
  const topMatch = matches[0];
  const shouldAutoRedirect =
    !searchQuery.trim() &&
    !cancelled &&
    Boolean(topMatch && topMatch.confidence === "high" && topMatch.href && topMatch.href !== sourcePath);

  useEffect(() => {
    if (!shouldAutoRedirect || !topMatch) {
      const raf = window.requestAnimationFrame(() => setCountdown(null));
      return () => window.cancelAnimationFrame(raf);
    }

    const initRaf = window.requestAnimationFrame(() => setCountdown(4));
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev === null) return 4;
        if (prev <= 1) {
          window.clearInterval(timer);
          dispatchToolRouteChange(topMatch.href);
          router.replace(topMatch.href);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.cancelAnimationFrame(initRaf);
      window.clearInterval(timer);
    };
  }, [shouldAutoRedirect, topMatch, router]);

  return (
    <div className="nf-container py-8 sm:py-14 space-y-8 max-w-5xl">
      {/* Reassuring Smart Recovery Hero (Zero harsh 404/400 error walls) */}
      <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 sm:p-8 shadow-[var(--elevation-soft)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Smart Link Recovery</span>
          </div>

          {shouldAutoRedirect && topMatch && countdown !== null && countdown > 0 && (
            <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-sky-500/35 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-900 dark:text-sky-200">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Opening <strong>{topMatch.title}</strong> in{" "}
                <span className="font-mono tabular-nums font-bold">{countdown}s</span>…
              </span>
              <button
                type="button"
                data-nf-focusable="true"
                onClick={() => {
                  setCancelled(true);
                  setCountdown(null);
                }}
                className="inline-flex items-center gap-0.5 rounded bg-[var(--surface)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--ink)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
              >
                <X className="h-3 w-3" /> Cancel
              </button>
              <Link
                href={topMatch.href}
                data-nf-focusable="true"
                onClick={() => dispatchToolRouteChange(topMatch.href)}
                className="rounded bg-[var(--ink)] px-2 py-0.5 text-[11px] font-semibold text-[var(--canvas)]"
              >
                Go Now
              </Link>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h1 className="font-display nf-section-title font-semibold text-[var(--ink)]">
            {contextHint || "We matched your link to the closest NagaFile workspace."}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] max-w-2xl leading-relaxed">
            {sourcePath ? (
              <>
                That address (<code className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[11px] break-all">{sourcePath}</code>) moved or had a small typo — pick one of the matched tools below or search any studio instantly.
              </>
            ) : (
              "Pick one of the matched workspaces below or search any of our 13 free local studios."
            )}
          </p>
        </div>

        {/* Live Search Filter */}
        <div className="relative max-w-xl">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setCancelled(true);
              setSearchQuery(e.target.value);
            }}
            placeholder="Search tools (e.g., compress, cv, cite, exam, wire, diagram)..."
            aria-label="Search NagaFile tools"
            className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] ps-10 pe-10 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink)] focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] absolute end-1.5 top-1/2 -translate-y-1/2"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Primary Recovery Actions */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          {topMatch && (
            <Link
              href={topMatch.href}
              data-nf-focusable="true"
              onClick={() => dispatchToolRouteChange(topMatch.href)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-4 font-semibold text-[var(--canvas)] hover:opacity-90"
            >
              <span>Open {topMatch.title}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          )}
          <Link
            href="/all-tools"
            data-nf-focusable="true"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            <Grid className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All Tools</span>
          </Link>
          <Link
            href="/"
            data-nf-focusable="true"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-4 font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Home</span>
          </Link>
        </div>
      </section>

      {/* Top Ranked Fuzzy Matches */}
      <section className="space-y-3">
        <h2 className="font-display text-sm sm:text-base font-semibold text-[var(--ink)]">
          {searchQuery.trim() ? `Matches for "${searchQuery.trim()}"` : "Closest Matching Workspaces"}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 nf-watch-stack">
          {matches.map((match) => (
            <Link
              key={match.id}
              href={match.href}
              data-nf-focusable="true"
              onClick={() => dispatchToolRouteChange(match.href)}
              className="group pointer-events-auto flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 hover-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink)]">
                    {match.studio ? (
                      <StudioIcon slug={match.studio} className="h-4 w-4" />
                    ) : (
                      <Compass className="h-4 w-4" />
                    )}
                  </span>
                  <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide bg-[var(--surface-subtle)] text-[var(--ink-muted)]">
                    {match.confidence === "high" ? "Best Match" : match.type}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[var(--ink)] group-hover:underline underline-offset-4">
                  {match.title}
                </h3>
                <p className="text-xs text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">
                  {match.description}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)] text-[11px] text-[var(--ink-muted)]">
                <span className="truncate">{match.matchedReason}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Student & Stationary Rescue Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 space-y-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[var(--ink)]">
              Student Rescue Shortcuts
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Jump straight back to assignments, citations, exams, books, or diagrams.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs nf-watch-stack">
            {STUDENT_RESCUE_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                data-nf-focusable="true"
                onClick={() => dispatchToolRouteChange(item.href)}
                className="flex min-h-10 items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 font-medium text-[var(--ink)] hover:border-[var(--border-strong)]"
              >
                <span className="truncate">{item.label}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] rtl:rotate-180" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 space-y-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[var(--ink)]">
              Stationary &amp; Print-Shop Shortcuts
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Fast access for PDF compression, PUB transfer, passport sheets, and letters.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs nf-watch-stack">
            {STATIONARY_RESCUE_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                data-nf-focusable="true"
                onClick={() => dispatchToolRouteChange(item.href)}
                className="flex min-h-10 items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 font-medium text-[var(--ink)] hover:border-[var(--border-strong)]"
              >
                <span className="truncate">{item.label}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] rtl:rotate-180" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
