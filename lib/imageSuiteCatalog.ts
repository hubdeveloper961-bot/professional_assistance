import type { Locale } from "./i18n";

export type ImageSuiteGroupId =
  | "format-converters"
  | "size-geometry"
  | "polish-cleanup"
  | "color-branding"
  | "inspect-audit";

export type ImageSuiteToolId =
  // 1. Format Converters — 12
  | "image-converter"
  | "jpg-to-png"
  | "png-to-jpg"
  | "webp-to-jpg"
  | "jpg-to-webp"
  | "png-to-webp"
  | "avif-converter"
  | "heic-converter"
  | "svg-converter"
  | "gif-converter"
  | "image-to-base64"
  | "base64-to-image"
  // 2. Size, Geometry & Framing — 8
  | "image-compressor"
  | "compress-target-kb"
  | "image-resizer"
  | "image-cropper"
  | "image-rotator"
  | "image-flipper"
  | "image-border-maker"
  | "rounded-image-maker"
  // 3. AI-Style Polish & Cleanup — 8
  | "image-upscaler"
  | "image-sharpening"
  | "image-blur"
  | "image-bg-remover"
  | "bg-changer"
  | "image-transparency"
  | "image-pixelator"
  | "photo-restoration"
  // 4. Color, Tone & Branding — 8
  | "image-filters"
  | "brightness-adjust"
  | "contrast-adjust"
  | "saturation-adjust"
  | "color-adjust"
  | "grayscale-converter"
  | "image-watermark"
  | "screenshot-editor"
  // 5. Inspection, Privacy & Batch Audit — 4
  | "image-metadata-viewer"
  | "exif-remover"
  | "duplicate-image-finder"
  | "image-comparison";

export interface ImageSuiteGroupDef {
  id: ImageSuiteGroupId;
  labels: Record<Locale, string>;
  shortLabels: Record<Locale, string>;
  descriptions: Record<Locale, string>;
}

export interface ImageSuiteToolDef {
  id: ImageSuiteToolId;
  group: ImageSuiteGroupId;
  accept: string;
  multiple?: boolean;
  requiresTwoFiles?: boolean;
  noUploadRequired?: boolean;
  labels: Record<Locale, string>;
  summaries: Record<Locale, string>;
  scanTexts: Record<Locale, string>;
  fidelityNote?: Record<Locale, string>;
  keywords: string[];
}

export const IMAGE_SUITE_GROUPS: ImageSuiteGroupDef[] = [
  {
    id: "format-converters",
    labels: {
      en: "Format Converters",
      sw: "Badili Miundo",
      fr: "Convertisseurs de format",
    },
    shortLabels: {
      en: "Formats",
      sw: "Miundo",
      fr: "Formats",
    },
    descriptions: {
      en: "Convert between JPG, PNG, WEBP, AVIF, HEIC, SVG, GIF, and Base64 data URIs locally.",
      sw: "Badili kati ya JPG, PNG, WEBP, AVIF, HEIC, SVG, GIF, na Base64 moja kwa moja.",
      fr: "Convertissez entre JPG, PNG, WEBP, AVIF, HEIC, SVG, GIF et Base64 localement.",
    },
  },
  {
    id: "size-geometry",
    labels: {
      en: "Size, Geometry & Framing",
      sw: "Ukubwa & Maumbo",
      fr: "Taille & Géométrie",
    },
    shortLabels: {
      en: "Size & Frame",
      sw: "Ukubwa",
      fr: "Taille",
    },
    descriptions: {
      en: "Compress, target exact KB, resize, crop, rotate, flip, add borders, and round corners.",
      sw: "Banana, piga KB maalum, badili vipimo, kata, zungusha, geuza, weka fremu na pembe duara.",
      fr: "Compressez, ciblez en Ko, redimensionnez, recadrez, pivotez, retournez, bordures et coins arrondis.",
    },
  },
  {
    id: "polish-cleanup",
    labels: {
      en: "AI-Style Polish & Cleanup",
      sw: "Boresha & Safisha",
      fr: "Retouche & Nettoyage",
    },
    shortLabels: {
      en: "Polish & Cleanup",
      sw: "Boresha",
      fr: "Retouche",
    },
    descriptions: {
      en: "Upscale, sharpen, blur, remove or swap backgrounds, edit transparency, pixelate, and restore photos.",
      sw: "Kuza ubora, noa ukali, weka ukungu, ondoa/badili mandhari, uwazi, pixelate na fufua picha.",
      fr: "Agrandissez, accentuez, floutez, supprimez/changez le fond, transparence, pixellisez et restaurez.",
    },
  },
  {
    id: "color-branding",
    labels: {
      en: "Color, Tone & Branding",
      sw: "Rangi & Chapa",
      fr: "Couleur & Marque",
    },
    shortLabels: {
      en: "Color & Brand",
      sw: "Rangi",
      fr: "Couleur",
    },
    descriptions: {
      en: "Filters, brightness, contrast, saturation, hue/temperature, grayscale, watermarks, and screenshot frames.",
      sw: "Vichujio, mwanga, utofauti, ukolezi, rangi, nyeusi-na-nyeupe, alama na fremu ya screenshot.",
      fr: "Filtres, luminosité, contraste, saturation, teinte, niveaux de gris, filigranes et captures.",
    },
  },
  {
    id: "inspect-audit",
    labels: {
      en: "Inspection, Privacy & Batch Audit",
      sw: "Ukaguzi & Faragha",
      fr: "Inspection & Audit",
    },
    shortLabels: {
      en: "Inspect & Audit",
      sw: "Ukaguzi",
      fr: "Audit",
    },
    descriptions: {
      en: "Inspect metadata/EXIF, strip private tags, find duplicate photos with perceptual hashing, and compare frames.",
      sw: "Soma metadata/EXIF, futa taarifa za siri, gundua picha zinazofanana na linganisha picha mbili.",
      fr: "Lisez EXIF, effacez les métadonnées, détectez les doublons visuels et comparez deux images.",
    },
  },
];

