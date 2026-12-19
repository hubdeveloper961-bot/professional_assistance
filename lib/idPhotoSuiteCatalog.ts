import type { Locale } from "./i18n";

export type IdPhotoGroupId = "id-makers" | "framing-edit" | "print-verify";

export type IdPhotoToolId =
  // 1. ID & Photo Makers (6)
  | "passport-photo-maker"
  | "id-photo-maker"
  | "visa-photo-maker"
  | "student-id-photo"
  | "employee-id-photo"
  | "custom-photo-size"
  // 2. Framing & Editing — No AI (3)
  | "id-bg-color-changer"
  | "id-photo-cropper"
  | "face-position-guide"
  // 3. Printing & Verification (6)
  | "multi-photos-page"
  | "a4-photo-layout"
  | "r-layouts-photo"
  | "photo-sheet-generator"
  | "id-print-preview"
  | "photo-quality-checker";

export interface IdPhotoGroupDef {
  id: IdPhotoGroupId;
  labels: Record<Locale, string>;
  shortLabels: Record<Locale, string>;
}

export interface IdPhotoToolDef {
  id: IdPhotoToolId;
  group: IdPhotoGroupId;
  defaultWidthMm: number;
  defaultHeightMm: number;
  labels: Record<Locale, string>;
  summaries: Record<Locale, string>;
  scanTexts: Record<Locale, string>;
  keywords: string[];
}

export const ID_PHOTO_DISCLAIMER: Record<Locale, string> = {
  en: "Note: Passport, visa, and ID photo dimensions, background colors, and rules vary by country and issuing authority. Verify official requirements before printing or submitting. Formatting tool only — no official seals, stamps, or government ID templates are generated.",
  sw: "Tahadhari: Vipimo vya picha za pasipoti, visa na vitambulisho, rangi ya mandhari na masharti hutofautiana kati ya nchi na mamlaka. Hakiki vigezo rasmi kabla ya kuchapisha au kuwasilisha. Zana hii ni ya kupanga ukubwa tu — haitengenezi mihuri au vitambulisho rasmi.",
  fr: "Remarque : Les dimensions, couleurs de fond et règles pour passeports, visas et pièces d'identité varient selon le pays et l'autorité. Vérifiez les exigences officielles avant impression ou dépôt. Outil de mise en page uniquement — aucun sceau ni modèle officiel n'est généré.",
};

export const ID_PHOTO_GROUPS: IdPhotoGroupDef[] = [
  {
    id: "id-makers",
    labels: { en: "ID & Photo Makers", sw: "Watengenezaji Picha", fr: "Formats ID & Passeport" },
    shortLabels: { en: "ID Makers", sw: "Picha za ID", fr: "ID Makers" },
  },
  {
    id: "framing-edit",
    labels: { en: "Framing & Editing (No AI)", sw: "Mpangilio & Uhariri", fr: "Cadrage & Édition" },
    shortLabels: { en: "Framing & BG", sw: "Mpangilio", fr: "Cadrage" },
  },
  {
    id: "print-verify",
    labels: { en: "Printing & Verification", sw: "Uchapishaji & Ukaguzi", fr: "Impression & Contrôle" },
    shortLabels: { en: "Print & Check", sw: "Chapisha", fr: "Impression" },
  },
];

