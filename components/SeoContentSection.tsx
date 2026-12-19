"use client";

import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { ToolId } from "@/lib/types";
import type { Locale, Translations } from "@/lib/i18n";

interface SeoContentSectionProps {
  onSelectTool: (tool: ToolId) => void;
  locale: Locale;
  t: Translations;
}

interface ServiceCard {
  num: string;
  tool: ToolId;
  title: Record<Locale, string>;
  body: Record<Locale, string>;
  cta: Record<Locale, string>;
}

const SERVICE_FEATURES: ServiceCard[] = [
  {
    num: "01",
    tool: "pdf",
    title: {
      sw: "Geuza & Zana za PDF",
      en: "PDF Converter & Toolkit",
      fr: "Convertisseur & Outils PDF",
    },
    body: {
      sw: "Picha, DOCX, PPTX, TXT na HTML kuwa PDF; unganisha, kata, zungusha, panga kurasa, weka namba, na PDF → picha.",
      en: "Images, DOCX, PPTX, TXT, and HTML to PDF; merge, split, rotate, reorder pages, page numbers, and PDF to images.",
      fr: "Images, DOCX, PPTX, TXT et HTML en PDF ; fusionner, diviser, pivoter, réorganiser, numéroter et PDF → images.",
    },
    cta: { sw: "Fungua PDF", en: "Open PDF Studio", fr: "Ouvrir PDF" },
  },
  {
    num: "02",
    tool: "banana",
    title: {
      sw: "Badili Picha & Banana",
      en: "Image Polish & Compression",
      fr: "Conversion & Compression",
    },
    body: {
      sw: "Badili JPG/PNG/WEBP, badili majina kwa kundi, ondoa EXIF, na punguza ukubwa kwa makadirio ya moja kwa moja na ZIP.",
      en: "Convert JPG/PNG/WEBP, batch rename, strip EXIF metadata, and compress with target presets, live estimates, and ZIP.",
      fr: "Convertissez JPG/PNG/WEBP, renommez par lots, supprimez l'EXIF et compressez avec préréglages et export ZIP.",
    },
    cta: { sw: "Banana Faili", en: "Open Compressor", fr: "Compresser" },
  },
  {
    num: "03",
    tool: "crop",
    title: {
      sw: "Pasipoti & Karatasi za Print",
      en: "Passport & Print Sheets",
      fr: "Passeport & Impression",
    },
    body: {
      sw: "Vipimo vya 35×45mm, 2×2 in na 51×51mm, mwongozo wa uso, na karatasi za nakala 4–12 (150/300 DPI) na alama za kukata.",
      en: "35×45mm, 2×2 in, and 51×51mm presets with alignment guides and 4–12 copy sheets (A4, Letter, 4R, 6R) at 150/300 DPI.",
      fr: "Formats 35×45mm, 2×2 in et 51×51mm avec repères visage et planches 4–12 copies (A4, Letter, 4R, 6R) en 150/300 DPI.",
    },
    cta: { sw: "Studio ya Pasipoti", en: "Open Passport Studio", fr: "Studio Passeport" },
  },
  {
    num: "04",
    tool: "print-grid",
    title: {
      sw: "Gridi ya Kurasa Nyingi",
      en: "Grid & Multi-Page Print",
      fr: "Grille Multi-Pages",
    },
    body: {
      sw: "Panga picha nyingi (1×2 hadi 3×4 au maalum) kwa kurasa nyingi, maelezo mafupi, mipaka, na PDF au print moja kwa moja.",
      en: "Arrange multiple images (1×2 to 3×4 or custom rows/cols) with page overflow, captions, cut marks, and batch PDF/print.",
      fr: "Disposez vos photos en grilles (1×2 à 3×4 ou perso) multi-pages avec légendes, marges et export PDF/impression.",
    },
    cta: { sw: "Panga Gridi", en: "Open Grid Planner", fr: "Ouvrir Grille" },
  },
  {
    num: "05",
    tool: "enhance",
    title: {
      sw: "Mwanga wa Usiku & Maandishi",
      en: "Night & Text Rescue",
      fr: "Nuit & Texte (OCR)",
    },
    body: {
      sw: "Fufua picha za giza kwa shadow lift, denoise, sharpening, na okoa maandishi hafifu kuwa safi kwa slaidi ya kabla/baada.",
      en: "Recover dark photos with shadow lift, denoise, sharpening, and OCR-ready high-contrast document rescue with split view.",
      fr: "Récupérez les photos sombres : ombres, réduction de bruit, netteté et sauvetage de texte avec curseur avant/après.",
    },
    cta: { sw: "Fufua Picha", en: "Open Night Enhance", fr: "Récupération Nuit" },
  },
  {
    num: "06",
    tool: "creative",
    title: {
      sw: "Ubunifu & WhatsApp Studio",
      en: "Creative & WhatsApp Studio",
      fr: "Studio Créatif & WhatsApp",
    },
    body: {
      sw: "Meme Studio, Stika za 512×512, Status 9:16, Quote/Poster cards, Collage 2–4, mihuri, na ubanaji wa WhatsApp.",
      en: "Meme Studio, 512×512 stickers, 9:16 status frames, quote posters, 2–4 photo collages, stamps, and WA quick compress.",
      fr: "Mèmes, stickers 512×512, statuts 9:16, affiches citation, collages 2–4 photos, tampons et compression WhatsApp.",
    },
    cta: { sw: "Fungua Studio", en: "Open Creative Studio", fr: "Studio Créatif" },
  },
  {
    num: "07",
    tool: "media",
    title: {
      sw: "Video & Sauti Bunifu Salama",
      en: "Video & Safe Voice Studio",
      fr: "Vidéo & Voix Créative",
    },
    body: {
      sw: "Kata na punguza ukubwa wa video, ondoa kelele za sauti, na tumia sauti bunifu zisizoiga mtu halisi (Chipmunk, Robot, Podcast).",
      en: "Convert/trim video, reduce hiss & hum, EQ vocal clarity, and apply ethical stylized voice effects (no cloning).",
      fr: "Convertissez/coupez la vidéo, réduisez le bruit et appliquez des effets vocaux stylisés éthiques (sans imitation).",
    },
    cta: { sw: "Video & Sauti", en: "Open Media Studio", fr: "Vidéo & Audio" },
  },
  {
    num: "08",
    tool: "qr",
    title: {
      sw: "OCR, Mandhari & QR Code",
      en: "OCR, BG & QR Studio",
      fr: "OCR, Fond & QR Code",
    },
    body: {
      sw: "Soma maandishi (OCR), ondoa/badili mandhari ya nyuma, weka alama ya NagaFile, na unda QR Code ya PNG/SVG.",
      en: "Extract image text (OCR), swap backgrounds with brush polish, stamp the NagaFile mark, and build PNG/SVG QR codes.",
      fr: "Extrayez le texte (OCR), remplacez le fond au pinceau, ajoutez la marque NagaFile et créez vos QR PNG/SVG.",
    },
    cta: { sw: "Tengeneza QR", en: "Open QR Studio", fr: "Créer un QR" },
  },
];

