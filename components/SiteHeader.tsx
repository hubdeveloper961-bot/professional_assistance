"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, X } from "lucide-react";
import { STUDIOS } from "@/data/tools";
import { useAppState } from "./AppStateProvider";
import { NagaFileLogo } from "./NagaFileLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { StudioIcon } from "./StudioIcon";

export function SiteHeader() {
  const pathname = usePathname();
  const { isDark, toggleTheme, t } = useAppState();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/all-tools", label: t.nav.allTools },
    { href: "/ceo", label: t.nav.ceo },
    { href: "/favorites", label: t.nav.favorites },
    { href: "/about", label: t.nav.about },
    { href: "/privacy", label: t.nav.privacy },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname?.startsWith(href);

  return (
    <>
      <header className="surface-glass sticky top-0 z-40 w-full border-b border-[var(--border-hairline)] print:hidden">
        <div className="nf-container flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Single-line brand mark */}
          <Link
            href="/"
            className="flex items-center gap-2 shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
          >
            <NagaFileLogo size={26} />
            <span className="font-display text-[15px] sm:text-lg font-semibold tracking-[-0.025em] text-[var(--ink)] whitespace-nowrap">
              NagaFile
            </span>
          </Link>

          {/* Zone 2: Clean single-line text navigation (desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-[13.5px] font-medium"
          >
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`py-2 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? "text-[var(--ink)] underline underline-offset-8 decoration-2"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Language Switcher + Theme + Mobile Drawer */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? t.common.lightMode : t.common.darkMode}
              title={isDark ? t.common.lightMode : t.common.darkMode}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t.nav.menu}
              aria-expanded={drawerOpen}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Watch Accessible Navigation Drawer — every studio & page reachable */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-black/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={t.nav.menu}
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="ms-auto flex h-full w-full max-w-[320px] flex-col bg-[var(--surface)] border-s border-[var(--border-hairline)] shadow-2xl overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3">
              <div className="flex items-center gap-2">
                <NagaFileLogo size={24} />
                <span className="font-display text-base font-semibold text-[var(--ink)]">
                  NagaFile
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={t.nav.close}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="p-3 space-y-1 border-b border-[var(--border-hairline)]">
              {[...navLinks, { href: "/history", label: t.nav.history }, { href: "/settings", label: t.nav.settings }].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setDrawerOpen(false)}
                  className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors ${
                    isActive(link.href)
                      ? "bg-[var(--surface-subtle)] text-[var(--ink)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="p-3 space-y-1">
              <p className="px-3 pb-1.5 text-xs font-medium text-[var(--ink-muted)]">
                {t.studiosTitle}
              </p>
              {STUDIOS.map((studio) => (
                <Link
                  key={studio.slug}
                  href={`/studio/${studio.slug}`}
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                >
                  <StudioIcon slug={studio.slug} className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                  <span className="truncate">{t.studios[studio.slug].title}</span>
                </Link>
              ))}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