const IMG_ACCEPT = ".jpg,.jpeg,.png,.webp,.gif,.bmp,.svg,.avif,image/*";

export const IMAGE_SUITE_TOOLS: ImageSuiteToolDef[] = [
  // ── 1. Format Converters (12) ──
  {
    id: "image-converter",
    group: "format-converters",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Image Converter", sw: "Geuza Picha", fr: "Convertisseur d'image" },
    summaries: {
      en: "Convert batches of images to JPG, PNG, WEBP, or AVIF with quality control.",
      sw: "Geuza kundi la picha kwenda JPG, PNG, WEBP, au AVIF kwa udhibiti wa ubora.",
      fr: "Convertissez vos images par lot en JPG, PNG, WEBP ou AVIF avec contrôle de qualité.",
    },
    scanTexts: { en: "Converting image format...", sw: "Inageuza muundo wa picha...", fr: "Conversion du format..." },
    keywords: ["convert", "format", "jpg", "png", "webp", "avif", "batch"],
  },
  {
    id: "jpg-to-png",
    group: "format-converters",
    accept: ".jpg,.jpeg,image/jpeg",
    multiple: true,
    labels: { en: "JPG to PNG", sw: "JPG kwenda PNG", fr: "JPG en PNG" },
    summaries: {
      en: "Turn JPEG photos into lossless PNG files with crisp edges.",
      sw: "Geuza picha za JPG kuwa PNG zisizopoteza ubora.",
      fr: "Transformez vos JPG en PNG sans perte.",
    },
    scanTexts: { en: "Converting JPG to PNG...", sw: "Inageuza JPG kuwa PNG...", fr: "Conversion JPG en PNG..." },
    keywords: ["jpg", "jpeg", "png", "lossless"],
  },
  {
    id: "png-to-jpg",
    group: "format-converters",
    accept: ".png,image/png",
    multiple: true,
    labels: { en: "PNG to JPG", sw: "PNG kwenda JPG", fr: "PNG en JPG" },
    summaries: {
      en: "Convert heavy PNGs into compact JPGs with custom backdrop fill.",
      sw: "Geuza PNG kuwa JPG nyepesi yenye rangi ya nyuma unayoichagua.",
      fr: "Convertissez des PNG lourds en JPG légers avec couleur de fond.",
    },
    scanTexts: { en: "Flattening PNG to JPG...", sw: "Inageuza PNG kuwa JPG...", fr: "Conversion PNG en JPG..." },
    keywords: ["png", "jpg", "jpeg", "flatten"],
  },
  {
    id: "webp-to-jpg",
    group: "format-converters",
    accept: ".webp,image/webp",
    multiple: true,
    labels: { en: "WEBP to JPG", sw: "WEBP kwenda JPG", fr: "WEBP en JPG" },
    summaries: {
      en: "Convert modern WEBP files into universally compatible JPG images.",
      sw: "Geuza WEBP kuwa JPG zinazofunguka kwenye kila kifaa.",
      fr: "Convertissez vos WEBP en JPG universels.",
    },
    scanTexts: { en: "Decoding WEBP to JPG...", sw: "Inageuza WEBP kuwa JPG...", fr: "Conversion WEBP en JPG..." },
    keywords: ["webp", "jpg", "jpeg"],
  },
  {
    id: "jpg-to-webp",
    group: "format-converters",
    accept: ".jpg,.jpeg,image/jpeg",
    multiple: true,
    labels: { en: "JPG to WEBP", sw: "JPG kwenda WEBP", fr: "JPG en WEBP" },
    summaries: {
      en: "Shrink web photos by converting JPG files to lean WEBP format.",
      sw: "Punguza ukubwa wa picha kwa kugeuza JPG kuwa WEBP ya kisasa.",
      fr: "Allégez vos images web en convertissant JPG en WEBP.",
    },
    scanTexts: { en: "Encoding JPG to WEBP...", sw: "Inageuza JPG kuwa WEBP...", fr: "Encodage JPG en WEBP..." },
    keywords: ["jpg", "webp", "web"],
  },
  {
    id: "png-to-webp",
    group: "format-converters",
    accept: ".png,image/png",
    multiple: true,
    labels: { en: "PNG to WEBP", sw: "PNG kwenda WEBP", fr: "PNG en WEBP" },
    summaries: {
      en: "Keep transparency intact while cutting PNG file size dramatically.",
      sw: "Tunza uwazi wa picha huku ukipunguza ukubwa wa PNG.",
      fr: "Conservez la transparence tout en réduisant fortement la taille.",
    },
    scanTexts: { en: "Encoding PNG to WEBP...", sw: "Inageuza PNG kuwa WEBP...", fr: "Encodage PNG en WEBP..." },
    keywords: ["png", "webp", "transparent"],
  },
  {
    id: "avif-converter",
    group: "format-converters",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "AVIF Converter", sw: "Geuza AVIF", fr: "Convertisseur AVIF" },
    summaries: {
      en: "Convert AVIF images to JPG/PNG/WEBP, or encode AVIF where supported.",
      sw: "Geuza picha za AVIF kwenda JPG/PNG/WEBP, au tengeneza AVIF ikiwa kivinjari kinaunga mkono.",
      fr: "Convertissez des images AVIF ou encodez en AVIF selon le navigateur.",
    },
    scanTexts: { en: "Processing AVIF stream...", sw: "Inachakata picha ya AVIF...", fr: "Traitement AVIF..." },
    fidelityNote: {
      en: "AVIF encoding depends on your browser engine; if unavailable, NagaFile falls back cleanly to WEBP.",
      sw: "Utengenezaji wa AVIF unategemea kivinjari; usipopatikana, NagaFile itatumia WEBP kiotomatiki.",
      fr: "L'encodage AVIF dépend du navigateur ; sinon repli automatique vers WEBP.",
    },
    keywords: ["avif", "next-gen", "webp", "convert"],
  },
  {
    id: "heic-converter",
    group: "format-converters",
    accept: ".heic,.heif,image/heic,image/heif",
    multiple: true,
    labels: { en: "HEIC Converter", sw: "Geuza HEIC", fr: "Convertisseur HEIC" },
    summaries: {
      en: "Convert iPhone HEIC/HEIF photos to JPG, PNG, or WEBP strictly on device.",
      sw: "Geuza picha za iPhone (HEIC/HEIF) kuwa JPG, PNG, au WEBP ndani ya kivinjari.",
      fr: "Convertissez vos photos iPhone HEIC/HEIF en JPG, PNG ou WEBP localement.",
    },
    scanTexts: { en: "Decoding HEIC container...", sw: "Inasoma faili la HEIC...", fr: "Décodage HEIC..." },
    fidelityNote: {
      en: "Uses native browser decoding when available with lazy-loaded heic2any fallback for Chrome/Firefox.",
      sw: "Inatumia usomaji wa kivinjari au heic2any kwa Chrome na Firefox.",
      fr: "Utilise le décodage natif ou heic2any chargé à la demande.",
    },
    keywords: ["heic", "heif", "iphone", "apple", "jpg", "png"],
  },
  {
    id: "svg-converter",
    group: "format-converters",
    accept: ".svg,image/svg+xml",
    multiple: true,
    labels: { en: "SVG Converter", sw: "Geuza SVG", fr: "Convertisseur SVG" },
    summaries: {
      en: "Rasterize vector SVG graphics into crisp high-DPI PNG, JPG, or WEBP.",
      sw: "Geuza picha za SVG kuwa PNG, JPG, au WEBP kali za DPI ya juu.",
      fr: "Rastérisez vos SVG en PNG, JPG ou WEBP haute résolution.",
    },
    scanTexts: { en: "Rasterizing vector SVG...", sw: "Inachora SVG kuwa picha...", fr: "Rastérisation SVG..." },
    keywords: ["svg", "vector", "png", "jpg", "rasterize"],
  },
  {
    id: "gif-converter",
    group: "format-converters",
    accept: ".gif,image/gif,.png,.jpg,.webp",
    multiple: true,
    labels: { en: "GIF Converter", sw: "Geuza GIF", fr: "Convertisseur GIF" },
    summaries: {
      en: "Extract a crisp PNG/JPG/WEBP frame from GIF, or build an animated GIF from frames.",
      sw: "Toa fremu safi ya PNG/JPG/WEBP kutoka GIF, au unda GIF kutoka picha nyingi.",
      fr: "Extrayez une image fixe depuis un GIF ou créez un GIF animé simple.",
    },
    scanTexts: { en: "Processing GIF frames...", sw: "Inachakata fremu za GIF...", fr: "Traitement des images GIF..." },
    fidelityNote: {
      en: "Single GIF uploads export their crisp keyframe; multiple images assemble into an animated GIF89a.",
      sw: "GIF moja inatoa picha ya msingi; picha nyingi zinatengeneza GIF89a yenye mwendo.",
      fr: "Un GIF unique exporte son image clé ; plusieurs images créent un GIF animé.",
    },
    keywords: ["gif", "animated", "frame", "png", "webp"],
  },
  {
    id: "image-to-base64",
    group: "format-converters",
    accept: IMG_ACCEPT,
    multiple: false,
    labels: { en: "Image to Base64", sw: "Picha kwenda Base64", fr: "Image en Base64" },
    summaries: {
      en: "Encode any image into a ready-to-paste Base64 data URI, HTML img, or CSS url().",
      sw: "Geuza picha kuwa msimbo wa Base64 tayari kwa HTML au CSS.",
      fr: "Encodez toute image en URI Base64 prête pour HTML ou CSS.",
    },
    scanTexts: { en: "Encoding image to Base64...", sw: "Inageuza picha kuwa Base64...", fr: "Encodage en Base64..." },
    keywords: ["base64", "data uri", "encode", "html", "css"],
  },
  {
    id: "base64-to-image",
    group: "format-converters",
    accept: ".txt,text/plain",
    noUploadRequired: true,
    labels: { en: "Base64 to Image", sw: "Base64 kwenda Picha", fr: "Base64 en Image" },
    summaries: {
      en: "Paste a Base64 string or data URI to preview and download as PNG, JPG, or WEBP.",
      sw: "Bandika msimbo wa Base64 ili kuiona na kupakua kama PNG, JPG, au WEBP.",
      fr: "Collez une chaîne Base64 pour prévisualiser et télécharger l'image.",
    },
    scanTexts: { en: "Decoding Base64 payload...", sw: "Inasoma msimbo wa Base64...", fr: "Décodage Base64..." },
    keywords: ["base64", "decode", "data uri", "png", "jpg"],
  },

  // ── 2. Size, Geometry & Framing (8) ──
  {
    id: "image-compressor",
    group: "size-geometry",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Image Compressor", sw: "Banana Picha", fr: "Compresseur d'image" },
    summaries: {
      en: "Shrink image files smoothly while preserving crisp visual detail.",
      sw: "Punguza ukubwa wa picha huku ukihifadhi ubora wake.",
      fr: "Réduisez le poids de vos images tout en gardant un rendu net.",
    },
    scanTexts: { en: "Compressing image stream...", sw: "Inabana picha...", fr: "Compression de l'image..." },
    keywords: ["compress", "shrink", "optimize", "size", "quality"],
  },
  {
    id: "compress-target-kb",
    group: "size-geometry",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Compress to Target KB", sw: "Banana hadi KB Maalum", fr: "Compresser (Ko cible)" },
    summaries: {
      en: "Automatically binary-search quality & dimensions to fit under your exact KB limit.",
      sw: "Rekebisha ubora na vipimo kiotomatiki ili faili lisizidi KB ulizochagua.",
      fr: "Ajuste automatiquement qualité et taille pour respecter votre limite en Ko.",
    },
    scanTexts: { en: "Target-sizing to KB...", sw: "Inalinganisha ukubwa wa KB...", fr: "Ajustement au poids Ko..." },
    keywords: ["target", "kb", "exact size", "portal", "upload limit", "compress"],
  },
  {
    id: "image-resizer",
    group: "size-geometry",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Image Resizer", sw: "Badili Ukubwa", fr: "Redimensionner" },
    summaries: {
      en: "Resize by exact pixels, percentage, or social presets with aspect-ratio lock.",
      sw: "Badili vipimo kwa piksel, asilimia, au ukubwa wa mitandao ya kijamii.",
      fr: "Redimensionnez par pixels, pourcentage ou préréglages sociaux.",
    },
    scanTexts: { en: "Resizing canvas geometry...", sw: "Inabadili vipimo vya picha...", fr: "Redimensionnement..." },
    keywords: ["resize", "dimensions", "width", "height", "scale", "dpi"],
  },
  {
    id: "image-cropper",
    group: "size-geometry",
    accept: IMG_ACCEPT,
    multiple: false,
    labels: { en: "Image Cropper", sw: "Kata Picha", fr: "Recadrer l'image" },
    summaries: {
      en: "Crop to 1:1, 4:3, 16:9, 9:16, or custom ratios with zoom and framing pan.",
      sw: "Kata kwa uwiano wa 1:1, 4:3, 16:9, 9:16, au kipimo chako maalum.",
      fr: "Recadrez en 1:1, 4:3, 16:9, 9:16 ou format libre avec zoom.",
    },
    scanTexts: { en: "Framing crop region...", sw: "Inakata eneo la picha...", fr: "Recadrage de l'image..." },
    keywords: ["crop", "trim", "aspect ratio", "square", "portrait"],
  },
  {
    id: "image-rotator",
    group: "size-geometry",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Image Rotator", sw: "Zungusha Picha", fr: "Pivoter l'image" },
    summaries: {
      en: "Rotate images by 90°, 180°, 270°, or any fine straighten angle.",
      sw: "Zungusha picha kwa 90°, 180°, 270°, au pembe ndogo ya kunyoosha.",
      fr: "Pivotez vos images de 90°, 180°, 270° ou d'un angle précis.",
    },
    scanTexts: { en: "Rotating image plane...", sw: "Inazungusha picha...", fr: "Rotation de l'image..." },
    keywords: ["rotate", "angle", "straighten", "90", "180", "270"],
  },
  {
    id: "image-flipper",
    group: "size-geometry",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Image Flipper", sw: "Geuza Picha (Kioo)", fr: "Retourner (Miroir)" },
    summaries: {
      en: "Mirror photos horizontally, flip vertically, or combine both in one click.",
      sw: "Geuza picha mlalo (kioo), wima, au vyote viwili kwa bonyezo moja.",
      fr: "Retournez horizontalement, verticalement ou en miroir complet.",
    },
    scanTexts: { en: "Mirroring image axes...", sw: "Inageuza picha...", fr: "Effet miroir..." },
    keywords: ["flip", "mirror", "horizontal", "vertical"],
  },
  {
    id: "image-border-maker",
    group: "size-geometry",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Image Border Maker", sw: "Weka Fremu", fr: "Bordure d'image" },
    summaries: {
      en: "Add crisp solid borders, museum padding, or soft gallery mats around photos.",
      sw: "Ongeza fremu safi za rangi na nafasi ya gallery kuzunguka picha.",
      fr: "Ajoutez des bordures nettes, marges photo ou cadres galerie.",
    },
    scanTexts: { en: "Rendering image border...", sw: "Inaongeza fremu ya picha...", fr: "Ajout de bordure..." },
    keywords: ["border", "frame", "padding", "mat", "margin"],
  },
  {
    id: "rounded-image-maker",
    group: "size-geometry",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Rounded Image Maker", sw: "Pembe Duara", fr: "Coins arrondis" },
    summaries: {
      en: "Clip smooth rounded corners or perfect avatar circles with transparent edges.",
      sw: "Kata pembe duara laini au duara kamili la wasifu yenye uwazi.",
      fr: "Arrondissez les coins ou créez un cercle d'avatar transparent.",
    },
    scanTexts: { en: "Clipping rounded mask...", sw: "Inakata pembe duara...", fr: "Découpe arrondie..." },
    keywords: ["rounded", "radius", "circle", "avatar", "corners", "png"],
  },

  // ── 3. AI-Style Polish & Cleanup (8) ──
  {
    id: "image-upscaler",
    group: "polish-cleanup",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Image Upscaler", sw: "Kuza Ubora (Upscale)", fr: "Agrandir (Upscale)" },
    summaries: {
      en: "Upscale photos 2× or 4× with multi-step lanczos-style smoothing and edge sharpening.",
      sw: "Kuza picha mara 2× au 4× kwa ulaini na ukali wa kingo.",
      fr: "Agrandissez vos images 2× ou 4× avec accentuation fine des contours.",
    },
    scanTexts: { en: "Upscaling resolution...", sw: "Inakuza ubora wa picha...", fr: "Agrandissement haute netteté..." },
    fidelityNote: {
      en: "Runs multi-pass high-quality canvas interpolation + unsharp mask locally (no cloud AI upload).",
      sw: "Inatumia uchakataji wa ndani ya kivinjari bila kutuma picha mtandaoni.",
      fr: "Interpolation haute qualité + accentuation locale (sans cloud).",
    },
    keywords: ["upscale", "2x", "4x", "enhance", "super resolution", "enlarge"],
  },
  {
    id: "image-sharpening",
    group: "polish-cleanup",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Image Sharpening", sw: "Noa Ukali", fr: "Accentuer la netteté" },
    summaries: {
      en: "Restore crisp edge clarity using tunable convolution sharpening.",
      sw: "Rejesha ukali wa kingo na maandishi kwa kisu cha unsharp mask.",
      fr: "Redonnez du piqué aux détails grâce à un filtre de netteté réglable.",
    },
    scanTexts: { en: "Sharpening fine detail...", sw: "Inanoa ukali wa picha...", fr: "Accentuation des détails..." },
    keywords: ["sharpen", "crisp", "clarity", "detail", "unsharp"],
  },
  {
    id: "image-blur",
    group: "polish-cleanup",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Image Blur", sw: "Weka Ukungu", fr: "Flouter l'image" },
    summaries: {
      en: "Apply silky Gaussian blur across full photos or privacy backdrops.",
      sw: "Weka ukungu laini kuficha taarifa au kutengeneza mandhari ya nyuma.",
      fr: "Appliquez un flou gaussien doux sur l'image.",
    },
    scanTexts: { en: "Applying optical blur...", sw: "Inaweka ukungu...", fr: "Application du flou..." },
    keywords: ["blur", "gaussian", "soft", "privacy", "background"],
  },
  {
    id: "image-bg-remover",
    group: "polish-cleanup",
    accept: IMG_ACCEPT,
    multiple: false,
    labels: { en: "BG Remover", sw: "Ondoa Mandhari", fr: "Supprimer le fond" },
    summaries: {
      en: "Automatically isolate subjects and export a transparent PNG cutout.",
      sw: "Tenganisha kitu cha mbele na pakua PNG yenye uwazi.",
      fr: "Isolez automatiquement le sujet et exportez en PNG transparent.",
    },
    scanTexts: { en: "Segmenting foreground subject...", sw: "Inaondoa mandhari ya nyuma...", fr: "Détourage du sujet..." },
    keywords: ["background", "remove", "cutout", "transparent", "png"],
  },
  {
    id: "bg-changer",
    group: "polish-cleanup",
    accept: IMG_ACCEPT,
    multiple: false,
    labels: { en: "Background Changer", sw: "Badili Mandhari", fr: "Changer le fond" },
    summaries: {
      en: "Remove the backdrop and swap in studio colors or soft luxury gradients.",
      sw: "Ondoa mandhari na weka rangi safi au gradient ya studio.",
      fr: "Remplacez l'arrière-plan par une couleur unie ou un dégradé.",
    },
    scanTexts: { en: "Compositing new backdrop...", sw: "Inabadili mandhari ya nyuma...", fr: "Remplacement du fond..." },
    keywords: ["background", "replace", "swap", "backdrop", "gradient", "studio"],
  },
  {
    id: "image-transparency",
    group: "polish-cleanup",
    accept: IMG_ACCEPT,
    multiple: false,
    labels: { en: "Transparency Editor", sw: "Hariri Uwazi", fr: "Éditeur de transparence" },
    summaries: {
      en: "Adjust global opacity or key out any solid background color to alpha.",
      sw: "Rekebisha uwazi wa picha au ondoa rangi maalum kuwa uwazi.",
      fr: "Réglez l'opacité globale ou rendez une couleur transparente.",
    },
    scanTexts: { en: "Updating alpha channel...", sw: "Inarekebisha uwazi...", fr: "Mise à jour de l'alpha..." },
    keywords: ["transparency", "opacity", "alpha", "chroma", "key out", "png"],
  },
  {
    id: "image-pixelator",
    group: "polish-cleanup",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Image Pixelator", sw: "Pixelate / Ficha", fr: "Pixelliser" },
    summaries: {
      en: "Create crisp pixel-art effects or privacy-safe mosaic anonymization.",
      sw: "Tengeneza mtindo wa pixel-art au ficha sura na taarifa binafsi.",
      fr: "Créez un effet pixel-art ou masquez des informations sensibles.",
    },
    scanTexts: { en: "Quantizing pixel blocks...", sw: "Inapiga pixelate...", fr: "Pixellisation..." },
    keywords: ["pixelate", "mosaic", "censor", "blur", "pixel art", "privacy"],
  },
  {
    id: "photo-restoration",
    group: "polish-cleanup",
    accept: IMG_ACCEPT,
    multiple: false,
    labels: { en: "Photo Restoration", sw: "Fufua Picha", fr: "Restauration photo" },
    summaries: {
      en: "Auto-level faded scans, lift shadows, balance tones, denoise, and crisp edges.",
      sw: "Rejesha mwangaza, ondoa chenga, sawazisha rangi na ukali wa picha za zamani.",
      fr: "Rééquilibrez contraste, ombres, bruit et netteté des photos anciennes.",
    },
    scanTexts: { en: "Restoring dynamic range...", sw: "Inafufua ubora wa picha...", fr: "Restauration photo..." },
    keywords: ["restore", "repair", "old photo", "faded", "denoise", "enhance"],
  },

  // ── 4. Color, Tone & Branding (8) ──
  {
    id: "image-filters",
    group: "color-branding",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Image Filters", sw: "Vichujio (Filters)", fr: "Filtres photo" },
    summaries: {
      en: "One-click editorial presets: Vivid, Film, Noir, Warm, Cool, Fade, and Sepia.",
      sw: "Vichujio vya haraka: Vivid, Film, Noir, Warm, Cool, Fade, na Sepia.",
      fr: "Préréglages élégants : Vivid, Film, Noir, Chaud, Froid, Fade et Sépia.",
    },
    scanTexts: { en: "Applying color look...", sw: "Inaweka kichujio cha rangi...", fr: "Application du filtre..." },
    keywords: ["filter", "preset", "lut", "vintage", "noir", "sepia", "warm"],
  },
  {
    id: "brightness-adjust",
    group: "color-branding",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Brightness Adjust", sw: "Rekebisha Mwangaza", fr: "Luminosité" },
    summaries: {
      en: "Brighten underexposed shots or tame harsh highlights precisely.",
      sw: "Ongeza mwanga wa picha zenye giza au punguza mwanga mkali.",
      fr: "Éclaircissez ou assombrissez finement vos images.",
    },
    scanTexts: { en: "Balancing exposure...", sw: "Inarekebisha mwangaza...", fr: "Réglage de luminosité..." },
    keywords: ["brightness", "exposure", "light", "dark"],
  },
  {
    id: "contrast-adjust",
    group: "color-branding",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Contrast Adjust", sw: "Rekebisha Utofauti", fr: "Contraste" },
    summaries: {
      en: "Deepen blacks and punch up highlights for dramatic editorial contrast.",
      sw: "Imarisha weusi na weupe ili picha ionekane kali zaidi.",
      fr: "Renforcez la profondeur et la dynamique visuelle.",
    },
    scanTexts: { en: "Sculpting tonal contrast...", sw: "Inarekebisha utofauti...", fr: "Réglage du contraste..." },
    keywords: ["contrast", "punch", "tone", "dynamic"],
  },
  {
    id: "saturation-adjust",
    group: "color-branding",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Saturation Adjust", sw: "Ukolezi wa Rangi", fr: "Saturation" },
    summaries: {
      en: "Boost muted colors or dial back oversaturated photos smoothly.",
      sw: "Koleza rangi zilizofifia au zipunguze kwa usawa.",
      fr: "Ravivez les couleurs ternes ou adoucissez les tons vifs.",
    },
    scanTexts: { en: "Tuning color saturation...", sw: "Inarekebisha ukolezi...", fr: "Réglage de saturation..." },
    keywords: ["saturation", "vibrance", "color", "vivid"],
  },
  {
    id: "color-adjust",
    group: "color-branding",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Color Adjustment", sw: "Mizani ya Rangi", fr: "Réglage des couleurs" },
    summaries: {
      en: "Fine-tune hue shift, color temperature, warmth, and tint simultaneously.",
      sw: "Rekebisha hue, joto la rangi (temperature), na tint kwa pamoja.",
      fr: "Ajustez teinte, température et nuance simultanément.",
    },
    scanTexts: { en: "Calibrating color matrix...", sw: "Inasawazisha rangi...", fr: "Calibrage des couleurs..." },
    keywords: ["color", "hue", "temperature", "warmth", "tint", "white balance"],
  },
  {
    id: "grayscale-converter",
    group: "color-branding",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Grayscale Converter", sw: "Nyeusi & Nyeupe", fr: "Niveaux de gris" },
    summaries: {
      en: "Convert photos to rich monochrome black-and-white with tunable contrast.",
      sw: "Geuza picha kuwa nyeusi na nyeupe safi yenye utofauti unaoweza kubadilishwa.",
      fr: "Transformez vos images en noir et blanc élégant.",
    },
    scanTexts: { en: "Rendering monochrome pass...", sw: "Inageuza kuwa nyeusi na nyeupe...", fr: "Conversion noir et blanc..." },
    keywords: ["grayscale", "black and white", "bw", "monochrome"],
  },
  {
    id: "image-watermark",
    group: "color-branding",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Image Watermark", sw: "Alama ya Picha", fr: "Filigrane image" },
    summaries: {
      en: "Stamp custom text or the locked official NagaFile mark with opacity & tiling.",
      sw: "Weka maandishi au alama rasmi ya NagaFile kwa uwazi na mpangilio unaotaka.",
      fr: "Appliquez un texte personnalisé ou la marque officielle NagaFile.",
    },
    scanTexts: { en: "Stamping watermark layer...", sw: "Inaweka alama kwenye picha...", fr: "Application du filigrane..." },
    keywords: ["watermark", "stamp", "logo", "brand", "protect", "copyright"],
  },
  {
    id: "screenshot-editor",
    group: "color-branding",
    accept: IMG_ACCEPT,
    multiple: false,
    labels: { en: "Screenshot Editor", sw: "Hariri Screenshot", fr: "Éditeur de capture" },
    summaries: {
      en: "Wrap screenshots in luxury gradient backdrops, rounded corners, shadows, and window chrome.",
      sw: "Pamba screenshot kwa mandhari ya gradient, pembe duara, kivuli na fremu ya dirisha.",
      fr: "Sublimez vos captures avec fond dégradé, ombre douce et cadre fenêtre.",
    },
    scanTexts: { en: "Framing screenshot mockup...", sw: "Inapamba screenshot...", fr: "Mise en scène de capture..." },
    keywords: ["screenshot", "mockup", "frame", "shadow", "gradient", "window"],
  },

  // ── 5. Inspection, Privacy & Batch Audit (4) ──
  {
    id: "image-metadata-viewer",
    group: "inspect-audit",
    accept: IMG_ACCEPT,
    multiple: false,
    labels: { en: "Metadata Viewer", sw: "Soma Metadata", fr: "Lecteur EXIF / Métadonnées" },
    summaries: {
      en: "Inspect dimensions, aspect ratio, color depth, MIME, and camera EXIF headers.",
      sw: "Angalia vipimo, uwiano, aina ya faili, na taarifa za kamera/EXIF.",
      fr: "Inspectez dimensions, ratio, type MIME et en-têtes EXIF.",
    },
    scanTexts: { en: "Reading EXIF & file headers...", sw: "Inasoma taarifa za picha...", fr: "Lecture des métadonnées..." },
    keywords: ["metadata", "exif", "camera", "gps", "inspect", "dimensions"],
  },
  {
    id: "exif-remover",
    group: "inspect-audit",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "EXIF Remover", sw: "Futa EXIF (Faragha)", fr: "Supprimer EXIF" },
    summaries: {
      en: "Clean GPS location, camera serials, and timestamps from every image before sharing.",
      sw: "Futa mahali (GPS), jina la kamera na tarehe kabla ya kutuma picha.",
      fr: "Supprimez GPS, appareil et horodatages avant de partager.",
    },
    scanTexts: { en: "Stripping EXIF metadata...", sw: "Inafuta taarifa za EXIF...", fr: "Suppression EXIF..." },
    keywords: ["exif", "strip", "privacy", "gps", "remove metadata", "clean"],
  },
  {
    id: "duplicate-image-finder",
    group: "inspect-audit",
    accept: IMG_ACCEPT,
    multiple: true,
    labels: { en: "Duplicate Finder", sw: "Tafuta Picha Pacha", fr: "Détecteur de doublons" },
    summaries: {
      en: "Scan a batch using perceptual 64-bit difference hashes to catch exact & similar photos.",
      sw: "Kagua kundi la picha kupata zinazofanana kwa alama ya picha (dHash).",
      fr: "Analysez un lot par empreinte visuelle (dHash) pour repérer les doublons.",
    },
    scanTexts: { en: "Computing perceptual hashes...", sw: "Inatafuta picha zinazofanana...", fr: "Analyse des doublons..." },
    keywords: ["duplicate", "similar", "hash", "dhash", "audit", "cleanup", "batch"],
  },
  {
    id: "image-comparison",
    group: "inspect-audit",
    accept: IMG_ACCEPT,
    requiresTwoFiles: true,
    labels: { en: "Image Comparison", sw: "Linganisha Picha", fr: "Comparateur d'images" },
    summaries: {
      en: "Compare two photos interactively with a split slider and pixel-difference heatmap.",
      sw: "Linganisha picha mbili kwa slaidi ya katikati na ramani ya tofauti.",
      fr: "Comparez deux images avec curseur avant/après et vue des différences.",
    },
    scanTexts: { en: "Comparing frames...", sw: "Inalinganisha picha...", fr: "Comparaison des images..." },
    keywords: ["compare", "diff", "before after", "slider", "heatmap", "ab"],
  },
];

export const IMAGE_SUITE_MAP: Record<ImageSuiteToolId, ImageSuiteToolDef> = IMAGE_SUITE_TOOLS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ImageSuiteToolId, ImageSuiteToolDef>
);

export function isValidImageSuiteToolId(value: string): value is ImageSuiteToolId {
  return Object.prototype.hasOwnProperty.call(IMAGE_SUITE_MAP, value);
}

export function getImageSuiteToolsByGroup(groupId: ImageSuiteGroupId): ImageSuiteToolDef[] {
  return IMAGE_SUITE_TOOLS.filter((t) => t.group === groupId);
}

export function searchImageSuiteTools(query: string, locale: Locale): ImageSuiteToolDef[] {
  const q = query.trim().toLowerCase();
  if (!q) return IMAGE_SUITE_TOOLS;
  const terms = q.split(/\s+/).filter(Boolean);
  return IMAGE_SUITE_TOOLS.filter((tool) => {
    const grp = IMAGE_SUITE_GROUPS.find((g) => g.id === tool.group);
    const haystack = [
      tool.id,
      tool.labels.en,
      tool.labels.sw,
      tool.labels.fr,
      tool.labels[locale],
      tool.summaries[locale],
      grp?.labels[locale] || "",
      ...tool.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
