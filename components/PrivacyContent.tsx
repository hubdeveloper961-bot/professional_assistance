"use client";

import { Lock } from "lucide-react";
import { useAppState } from "./AppStateProvider";

export function PrivacyContent() {
  const { t } = useAppState();

  return (
    <div className="nf-container py-8 sm:py-12 max-w-3xl space-y-6">
      <header className="space-y-2 pb-4 border-b border-[var(--border-hairline)]">
        <div className="inline-flex items-center gap-2 text-xs text-[var(--ink-muted)]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.privacy.badge}</span>
        </div>
        <h1 className="font-display nf-section-title font-semibold text-[var(--ink)]">
          {t.pages.privacyTitle}
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          {t.pages.privacySubtitle}
        </p>
      </header>

      <div className="space-y-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <section className="space-y-1.5">
          <h2 className="font-display text-base font-semibold text-[var(--ink)]">
            {t.privacy.s1Title}
          </h2>
          <p>{t.privacy.s1Desc}</p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-base font-semibold text-[var(--ink)]">
            {t.privacy.s2Title}
          </h2>
          <p>{t.privacy.s2Desc}</p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-base font-semibold text-[var(--ink)]">
            {t.privacy.s3Title}
          </h2>
          <p>{t.privacy.s3Desc}</p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-base font-semibold text-[var(--ink)]">
            {t.privacy.s4Title}
          </h2>
          <p>{t.privacy.s4Desc}</p>
        </section>
      </div>
    </div>
  );
}
