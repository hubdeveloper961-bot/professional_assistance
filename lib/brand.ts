/**
 * Static locked NagaFile brand helpers.
 * Zero localStorage, query string, or user-input overrides allowed.
 */
export const LOCKED_LOGO_PATH = "/assets/aistudio/Logo_56d2e009.png" as const;
export const LOCKED_LOGO_BG_HEX = "#060607" as const;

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
export const DEVELOPER_LINKEDIN_URL =
  "https://www.linkedin.com/in/nickson-hamisi-1719a0441" as const;
export const IS_DEVELOPER_LINKEDIN_CONFIGURED =
  DEVELOPER_LINKEDIN_URL.startsWith("https://");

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
 * Draws the locked 2:3 vertical Logo.png centered inside a square obsidian badge
 * so the white serpent/7 emblem keeps exact proportions and crisp contrast everywhere.
 */
export function drawLockedLogoSquare(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  side: number,
  cornerRadiusRatio = 0.2
): void {
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  if (!nw || !nh || side <= 0) return;

  const cropSide = Math.min(nw, nh);
  const sx = Math.max(0, Math.round((nw - cropSide) / 2));
  const sy = Math.max(0, Math.round((nh - cropSide) / 2));
  const r = Math.max(0, Math.round(side * cornerRadiusRatio));

  ctx.save();
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(dx, dy, side, side, r);
  } else {
    ctx.rect(dx, dy, side, side);
  }
  ctx.clip();
  ctx.fillStyle = LOCKED_LOGO_BG_HEX;
  ctx.fillRect(dx, dy, side, side);
  ctx.drawImage(img, sx, sy, cropSide, cropSide, dx, dy, side, side);
  ctx.restore();
}

/**
 * Rasterizes the locked static NagaFile Logo.png into a square rounded PNG byte array
 * so pdf-lib can reliably embed it as an optional export stamp without aspect distortion.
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
    drawLockedLogoSquare(ctx, img, 0, 0, width, 0.2);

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

/**
 * Returns a square obsidian-framed PNG data URL of the locked Logo.png for SVG QR embeds.
 */
export async function getLockedLogoSquareDataUrl(
  maxSide = 256
): Promise<string | null> {
  try {
    const img = await loadLockedBrandImage();
    const canvas = document.createElement("canvas");
    canvas.width = maxSide;
    canvas.height = maxSide;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    drawLockedLogoSquare(ctx, img, 0, 0, maxSide, 0.2);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}
