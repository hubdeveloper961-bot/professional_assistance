"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useAppState } from "@/components/AppStateProvider";
import { StudioIcon } from "@/components/StudioIcon";

export default function HistoryPage() {
  const { history, clearHistory, t } = useAppState();

  return (
    <div className="nf-container py-8 sm:py-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display nf-section-title font-semibold text-[var(--ink)]">
            {t.pages.historyTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)]">Stored strictly on your device.</p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={clearHistory}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t.pages.clearHistory}</span>
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-10 text-center space-y-3">
          <p className="text-sm text-[var(--ink-secondary)]">{t.pages.historyEmpty}</p>
          <Link href="/" className="inline-flex min-h-10 items-center rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]">
            {t.common.backToHome}
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]">
          {history.map((item) => (
            <li key={item.id}>
              <Link href={item.href} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--surface-subtle)] transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <StudioIcon slug={item.studio} className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                  <span className="text-sm font-medium text-[var(--ink)] truncate">{item.title}</span>
                </div>
                <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums shrink-0">
                  {new Date(item.timestamp).toLocaleString()}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
