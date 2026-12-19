"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Compass, X } from "lucide-react";
import type { SmartSuggestion } from "@/lib/smartEngine";
import type { Translations } from "@/lib/i18n";

interface SmartInsightsBarProps {
  suggestions: SmartSuggestion[];
  onApply: (suggestion: SmartSuggestion) => void;
  onDismiss: (id: string) => void;
  t: Translations;
}

export function SmartInsightsBar({
  suggestions,
  onApply,
  onDismiss,
  t,
}: SmartInsightsBarProps) {
  if (suggestions.length === 0) return null;

  const getCopy = (s: SmartSuggestion): { title: string; body: string; cta: string } => {
    switch (s.id) {
      case "corrupt":
        return {
          title: t.smart.corruptTitle(s.count ?? 1),
          body: t.smart.corruptBody,
          cta: t.smart.clean,
        };
      case "duplicates":
        return {
          title: t.smart.duplicatesTitle(s.count ?? 1),
          body: t.smart.duplicatesBody,
          cta: t.smart.clean,
        };
      case "mixed-orientation":
        return {
          title: t.smart.mixedOrientTitle,
          body: t.smart.mixedOrientBody,
          cta: t.smart.apply,
        };
      case "route-heavy-compress":
        return {
          title: t.smart.heavyCompressTitle(s.avgMb ?? "2.0"),
          body: t.smart.heavyCompressBody,
          cta: t.smart.apply,
        };
      case "route-png-webp":
        return {
          title: t.smart.pngWebpTitle(s.count ?? 1),
          body: t.smart.pngWebpBody,
          cta: t.smart.apply,
        };
      case "route-images-merge":
        return {
          title: t.smart.imagesMergeTitle(s.count ?? 2),
          body: t.smart.imagesMergeBody,
          cta: t.smart.apply,
        };
      case "route-pdfs-compress":
        return {
          title: t.smart.pdfsCompressTitle(s.count ?? 1),
          body: t.smart.pdfsCompressBody,
          cta: t.smart.apply,
        };
      case "smart-margins":
      default:
        return {
          title: t.smart.smartMarginsTitle(s.recommendedMargin ?? 24),
          body: t.smart.smartMarginsBody,
          cta: t.smart.apply,
        };
    }
  };

  return (
    <div className="space-y-2" aria-label={t.smart.heading}>
      <AnimatePresence initial={false}>
        {suggestions.map((s) => {
          const copy = getCopy(s);
          const isWarn = s.severity === "warn";

          return (
            <motion.div
              key={s.id}
              layout="position"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ type: "spring", stiffness: 460, damping: 36 }}
              className={`flex flex-col gap-2.5 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
                isWarn
                  ? "border-amber-500/30 bg-amber-500/[0.06]"
                  : "border-[var(--border-hairline)] bg-[var(--surface)]"
              }`}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                {isWarn ? (
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                ) : (
                  <Compass
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-secondary)]"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--ink)]">
                    {copy.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    {copy.body}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onApply(s)}
                  className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--canvas)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0 active:scale-[0.97]"
                >
                  {copy.cta}
                </button>
                <button
                  type="button"
                  onClick={() => onDismiss(s.id)}
                  aria-label={t.smart.dismiss}
                  title={t.smart.dismiss}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] transition-colors"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
