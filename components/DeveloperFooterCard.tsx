"use client";

import { useCallback, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  Mail,
  MessageCircle,
  Phone,
  ZoomIn,
} from "lucide-react";
import { CeoSpotlightModal } from "@/src/components/ceo/CeoSpotlightModal";

import {
  DEVELOPER_LINKEDIN_URL,
  IS_DEVELOPER_LINKEDIN_CONFIGURED,
  LOCKED_DEVELOPER_EMAIL,
  LOCKED_DEVELOPER_NAME,
  LOCKED_DEVELOPER_PHONE_DISPLAY,
  LOCKED_DEVELOPER_PHONE_E164,
  LOCKED_DEVELOPER_PHOTO_PATH,
  LOCKED_DEVELOPER_WHATSAPP_URL,
} from "@/lib/brand";
import type { Translations } from "@/lib/i18n";

function LinkedInMark({ className = "h-3.5 w-3.5 shrink-0" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

interface DeveloperFooterCardProps {
  t: Translations;
}

/**
 * Locked Developer Footer & Contact Card.
 * The portrait asset, name, and primary contacts are statically bundled in lib/brand.ts.
 * No upload inputs, localStorage overrides, query params, or hide/replace controls exist.
 */
export function DeveloperFooterCard({ t }: DeveloperFooterCardProps) {
  const copy = t.footer.developer;
  const [portraitOpen, setPortraitOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");

  const handleCopyEmail = useCallback(async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(LOCKED_DEVELOPER_EMAIL);
      } else {
        const helper = document.createElement("textarea");
        helper.value = LOCKED_DEVELOPER_EMAIL;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
      }
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 2200);
    } catch {
      setCopyState("error");
      window.setTimeout(() => setCopyState("idle"), 2200);
    }
  }, []);

  const renderAvatarImage = (sizeClass: string, roundedClass: string) => {
    if (imageFailed) {
      return (
        <div
          aria-label={copy.portraitAlt}
          className={`${sizeClass} ${roundedClass} flex items-center justify-center bg-[var(--surface-subtle)] font-display text-sm font-semibold text-[var(--ink)]`}
        >
          NS
        </div>
      );
    }
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={LOCKED_DEVELOPER_PHOTO_PATH}
        alt={copy.portraitAlt}
        referrerPolicy="no-referrer"
        onError={() => setImageFailed(true)}
        className={`${sizeClass} ${roundedClass} object-cover object-top`}
      />
    );
  };

  return (
    <>
      <div className="surface-luxury rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Developer Identity with Locked Static Portrait */}
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              data-nf-focusable="true"
              onClick={() => setPortraitOpen(true)}
              aria-label={copy.viewPortrait}
              title={copy.viewPortrait}
              className="group relative shrink-0 overflow-hidden rounded-full p-0.5 ring-1 ring-[var(--border-strong)] transition-transform duration-200 ease-out hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] cursor-zoom-in"
            >
              {renderAvatarImage("h-16 w-16 sm:h-[72px] sm:w-[72px]", "rounded-full")}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0.5 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100"
              >
                <ZoomIn className="h-4 w-4 text-white" />
              </span>
            </button>

            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-semibold tracking-tight text-[var(--ink)] text-balance">
                {copy.attribution}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)] max-w-md">
                {copy.role}
              </p>
              <p className="mt-1.5 text-xs text-[var(--ink-muted)] flex flex-wrap items-center gap-1.5">
                <span>{LOCKED_DEVELOPER_NAME}</span>
                <span aria-hidden="true">·</span>
                <span>NagaFile</span>
              </p>
            </div>
          </div>

          {/* Contact & Work Connections */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
            {/* Email mailto + 1-click Copy */}
            <div className="flex items-center divide-x divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60">
              <a
                href={`mailto:${LOCKED_DEVELOPER_EMAIL}`}
                className="inline-flex h-10 items-center gap-2 px-3.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] rounded-l-xl whitespace-nowrap"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" aria-hidden="true" />
                <span className="font-mono text-[11px] sm:text-xs">{LOCKED_DEVELOPER_EMAIL}</span>
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label={`${copy.copyEmail} ${LOCKED_DEVELOPER_EMAIL}`}
                className="inline-flex h-10 items-center gap-1.5 px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] rounded-r-xl whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ink)]"
              >
                {copyState === "copied" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-700 dark:text-emerald-400">{copy.copiedEmail}</span>
                  </>
                ) : copyState === "error" ? (
                  <span>{copy.copyFailed}</span>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.copyEmail}</span>
                  </>
                )}
              </button>
            </div>

            {/* Phone (tel:) */}
            <a
              href={`tel:${LOCKED_DEVELOPER_PHONE_E164}`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 px-3.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" aria-hidden="true" />
              <span className="font-mono tabular-nums text-[11px] sm:text-xs">
                {LOCKED_DEVELOPER_PHONE_DISPLAY}
              </span>
            </a>

            {/* WhatsApp */}
            <a
              href={LOCKED_DEVELOPER_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 px-3.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" aria-hidden="true" />
              <span>{copy.whatsappLabel}</span>
              <ArrowUpRight className="h-3 w-3 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
            </a>

            {/* LinkedIn work connections slot */}
            {IS_DEVELOPER_LINKEDIN_CONFIGURED ? (
              <a
                href={DEVELOPER_LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] px-3.5 text-xs font-medium text-[var(--canvas)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
              >
                <LinkedInMark />
                <span>{copy.linkedinLabel}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
              </a>
            ) : (
              <span
                title={copy.linkedinPending}
                aria-disabled="true"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--border-strong)] px-3.5 text-xs font-medium text-[var(--ink-muted)] whitespace-nowrap shrink-0 select-none"
              >
                <LinkedInMark />
                <span>{copy.linkedinLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-normal">{copy.linkedinPending}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Zoomable CEO Lightbox Modal */}
      <CeoSpotlightModal open={portraitOpen} onClose={() => setPortraitOpen(false)} />
    </>
  );
}