const SERVICES_HEADING: Record<Locale, { kicker: string; heading: string; lead: string }> = {
  sw: {
    kicker: "Huduma zote katika sehemu moja",
    heading: "Zana kamili za faili, picha, uchapishaji na ubunifu",
    lead: "Chagua huduma yoyote hapa chini kuruka moja kwa moja — kila kitu kinafanya kazi ndani ya kivinjari chako kwa faragha kamili.",
  },
  en: {
    kicker: "Service features",
    heading: "Every file, photo, print, and creative tool in one studio",
    lead: "Jump directly into any tool below. Everything runs locally inside your browser with instant auto-download and zero server uploads.",
  },
  fr: {
    kicker: "Fonctionnalités",
    heading: "Tous vos outils fichiers, photo, impression et création réunis",
    lead: "Accédez directement à chaque outil ci-dessous. Tout s'exécute localement dans votre navigateur avec téléchargement automatique.",
  },
};

export function SeoContentSection({ onSelectTool, locale, t }: SeoContentSectionProps) {
  const sCopy = SERVICES_HEADING[locale];

  const goTo = (tool: ToolId) => {
    onSelectTool(tool);
    document.getElementById("zana")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      {/* Dedicated Scannable Service Features Showcase */}
      <section
        id="huduma"
        aria-labelledby="huduma-heading"
        className="mt-20 border-t border-[var(--border-hairline)] pt-14"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[var(--ink-muted)] tracking-wide">
            {sCopy.kicker}
          </p>
          <h2
            id="huduma-heading"
            className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--ink)] text-balance"
          >
            {sCopy.heading}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
            {sCopy.lead}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICE_FEATURES.map((card) => (
            <button
              key={card.num}
              type="button"
              onClick={() => goTo(card.tool)}
              className="surface-luxury hover-lift group flex flex-col justify-between rounded-2xl p-5 text-left transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <div>
                <p className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                  {card.num}
                </p>
                <h3 className="mt-2 font-display text-[15px] font-semibold tracking-tight text-[var(--ink)]">
                  {card.title[locale]}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {card.body[locale]}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--ink)]">
                <span>{card.cta[locale]}</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--ink)]"
                  aria-hidden="true"
                />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Editorial Overview */}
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

      {/* FAQ Accordion */}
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
