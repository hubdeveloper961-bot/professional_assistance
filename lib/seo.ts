import type { ToolId } from "./types";

export const SITE_NAME = "NagaFile";
export const SITE_URL = (process.env.APP_URL || "https://nagafile.app").replace(/\/+$/, "");

export interface ToolSeoMeta {
  id: ToolId;
  hash: string;
  shortLabel: string;
  title: string;
  description: string;
  heading: string;
  subtitle: string;
  acceptedHint: string;
}

export const TOOL_SEO: Record<ToolId, ToolSeoMeta> = {
  pdf: {
    id: "pdf",
    hash: "pdf",
    shortLabel: "Geuza PDF",
    title: "NagaFile – Geuza Picha, Word, PPTX na TXT kuwa PDF",
    description:
      "Geuza picha za JPG, PNG, WEBP, nyaraka za Word (.docx), PPTX, TXT na HTML kuwa PDF safi ndani ya kivinjari chako.",
    heading: "Geuza faili kuwa PDF",
    subtitle: "Unganisha picha, Word, PowerPoint, na maandishi kuwa PDF safi kwa mbofyo mmoja.",
    acceptedHint: "JPG · JPEG · PNG · WEBP · DOCX · PPTX · TXT · HTML",
  },
  picha: {
    id: "picha",
    hash: "picha",
    shortLabel: "Badili Picha",
    title: "NagaFile – Badili Muundo wa Picha, Ondoa EXIF na Badili Majina",
    description:
      "Badilisha muundo wa picha kati ya JPG, JPEG, PNG na WEBP, ondoa EXIF, na ubadili majina kwa pamoja ndani ya ZIP.",
    heading: "Badili na safisha picha",
    subtitle: "Badilisha JPG, PNG, na WEBP, ondoa taarifa za EXIF, na badili majina kwa mpangilio.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  banana: {
    id: "banana",
    hash: "banana",
    shortLabel: "Banana Faili",
    title: "NagaFile – Banana Picha na Punguza Ukubwa wa PDF",
    description:
      "Punguza ukubwa wa picha na PDF kwa malengo tayari (Barua Pepe, Wavuti, Kuchapisha) moja kwa moja kwenye kivinjari.",
    heading: "Banana picha na PDF",
    subtitle: "Punguza ukubwa wa faili haraka bila kupoteza muonekano.",
    acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
  },
  "merge-split": {
    id: "merge-split",
    hash: "merge-split",
    shortLabel: "Zana za PDF",
    title: "NagaFile – Unganisha, Kata, Zungusha, Panga Kurasa na Namba za PDF",
    description:
      "Unganisha PDF, kata kurasa, zungusha, panga upya au futa kurasa, na ongeza namba za kurasa ndani ya kivinjari.",
    heading: "Zana kamili za PDF",
    subtitle: "Unganisha, kata, zungusha, panga au futa kurasa, na weka namba za kurasa.",
    acceptedHint: "PDF",
  },
  "pdf-images": {
    id: "pdf-images",
    hash: "pdf-images",
    shortLabel: "PDF → Picha",
    title: "NagaFile – Geuza Kurasa za PDF kuwa Picha JPG / PNG",
    description:
      "Hamisha kurasa zote za PDF kuwa picha safi za JPG au PNG na upakue zote pamoja ndani ya ZIP.",
    heading: "Geuza PDF kuwa picha",
    subtitle: "Kila ukurasa wa PDF utageuzwa kuwa picha safi ya JPG au PNG.",
    acceptedHint: "PDF",
  },
  ocr: {
    id: "ocr",
    hash: "ocr",
    shortLabel: "OCR Maandishi",
    title: "NagaFile – Soma Maandishi kutoka kwenye Picha (OCR)",
    description:
      "Toa maandishi kutoka kwenye picha za risiti, nyaraka, na picha za skrini kwa Kiswahili, Kiingereza na Kifaransa.",
    heading: "Soma maandishi (OCR)",
    subtitle: "Toa maandishi yanayoweza kunakiliwa kutoka kwenye picha moja kwa moja ndani ya kivinjari.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  bg: {
    id: "bg",
    hash: "bg",
    shortLabel: "Ondoa Mandhari",
    title: "NagaFile – Ondoa na Badilisha Mandhari ya Nyuma ya Picha",
    description:
      "Ondoa mandhari ya nyuma, weka rangi au gradient au picha mpya, na boresha kingo kwa brashi ya mkono.",
    heading: "Ondoa au badili mandhari",
    subtitle: "Kata mandhari ya nyuma kiotomatiki, weka rangi/gradient/picha, kisha boresha kwa brashi.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  enhance: {
    id: "enhance",
    hash: "enhance",
    shortLabel: "Mwanga / Usiku",
    title: "NagaFile – Boresha Picha za Usiku na Okoa Maandishi (OCR-Ready)",
    description:
      "Fufua picha za giza na usiku kwa shadow recovery, gamma, denoise, sharpening, na mode ya kuokoa maandishi hafifu kuwa safi kwa OCR.",
    heading: "Fufua picha za usiku na maandishi",
    subtitle: "Okoa picha za mwanga hafifu, ondoa chenga, na safisha hati za usiku kwa OCR.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  crop: {
    id: "crop",
    hash: "crop",
    shortLabel: "Pasipoti Studio",
    title: "NagaFile – Studio ya Pasipoti (35×45mm, 2×2 in, 51×51mm) & Print",
    description:
      "Kata picha za pasipoti na ID kwa mwongozo wa uso, zungusha, boresha rangi, na unda karatasi ya kuchapisha (4, 6, 8, 12 nakala) 150/300 DPI.",
    heading: "Studio ya pasipoti na uchapishaji",
    subtitle: "Kata 35×45mm, 2×2 in, au 51×51mm na uchapishe nakala 4–12 kwenye A4, Letter, 4R, au 6R.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  "print-grid": {
    id: "print-grid",
    hash: "print-grid",
    shortLabel: "Grid Print",
    title: "NagaFile – Mpangaji wa Gridi ya Picha na Kurasa Nyingi",
    description:
      "Panga picha nyingi kwenye gridi (1×2, 2×2, 2×3, 3×3, 3×4, au maalum) kwenye A4, Letter, Legal, 4R, au 6R na hamisha PDF au chapisha moja kwa moja.",
    heading: "Mpangaji wa gridi ya uchapishaji",
    subtitle: "Panga picha kwenye gridi za kurasa nyingi zenye mipaka, maelezo mafupi, na PDF tayari kuchapisha.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  creative: {
    id: "creative",
    hash: "creative",
    shortLabel: "Ubunifu & WA",
    title: "NagaFile – Creative & WhatsApp Studio (Meme, Sticker, Status, Collage)",
    description:
      "Tengeneza Meme, Stika za WhatsApp (512×512), Status 9:16, Quote/Poster cards, Collage 2–4, na banana picha za WhatsApp ndani ya kivinjari.",
    heading: "Studio ya ubunifu na WhatsApp",
    subtitle: "Meme, stika za 512×512, status za 9:16, poster za nukuu, collage 2–4, na ubanaji wa haraka.",
    acceptedHint: "JPG · PNG · WEBP",
  },
  watermark: {
    id: "watermark",
    hash: "watermark",
    shortLabel: "Alama",
    title: "NagaFile – Weka Alama au Muhuri wa NagaFile kwenye PDF na Picha",
    description:
      "Weka muhuri wa maandishi au alama rasmi ya NagaFile kwenye PDF na picha kwa faragha kamili ndani ya kivinjari.",
    heading: "Weka alama au muhuri",
    subtitle: "Linda nyaraka na picha zako kwa muhuri wa maandishi au alama ya NagaFile.",
    acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
  },
  media: {
    id: "media",
    hash: "media",
    shortLabel: "Video & Sauti",
    title: "NagaFile – Studio ya Video na Sauti (Geuza, Punguza, Kata)",
    description:
      "Geuza, punguza ukubwa, kata, boresha mwonekano wa video, sawazisha sauti au badilisha sauti kwenye video ndani ya kivinjari.",
    heading: "Studio ya video na sauti",
    subtitle: "Kata, punguza ukubwa, boresha mwanga wa video, au sawazisha na badilisha sauti.",
    acceptedHint: "MP4 · WEBM · MOV · MP3 · WAV · M4A",
  },
  qr: {
    id: "qr",
    hash: "qr",
    shortLabel: "QR Code",
    title: "NagaFile – Tengeneza QR Code (URL, WhatsApp, Wi-Fi, vCard)",
    description:
      "Tengeneza QR Code safi kwa tovuti, WhatsApp, Wi-Fi, kadi ya mawasiliano, au maandishi yenye alama ya NagaFile.",
    heading: "Tengeneza QR Code",
    subtitle: "Unda QR Code ya URL, WhatsApp, Wi-Fi, au mawasiliano na pakua PNG au SVG.",
    acceptedHint: "PNG · SVG",
  },
};

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Je, faili zangu zinatumwa kwenye seva yoyote?",
    answer:
      "Hapana. Zana zote ikiwemo PDF, OCR, mandhari ya picha, video/sauti, na QR Code zinafanya kazi ndani ya kivinjari chako pekee.",
  },
  {
    question: "Je, ninaweza kutengeneza karatasi za kuchapisha picha za pasipoti?",
    answer:
      "Ndiyo. Chagua kipimo cha 35×45mm, 2×2 in, au 50×50mm, kisha chagua karatasi ya A4, Letter, 4R, au 6R yenye alama za kukata.",
  },
  {
    question: "Je, QR Code yenye alama ya NagaFile inasomwa vizuri na simu?",
    answer:
      "Ndiyo. NagaFile hupandisha kiwango cha kurekebisha makosa (Error Correction) kwenda H kiotomatiki kila unapowasha alama ya katikati.",
  },
  {
    question: "Tofauti kati ya Hali Rahisi (Simple) na Pro Controls ni nini?",
    answer:
      "Hali Rahisi huweka zana wazi kwa mbofyo mmoja. Pro Controls hufungua upau wa amri (⌘K), mpangilio wa kila faili, na udhibiti wa kina.",
  },
];

