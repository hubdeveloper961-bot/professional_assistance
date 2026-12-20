"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Check,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { DEVELOPER } from "@/src/config/developer";
import {
  CEO_FACTS_101,
  CEO_FACT_CATEGORIES,
  type CeoFactCategory,
} from "@/src/data/ceoFacts101";
import { useAppState } from "@/components/AppStateProvider";

export interface CeoSpotlightModalProps {
  open: boolean;
  onClose: () => void;
  /** Optional initial focus section when opened. */
  initialSection?: "profile" | "facts";
}

const MODAL_EASE = [0.16, 1, 0.3, 1] as const;
const ZOOM_MIN = 1;
const ZOOM_MAX = 2.5;
const ZOOM_STEP = 0.25;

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

async function copyTextSafely(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
    const helper = document.createElement("textarea");
    helper.value = value;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(helper);
    return ok;
  } catch {
    return false;
  }
}

export function CeoSpotlightModal({
  open,
  onClose,
  initialSection = "profile",
}: CeoSpotlightModalProps) {
  const { t, translate } = useAppState();
  const prefersReducedMotion = useReducedMotion();

  const [imgFailed, setImgFailed] = useState(false);
  const [zoom, setZoom] = useState(ZOOM_MIN);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedFactId, setCopiedFactId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | CeoFactCategory>("all");

  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const factsSectionRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const handleZoomIn = useCallback(() => {
    setZoom((prev) => Math.min(ZOOM_MAX, Number((prev + ZOOM_STEP).toFixed(2))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => Math.max(ZOOM_MIN, Number((prev - ZOOM_STEP).toFixed(2))));
  }, []);

  const handleZoomReset = useCallback(() => {
    setZoom(ZOOM_MIN);
  }, []);

  const handleTogglePortraitZoom = useCallback(() => {
    setZoom((prev) => (prev > ZOOM_MIN ? ZOOM_MIN : 1.5));
  }, []);

  const handleClose = useCallback(() => {
    setZoom(ZOOM_MIN);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const rafId = window.requestAnimationFrame(() => {
      if (initialSection === "facts" && factsSectionRef.current) {
        factsSectionRef.current.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          block: "start",
        });
        searchInputRef.current?.focus({ preventScroll: true });
      } else {
        closeButtonRef.current?.focus({ preventScroll: true });
      }
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
        return;
      }
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isTyping) return;

      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        handleZoomIn();
      } else if (event.key === "-") {
        event.preventDefault();
        handleZoomOut();
      } else if (event.key === "0") {
        event.preventDefault();
        handleZoomReset();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [
    open,
    initialSection,
    prefersReducedMotion,
    handleClose,
    handleZoomIn,
    handleZoomOut,
    handleZoomReset,
  ]);

  const handleCopyEmail = useCallback(async () => {
    const ok = await copyTextSafely(DEVELOPER.email);
    if (!ok) return;
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2000);
  }, []);

  const handleCopyFact = useCallback(
    async (id: number, question: string, answer: string) => {
      const ok = await copyTextSafely(`#${id} ${question} — ${answer}`);
      if (!ok) return;
      setCopiedFactId(id);
      window.setTimeout(() => {
        setCopiedFactId((prev) => (prev === id ? null : prev));
      }, 1800);
    },
    []
  );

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
    for (const fact of CEO_FACTS_101) {
      counts[fact.category] += 1;
    }
    return counts;
  }, []);

  const filteredFacts = useMemo(() => {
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

  const transitionDuration = prefersReducedMotion ? 0 : 0.28;
  const backdropDuration = prefersReducedMotion ? 0 : 0.2;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 lg:p-6 print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ceo-spotlight-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: backdropDuration, ease: MODAL_EASE }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          {/* Zoom-In / Zoom-Out Lightbox Container */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1, scale: 1 }
                : { opacity: 0, scale: 0.88, y: 12 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, scale: 1 }
                : { opacity: 0, scale: 0.9, y: 8 }
            }
            transition={{ duration: transitionDuration, ease: MODAL_EASE }}
            className="relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-2xl"
          >
            {/* Sticky Modal Header */}
            <header className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--surface)]/95 px-4 py-3 sm:px-6 backdrop-blur-sm shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 truncate">
                  {t.ceo.eyebrow}
                </p>
                <h2
                  id="ceo-spotlight-modal-title"
                  className="font-display text-base sm:text-lg font-semibold text-[var(--ink)] truncate"
                >
                  {DEVELOPER.name}
                </h2>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Zoom Toolbar */}
                <div
                  role="group"
                  aria-label="Portrait zoom controls"
                  className="hidden sm:inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5"
                >
                  <button
                    type="button"
                    data-nf-focusable="true"
                    onClick={handleZoomOut}
                    disabled={zoom <= ZOOM_MIN}
                    aria-label="Zoom out portrait"
                    title="Zoom Out (-)"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--ink)] hover:bg-[var(--surface)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                  >
                    <ZoomOut className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span
                    className="min-w-[3.25rem] text-center font-mono text-[11px] font-semibold text-[var(--ink-secondary)] tabular-nums select-none"
                    aria-live="polite"
                  >
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    data-nf-focusable="true"
                    onClick={handleZoomIn}
                    disabled={zoom >= ZOOM_MAX}
                    aria-label="Zoom in portrait"
                    title="Zoom In (+)"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--ink)] hover:bg-[var(--surface)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                  >
                    <ZoomIn className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    data-nf-focusable="true"
                    onClick={handleZoomReset}
                    disabled={zoom === ZOOM_MIN}
                    aria-label="Reset portrait zoom"
                    title="Reset Zoom (0)"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  ref={closeButtonRef}
                  type="button"
                  data-nf-focusable="true"
                  onClick={handleClose}
                  aria-label="Close CEO profile modal"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-6">
              {/* Top Profile Split: Zoomable Portrait + Bio & Contacts */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
                {/* Enlarged Zoomable Portrait */}
                <div className="lg:col-span-5 space-y-2.5">
                  <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] select-none">
                    {imgFailed ? (
                      <div className="flex h-full w-full items-center justify-center">
                        <span className="font-display text-5xl font-semibold text-[var(--ink)]">
                          {DEVELOPER.initials}
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        data-nf-focusable="true"
                        onClick={handleTogglePortraitZoom}
                        aria-label={
                          zoom > ZOOM_MIN
                            ? "Reset portrait zoom"
                            : "Zoom in portrait"
                        }
                        className="group relative block h-full w-full overflow-hidden cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ink)]"
                        style={{
                          cursor: zoom > ZOOM_MIN ? "zoom-out" : "zoom-in",
                        }}
                      >
                        <motion.img
                          src={DEVELOPER.avatar}
                          alt={DEVELOPER.name}
                          referrerPolicy="no-referrer"
                          onError={() => setImgFailed(true)}
                          animate={{ scale: zoom }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.26,
                            ease: MODAL_EASE,
                          }}
                          className="h-full w-full object-cover object-top origin-center will-change-transform"
                        />
                        <span className="pointer-events-none absolute bottom-2.5 end-2.5 inline-flex items-center gap-1 rounded-lg border border-white/20 bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs opacity-90 group-hover:opacity-100">
                          {zoom > ZOOM_MIN ? (
                            <ZoomOut className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <ZoomIn className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span className="tabular-nums">
                            {Math.round(zoom * 100)}%
                          </span>
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Mobile / Compact Zoom Controls */}
                  <div
                    role="group"
                    aria-label="Portrait zoom controls"
                    className="flex sm:hidden items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1"
                  >
                    <button
                      type="button"
                      data-nf-focusable="true"
                      onClick={handleZoomOut}
                      disabled={zoom <= ZOOM_MIN}
                      aria-label="Zoom out portrait"
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-[var(--surface)] px-2 text-xs font-medium text-[var(--ink)] disabled:opacity-40"
                    >
                      <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Out</span>
                    </button>
                    <span className="min-w-[3.25rem] text-center font-mono text-xs font-semibold text-[var(--ink-secondary)] tabular-nums">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      data-nf-focusable="true"
                      onClick={handleZoomIn}
                      disabled={zoom >= ZOOM_MAX}
                      aria-label="Zoom in portrait"
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-[var(--surface)] px-2 text-xs font-medium text-[var(--ink)] disabled:opacity-40"
                    >
                      <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>In</span>
                    </button>
                    <button
                      type="button"
                      data-nf-focusable="true"
                      onClick={handleZoomReset}
                      disabled={zoom === ZOOM_MIN}
                      aria-label="Reset portrait zoom"
                      className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] disabled:opacity-40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Full Details, Vision & Direct Contact Actions */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="space-y-1.5">
                    <h3 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--ink)]">
                      {DEVELOPER.name}
                    </h3>
                    <p className="text-xs sm:text-sm font-medium text-[var(--ink-secondary)]">
                      {t.developer.sectionLabel}
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.developer.location}</span>
                    </p>
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {t.developer.bio}
                  </p>

                  {/* 100% Free & Local-First Philosophy */}
                  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 p-3.5 flex items-start gap-2.5">
                    <ShieldCheck
                      className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1 text-xs text-[var(--ink-secondary)]">
                      <p className="font-semibold text-[var(--ink)]">
                        100% Free · 100% Client-Side · Zero AI · Zero Login
                      </p>
                      <p className="leading-relaxed">
                        Every NagaFile studio runs directly inside your browser
                        without backend uploads, accounts, paywalls, or
                        watermarks—engineered to serve students, print shops,
                        and professionals from smartwatch to 4K TV.
                      </p>
                    </div>
                  </div>

                  {/* Direct Contact Actions */}
                  <div className="space-y-2.5 pt-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Direct Contact
                    </p>

                    {/* Email + Copy */}
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`mailto:${DEVELOPER.email}`}
                        data-nf-focusable="true"
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] transition-colors max-w-full"
                      >
                        <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="font-mono text-[11px] sm:text-xs truncate">
                          {DEVELOPER.email}
                        </span>
                      </a>

                      <button
                        type="button"
                        data-nf-focusable="true"
                        onClick={() => void handleCopyEmail()}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0"
                      >
                        {copiedEmail ? (
                          <Check
                            className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {copiedEmail
                            ? t.developer.emailCopied
                            : t.developer.copyEmail}
                        </span>
                      </button>
                    </div>

                    {/* LinkedIn, WhatsApp, Phone */}
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={DEVELOPER.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-nf-focusable="true"
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                      >
                        <LinkedInIcon className="h-3.5 w-3.5" />
                        <span>{t.developer.linkedin}</span>
                        <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
                      </a>

                      <a
                        href={DEVELOPER.whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-nf-focusable="true"
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.developer.whatsapp}</span>
                        <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
                      </a>

                      <a
                        href={`tel:${DEVELOPER.phoneDisplay.replace(/\s+/g, "")}`}
                        data-nf-focusable="true"
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 tabular-nums"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{DEVELOPER.phoneDisplay}</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* 101 Instant-Searchable Facts Inside Modal */}
              <div
                ref={factsSectionRef}
                className="border-t border-[var(--border-hairline)] pt-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-sm sm:text-base font-semibold text-[var(--ink)]">
                      {t.ceo.title}
                    </h3>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {t.ceo.subtitle}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums shrink-0">
                    {translate("ceo.showingCount", {
                      shown: filteredFacts.length,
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
                    ref={searchInputRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.ceo.searchPlaceholder}
                    aria-label={t.ceo.searchPlaceholder}
                    className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)]/70 ps-10 pe-10 text-xs sm:text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink)] focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]/15"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label={t.common.clearSearch}
                      className="absolute end-1.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    data-nf-focusable="true"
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
                      data-nf-focusable="true"
                      onClick={() => setCategory(cat)}
                      className={`min-h-8 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        category === cat
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                          : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      {t.ceo.categories[cat]}{" "}
                      <span className="opacity-65 tabular-nums">
                        ({categoryCounts[cat]})
                      </span>
                    </button>
                  ))}
                </div>

                {filteredFacts.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 nf-watch-stack">
                    {filteredFacts.map((fact) => {
                      const isCopied = copiedFactId === fact.id;
                      return (
                        <article
                          key={fact.id}
                          className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 p-3 hover:border-[var(--border-strong)] transition-colors"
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
                            <h4 className="text-xs font-semibold text-[var(--ink)] leading-snug">
                              {fact.question}
                            </h4>
                            <p className="text-[11px] sm:text-xs text-[var(--ink-secondary)] leading-relaxed">
                              {fact.answer}
                            </p>
                          </div>

                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyFact(
                                  fact.id,
                                  fact.question,
                                  fact.answer
                                )
                              }
                              className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                            >
                              {isCopied ? (
                                <Check
                                  className="h-3 w-3 text-emerald-600 dark:text-emerald-400"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Copy className="h-3 w-3" aria-hidden="true" />
                              )}
                              <span>
                                {isCopied ? t.ceo.copiedFact : t.ceo.copyFact}
                              </span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="py-6 text-center text-xs sm:text-sm text-[var(--ink-muted)]">
                    {t.ceo.noFacts}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
