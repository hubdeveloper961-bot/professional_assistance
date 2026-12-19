import type { ToolId } from "./types";

export const SITE_NAME = "HatiSafi";
export const SITE_URL = (process.env.APP_URL || "https://hatisafi.app").replace(/\/+$/, "");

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
    title: "HatiSafi – Geuza Picha, Word, PPTX na TXT kuwa PDF",
    description:
      "Geuza picha za JPG, PNG, WEBP, nyaraka za Word (.docx), PPTX, TXT na HTML kuwa PDF safi moja kwa moja kwenye kivinjari chako kwa faragha na kasi.",
    heading: "Geuza faili kuwa PDF",
    subtitle:
      "Unganisha picha, nyaraka za Word, slaidi za PowerPoint, na maandishi kuwa PDF moja au tofauti bila kupakia faili zako kwenye seva.",
    acceptedHint: "JPG · JPEG · PNG · WEBP · DOCX · PPTX · TXT · HTML",
  },
  picha: {
    id: "picha",
    hash: "picha",
    shortLabel: "Badili Picha",
    title: "HatiSafi – Badili Muundo wa Picha (JPG, PNG, WEBP)",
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
    title: "HatiSafi – Banana Picha na Punguza Ukubwa wa PDF",
    description:
      "Punguza ukubwa wa picha na PDF kwa ubora wa juu bila kupoteza muonekano. Linganisha ukubwa wa awali na mpya papo hapo kwenye kivinjari.",
    heading: "Banana picha na PDF",
    subtitle:
      "Punguza ukubwa wa faili zako kwa urahisi, dhibiti ubora na vipimo vya juu zaidi, na uone asilimia uliyookoa papo hapo.",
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
      "Hapana. Ubadilishaji na ubanaji wote unafanyika ndani ya kivinjari chako pekee. Faili zako haziondoki kwenye kifaa chako, hivyo unapata faragha kamili na kasi kubwa bila kusubiri mtandao.",
  },
  {
    question: "Ninawezaje kuchagua picha au faili itakayoanza ya kwanza kwenye PDF?",
    answer:
      "Baada ya kupakia faili, tumia mpini wa kuvuta na kudondosha (drag-and-drop), vitufe vya Juu/Chini, kitufe cha Weka #1, au andika namba ya mpangilio (1, 2, 3...) moja kwa moja kwenye kila safu.",
  },
  {
    question: "Je, ubadilishaji wa PowerPoint (.pptx) kwenda PDF unafanya kazi vipi?",
    answer:
      "HatiSafi husoma maandishi na picha zilizomo ndani ya slaidi za faili la .pptx moja kwa moja kwenye kivinjari na kuziunda kuwa kurasa za PDF. Slaid zenye chati changamano, SmartArt, au fonti maalum zinaweza kuonekana zimerahisishwa kidogo.",
  },
  {
    question: "Ni nini hutokea nikipakia faili nyingi kwa pamoja?",
    answer:
      "Kwa zana ya Geuza PDF unaweza kuziunganisha kuwa PDF moja au kutoa PDF tofauti kwa kila faili. Kwa Badili Picha na Banana Faili, faili nyingi hupakuliwa kiotomatiki kama faili moja la ZIP au moja baada ya nyingine kulingana na chaguo lako.",
  },
  {
    question: "Je, ninaweza kurekebisha mpangilio wa ukurasa kwa faili moja pekee?",
    answer:
      "Ndiyo. Chagua faili kwenye orodha kisha badili kichupo cha mipangilio kwenda 'Faili Hii' ili kubadili mwelekeo, mpangilio (kushoto, katikati, kulia), mzunguko, au pambizo za faili hilo pekee bila kuathiri mengine.",
  },
  {
    question: "Je, HatiSafi inafanya kazi kwenye simu na kompyuta bila malipo?",
    answer:
      "Ndiyo. Inafanya kazi kwenye vivinjari vyote vya kisasa vya simu na kompyuta, bila matangazo, bila usajili, na bila kikomo cha faili za msingi.",
  },
];

export function buildJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: "sw",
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
        "Geuza picha JPG, PNG na WEBP kuwa PDF",
        "Geuza Word (.docx), PowerPoint (.pptx), TXT na HTML kuwa PDF",
        "Badili muundo wa picha kwa mpigo na upakuaji wa ZIP",
        "Banana picha na punguza ukubwa wa PDF",
        "Mpangilio wa faili na hakikisho la ukurasa papo hapo",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      applicationCategory: "ProductivityApplication",
      operatingSystem: "Web",
      inLanguage: "sw",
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
