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
    title: "NagaFile – Badili Muundo wa Picha (JPG, PNG, WEBP)",
    description:
      "Badilisha muundo wa picha nyingi kwa pamoja kati ya JPG, JPEG, PNG na WEBP ndani ya kivinjari chako.",
    heading: "Badili muundo wa picha",
    subtitle: "Badilisha picha nyingi kati ya JPG, JPEG, PNG, na WEBP kwa ubora unaodhibiti.",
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
    shortLabel: "Unganisha / Kata",
    title: "NagaFile – Unganisha na Kata Kurasa za PDF",
    description:
      "Unganisha faili nyingi za PDF au toa kurasa maalum (k.m. 1-3, 5) ndani ya kivinjari chako bila kupakia kwenye seva.",
    heading: "Unganisha au kata PDF",
    subtitle: "Changanya PDF nyingi kuwa moja au chagua kurasa unazohitaji pekee.",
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
  crop: {
    id: "crop",
    hash: "crop",
    shortLabel: "Kata / Pima",
    title: "NagaFile – Kata Picha na Pima Ukubwa (Passport, Social, Web)",
    description:
      "Kata picha kwa ukubwa wa Pasipoti/ID, Mitandao ya Kijamii, au Wavuti kwa hakikisho la papo hapo.",
    heading: "Kata na pima picha",
    subtitle: "Chagua ukubwa tayari (Pasipoti, Social, Web) au kata kwa mkono.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  watermark: {
    id: "watermark",
    hash: "watermark",
    shortLabel: "Alama",
    title: "NagaFile – Weka Alama au Logo kwenye PDF na Picha",
    description:
      "Weka muhuri wa maandishi au logo yako maalum kwenye PDF na picha kwa faragha kamili ndani ya kivinjari.",
    heading: "Weka alama au logo",
    subtitle: "Linda nyaraka na picha zako kwa muhuri wa maandishi au logo yako.",
    acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
  },
  qr: {
    id: "qr",
    hash: "qr",
    shortLabel: "QR Code",
    title: "NagaFile – Tengeneza QR Code ya Binafsi (URL, WhatsApp, Wi-Fi, vCard)",
    description:
      "Tengeneza QR Code safi kwa tovuti, WhatsApp, Wi-Fi, kadi ya mawasiliano, au maandishi yenye logo yako na upakue PNG au SVG.",
    heading: "Tengeneza QR Code",
    subtitle: "Unda QR Code ya URL, WhatsApp, Wi-Fi, au kadi ya mawasiliano yenye logo yako.",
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
      "Hapana. Zana zote ikiwemo QR Code, PDF, picha, na ubanaji zinafanya kazi ndani ya kivinjari chako pekee.",
  },
  {
    question: "Ninawezaje kuweka logo yangu mwenyewe kwenye NagaFile?",
    answer:
      "Bonyeza alama ya logo iliyo kando ya jina la NagaFile juu ya ukurasa ili kupakia PNG, SVG, au WEBP yako, au weka njia ya faili kama /nagafile-logo.png.",
  },
  {
    question: "Je, QR Code yenye logo inasomwa vizuri na simu?",
    answer:
      "Ndiyo. NagaFile hupandisha kiwango cha kurekebisha makosa (Error Correction) kwenda H kiotomatiki kila unapoweka logo katikati.",
  },
  {
    question: "Tofauti kati ya Hali Rahisi (Simple) na Pro Controls ni nini?",
    answer:
      "Hali Rahisi inaficha chaguo za kitaalamu ili mtu yeyote aanze haraka kwa mbofyo mmoja. Pro Controls hufungua upau wa amri (⌘K), mpangilio wa kila faili, na udhibiti wa kina.",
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
        "Custom brand logo slot and subtle export watermarking",
        "Personal QR Code generator (URL, WhatsApp, Wi-Fi, vCard, Text) with center logo",
        "PDF Merge and page-range Split",
        "PDF pages to JPG/PNG images with ZIP export",
        "Smart image crop and Passport/Social/Web resize presets",
        "Text and logo Watermark/Stamp for PDFs and images",
        "Images, DOCX, PPTX, TXT, and HTML to PDF conversion",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      applicationCategory: "ProductivityApplication",
      operatingSystem: "Web",
      inLanguage: ["sw", "en", "fr"],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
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
