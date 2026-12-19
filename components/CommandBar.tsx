"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Command } from "lucide-react";
import type { Translations } from "@/lib/i18n";

interface CommandBarProps {
  onExecute: (raw: string) => void;
  t: Translations;
}

export function CommandBar({ onExecute, t }: CommandBarProps) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  // Global Cmd/Ctrl + K shortcut to focus quick command bar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape" && document.activeElement === inputRef.current) {
        setFocused(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!focused) return;
    const onMouseDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [focused]);

  const submit = (cmd: string) => {
    if (!cmd.trim()) return;
    onExecute(cmd);
    setValue("");
    setFocused(false);
    inputRef.current?.blur();
  };

  return (
    <div ref={wrapperRef} className="relative">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(value);
        }}
        className={`surface-luxury flex h-11 items-center gap-2.5 rounded-xl px-3.5 transition-all duration-150 ${
          focused
            ? "border-[var(--ink)] ring-2 ring-[var(--ink)]/10"
            : "hover:border-[var(--border-strong)]"
        }`}
      >
        <Command className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
        <label htmlFor="nagafile-command-input" className="sr-only">
          {t.command.label}
        </label>
        <input
          ref={inputRef}
          id="nagafile-command-input"
          type="text"
          value={value}
          onFocus={() => setFocused(true)}
          onChange={(e) => setValue(e.target.value)}
          placeholder={t.command.placeholder}
          className="h-full min-w-0 flex-1 bg-transparent text-xs sm:text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none"
        />

        {value.trim() ? (
          <motion.button
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            whileTap={{ scale: 0.95 }}
            type="submit"
            className="inline-flex h-7 items-center gap-1 rounded-md bg-[var(--ink)] px-2.5 text-[11px] font-medium text-[var(--canvas)] whitespace-nowrap shrink-0"
          >
            <span>{t.command.apply}</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </motion.button>
        ) : (
          <kbd className="hidden sm:inline-flex h-6 items-center rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 font-mono text-[10px] font-medium text-[var(--ink-muted)] shrink-0">
            {t.command.shortcutHint}
          </kbd>
        )}
      </form>

      {/* Expandable quick-intent list on focus */}
      <AnimatePresence>
        {focused && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 2, scale: 0.99 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="surface-glass absolute inset-x-0 top-[calc(100%+6px)] z-30 rounded-xl border border-[var(--border-hairline)] shadow-[var(--elevation-lift)] overflow-hidden"
          >
            <div className="divide-y divide-[var(--border-hairline)]">
              {t.command.quickIntents.map((intent) => (
                <button
                  key={intent.command}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    submit(intent.command);
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs transition-colors hover:bg-[var(--surface-subtle)]"
                >
                  <span className="font-medium text-[var(--ink)]">{intent.label}</span>
                  <span className="font-mono text-[11px] text-[var(--ink-muted)] truncate">
                    {intent.command}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
