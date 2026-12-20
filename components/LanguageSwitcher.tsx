"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Globe, Search, X } from "lucide-react";
import { APP_LOCALES, type AppLocale } from "@/lib/locales";
import { useAppState } from "./AppStateProvider";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, localeOption, setLocale, t } = useAppState();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => inputRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return APP_LOCALES;
    return APP_LOCALES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [query]);

  const african = filtered.filter((l) => l.group === "african");
  const global = filtered.filter((l) => l.group === "global");

  const handlePick = (code: AppLocale) => {
    setLocale(code);
    setOpen(false);
    setQuery("");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${t.lang.switchLabel}: ${localeOption.name}`}
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
      >
        <span aria-hidden="true" className="text-sm leading-none">
          {localeOption.flag}
        </span>
        {!compact && <span className="font-mono tracking-wide">{localeOption.shortCode}</span>}
        <Globe className="h-3.5 w-3.5 text-[var(--ink-muted)] hidden sm:inline" aria-hidden="true" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 p-3 pt-16 sm:pt-24 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={t.lang.switchLabel}
          onClick={() => setOpen(false)}
        >
          <div
            className="surface-glass w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" aria-hidden="true" />
                <h2 className="font-display text-sm font-semibold text-[var(--ink)] truncate">
                  {t.lang.switchLabel}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t.nav.close}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative my-3">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.lang.searchPlaceholder}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] ps-9 pe-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]/15"
              />
            </div>

            <div className="max-h-[60vh] overflow-y-auto space-y-4 pe-1">
              {african.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                    {t.lang.africanGroup}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {african.map((opt) => {
                      const active = opt.code === locale;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => handlePick(opt.code)}
                          className={`flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-start transition-colors ${
                            active
                              ? "border-[var(--ink)] bg-[var(--surface-subtle)] text-[var(--ink)]"
                              : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className="text-base leading-none" aria-hidden="true">
                              {opt.flag}
                            </span>
                            <span className="flex flex-col min-w-0">
                              <span className="text-xs font-semibold text-[var(--ink)] truncate">
                                {opt.nativeName}
                              </span>
                              <span className="text-[11px] text-[var(--ink-muted)] truncate">
                                {opt.name}
                              </span>
                            </span>
                          </span>
                          {active && <Check className="h-4 w-4 shrink-0 text-[var(--ink)]" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {global.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                    {t.lang.globalGroup}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {global.map((opt) => {
                      const active = opt.code === locale;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => handlePick(opt.code)}
                          className={`flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-start transition-colors ${
                            active
                              ? "border-[var(--ink)] bg-[var(--surface-subtle)] text-[var(--ink)]"
                              : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className="text-base leading-none" aria-hidden="true">
                              {opt.flag}
                            </span>
                            <span className="flex flex-col min-w-0">
                              <span className="text-xs font-semibold text-[var(--ink)] truncate">
                                {opt.nativeName}
                              </span>
                              <span className="text-[11px] text-[var(--ink-muted)] truncate">
                                {opt.name}
                                {opt.dir === "rtl" ? " · RTL" : ""}
                              </span>
                            </span>
                          </span>
                          {active && <Check className="h-4 w-4 shrink-0 text-[var(--ink)]" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {filtered.length === 0 && (
                <p className="py-8 text-center text-sm text-[var(--ink-muted)]">{t.lang.noMatch}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
