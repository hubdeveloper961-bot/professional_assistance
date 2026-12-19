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
    shortLabel: "To PDF",
    title: "NagaFile – Convert Images, Word, PPTX & TXT to PDF",
    description:
      "Convert JPG, PNG, WEBP images, Word (.docx), PPTX, TXT, and HTML into crisp PDFs locally inside your browser with zero uploads.",
    heading: "Convert files to PDF",
    subtitle: "Merge images, Word, PowerPoint, and text into clean PDFs with one click.",
    acceptedHint: "JPG · JPEG · PNG · WEBP · DOCX · PPTX · TXT · HTML",
  },
  picha: {
    id: "picha",
    hash: "picha",
    shortLabel: "Convert Images",
    title: "NagaFile – Batch Image Format Converter, EXIF Strip & Rename",
    description:
      "Convert images between JPG, JPEG, PNG, and WEBP, strip EXIF metadata, and batch rename files into a single ZIP.",
    heading: "Convert and polish images",
    subtitle: "Convert JPG, PNG, and WEBP, strip EXIF metadata, and batch rename in order.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  "image-suite": {
    id: "image-suite",
    hash: "image-suite",
    shortLabel: "Image Studio (40)",
    title: "NagaFile – Complete 40-Tool Image Studio",
    description:
      "All 40 client-side image tools: JPG/PNG/WEBP/AVIF/HEIC/SVG/GIF/Base64 conversion, target-KB compression, resizing, upscaling, BG removal, color filters, screenshot framing, EXIF audit, duplicate finder, and diff comparison.",
    heading: "Complete image studio",
    subtitle:
      "All 40 image tools organized across 5 clean groups — private, fast, and zero uploads.",
    acceptedHint: "JPG · PNG · WEBP · AVIF · HEIC · SVG · GIF",
  },
  "id-photo-suite": {
    id: "id-photo-suite",
    hash: "id-photo-suite",
    shortLabel: "ID Photo Studio (15)",
    title: "NagaFile – Passport & ID Photo Studio (15 Tools, No AI)",
    description:
      "15 pure client-side passport & ID photo tools: passport, visa, student & employee IDs, custom mm/cm/in/px sizes, solid BG swap with manual brush, face guide overlay, A4/4R/5R/6R print layouts, cut marks, and mathematical quality checker.",
    heading: "Passport & ID Photo Studio",
    subtitle: "15 deterministic client-side ID photo framing, printing, and quality-check tools — zero AI.",
    acceptedHint: "JPG · PNG · WEBP",
  },
  "office-suite": {
    id: "office-suite",
    hash: "office-suite",
    shortLabel: "Office Tools (29)",
    title: "NagaFile – Document & Office Tools (29 Tools, No AI)",
    description:
      "29 pure client-side document & office tools: Word, Excel (formulas), PowerPoint, TXT, RTF, Markdown & HTML editors, CSV/JSON/XML viewers & formatters, doc converter/merger/diff, live counters, and 7 business document templates.",
    heading: "Document & Office Tools",
    subtitle: "29 deterministic client-side editors, data tools, counters, and business templates — zero AI.",
    acceptedHint: "DOCX · XLSX · CSV · JSON · XML · MD · TXT · PDF",
  },
  banana: {
    id: "banana",
    hash: "banana",
    shortLabel: "Compress",
    title: "NagaFile – Smart Image & PDF Compressor",
    description:
      "Shrink image and PDF file sizes with ready-made presets (Email, Web, Print) right inside your browser.",
    heading: "Compress images & PDFs",
    subtitle: "Reduce file sizes quickly while keeping sharp visual quality.",
    acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
  },
  "merge-split": {
    id: "merge-split",
    hash: "merge-split",
    shortLabel: "Merge / Split",
    title: "NagaFile – Merge, Split, Rotate, Reorder & Number PDF Pages",
    description:
      "Merge PDFs, extract page ranges, rotate, reorder or delete pages, and add page numbers privately in your browser.",
    heading: "Complete PDF toolkit",
    subtitle: "Merge, split, rotate, reorder or delete pages, and add page numbers.",
    acceptedHint: "PDF",
  },
  "pdf-suite": {
    id: "pdf-suite",
    hash: "pdf-suite",
    shortLabel: "PDF Suite (45)",
    title: "NagaFile – Complete 45-Tool PDF Management Suite",
    description:
      "All 45 client-side PDF tools: Word/Excel/PPTX conversions, image/HTML/Markdown/CSV/EPUB exports, page layout, AES-256 protection, redaction, OCR, signing, AcroForm filling, and PDF comparison.",
    heading: "Complete PDF management suite",
    subtitle:
      "All 45 PDF tools organized across 5 clean groups — private, fast, and zero server uploads.",
    acceptedHint: "PDF · DOCX · XLSX · PPTX · JPG · PNG · HEIC",
  },
  "pdf-images": {
    id: "pdf-images",
    hash: "pdf-images",
    shortLabel: "PDF → Images",
    title: "NagaFile – Export PDF Pages as JPG or PNG",
    description:
      "Export every PDF page as crisp JPG or PNG images and download them together in a ZIP.",
    heading: "Convert PDF to images",
    subtitle: "Every PDF page becomes a sharp JPG or PNG image ready to share.",
    acceptedHint: "PDF",
  },
  ocr: {
    id: "ocr",
    hash: "ocr",
    shortLabel: "OCR Text",
    title: "NagaFile – Extract Text from Images (OCR)",
    description:
      "Extract editable text from receipts, documents, and screenshots in English, Swahili, and French locally.",
    heading: "Extract text (OCR)",
    subtitle: "Turn image text into copyable, downloadable text right inside your browser.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  bg: {
    id: "bg",
    hash: "bg",
    shortLabel: "BG Studio",
    title: "NagaFile – Remove & Replace Image Background",
    description:
      "Remove backgrounds, apply solid colors, gradients, or custom backdrop images, and refine edges with a manual brush.",
    heading: "Remove or replace background",
    subtitle: "Auto-cut backgrounds, swap solid, gradient, or photo backdrops, and refine with a brush.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  enhance: {
    id: "enhance",
    hash: "enhance",
    shortLabel: "Night Enhance",
    title: "NagaFile – Night & Low-Light Photo Recovery + Text Rescue",
    description:
      "Recover dark photos with shadow lift, gamma, denoise, sharpening, and OCR-ready high-contrast document rescue.",
    heading: "Night & low-light recovery",
    subtitle: "Lift shadows, reduce low-light noise, and rescue faint document text for OCR.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  crop: {
    id: "crop",
    hash: "crop",
    shortLabel: "Passport Studio",
    title: "NagaFile – Passport Photo & Print Studio (35×45mm, 2×2 in, 51×51mm)",
    description:
      "Frame passport and ID photos with alignment guides, adjust tones, and generate 4/6/8/12 copy print sheets at 150/300 DPI.",
    heading: "Passport photo & print studio",
    subtitle: "Crop 35×45mm, 2×2 in, or 51×51mm and print 4–12 copies on A4, Letter, 4R, or 6R.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  "print-grid": {
    id: "print-grid",
    hash: "print-grid",
    shortLabel: "Grid Print",
    title: "NagaFile – Grid & Multi-Page Photo Print Planner",
    description:
      "Arrange photos into grids (1×2, 2×2, 2×3, 3×3, 3×4, or custom) on A4, Letter, Legal, 4R, or 6R and export PDF or print.",
    heading: "Grid & multi-page print planner",
    subtitle: "Arrange photos into multi-page print grids with borders, captions, and print-ready PDFs.",
    acceptedHint: "JPG · JPEG · PNG · WEBP",
  },
  creative: {
    id: "creative",
    hash: "creative",
    shortLabel: "Creative & WA",
    title: "NagaFile – Creative & WhatsApp Studio (Meme, Sticker, Status, Collage)",
    description:
      "Create memes, 512×512 WhatsApp stickers, 9:16 status frames, quote posters, 2–4 photo collages, and quick WhatsApp exports.",
    heading: "Creative & WhatsApp studio",
    subtitle: "Memes, 512×512 stickers, 9:16 status frames, quote posters, collages, and quick WA compress.",
    acceptedHint: "JPG · PNG · WEBP",
  },
  watermark: {
    id: "watermark",
    hash: "watermark",
    shortLabel: "Watermark",
    title: "NagaFile – Add Text or NagaFile Mark Watermark to PDF & Images",
    description:
      "Stamp custom text or the official locked NagaFile mark onto PDFs and images with complete browser privacy.",
    heading: "Add watermark or stamp",
    subtitle: "Protect documents and photos with a crisp text stamp or the official NagaFile mark.",
    acceptedHint: "JPG · JPEG · PNG · WEBP · PDF",
  },
  media: {
    id: "media",
    hash: "media",
    shortLabel: "Video & Audio",
    title: "NagaFile – Video & Safe Creative Voice Studio",
    description:
      "Convert, compress, trim, enhance video, normalize audio, replace soundtracks, and apply stylized voice presets locally.",
    heading: "Video & audio studio",
    subtitle: "Trim, resize, enhance video lighting, clean audio, or apply safe creative voice presets.",
    acceptedHint: "MP4 · WEBM · MOV · MP3 · WAV · M4A",
  },
  qr: {
    id: "qr",
    hash: "qr",
    shortLabel: "QR Code",
    title: "NagaFile – QR Code Generator (URL, WhatsApp, Wi-Fi, vCard)",
    description:
      "Create clean QR codes for links, WhatsApp, Wi-Fi, contact cards, or text with the optional NagaFile mark.",
    heading: "Create a QR code",
    subtitle: "Generate QR codes for URLs, WhatsApp, Wi-Fi, or contacts and export PNG or SVG.",
    acceptedHint: "PNG · SVG",
  },
};

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Are my files uploaded to any external server?",
    answer:
      "No. Every tool—including PDF conversion, OCR, background editing, video/audio, and QR codes—runs strictly inside your browser.",
  },
  {
    question: "Can I generate print-ready passport photo sheets?",
    answer:
      "Yes. Pick 35×45mm, 2×2 in, or 51×51mm, then lay out 4, 6, 8, or 12 copies on A4, Letter, 4R, or 6R with optional cut marks.",
  },
  {
    question: "Do QR codes with the NagaFile center mark scan reliably?",
    answer:
      "Yes. NagaFile automatically raises error correction to level H whenever the locked center mark is enabled.",
  },
  {
    question: "What is the difference between Simple Mode and Pro Controls?",
    answer:
      "Simple Mode keeps primary actions one click away. Pro Controls unlock per-file layout overrides, advanced tuning, and smart diagnostics.",
  },
];

