"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Mail, MapPin, MessageCircle, Phone, ZoomIn } from "lucide-react";
import { DEVELOPER } from "@/src/config/developer";
import { CeoSpotlightModal } from "@/src/components/ceo/CeoSpotlightModal";
import { useAppState } from "./AppStateProvider";

interface DeveloperCreditProps {
  variant?: "footer" | "about";
}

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

export function DeveloperCredit({ variant = "footer" }: DeveloperCreditProps) {
  const { t } = useAppState();
  const [imgFailed, setImgFailed] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  if (variant === "about") {
    return (
      <section
        aria-label={t.developer.sectionLabel}
        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]/95 p-5 sm:p-8 shadow-[var(--elevation-soft)]"
      >
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 sm:gap-7">
          <button
            type="button"
            data-nf-focusable="true"
            onClick={() => setModalOpen(true)}
            aria-label={`Open full profile and zoomable portrait for ${DEVELOPER.name}`}
            className="group relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] flex items-center justify-center transition-all hover:ring-2 hover:ring-[var(--ink)]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] cursor-zoom-in"
          >
            {imgFailed ? (
              <span className="font-display text-2xl font-semibold text-[var(--ink)] select-none">
                {DEVELOPER.initials}
              </span>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={DEVELOPER.avatar}
                alt={DEVELOPER.name}
                width={112}
                height={112}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
              />
            )}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100"
            >
              <ZoomIn className="h-5 w-5 text-white" />
            </span>
          </button>

          <div className="flex-1 min-w-0 text-center sm:text-start space-y-3">
            <div className="space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--ink)]">
                {DEVELOPER.name}
              </h2>
              <p className="text-xs sm:text-sm font-medium text-[var(--ink-secondary)]">
                {t.developer.sectionLabel}
              </p>
              <p className="inline-flex items-center justify-center sm:justify-start gap-1 text-xs text-[var(--ink-muted)]">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.developer.location}</span>
              </p>
            </div>

            <p className="text-sm leading-relaxed text-[var(--ink-secondary)] max-w-2xl">
              {t.developer.bio}
            </p>

            {/* Email row: clickable mailto + one-click Copy Email */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <a
                href={`mailto:${DEVELOPER.email}`}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)] max-w-full"
              >
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{DEVELOPER.email}</span>
              </a>

              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                aria-label={copiedEmail ? t.developer.emailCopied : t.developer.copyEmail}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap shrink-0"
              >
                {copiedEmail ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copiedEmail ? t.developer.emailCopied : t.developer.copyEmail}</span>
              </button>
            </div>

            {/* Social & Contact Links */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <a
                href={DEVELOPER.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
              >
                <LinkedInIcon className="h-3.5 w-3.5" />
                <span>{t.developer.linkedin}</span>
                <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
              </a>

              <a
                href={DEVELOPER.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.developer.whatsapp}</span>
                <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
              </a>

              <a
                href={`tel:${DEVELOPER.phoneDisplay.replace(/\s+/g, "")}`}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap shrink-0 tabular-nums"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{DEVELOPER.phoneDisplay}</span>
              </a>
            </div>
          </div>
        </div>
        <CeoSpotlightModal open={modalOpen} onClose={() => setModalOpen(false)} />
      </section>
    );
  }

  return (
    <div
      aria-label={t.developer.sectionLabel}
      className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)]/95 p-3 sm:px-4 sm:py-3"
    >
      <button
        type="button"
        data-nf-focusable="true"
        onClick={() => setModalOpen(true)}
        aria-label={`Open full profile and zoomable portrait for ${DEVELOPER.name}`}
        className="group flex items-center gap-3 min-w-0 text-start rounded-lg p-1 -m-1 transition-colors hover:bg-[var(--surface-subtle)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] cursor-zoom-in"
      >
        <span className="relative h-10 w-10 sm:h-11 sm:w-11 shrink-0 overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] flex items-center justify-center transition-all group-hover:ring-2 group-hover:ring-[var(--ink)]/25">
          {imgFailed ? (
            <span className="font-display text-xs font-semibold text-[var(--ink)] select-none">
              {DEVELOPER.initials}
            </span>
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={DEVELOPER.avatar}
              alt={DEVELOPER.name}
              width={44}
              height={44}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
            />
          )}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100"
          >
            <ZoomIn className="h-3.5 w-3.5 text-white" />
          </span>
        </span>
        <span className="min-w-0 block">
          <span className="block text-xs sm:text-sm font-semibold text-[var(--ink)] truncate group-hover:underline underline-offset-2">
            {DEVELOPER.name}
          </span>
          <span className="block text-[11px] sm:text-xs text-[var(--ink-muted)] truncate">
            {t.developer.sectionLabel}
          </span>
        </span>
      </button>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
        <a
          href={`mailto:${DEVELOPER.email}`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] max-w-full"
        >
          <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-[180px] sm:max-w-none">{DEVELOPER.email}</span>
        </a>

        <button
          type="button"
          onClick={() => void handleCopyEmail()}
          title={copiedEmail ? t.developer.emailCopied : t.developer.copyEmail}
          aria-label={copiedEmail ? t.developer.emailCopied : t.developer.copyEmail}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap shrink-0"
        >
          {copiedEmail ? (
            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">
            {copiedEmail ? t.developer.emailCopied : t.common.copy}
          </span>
        </button>

        <a
          href={DEVELOPER.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${DEVELOPER.name} — ${t.developer.linkedin}`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
        >
          <LinkedInIcon className="h-3.5 w-3.5" />
          <span>{t.developer.linkedin}</span>
        </a>

        <a
          href={DEVELOPER.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${DEVELOPER.name} — ${t.developer.whatsapp}`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
        >
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.developer.whatsapp}</span>
        </a>
      </div>
      <CeoSpotlightModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
