export interface BrandConfig {
  /** Data URL (uploaded PNG/SVG/WEBP) or local path like /nagafile-logo.png */
  logoSrc: string | null;
  /** Optional subtle watermark stamp on exported PDFs/images */
  watermarkExports: boolean;
  watermarkOpacity: number; // 0.08 to 0.6
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  logoSrc: null,
  watermarkExports: false,
  watermarkOpacity: 0.18,
};

const STORAGE_KEY = "nagafile-brand-logo";

export function loadBrandConfig(): BrandConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BRAND_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BrandConfig>;
    return {
      logoSrc: typeof parsed.logoSrc === "string" && parsed.logoSrc.trim() ? parsed.logoSrc.trim() : null,
      watermarkExports: Boolean(parsed.watermarkExports),
      watermarkOpacity:
        typeof parsed.watermarkOpacity === "number"
          ? Math.max(0.06, Math.min(0.8, parsed.watermarkOpacity))
          : 0.18,
    };
  } catch {
    return DEFAULT_BRAND_CONFIG;
  }
}

export function saveBrandConfig(cfg: BrandConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage quota errors
  }
}

export function clearBrandConfig(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Generates the default minimalist geometric NagaFile SVG favicon data URL.
 */
export const DEFAULT_FAVICON_DATA_URL = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#09090b"/><path d="M9.5 22.5V9.5h2.9l7.1 8.8V9.5h3v13h-2.9l-7.1-8.8v8.8H9.5z" fill="#fafafa"/></svg>`
)}`;

export function syncDocumentFavicon(logoSrc: string | null): void {
  if (typeof document === "undefined") return;
  const href = logoSrc && logoSrc.trim() ? logoSrc.trim() : DEFAULT_FAVICON_DATA_URL;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = href;
}

/**
 * Loads any valid image source (data URL, object URL, or same-origin path)
 * into an HTMLImageElement for canvas / PDF watermarking.
 */
export function loadBrandImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load brand logo image."));
    img.src = src;
  });
}

/**
 * Rasterizes an image (including SVG data URLs) into a crisp PNG data URL
 * so pdf-lib can reliably embed it as a watermark.
 */
export async function rasterizeLogoToPngBytes(
  src: string,
  maxSide = 320
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  try {
    const img = await loadBrandImage(src);
    const ratio = img.naturalWidth > 0 && img.naturalHeight > 0
      ? img.naturalWidth / img.naturalHeight
      : 1;
    const width = ratio >= 1 ? maxSide : Math.max(1, Math.round(maxSide * ratio));
    const height = ratio >= 1 ? Math.max(1, Math.round(maxSide / ratio)) : maxSide;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob((b) => res(b), "image/png")
    );
    if (!blob) return null;
    const buf = await blob.arrayBuffer();
    return { bytes: new Uint8Array(buf), width, height };
  } catch {
    return null;
  }
}
