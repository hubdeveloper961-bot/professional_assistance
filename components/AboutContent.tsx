"use client";

import Link from "next/link";
import { ArrowRight, Lock, Smartphone, Zap } from "lucide-react";
import { DeveloperCredit } from "./DeveloperCredit";
import { NagaFileLogo } from "./NagaFileLogo";
import { useAppState } from "./AppStateProvider";

export function AboutContent() {
  const { t } = useAppState();

  return (
    <div className="nf-container py-8 sm:py-12 max-w-4xl space-y-8 sm:space-y-10">
      <header className="space-y-3 pb-6 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-3">
          <NagaFileLogo size={36} />
          <span className="text-xs font-medium text-[var(--ink-muted)]">
            {t.about.eyebrow}
          </span>
        </div>
        <h1 className="font-display nf-section-title font-semibold text-[var(--ink)]">
          {t.about.heading}
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-[var(--ink-secondary)] max-w-2xl">
          {t.about.intro}
        </p>
      </header>

      {/* Preserved Founder / Developer Attribution Card */}
      <DeveloperCredit variant="about" />

      {/* Core Principles */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]/95 p-5 space-y-2">
          <Lock className="h-5 w-5 text-[var(--ink)]" aria-hidden="true" />
          <h2 className="font-display text-sm font-semibold text-[var(--ink)]">
            {t.about.principle1Title}
          </h2>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {t.about.principle1Desc}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]/95 p-5 space-y-2">
          <Zap className="h-5 w-5 text-[var(--ink)]" aria-hidden="true" />
          <h2 className="font-display text-sm font-semibold text-[var(--ink)]">
            {t.about.principle2Title}
          </h2>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {t.about.principle2Desc}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]/95 p-5 space-y-2">
          <Smartphone className="h-5 w-5 text-[var(--ink)]" aria-hidden="true" />
          <h2 className="font-display text-sm font-semibold text-[var(--ink)]">
            {t.about.principle3Title}
          </h2>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {t.about.principle3Desc}
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Link
          href="/all-tools"
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--ink)] px-5 text-xs font-semibold text-[var(--canvas)] hover:opacity-90 transition-opacity"
        >
          <span>{t.about.exploreCta}</span>
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </Link>
        <Link
          href="/privacy"
          className="inline-flex min-h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)]/95 px-5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors"
        >
          {t.about.privacyCta}
        </Link>
      </div>
    </div>
  );
}
