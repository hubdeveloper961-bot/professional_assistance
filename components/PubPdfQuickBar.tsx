"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRightLeft, FileArchive, Info, Layers, X } from "lucide-react";
import { useAppState } from "@/components/AppStateProvider";

export function PubPdfQuickBar() {
  const { t } = useAppState();
  const [showNote, setShowNote] = useState(false);

  return (
    <div
      role="region"
      aria-label={t.quickBar.label}
      className="print:hidden border-b border-[var(--border-hairline)] bg-[var(--surface)]/80 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-3 py-1.5 sm:px-5 md:justify-between">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-muted)] mr-1 whitespace-nowrap">
            <ArrowRightLeft className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            {t.quickBar.label}
          </span>

          <Link
            href="/studio/pdf?mode=pub-to-pdf#pub-transfer"
            className="inline-flex min-h-7 items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--ink)] px-2.5 text-[11px] font-semibold text-[var(--canvas)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <ArrowRightLeft className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{t.quickBar.pubToPdf}</span>
          </Link>

          <Link
            href="/studio/pdf?mode=pdf-to-pub#pub-transfer"
            className="inline-flex min-h-7 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-[11px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
          >
            <span>{t.quickBar.pdfToPub}</span>
          </Link>

          <Link
            href="/studio/pdf#pdf-suite/merge-pdf"
            className="inline-flex min-h-7 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap shrink-0"
          >
            <Layers className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{t.quickBar.mergePdf}</span>
          </Link>

          <Link
            href="/studio/pdf#pdf-suite/compress-pdf"
            className="inline-flex min-h-7 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] whitespace-nowrap shrink-0"
          >
            <FileArchive className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{t.quickBar.compressPdf}</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setShowNote((v) => !v)}
          aria-expanded={showNote}
          className="inline-flex min-h-7 items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 text-[11px] font-medium text-amber-900 dark:text-amber-200 transition-colors hover:bg-amber-500/20 whitespace-nowrap shrink-0"
        >
          <Info className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{t.quickBar.pubBadge}</span>
        </button>
      </div>

      {showNote && (
        <div className="border-t border-amber-500/25 bg-amber-500/10">
          <div className="mx-auto flex max-w-7xl items-start justify-between gap-3 px-3 py-2 text-xs leading-relaxed text-amber-950 dark:text-amber-100 sm:px-5">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <p>{t.quickBar.pubNote}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowNote(false)}
              aria-label={t.quickBar.close}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-amber-600/30 hover:bg-amber-500/20"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
