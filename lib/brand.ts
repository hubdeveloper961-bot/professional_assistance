/**
 * Static locked NagaFile brand helpers.
 * Zero localStorage, query string, or user-input overrides allowed.
 */
export const LOCKED_LOGO_PATH = "/nagafile-logo.svg";

export function loadLockedBrandImage(): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load static NagaFile logo."));
    img.src = LOCKED_LOGO_PATH;
  });
}

/**
 * Rasterizes the locked static NagaFile SVG into PNG bytes
 * so pdf-lib can reliably embed it as an optional export stamp.
 */
export async function rasterizeLockedLogoToPngBytes(
  maxSide = 320
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  try {
    const img = await loadLockedBrandImage();
    const width = maxSide;
    const height = maxSide;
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
