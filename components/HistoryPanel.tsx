"use client";

import { Download, Trash2 } from "lucide-react";
import type { HistoryEntry } from "@/lib/types";
import { formatBytes, formatTimeShort, triggerDownload } from "@/lib/utils";
import { TOOL_SEO } from "@/lib/seo";

interface HistoryPanelProps {
  entries: HistoryEntry[];
  onClearHistory: () => void;
}

export function HistoryPanel({ entries, onClearHistory }: HistoryPanelProps) {
  if (entries.length === 0) return null;

  return (
    <section
      aria-labelledby="historia-heading"
      className="mt-10 border-t border-[var(--border-hairline)] pt-8"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5">
          <h2
            id="historia-heading"
            className="font-display text-base font-semibold text-[var(--ink)]"
          >
            Historia ya ubadilishaji
          </h2>
          <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
            {entries.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClearHistory}
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] whitespace-nowrap shrink-0"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Safisha</span>
        </button>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] overflow-hidden">
        <ul className="divide-y divide-[var(--border-hairline)]">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[var(--ink)]">
                  {entry.fileName}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[var(--ink-muted)]">
                  <span>{TOOL_SEO[entry.tool].shortLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Faili {entry.itemCount}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatBytes(entry.originalBytes)} → {formatBytes(entry.outputBytes)}
                  </span>
                  {entry.savedPercent > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
                        Imeokolewa {entry.savedPercent}%
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatTimeShort(entry.createdAt)}</span>
                </div>
                {entry.note && (
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    {entry.note}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => triggerDownload(entry.blobUrl, entry.fileName)}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pakua tena</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
