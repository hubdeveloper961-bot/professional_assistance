"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Search,
  X,
  ZoomIn,
} from "lucide-react";
import { DEVELOPER } from "@/src/config/developer";
import {
  CEO_FACTS_101,
  CEO_FACT_CATEGORIES,
  type CeoFactCategory,
} from "@/src/data/ceoFacts101";
import { CeoSpotlightModal } from "@/src/components/ceo/CeoSpotlightModal";
import { useAppState } from "./AppStateProvider";

function LinkedInIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

export function CeoSpotlight101({ variant = "home" }: { variant?: "home" | "full" }) {
  const { t, translate } = useAppState();
  const [imgFailed, setImgFailed] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | CeoFactCategory>("all");
  const [modalOpen, setModalOpen] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCopyFact = async (id: number, question: string, answer: string) => {
    try {
      await navigator.clipboard.writeText(`#${id} ${question} — ${answer}`);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<CeoFactCategory, number> = {
      identity: 0,
      privacy: 0,
      studios: 0,
      tech: 0,
      global: 0,
      ux: 0,
      support: 0,
    };
    for (const f of CEO_FACTS_101) counts[f.category] += 1;
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CEO_FACTS_101.filter((fact) => {
      if (category !== "all" && fact.category !== category) return false;
      if (!q) return true;
      const catLabel = t.ceo.categories[fact.category].toLowerCase();
      return (
        String(fact.id).includes(q) ||
        fact.question.toLowerCase().includes(q) ||
        fact.answer.toLowerCase().includes(q) ||
        catLabel.includes(q) ||
        fact.keywords.some((k) => k.includes(q))
      );
    });
  }, [query, category, t.ceo.categories]);

  const isHomeCompact = variant === "home" && query.trim() === "" && category === "all";
  const visibleFacts = isHomeCompact ? filtered.slice(0, 6) : filtered;

  return (
    <section
      aria-label={t.ceo.eyebrow}
      className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)]/95 p-4 sm:p-6 lg:p-7 shadow-[var(--elevation-soft)] space-y-5"
    >
      {/* Executive CEO Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
        <button
          type="button"
          data-nf-focusable="true"
          onClick={() => setModalOpen(true)}
          aria-label={`Open full profile and zoomable portrait for ${DEVELOPER.name}`}
          className="group flex flex-col sm:flex-row items-center sm:items-start lg:items-center gap-4 min-w-0 text-center sm:text-start rounded-xl p-1.5 -m-1.5 transition-colors hover:bg-[var(--surface-subtle)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] cursor-zoom-in"
        >
          <span className="relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] flex items-center justify-center ring-0 transition-all group-hover:ring-2 group-hover:ring-[var(--ink)]/25">
            {imgFailed ? (
              <span className="font-display text-lg font-semibold text-[var(--ink)] select-none">
                {DEVELOPER.initials}
              </span>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={DEVELOPER.avatar}
                alt={DEVELOPER.name}
                width={80}
                height={80}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
              />
            )}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100"
            >
              <ZoomIn className="h-4 w-4 text-white" />
            </span>
          </span>

          <span className="min-w-0 space-y-1 block">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              {t.ceo.eyebrow}
            </span>
            <span className="block font-display text-lg sm:text-2xl font-semibold tracking-tight text-[var(--ink)] group-hover:underline underline-offset-4 decoration-[var(--border-strong)]">
              {DEVELOPER.name}
            </span>
            <span className="block text-xs sm:text-sm font-medium text-[var(--ink-secondary)]">
              {t.developer.sectionLabel}
            </span>
            <span className="inline-flex items-center justify-center sm:justify-start gap-2 text-xs text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.developer.location}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                <ZoomIn className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Expand</span>
              </span>
            </span>
          </span>
        </button>

        {/* Direct CEO Contact Controls */}
        <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2 shrink-0">
          <a
            href={`mailto:${DEVELOPER.email}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] max-w-full"
          >
            <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[180px] sm:max-w-none">{DEVELOPER.email}</span>
          </a>

          <button
            type="button"
            onClick={() => void handleCopyEmail()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap shrink-0"
          >
            {copiedEmail ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copiedEmail ? t.developer.emailCopied : t.developer.copyEmail}</span>
          </button>

          <a
            href={DEVELOPER.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3 text-xs font-semibold text-[var(--canvas)] hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <LinkedInIcon className="h-3.5 w-3.5" />
            <span>{t.developer.linkedin}</span>
            <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
          </a>

          <a
            href={DEVELOPER.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.developer.whatsapp}</span>
          </a>
        </div>
      </div>

      {/* 101 Instant Search & Category Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="font-display text-sm sm:text-base font-semibold text-[var(--ink)]">
              {t.ceo.title}
            </h3>
            <p className="text-xs text-[var(--ink-secondary)] max-w-2xl">
              {t.ceo.subtitle}
            </p>
          </div>
          <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums shrink-0">
            {translate("ceo.showingCount", {
              shown: visibleFacts.length,
              total: CEO_FACTS_101.length,
            })}
          </span>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.ceo.searchPlaceholder}
            aria-label={t.ceo.searchPlaceholder}
            className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)]/70 ps-10 pe-10 text-xs sm:text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink)] focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]/15"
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
            onClick={() => setCategory("all")}
            className={`min-h-8 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              category === "all"
                ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
            }`}
          >
            {t.ceo.allCategories}
          </button>
          {CEO_FACT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-8 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                category === cat
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {t.ceo.categories[cat]}{" "}
              <span className="opacity-65 tabular-nums">({categoryCounts[cat]})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Facts Grid */}
      {visibleFacts.length > 0 ? (
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            variant === "full" ? "xl:grid-cols-3" : "lg:grid-cols-3"
          } gap-2.5 nf-watch-stack`}
        >
          {visibleFacts.map((fact) => {
            const isCopied = copiedId === fact.id;
            return (
              <article
                key={fact.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 p-3.5 hover:border-[var(--border-strong)] transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono font-semibold text-[var(--ink-muted)] tabular-nums">
                      #{String(fact.id).padStart(2, "0")}
                    </span>
                    <span className="text-[var(--ink-muted)] truncate">
                      {t.ceo.categories[fact.category]}
                    </span>
                  </div>
                  <h4 className="text-xs sm:text-[13px] font-semibold text-[var(--ink)] leading-snug">
                    {fact.question}
                  </h4>
                  <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                    {fact.answer}
                  </p>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => void handleCopyFact(fact.id, fact.question, fact.answer)}
                    className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                  >
                    {isCopied ? (
                      <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>{isCopied ? t.ceo.copiedFact : t.ceo.copyFact}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="py-8 text-center text-xs sm:text-sm text-[var(--ink-muted)]">
          {t.ceo.noFacts}
        </p>
      )}

      {variant === "home" && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
            {isHomeCompact
              ? `${visibleFacts.length} / ${CEO_FACTS_101.length}`
              : translate("ceo.showingCount", {
                  shown: visibleFacts.length,
                  total: CEO_FACTS_101.length,
                })}
          </span>
          <Link
            href="/ceo"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)] hover:opacity-90 whitespace-nowrap"
          >
            <span>{t.ceo.viewAllCta}</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      )}
      <CeoSpotlightModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </section>
  );
}