export const ID_PHOTO_TOOLS: IdPhotoToolDef[] = [
  // ID & Photo Makers (6)
  {
    id: "passport-photo-maker",
    group: "id-makers",
    defaultWidthMm: 35,
    defaultHeightMm: 45,
    labels: { en: "Passport Photo Maker", sw: "Picha ya Pasipoti", fr: "Photo de passeport" },
    summaries: {
      en: "Format crisp 35×45 mm passport photos at 300 DPI with manual head alignment guide.",
      sw: "Tengeneza picha za pasipoti 35×45 mm za 300 DPI na mwongozo wa uso.",
      fr: "Préparez des photos de passeport 35×45 mm en 300 DPI avec repère visage.",
    },
    scanTexts: { en: "Formatting passport dimensions...", sw: "Inapanga vipimo vya pasipoti...", fr: "Mise au format passeport..." },
    keywords: ["passport", "35x45", "pasipoti", "passeport", "photo"],
  },
  {
    id: "id-photo-maker",
    group: "id-makers",
    defaultWidthMm: 35,
    defaultHeightMm: 45,
    labels: { en: "ID Photo Maker", sw: "Picha ya Kitambulisho", fr: "Photo d'identité" },
    summaries: {
      en: "Standard national/work ID photo sizing with solid color backdrop and cut marks.",
      sw: "Ukubwa wa kawaida wa picha za vitambulisho pamoja na rangi ya nyuma na alama za kukata.",
      fr: "Format photo d'identité standard avec fond uni et traits de coupe.",
    },
    scanTexts: { en: "Preparing ID photo frame...", sw: "Inaandaa picha ya kitambulisho...", fr: "Préparation photo d'identité..." },
    keywords: ["id", "identity", "kitambulisho", "carte"],
  },
  {
    id: "visa-photo-maker",
    group: "id-makers",
    defaultWidthMm: 51,
    defaultHeightMm: 51,
    labels: { en: "Visa Photo Maker", sw: "Picha ya Visa", fr: "Photo de visa" },
    summaries: {
      en: "Square 2×2 in (51×51 mm) or 35×45 mm visa formatting at exact print DPI.",
      sw: "Picha ya visa ya mraba 2×2 in (51×51 mm) au 35×45 mm tayari kwa print.",
      fr: "Format visa carré 2×2 in (51×51 mm) ou 35×45 mm en résolution d'impression.",
    },
    scanTexts: { en: "Calibrating visa photo spec...", sw: "Inapanga vipimo vya visa...", fr: "Calibrage format visa..." },
    keywords: ["visa", "2x2", "51x51", "us visa", "schengen"],
  },
  {
    id: "student-id-photo",
    group: "id-makers",
    defaultWidthMm: 30,
    defaultHeightMm: 40,
    labels: { en: "Student ID Photo", sw: "Picha ya Mwanafunzi", fr: "Photo étudiant" },
    summaries: {
      en: "Compact 30×40 mm school and university badge photo formatting (no forged templates).",
      sw: "Ukubwa wa 30×40 mm kwa picha za shule na vyuo (bila templeti rasmi).",
      fr: "Format compact 30×40 mm pour cartes scolaires et universitaires.",
    },
    scanTexts: { en: "Sizing student photo...", sw: "Inapanga picha ya mwanafunzi...", fr: "Mise au format étudiant..." },
    keywords: ["student", "school", "campus", "mwanafunzi", "etudiant"],
  },
  {
    id: "employee-id-photo",
    group: "id-makers",
    defaultWidthMm: 25,
    defaultHeightMm: 35,
    labels: { en: "Employee ID Photo", sw: "Picha ya Mfanyakazi", fr: "Photo employé" },
    summaries: {
      en: "Clean 25×35 mm corporate badge headshot formatter ready for batch sheets.",
      sw: "Picha ya beji ya kazini 25×35 mm tayari kwa karatasi ya nakala nyingi.",
      fr: "Format portrait 25×35 mm pour badges d'entreprise.",
    },
    scanTexts: { en: "Formatting employee headshot...", sw: "Inapanga picha ya mfanyakazi...", fr: "Formatage badge employé..." },
    keywords: ["employee", "staff", "badge", "corporate", "mfanyakazi"],
  },
  {
    id: "custom-photo-size",
    group: "id-makers",
    defaultWidthMm: 40,
    defaultHeightMm: 50,
    labels: { en: "Custom Photo Size", sw: "Ukubwa Maalum", fr: "Taille personnalisée" },
    summaries: {
      en: "Enter exact width & height in mm, cm, inches, or pixels at 150 or 300 DPI.",
      sw: "Weka upana na urefu kamili kwa mm, cm, inchi, au piksel (150/300 DPI).",
      fr: "Définissez largeur et hauteur en mm, cm, pouces ou pixels à 150/300 DPI.",
    },
    scanTexts: { en: "Calculating custom DPI grid...", sw: "Inakokotoa vipimo maalum...", fr: "Calcul des dimensions..." },
    keywords: ["custom", "mm", "cm", "inch", "px", "dpi", "size"],
  },
  // Framing & Editing (3)
  {
    id: "id-bg-color-changer",
    group: "framing-edit",
    defaultWidthMm: 35,
    defaultHeightMm: 45,
    labels: { en: "Background Color Changer", sw: "Badili Rangi ya Nyuma", fr: "Couleur de fond" },
    summaries: {
      en: "Deterministic border flood-fill color swap (white, light blue, gray, custom) + tolerance & manual brush.",
      sw: "Badili rangi ya mandhari ya nyuma (nyeupe, bluu, kijivu) kwa tolerance na brashi ya mkono.",
      fr: "Remplacez le fond par une couleur unie (blanc, bleu, gris) avec tolérance et retouche manuelle.",
    },
    scanTexts: { en: "Applying solid background fill...", sw: "Inabadili rangi ya nyuma...", fr: "Remplacement de la couleur..." },
    keywords: ["background", "white", "blue", "gray", "color", "solid", "brush"],
  },
  {
    id: "id-photo-cropper",
    group: "framing-edit",
    defaultWidthMm: 35,
    defaultHeightMm: 45,
    labels: { en: "Photo Cropper", sw: "Kata Picha ya ID", fr: "Recadrage ID" },
    summaries: {
      en: "Zoom, pan horizontally/vertically, and crop accurately to your selected ID ratio.",
      sw: "Kuza, sogeza kushoto/kulia au juu/chini, na kata picha kwa usahihi.",
      fr: "Zoomez, déplacez et recadrez précisément selon le format choisi.",
    },
    scanTexts: { en: "Cropping ID portrait...", sw: "Inakata picha...", fr: "Recadrage du portrait..." },
    keywords: ["crop", "zoom", "pan", "trim", "kata"],
  },
  {
    id: "face-position-guide",
    group: "framing-edit",
    defaultWidthMm: 35,
    defaultHeightMm: 45,
    labels: { en: "Face Position Guide", sw: "Mwongozo wa Uso", fr: "Guide de position visage" },
    summaries: {
      en: "Interactive oval, eye-line, chin, and crown guides for exact manual head alignment.",
      sw: "Mistari ya uso, macho, kidevu na utosi kwa kupanga picha kwa mkono.",
      fr: "Repères ovale, ligne des yeux, menton et sommet pour alignement manuel.",
    },
    scanTexts: { en: "Aligning framing guide...", sw: "Inaweka mwongozo wa uso...", fr: "Alignement des repères..." },
    keywords: ["guide", "oval", "eyes", "head", "alignment", "manual"],
  },
  // Printing & Verification (6)
  {
    id: "multi-photos-page",
    group: "print-verify",
    defaultWidthMm: 35,
    defaultHeightMm: 45,
    labels: { en: "Multiple Photos on Page", sw: "Picha Nyingi Kwenye Ukurasa", fr: "Multi-photos par page" },
    summaries: {
      en: "Repeat 2, 4, 6, 8, 12, or 16 ID photos neatly on a single printable sheet.",
      sw: "Rudia nakala 2, 4, 6, 8, 12, au 16 kwenye karatasi moja tayari kuchapisha.",
      fr: "Répétez 2, 4, 6, 8, 12 ou 16 photos d'identité sur une seule feuille.",
    },
    scanTexts: { en: "Arranging photo copies...", sw: "Inapanga nakala nyingi...", fr: "Disposition des copies..." },
    keywords: ["multiple", "copies", "sheet", "repeat", "nakala"],
  },
  {
    id: "a4-photo-layout",
    group: "print-verify",
    defaultWidthMm: 35,
    defaultHeightMm: 45,
    labels: { en: "A4 Photo Printing Layout", sw: "Mpangilio wa A4", fr: "Mise en page A4" },
    summaries: {
      en: "Full A4 (210×297 mm) print sheet generated at true physical scale for office printers.",
      sw: "Karatasi ya A4 (210×297 mm) kwa vipimo halisi vya kuchapisha.",
      fr: "Planche A4 (210×297 mm) à l'échelle physique exacte.",
    },
    scanTexts: { en: "Building A4 print canvas...", sw: "Inaunda karatasi ya A4...", fr: "Génération planche A4..." },
    keywords: ["a4", "print", "sheet", "210x297"],
  },
  {
    id: "r-layouts-photo",
    group: "print-verify",
    defaultWidthMm: 35,
    defaultHeightMm: 45,
    labels: { en: "4R, 5R & 6R Layouts", sw: "Mpangilio 4R, 5R & 6R", fr: "Formats 4R, 5R & 6R" },
    summaries: {
      en: "Ready-to-print studio photo paper layouts for 4R (4×6\"), 5R (5×7\"), and 6R (6×8\").",
      sw: "Karatasi za studio za 4R (4×6\"), 5R (5×7\"), na 6R (6×8\") tayari kuchapisha.",
      fr: "Planches photo prêtes à imprimer aux formats 4R, 5R et 6R.",
    },
    scanTexts: { en: "Laying out R-size paper...", sw: "Inapanga karatasi ya studio...", fr: "Préparation planche R..." },
    keywords: ["4r", "5r", "6r", "4x6", "5x7", "6x8", "lab"],
  },
  {
    id: "photo-sheet-generator",
    group: "print-verify",
    defaultWidthMm: 35,
    defaultHeightMm: 45,
    labels: { en: "Photo Sheet Generator", sw: "Karatasi yenye Alama za Kukata", fr: "Générateur de planche" },
    summaries: {
      en: "Customize copy spacing, margins, border lines, and crisp corner cut marks.",
      sw: "Weka nafasi kati ya picha, mipaka na alama za kukata kwa mkasi.",
      fr: "Personnalisez espacement, marges, bordures et traits de coupe.",
    },
    scanTexts: { en: "Drawing cut marks & sheet...", sw: "Inachora alama za kukata...", fr: "Tracé des traits de coupe..." },
    keywords: ["sheet", "cut marks", "spacing", "margins", "scissors"],
  },
  {
    id: "id-print-preview",
    group: "print-verify",
    defaultWidthMm: 35,
    defaultHeightMm: 45,
    labels: { en: "Print Preview", sw: "Hakikisho la Kuchapisha", fr: "Aperçu avant impression" },
    summaries: {
      en: "Verify exact physical dimensions and print directly via browser print dialog.",
      sw: "Hakiki ukubwa halisi na uchapishe moja kwa moja kupitia kivinjari.",
      fr: "Vérifiez la taille physique réelle et imprimez directement.",
    },
    scanTexts: { en: "Preparing print preview...", sw: "Inaandaa hakikisho la kuchapisha...", fr: "Préparation impression..." },
    keywords: ["print", "preview", "chapisha", "imprimer"],
  },
  {
    id: "photo-quality-checker",
    group: "print-verify",
    defaultWidthMm: 35,
    defaultHeightMm: 45,
    labels: { en: "Photo Quality Checker", sw: "Kikaguzi cha Ubora", fr: "Contrôle qualité photo" },
    summaries: {
      en: "Mathematical check (no AI) for DPI/resolution, average brightness, blur variance, and aspect ratio.",
      sw: "Ukaguzi wa kihisabati (bila AI) wa DPI, mwanga, ukali (blur variance), na uwiano.",
      fr: "Analyse mathématique (sans IA) : DPI, luminosité, netteté et ratio.",
    },
    scanTexts: { en: "Measuring DPI, light & sharpness...", sw: "Inapima DPI, mwanga na ukali...", fr: "Mesure DPI, lumière et netteté..." },
    keywords: ["quality", "check", "dpi", "blur", "brightness", "sharpness", "verify"],
  },
];

export const ID_PHOTO_MAP: Record<IdPhotoToolId, IdPhotoToolDef> = ID_PHOTO_TOOLS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<IdPhotoToolId, IdPhotoToolDef>
);

export function isValidIdPhotoToolId(value: string): value is IdPhotoToolId {
  return Object.prototype.hasOwnProperty.call(ID_PHOTO_MAP, value);
}

export function getIdPhotoToolsByGroup(groupId: IdPhotoGroupId): IdPhotoToolDef[] {
  return ID_PHOTO_TOOLS.filter((t) => t.group === groupId);
}

export function searchIdPhotoTools(query: string, locale: Locale): IdPhotoToolDef[] {
  const q = query.trim().toLowerCase();
  if (!q) return ID_PHOTO_TOOLS;
  const terms = q.split(/\s+/).filter(Boolean);
  return ID_PHOTO_TOOLS.filter((t) => {
    const hay = [t.id, t.labels.en, t.labels.sw, t.labels.fr, t.summaries[locale], ...t.keywords]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => hay.includes(term));
  });
}
