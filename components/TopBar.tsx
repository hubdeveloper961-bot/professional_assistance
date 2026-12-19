"use client";

import { motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import type { ToolId } from "@/lib/types";
import { SITE_NAME } from "@/lib/seo";
import { LOCALE_OPTIONS, type Locale, type Translations } from "@/lib/i18n";

interface TopBarProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  locale: Locale;
  onSelectLocale: (locale: Locale) => void;
  brandLogoSrc: string | null;
  onOpenBrandModal: () => void;
  brandOpenAria: string;
  t: Translations;
}

const SPRING_FAST = { type: "spring" as const, stiffness: 520, damping: 38, mass: 0.7 };
const NAV_TOOLS: ToolId[] = ["pdf", "merge-split", "qr"];

export function TopBar({
  activeTool,
  onSelectTool,
  isDark,
  onToggleTheme,
  locale,
  onSelectLocale,
  brandLogoSrc,
  onOpenBrandModal,
  brandOpenAria,
  t,
}: TopBarProps) {
  const selectAndScroll = (e: React.MouseEvent<HTMLAnchorElement>, tool: ToolId) => {
    e.preventDefault();
    onSelectTool(tool);
    document.getElementById("zana")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header className="surface-glass sticky top-0 z-40 w-full border-b border-[var(--border-hairline)]">
      <div className="mx-auto flex h-15 sm:h-16 max-w-[1220px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Custom logo slot + single-line wordmark */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenBrandModal}
            aria-label={brandOpenAria}
            title={brandOpenAria}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
          >
            {brandLogoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={brandLogoSrc}
                alt="NagaFile"
                className="h-7 w-7 object-contain"
              />
            ) : (
              <svg
                viewBox="0 0 32 32"
                className="h-7 w-7"
                aria-hidden="true"
              >
                <rect width="32" height="32" rx="7" fill="var(--ink)" />
                <path
                  d="M9.5 22.5V9.5h2.9l7.1 8.8V9.5h3v13h-2.9l-7.1-8.8v8.8H9.5z"
                  fill="var(--canvas)"
                />
              </svg>
            )}
          </button>

          <a
            href="#pdf"
            onClick={(e) => selectAndScroll(e, "pdf")}
            className="font-display text-[17px] sm:text-lg font-semibold tracking-[-0.025em] text-[var(--ink)] whitespace-nowrap shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
          >
            {SITE_NAME}
          </a>
        </div>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label={t.nav.ariaLabel}
          className="hidden md:flex items-center gap-7 text-[13.5px] font-medium"
        >
          {NAV_TOOLS.map((toolId) => {
            const active = activeTool === toolId;
            return (
              <a
                key={toolId}
                href={`#${toolId}`}
                onClick={(e) => selectAndScroll(e, toolId)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? "text-[var(--ink)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                {t.tools[toolId].shortLabel}
                {active && (
                  <motion.span
                    layoutId="activeNavUnderline"
                    transition={SPRING_FAST}
                    className="absolute inset-x-0 -bottom-[1px] h-[1.5px] bg-[var(--ink)] rounded-full"
                  />
                )}
              </a>
            );
          })}
          <a
            href="#maswali"
            className="py-2 whitespace-nowrap shrink-0 text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
          >
            {t.nav.faq}
          </a>
        </nav>

        {/* Zone 3: Language Switcher + Dark/Light Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label={t.nav.languageAria}
            className="inline-flex h-8 sm:h-9 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/80 p-0.5"
          >
            {LOCALE_OPTIONS.map((opt) => {
              const active = locale === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.label}
                  aria-label={opt.label}
                  aria-pressed={active}
                  onClick={() => onSelectLocale(opt.id)}
                  className={`relative inline-flex h-7 sm:h-8 min-w-[30px] sm:min-w-[34px] items-center justify-center rounded-md px-2 text-[11px] font-medium tracking-wide whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                    active
                      ? "text-[var(--ink)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="activeLocaleBg"
                      transition={SPRING_FAST}
                      className="absolute inset-0 rounded-[5px] bg-[var(--surface)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    />
                  )}
                  <span className="relative z-10">{opt.code}</span>
                </button>
              );
            })}
          </div>

          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? t.nav.toggleToLight : t.nav.toggleToDark}
            title={isDark ? t.nav.light : t.nav.dark}
            className="inline-flex h-8 w-8 sm:h-9 sm:w-auto sm:px-3 items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t.nav.light}</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t.nav.dark}</span>
              </>
            )}
          </motion.button>
        </div>
      </div>
    </header>
  );
}
