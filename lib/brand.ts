/**
 * Static locked NagaFile brand helpers.
 * Zero localStorage, query string, or user-input overrides allowed.
 */
export const LOCKED_LOGO_PATH = "/nagafile-logo.svg";

/**
 * Locked static developer identity & contact details.
 * Zero upload inputs, localStorage, or query-string overrides allowed.
 */
export const LOCKED_DEVELOPER_NAME = "Nickson H. Saidi" as const;
export const LOCKED_DEVELOPER_PHOTO_PATH =
  "/assets/aistudio/74a0e5c53d7f3ee1ef9ce0366f5afb6d_38b94504.png" as const;
export const LOCKED_DEVELOPER_EMAIL = "hubdeveloper961@gmail.com" as const;
export const LOCKED_DEVELOPER_PHONE_DISPLAY = "+255 617 163 450" as const;
export const LOCKED_DEVELOPER_PHONE_E164 = "+255617163450" as const;
export const LOCKED_DEVELOPER_WHATSAPP_URL = "https://wa.me/255617163450" as const;

// Replace YOUR-PROFILE-SLUG below with your exact LinkedIn profile URL slug
// (e.g. "https://www.linkedin.com/in/nickson-saidi").
export const DEVELOPER_LINKEDIN_URL =
  "https://www.linkedin.com/in/YOUR-PROFILE-SLUG" as const;
export const IS_DEVELOPER_LINKEDIN_CONFIGURED =
  !DEVELOPER_LINKEDIN_URL.includes("YOUR-PROFILE-SLUG");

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
