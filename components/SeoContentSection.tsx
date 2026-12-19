"use client";

import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { ToolId } from "@/lib/types";
import type { Locale, Translations } from "@/lib/i18n";

import type { PdfSuiteToolId } from "@/lib/pdfSuiteCatalog";
import type { ImageSuiteToolId } from "@/lib/imageSuiteCatalog";
import type { IdPhotoToolId } from "@/lib/idPhotoSuiteCatalog";
import type { OfficeToolId } from "@/lib/officeSuiteCatalog";

interface SeoContentSectionProps {
  onSelectTool: (tool: ToolId) => void;
  onSelectPdfSuiteTool?: (pdfToolId: PdfSuiteToolId) => void;
  onSelectImageSuiteTool?: (imgToolId: ImageSuiteToolId) => void;
  onSelectIdPhotoTool?: (idToolId: IdPhotoToolId) => void;
  onSelectOfficeTool?: (officeToolId: OfficeToolId) => void;
  locale: Locale;
  t: Translations;
}

interface ServiceCard {
  num: string;
  tool: ToolId;
  pdfToolId?: PdfSuiteToolId;
  imgToolId?: ImageSuiteToolId;
  idToolId?: IdPhotoToolId;
  officeToolId?: OfficeToolId;
  title: Record<Locale, string>;
  body: Record<Locale, string>;
  cta: Record<Locale, string>;
}

const SERVICE_FEATURES: ServiceCard[] = [
  {
    num: "01",
    tool: "pdf-suite",
    pdfToolId: "merge-pdf",
    title: {
      sw: "Kifurushi cha Zana 45 za PDF",
      en: "45-Tool PDF Management Suite",
      fr: "Suite de 45 outils PDF",
    },
    body: {
      sw: "Office (Word/Excel/PPTX), Picha/HTML/MD/CSV/EPUB, panga kurasa, linda AES-256, ficha taarifa nyeti, OCR, saini, fomu na linganisha PDF.",
      en: "Office (Word/Excel/PPTX), Images/HTML/MD/CSV/EPUB, page layout, AES-256 protection, redaction, OCR, signing, forms, and diff compare.",
      fr: "Office (Word/Excel/PPTX), Images/HTML/MD/CSV/EPUB, organisation, protection AES-256, caviardage, OCR, signature, formulaires et comparaison.",
    },
    cta: { sw: "Fungua Zana 45", en: "Open 45 PDF Tools", fr: "Ouvrir les 45 outils" },
  },
  {
    num: "02",
    tool: "image-suite",
    imgToolId: "image-converter",
    title: {
      sw: "Studio ya Zana 40 za Picha",
      en: "40-Tool Image Studio",
      fr: "Studio de 40 outils photo",
    },
    body: {
      sw: "AVIF/HEIC/SVG/GIF/Base64, banana hadi KB maalum, kata, upscale, ondoa mandhari, vichujio, screenshot, EXIF, picha pacha na linganisha.",
      en: "AVIF/HEIC/SVG/GIF/Base64, target-KB compress, resize, upscale, BG removal, filters, screenshot framing, EXIF audit, duplicates & split compare.",
      fr: "AVIF/HEIC/SVG/GIF/Base64, compression Ko, agrandir, détourer, filtres, captures, audit EXIF, doublons et comparaison.",
    },
    cta: { sw: "Fungua Zana 40", en: "Open 40 Image Tools", fr: "Ouvrir les 40 outils" },
  },
  {
    num: "03",
    tool: "id-photo-suite",
    idToolId: "passport-photo-maker",
    title: {
      sw: "Studio ya Pasipoti & ID (15)",
      en: "Passport & ID Studio (15)",
      fr: "Studio Passeport & ID (15)",
    },
    body: {
      sw: "Zana 15 bila AI: pasipoti/visa/mwanafunzi/mfanyakazi, rangi ya nyuma na brashi, mwongozo wa uso, A4/4R/5R/6R na ukaguzi wa DPI.",
      en: "15 zero-AI tools: passport, visa, student & employee IDs, custom mm/cm/in/px, solid BG + manual brush, A4/4R/5R/6R & DPI check.",
      fr: "15 outils sans IA : passeport, visa, étudiant/employé, fond uni + pinceau manuel, guide visage, A4/4R/5R/6R et contrôle DPI.",
    },
    cta: { sw: "Fungua Zana 15", en: "Open 15 ID Tools", fr: "Ouvrir les 15 outils" },
  },
  {
    num: "04",
    tool: "office-suite",
    officeToolId: "word-editor",
    title: {
      sw: "Zana za Nyaraka & Ofisi (29)",
      en: "Document & Office Suite (29)",
      fr: "Outils Bureautique (29)",
    },
    body: {
      sw: "Zana 29 bila AI: Word/Excel/PPTX/TXT/RTF/MD/HTML, CSV/JSON/XML, diff, hesabu maneno/kurasa na templeti 7 za biashara.",
      en: "29 zero-AI tools: Word/Excel/PPTX/TXT/RTF/MD/HTML editors, CSV/JSON/XML, doc diff, counters & 7 business/career templates.",
      fr: "29 outils sans IA : Word/Excel/PPTX/TXT/RTF/MD/HTML, CSV/JSON/XML, comparaison, compteurs et 7 modèles pro.",
    },
    cta: { sw: "Fungua Zana 29", en: "Open 29 Office Tools", fr: "Ouvrir les 29 outils" },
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

export function SeoContentSection({
  onSelectTool,
  onSelectPdfSuiteTool,
  onSelectImageSuiteTool,
  onSelectIdPhotoTool,
  onSelectOfficeTool,
  locale,
  t,
}: SeoContentSectionProps) {
  const sCopy = SERVICES_HEADING[locale];

  const goTo = (
    tool: ToolId,
    pdfToolId?: PdfSuiteToolId,
    imgToolId?: ImageSuiteToolId,
    idToolId?: IdPhotoToolId,
    officeToolId?: OfficeToolId
  ) => {
    if (pdfToolId && onSelectPdfSuiteTool) {
      onSelectPdfSuiteTool(pdfToolId);
    } else if (imgToolId && onSelectImageSuiteTool) {
      onSelectImageSuiteTool(imgToolId);
    } else if (idToolId && onSelectIdPhotoTool) {
      onSelectIdPhotoTool(idToolId);
    } else if (officeToolId && onSelectOfficeTool) {
      onSelectOfficeTool(officeToolId);
    } else {
      onSelectTool(tool);
    }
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
              onClick={() => goTo(card.tool, card.pdfToolId, card.imgToolId, card.idToolId, card.officeToolId)}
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
