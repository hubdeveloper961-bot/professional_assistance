import {
  LOCKED_LOGO_BG_HEX,
  drawLockedLogoSquare,
  getLockedLogoSquareDataUrl,
  loadLockedBrandImage,
} from "./brand";

export type QrMode = "url" | "whatsapp" | "wifi" | "vcard" | "text";
export type QrErrorLevel = "L" | "M" | "Q" | "H";

export interface QrPayloadState {
  mode: QrMode;
  url: string;
  whatsappPhone: string;
  whatsappMessage: string;
  wifiSsid: string;
  wifiPassword: string;
  wifiEncryption: "WPA" | "WEP" | "nopass";
  vcardName: string;
  vcardPhone: string;
  vcardEmail: string;
  vcardOrg: string;
  text: string;
}

export interface QrStyleState {
  fgColor: string;
  bgColor: string;
  errorLevel: QrErrorLevel;
  /** When enabled, embeds the locked static NagaFile Logo.png center mark */
  includeLogo: boolean;
  sizePx: number;
}

function escapeWifi(value: string): string {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

function escapeVcard(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

export function buildQrPayload(state: QrPayloadState): string {
  switch (state.mode) {
    case "url": {
      const trimmed = state.url.trim();
      if (!trimmed) return "";
      if (/^https?:\/\//i.test(trimmed)) return trimmed;
      return `https://${trimmed}`;
    }
    case "whatsapp": {
      const digits = state.whatsappPhone.replace(/[^\d]/g, "");
      if (!digits) return "";
      const msg = state.whatsappMessage.trim();
      return msg
        ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/${digits}`;
    }
    case "wifi": {
      const ssid = state.wifiSsid.trim();
      if (!ssid) return "";
      const pass = state.wifiEncryption === "nopass" ? "" : escapeWifi(state.wifiPassword);
      return `WIFI:T:${state.wifiEncryption};S:${escapeWifi(ssid)};P:${pass};;`;
    }
    case "vcard": {
      const name = state.vcardName.trim();
      const phone = state.vcardPhone.trim();
      const email = state.vcardEmail.trim();
      const org = state.vcardOrg.trim();
      if (!name && !phone && !email) return "";
      const lines = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `FN:${escapeVcard(name || "Contact")}`,
        `N:${escapeVcard(name || "Contact")};;;;`,
      ];
      if (org) lines.push(`ORG:${escapeVcard(org)}`);
      if (phone) lines.push(`TEL;TYPE=CELL:${escapeVcard(phone)}`);
      if (email) lines.push(`EMAIL:${escapeVcard(email)}`);
      lines.push("END:VCARD");
      return lines.join("\n");
    }
    case "text":
    default:
      return state.text.trim();
  }
}

/**
 * Generates an SVG string with optional locked static NagaFile center mark.
 * Auto-upgrades error correction to "H" whenever the center mark is enabled.
 */
export async function generateQrSvgString(
  payload: string,
  style: QrStyleState
): Promise<string> {
  const QRCode = await import("qrcode");
  const effectiveLevel: QrErrorLevel = style.includeLogo ? "H" : style.errorLevel;
  let svg = await QRCode.toString(payload, {
    type: "svg",
    errorCorrectionLevel: effectiveLevel,
    margin: 2,
    width: 512,
    color: {
      dark: style.fgColor || "#09090b",
      light: style.bgColor || "#ffffff",
    },
  });

  if (style.includeLogo) {
    const logoDataUrl = await getLockedLogoSquareDataUrl(256);
    if (logoDataUrl) {
      const vbMatch = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
      const vbW = vbMatch ? parseFloat(vbMatch[1]) : 41;
      const boxSize = vbW * 0.24;
      const x = (vbW - boxSize) / 2;
      const y = (vbW - boxSize) / 2;
      const pad = boxSize * 0.1;
      const imgSize = boxSize - pad * 2;
      const outerRx = boxSize * 0.24;
      const innerRx = imgSize * 0.2;
      const safeHref = logoDataUrl.replace(/"/g, "&quot;");
      const clipId = "nagafile-qr-logo-clip";
      const overlay = [
        `<defs><clipPath id="${clipId}"><rect x="${x + pad}" y="${y + pad}" width="${imgSize}" height="${imgSize}" rx="${innerRx}" /></clipPath></defs>`,
        `<rect x="${x}" y="${y}" width="${boxSize}" height="${boxSize}" rx="${outerRx}" fill="${style.bgColor || "#ffffff"}" />`,
        `<rect x="${x + pad}" y="${y + pad}" width="${imgSize}" height="${imgSize}" rx="${innerRx}" fill="${LOCKED_LOGO_BG_HEX}" />`,
        `<image href="${safeHref}" x="${x + pad}" y="${y + pad}" width="${imgSize}" height="${imgSize}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clipId})" />`,
      ].join("");
      svg = svg.replace("</svg>", `${overlay}</svg>`);
    }
  }

  return svg;
}

/**
 * Renders a crisp high-resolution PNG Blob (default 1024px) with optional locked NagaFile mark.
 */
export async function generateQrPngBlob(
  payload: string,
  style: QrStyleState,
  size = 1024
): Promise<Blob> {
  const QRCode = await import("qrcode");
  const effectiveLevel: QrErrorLevel = style.includeLogo ? "H" : style.errorLevel;
  const canvas = document.createElement("canvas");
  await QRCode.toCanvas(canvas, payload, {
    errorCorrectionLevel: effectiveLevel,
    margin: 2,
    width: size,
    color: {
      dark: style.fgColor || "#09090b",
      light: style.bgColor || "#ffffff",
    },
  });

  if (style.includeLogo) {
    const ctx = canvas.getContext("2d");
    if (ctx) {
      try {
        const img = await loadLockedBrandImage();

        const plateSize = Math.round(size * 0.24);
        const px = Math.round((size - plateSize) / 2);
        const py = Math.round((size - plateSize) / 2);
        const radius = Math.round(plateSize * 0.24);

        ctx.fillStyle = style.bgColor || "#ffffff";
        ctx.beginPath();
        ctx.roundRect(px, py, plateSize, plateSize, radius);
        ctx.fill();

        const pad = Math.round(plateSize * 0.1);
        const avail = plateSize - pad * 2;
        drawLockedLogoSquare(ctx, img, px + pad, py + pad, avail, 0.2);
      } catch {
        // Proceed without overlay if static asset fails to decode
      }
    }
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Failed to export QR PNG."));
      },
      "image/png"
    );
  });
}
