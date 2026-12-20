"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Minimize2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useAppState } from "./AppStateProvider";
import { NagaFileLogo } from "./NagaFileLogo";

export type ScanOverlayStatus = "idle" | "running" | "done" | "error" | "cancelled";

export interface ScanProgressOverlayProps {
  open: boolean;
  status: ScanOverlayStatus;
  title?: string;
  fileName?: string;
  fromExt?: string;
  toExt?: string;
  progress?: number | null;
  startedAt?: number;
  note?: string;
  errorMessage?: string;
  onCancel?: () => void;
  onClose?: () => void;
}

export function ScanProgressOverlay({
  open,
  status,
  title,
  fileName,
  fromExt,
  toExt,
  progress = null,
  startedAt,
  note,
  errorMessage,
  onCancel,
  onClose,
}: ScanProgressOverlayProps) {
  const { t, translate } = useAppState();
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!open || status !== "running") return;
    const origin = startedAt ?? Date.now();
    const tick = () => setElapsedSec(Math.max(0, (Date.now() - origin) / 1000));
    const raf = window.requestAnimationFrame(tick);
    const id = window.setInterval(tick, 100);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, [open, status, startedAt]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (status === "running" && onCancel) onCancel();
        else if (onClose) onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, status, onCancel, onClose]);

  const roundedSec = Math.floor(elapsedSec);
  const encouragement =
    elapsedSec >= 20
      ? t.scan.stageTwentyPlus
      : elapsedSec >= 10
      ? t.scan.stageTenPlus
      : t.scan.stageEarly;

  const heading =
    status === "done"
      ? t.scan.titleDone
      : status === "error"
      ? t.scan.titleError
      : status === "cancelled"
      ? t.scan.titleCancelled
      : title || t.scan.title;

  const isPubTransfer =
    fromExt?.toUpperCase() === "PUB" || toExt?.toUpperCase() === "PUB";

  const hasDeterminate = typeof progress === "number" && Number.isFinite(progress);
  const pct = hasDeterminate ? Math.max(0, Math.min(100, Math.round(progress))) : null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="nf-scan-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          aria-label={heading}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 backdrop-blur-xs print:hidden"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:p-6 shadow-2xl"
          >
            {/* Holographic scan preview frame */}
            <div className="relative flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]">
              <div className="nf-draft-grid absolute inset-0 opacity-90" />
              <div className="nf-draft-ticks absolute inset-0 opacity-80" />

              {status === "running" && (
                <div
                  aria-hidden="true"
                  className="holo-scan-beam pointer-events-none absolute inset-x-0 top-0 h-14"
                  style={{
                    background:
                      "linear-gradient(180deg, transparent 0%, rgba(217,164,65,0.16) 45%, rgba(16,185,129,0.34) 88%, rgba(255,255,255,0.85) 100%)",
                  }}
                />
              )}

              {/* Drafting reticle corner marks */}
              <span className="absolute top-2.5 start-2.5 h-3 w-3 border-t border-s border-[var(--ink)]/35" />
              <span className="absolute top-2.5 end-2.5 h-3 w-3 border-t border-e border-[var(--ink)]/35" />
              <span className="absolute bottom-2.5 start-2.5 h-3 w-3 border-b border-s border-[var(--ink)]/35" />
              <span className="absolute bottom-2.5 end-2.5 h-3 w-3 border-b border-e border-[var(--ink)]/35" />

              <div className="relative z-10 flex flex-col items-center gap-2.5 px-3 text-center">
                {status === "done" ? (
                  <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : status === "error" ? (
                  <AlertCircle className="h-10 w-10 text-red-600 dark:text-red-400" aria-hidden="true" />
                ) : status === "cancelled" ? (
                  <XCircle className="h-10 w-10 text-[var(--ink-muted)]" aria-hidden="true" />
                ) : (
                  <NagaFileLogo size={40} />
                )}

                {/* Format Transfer Pill */}
                {(fromExt || toExt) && (
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)]/90 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-[var(--ink)] shadow-xs">
                    {fromExt && <span>{fromExt.toUpperCase()}</span>}
                    {fromExt && toExt && (
                      <ArrowRight className="h-3 w-3 text-emerald-600 dark:text-emerald-400 rtl:rotate-180" aria-hidden="true" />
                    )}
                    {toExt && <span>{toExt.toUpperCase()}</span>}
                  </div>
                )}

                {/* Live elapsed seconds readout */}
                <div className="flex items-center gap-2 font-mono text-[11px] font-medium tabular-nums text-[var(--ink-secondary)]">
                  {pct !== null && status === "running" && (
                    <>
                      <span className="text-[var(--ink)]">{pct}%</span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <span>{translate("scan.elapsedLabel", { seconds: roundedSec })}</span>
                </div>
              </div>
            </div>

            {/* Heading, dynamic 10s+ encouragement & filename */}
            <div className="mt-4 text-center space-y-1">
              <h2 className="font-display text-base font-semibold tracking-tight text-[var(--ink)]">
                {heading}
              </h2>

              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={status === "running" ? encouragement : status}
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className={`min-h-[1.5rem] text-xs leading-relaxed ${
                    status === "error"
                      ? "text-red-600 dark:text-red-400"
                      : status === "done"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  {status === "running"
                    ? encouragement
                    : status === "done"
                    ? t.scan.doneHint
                    : status === "error"
                    ? errorMessage || t.scan.errorHint
                    : t.scan.titleCancelled}
                </motion.p>
              </AnimatePresence>

              {fileName && (
                <p className="inline-flex max-w-full items-center justify-center gap-1.5 font-mono text-[11px] text-[var(--ink-muted)]">
                  <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{fileName}</span>
                </p>
              )}

              {(note || isPubTransfer) && (
                <p className="text-[11px] leading-snug text-amber-700 dark:text-amber-300/90 pt-0.5">
                  {note || t.scan.pubNote}
                </p>
              )}
            </div>

            {/* Progress Bar */}
            {status === "running" && (
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                {pct !== null ? (
                  <div
                    className="h-full origin-left bg-emerald-600 dark:bg-emerald-400 transition-transform duration-150 ease-out"
                    style={{ transform: `scaleX(${Math.max(0.03, pct / 100)})` }}
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="scan-indeterminate-bar h-full w-1/2 rounded-full bg-gradient-to-r from-amber-500 via-emerald-500 to-amber-500"
                  />
                )}
              </div>
            )}

            {/* Footer controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[var(--ink-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span className="truncate">{t.scan.localBadge}</span>
              </span>

              <div className="flex items-center gap-2 shrink-0">
                {status === "running" && onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] whitespace-nowrap"
                  >
                    <Minimize2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{t.scan.hide}</span>
                  </button>
                )}
                {status === "running" && onCancel ? (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="inline-flex h-8 items-center rounded-lg border border-red-500/40 bg-red-500/10 px-3 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-500/15 whitespace-nowrap"
                  >
                    {t.scan.cancel}
                  </button>
                ) : onClose ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex h-8 items-center rounded-lg bg-[var(--ink)] px-3.5 text-xs font-semibold text-[var(--canvas)] hover:opacity-90 whitespace-nowrap"
                  >
                    {t.scan.close}
                  </button>
                ) : null}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
