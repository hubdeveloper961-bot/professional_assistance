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
      "Geuza picha za JPG, PNG, WEBP, nyaraka za Word (.docx), PPTX, TXT na HTML kuwa PDF safi ndani ya kivinjari chako kwa mapendekezo ya akili na faragha.",
    heading: "Geuza faili kuwa PDF",
    subtitle:
      "Unganisha picha, nyaraka za Word, slaidi za PowerPoint, na maandishi kuwa PDF moja au tofauti kwa mpangilio wa akili bila kupakia kwenye seva.",
    acceptedHint: "JPG · JPEG · PNG · WEBP · DOCX · PPTX · TXT · HTML",
  },
  picha: {
    id: "picha",
    hash: "picha",
    shortLabel: "Badili Picha",
    title: "NagaFile – Badili Muundo wa Picha (JPG, PNG, WEBP)",
    description:
      "Badilisha muundo wa picha nyingi kwa pamoja kati ya JPG, JPEG, PNG na WEBP ndani ya kivinjari chako na upakue faili moja au ZIP papo hapo.",
    heading: "Badili muundo wa picha",
    subtitle:
      "Badilisha picha nyingi kwa mpigo kati ya JPG, JPEG, PNG, na WEBP kwa ubora unaodhibiti mwenyewe na upakuaji wa haraka wa ZIP.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  banana: {
    id: "banana",
    hash: "banana",
    shortLabel: "Banana Faili",
    title: "NagaFile – Banana Picha na Punguza Ukubwa wa PDF",
    description:
      "Punguza ukubwa wa picha na PDF kwa malengo maalum (barua pepe, wavuti, au uchapishaji) moja kwa moja kwenye kivinjari chako.",
    heading: "Banana picha na PDF",
    subtitle:
      "Punguza ukubwa wa faili zako kwa malengo tayari ya ubanaji, dhibiti ubora na vipimo vya juu zaidi, na uone makadirio ya akiba papo hapo.",
    acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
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
      "Hapana. Ubadilishaji, uchambuzi wa akili, na ubanaji wote unafanyika ndani ya kivinjari chako pekee. Faili zako haziondoki kwenye kifaa chako.",
  },
  {
    question: "Ninawezaje kuchagua picha au faili itakayoanza ya kwanza kwenye PDF?",
    answer:
      "Tumia mpini wa kuvuta na kudondosha (drag-and-drop), vitufe vya Juu/Chini, kitufe cha Weka #1, au andika namba ya mpangilio (1, 2, 3...) moja kwa moja kwenye kila safu.",
  },
  {
    question: "Upau wa Amri za Haraka (Command Bar) unafanya kazi vipi?",
    answer:
      "Andika au chagua amri fupi kama 'merge all as A4 center', 'compress under 500KB', au 'badili kuwa JPG' na NagaFile itasanidi zana na mipangilio papo hapo.",
  },
  {
    question: "Je, ubadilishaji wa PowerPoint (.pptx) kwenda PDF unafanya kazi vipi?",
    answer:
      "NagaFile husoma maandishi na picha zilizomo ndani ya slaidi za .pptx moja kwa moja kwenye kivinjari na kuziunda kuwa kurasa za PDF. Chati changamano au SmartArt zinaweza kuonekana zimerahisishwa.",
  },
  {
    question: "Ni nini hutokea nikipakia faili nyingi au zenye mwelekeo mchanganyiko?",
    answer:
      "NagaFile hugundua picha za wima na mlalo, nakala, au faili tupu na kupendekeza mwelekeo wa otomatiki, pambizo safi, au kuondoa nakala kwa mbofyo mmoja.",
  },
  {
    question: "Je, NagaFile inafanya kazi kwenye simu na kompyuta bila malipo?",
    answer:
      "Ndiyo. Inafanya kazi kwenye vivinjari vyote vya kisasa vya simu na kompyuta, bila matangazo na bila usajili.",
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
        "Smart file detection and auto-routing",
        "Natural-language quick command bar",
        "Mixed orientation, duplicate, and corrupt file diagnostics",
        "Smart compression presets and target-size compression",
        "Images, DOCX, PPTX, TXT, and HTML to PDF conversion",
        "Batch JPG, PNG, WEBP format conversion with ZIP export",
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
