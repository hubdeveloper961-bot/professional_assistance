"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Download, Trash2 } from "lucide-react";
import type { HistoryEntry } from "@/lib/types";
import type { Translations } from "@/lib/i18n";
import { formatBytes, formatTimeShort, triggerDownload } from "@/lib/utils";

interface HistoryPanelProps {
  entries: HistoryEntry[];
  onClearHistory: () => void;
  onRedownload?: (entry: HistoryEntry) => void;
  t: Translations;
}

export function HistoryPanel({ entries, onClearHistory, onRedownload, t }: HistoryPanelProps) {
  if (entries.length === 0) return null;

  return (
    <section
      aria-labelledby="historia-heading"
      className="mt-12 border-t border-[var(--border-hairline)] pt-8"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-2.5">
          <h2
            id="historia-heading"
            className="font-display text-base font-semibold tracking-tight text-[var(--ink)]"
          >
            {t.history.heading}
          </h2>
          <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
            {entries.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClearHistory}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] whitespace-nowrap shrink-0 transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.history.clear}</span>
        </button>
      </div>

      <div className="surface-luxury rounded-2xl overflow-hidden">
        <ul className="divide-y divide-[var(--border-hairline)]">
          <AnimatePresence initial={false}>
            {entries.map((entry) => (
              <motion.li
                key={entry.id}
                layout="position"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[var(--ink)]">
                    {entry.fileName}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[var(--ink-muted)]">
                    <span>{t.tools[entry.tool].shortLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{t.history.filesCount(entry.itemCount)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatBytes(entry.originalBytes)} → {formatBytes(entry.outputBytes)}
                    </span>
                    {entry.savedPercent > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
                          {t.history.saved(entry.savedPercent)}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatTimeShort(entry.createdAt, t.intl)}
                    </span>
                  </div>
                  {entry.note && (
                    <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                      {entry.note}
                    </p>
                  )}
                </div>

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => {
                    if (onRedownload) onRedownload(entry);
                    else triggerDownload(entry.blobUrl, entry.fileName);
                  }}
                  className="hover-lift inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.history.redownload}</span>
                </motion.button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </section>
  );
}
