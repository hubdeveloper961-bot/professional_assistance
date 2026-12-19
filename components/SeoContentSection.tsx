"use client";

import { ChevronDown } from "lucide-react";
import { FAQ_ITEMS } from "@/lib/seo";
import type { ToolId } from "@/lib/types";

interface SeoContentSectionProps {
  onSelectTool: (tool: ToolId) => void;
}

export function SeoContentSection({ onSelectTool }: SeoContentSectionProps) {
  const goTo = (tool: ToolId) => {
    onSelectTool(tool);
    document.getElementById("zana")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      {/* Concise Editorial SEO Value Section */}
      <section
        aria-labelledby="kuhusu-heading"
        className="mt-20 border-t border-[var(--border-hairline)] pt-14"
      >
        <div className="max-w-2xl">
          <h2
            id="kuhusu-heading"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink)] text-balance"
          >
            Zana moja safi kwa nyaraka na picha zako zote
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
            HatiSafi imeundwa kufanya kazi moja kwa moja ndani ya kivinjari chako — bila
            matangazo, bila kupakia faili zako kwenye seva za nje, na bila kusubiri.
            Inafaa kwa wanafunzi, ofisi, wabunifu, na yeyote anayehitaji nyaraka safi haraka.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
          <article className="border-t border-[var(--border-hairline)] pt-5">
            <h3 className="font-display text-base font-semibold text-[var(--ink)]">
              01. Geuza kuwa PDF
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Changanya picha za JPG, PNG, na WEBP pamoja na nyaraka za Word (.docx),
              PowerPoint (.pptx), TXT, na HTML kuwa PDF moja au PDF tofauti. Panga ukurasa
              wa kwanza, pambizo, mzunguko, na uone hakikisho papo hapo kabla ya kuhamisha.
            </p>
            <button
              type="button"
              onClick={() => goTo("pdf")}
              className="mt-4 text-xs font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75 transition-opacity"
            >
              Fungua Geuza PDF
            </button>
          </article>

          <article className="border-t border-[var(--border-hairline)] pt-5">
            <h3 className="font-display text-base font-semibold text-[var(--ink)]">
              02. Badili muundo wa picha
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Badilisha makundi ya picha kati ya JPG, JPEG, PNG, na WEBP kwa wakati mmoja.
              Dhibiti ubora wa picha, jaza rangi ya nyuma kwa picha zenye uwazi, kisha pakua
              zote pamoja ndani ya faili moja la ZIP au moja baada ya nyingine.
            </p>
            <button
              type="button"
              onClick={() => goTo("picha")}
              className="mt-4 text-xs font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75 transition-opacity"
            >
              Fungua Badili Picha
            </button>
          </article>

          <article className="border-t border-[var(--border-hairline)] pt-5">
            <h3 className="font-display text-base font-semibold text-[var(--ink)]">
              03. Banana picha na PDF
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Punguza ukubwa wa faili kabla ya kutuma kwa barua pepe au WhatsApp. Chagua
              kiwango cha ubora, weka kikomo cha vipimo vya picha, au boresha PDF kwa
              ubora usiobadilika, na uone kiasi halisi cha nafasi uliyookoa.
            </p>
            <button
              type="button"
              onClick={() => goTo("banana")}
              className="mt-4 text-xs font-medium text-[var(--ink)] underline underline-offset-4 hover:opacity-75 transition-opacity"
            >
              Fungua Banana Faili
            </button>
          </article>
        </div>
      </section>

      {/* Semantic FAQ Accordion matching JSON-LD FAQPage */}
      <section
        id="maswali"
        aria-labelledby="maswali-heading"
        className="mt-20 border-t border-[var(--border-hairline)] pt-14"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2
              id="maswali-heading"
              className="font-display text-2xl font-semibold tracking-tight text-[var(--ink)]"
            >
              Maswali yanayoulizwa mara kwa mara
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Maelezo mafupi kuhusu faragha, mpangilio wa faili, na upakuaji wa kiotomatiki.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {FAQ_ITEMS.map((item) => (
              <details key={item.question} className="group py-4">
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-left text-sm sm:text-[15px] font-medium text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] rounded-sm">
                  <span>{item.question}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-150 group-open:rotate-180"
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