export interface JsonLdOptions {
  locale?: "en" | "sw" | "fr";
  description?: string;
  faqItems?: FaqItem[];
}

export function buildJsonLd(options?: JsonLdOptions) {
  const locale = options?.locale ?? "en";
  const description = options?.description ?? TOOL_SEO.pdf.description;
  const faqItems = options?.faqItems ?? FAQ_ITEMS;

  return [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: locale,
      availableLanguage: ["en", "sw", "fr"],
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "All",
      browserRequirements: "Requires JavaScript",
      description,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "Complete 45-Tool PDF Management Suite: Office conversions, format exports, page layout, AES-256 vault protection, redaction, OCR, signing, forms, and diff compare",
        "Complete 40-Tool Image Studio: AVIF/HEIC/SVG/GIF/Base64 converters, target-KB compression, upscaling, BG removal, filters, screenshot mockup, EXIF audit, duplicate finder, and split diff compare",
        "Passport & ID Photo Studio (15 Tools, Zero AI): passport, visa, student & employee IDs, custom mm/cm/in/px sizing, solid BG color swap with manual brush, face position guide, A4/4R/5R/6R print layouts, cut marks, and mathematical DPI/blur checker",
        "Document & Office Tools (29 Tools, Zero AI): Word/Excel/PPTX/TXT/RTF/Markdown/HTML editors, CSV/JSON/XML tools, document converter/merger/diff, word/char/page counters, and 7 business/career template generators",
        "Images, DOCX, PPTX, TXT, and HTML to PDF conversion",
        "PDF Toolkit: Merge, Split, Rotate, Reorder/Delete pages, Page numbers, PDF to Images",
        "Image Polish: JPG/PNG/WEBP converter, Compressor, EXIF strip, Batch rename & ZIP",
        "OCR text extraction in English, Swahili, and French",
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
      inLanguage: locale,
      mainEntity: faqItems.map((item) => ({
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
