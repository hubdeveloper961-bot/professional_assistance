"use client";

import { ChevronDown } from "lucide-react";
import type { ToolId } from "@/lib/types";
import type { Translations } from "@/lib/i18n";

interface SeoContentSectionProps {
  onSelectTool: (tool: ToolId) => void;
  t: Translations;
}

export function SeoContentSection({ onSelectTool, t }: SeoContentSectionProps) {
  const goTo = (tool: ToolId) => {
    onSelectTool(tool);
    document.getElementById("zana")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <section
        aria-labelledby="kuhusu-heading"
        className="mt-20 border-t border-[var(--border-hairline)] pt-14"
      >
        <div className="max-w-2xl">
          <h2
            id="kuhusu-heading"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--ink)] text-balance"
          >
            {t.seo.heading}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
            {t.seo.lead}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
          {t.seo.cards.map((card) => (
            <article key={card.num} className="border-t border-[var(--border-hairline)] pt-5">
              <h3 className="font-display text-base font-semibold tracking-tight text-[var(--ink)]">
                {card.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {card.body}
              </p>
              <button
                type="button"
                onClick={() => goTo(card.tool)}
                className="mt-4 text-xs font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-70 transition-opacity"
              >
                {card.cta}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section
        id="maswali"
        aria-labelledby="maswali-heading"
        className="mt-20 border-t border-[var(--border-hairline)] pt-14"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2
              id="maswali-heading"
              className="font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--ink)]"
            >
              {t.seo.faqHeading}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {t.seo.faqSub}
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {t.seo.faqItems.map((item) => (
              <details key={item.question} className="group py-4">
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-left text-sm sm:text-[15px] font-medium text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] rounded-sm">
                  <span>{item.question}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2.5 pr-6 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
