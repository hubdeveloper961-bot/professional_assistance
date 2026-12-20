"use client";

import Link from "next/link";
import { STUDIOS } from "@/data/tools";
import { useAppState } from "./AppStateProvider";
import { NagaFileLogo } from "./NagaFileLogo";
import { PWAInstallButton } from "./PWAInstallButton";
import { DeveloperCredit } from "./DeveloperCredit";

export function SiteFooter() {
  const { t } = useAppState();
  const year = 2026;

  return (
    <footer className="mt-auto border-t border-[var(--border-hairline)] bg-[var(--surface)]/60 print:hidden">
      <div className="nf-container py-10 sm:py-12 space-y-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <NagaFileLogo size={26} />
              <span className="font-display text-base font-semibold tracking-tight text-[var(--ink)]">
                NagaFile
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)] max-w-xs">
              {t.trustLine}.
            </p>
            <PWAInstallButton />
          </div>

          <div className="md:col-span-2">
            <p className="text-xs font-semibold text-[var(--ink)] mb-3">{t.studiosTitle}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
              {STUDIOS.map((s) => (
                <Link
                  key={s.slug}
                  href={`/studio/${s.slug}`}
                  className="text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors truncate"
                >
                  {t.studios[s.slug].title}
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--ink)] mb-3">NagaFile</p>
            <div className="flex flex-col gap-2 text-xs text-[var(--ink-secondary)]">
              <Link href="/all-tools" className="hover:text-[var(--ink)]">
                {t.nav.allTools}
              </Link>
              <Link href="/favorites" className="hover:text-[var(--ink)]">
                {t.nav.favorites}
              </Link>
              <Link href="/history" className="hover:text-[var(--ink)]">
                {t.nav.history}
              </Link>
              <Link href="/ceo" className="hover:text-[var(--ink)]">
                {t.nav.ceo}
              </Link>
              <Link href="/about" className="hover:text-[var(--ink)]">
                {t.nav.about}
              </Link>
              <Link href="/settings" className="hover:text-[var(--ink)]">
                {t.nav.settings}
              </Link>
              <Link href="/privacy" className="hover:text-[var(--ink)]">
                {t.nav.privacy}
              </Link>
            </div>
          </div>
        </div>

        {/* Preserved Developer / Creator Profile Section */}
        <DeveloperCredit variant="footer" />

        <div className="pt-6 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
          <span>© {year} NagaFile · {t.common.privacyPromise}</span>
          <span>{t.common.footerMeta}</span>
        </div>
      </div>
    </footer>
  );
}