export function buildJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: ["sw", "en", "fr"],
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "All",
      browserRequirements: "Requires JavaScript",
      description: TOOL_SEO.pdf.description,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "Images, DOCX, PPTX, TXT, and HTML to PDF conversion",
        "PDF Toolkit: Merge, Split, Rotate, Reorder/Delete pages, Page numbers, PDF to Images",
        "Image Polish: JPG/PNG/WEBP converter, Compressor, EXIF strip, Batch rename & ZIP",
        "OCR text extraction in Swahili, English, and French",
        "Background removal and replacement with solid, gradient, image, and brush refinement",
        "Passport Photo & Print Studio (35x45mm, 2x2 in, 51x51mm, custom mm/px) with 4/6/8/12 copy sheets at 150/300 DPI",
        "Grid & Multi-Page Photo Print Planner (1x2, 2x2, 2x3, 3x3, 3x4, custom) across A4, Letter, Legal, 4R, 6R",
        "Night & Low-Light image recovery with shadow lift, denoise, sharpening, and OCR-ready Document/Text Rescue",
        "Creative & WhatsApp Studio: Meme maker, 512x512 stickers, 1080x1920 status framer, quote posters, 2-4 photo collages, and quick WhatsApp compression",
        "Video and Safe Creative Voice/Audio Studio: noise reduction, hum notch, EQ clarity, and stylized creative presets",
        "QR Code Studio (URL, WhatsApp, Wi-Fi, vCard, Text) with locked NagaFile mark toggle",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ];
}
