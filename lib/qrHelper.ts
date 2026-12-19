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
  includeLogo: boolean;
  logoMode: "brand" | "monogram" | "custom";
  customLogoUrl: string | null;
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

function defaultMonogramDataUrl(fg: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${fg}"/><path d="M19 45V19h5.8l14.2 17.6V19H45v26h-5.8L25 27.4V45H19z" fill="${bg}"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function resolveQrLogoUrl(style: QrStyleState, brandLogoSrc: string | null): string | null {
  if (!style.includeLogo) return null;
  if (style.logoMode === "custom" && style.customLogoUrl) return style.customLogoUrl;
  if (style.logoMode === "brand" && brandLogoSrc) return brandLogoSrc;
  return defaultMonogramDataUrl(style.fgColor, style.bgColor);
}

/**
 * Generates an SVG string with optional clean center logo plate.
 * Auto-upgrades error correction to "H" whenever a logo is embedded.
 */
export async function generateQrSvgString(
  payload: string,
  style: QrStyleState,
  brandLogoSrc: string | null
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

  const logoUrl = resolveQrLogoUrl(style, brandLogoSrc);
  if (logoUrl) {
    // Parse intrinsic viewBox to center logo precisely
    const vbMatch = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
    const vbW = vbMatch ? parseFloat(vbMatch[1]) : 41;
    const vbH = vbMatch ? parseFloat(vbMatch[2]) : 41;
    const boxSize = vbW * 0.23;
    const x = (vbW - boxSize) / 2;
    const y = (vbH - boxSize) / 2;
    const pad = boxSize * 0.14;
    const imgSize = boxSize - pad * 2;
    const rx = boxSize * 0.2;
    const safeHref = logoUrl.replace(/"/g, "&quot;");
    const overlay = `<rect x="${x}" y="${y}" width="${boxSize}" height="${boxSize}" rx="${rx}" fill="${style.bgColor || "#ffffff"}" /><image href="${safeHref}" x="${x + pad}" y="${y + pad}" width="${imgSize}" height="${imgSize}" preserveAspectRatio="xMidYMid meet" />`;
    svg = svg.replace("</svg>", `${overlay}</svg>`);
  }

  return svg;
}

/**
 * Renders a crisp high-resolution PNG Blob (default 1024px) with optional centered logo.
 */
export async function generateQrPngBlob(
  payload: string,
  style: QrStyleState,
  brandLogoSrc: string | null,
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

  const logoUrl = resolveQrLogoUrl(style, brandLogoSrc);
  if (logoUrl) {
    const ctx = canvas.getContext("2d");
    if (ctx) {
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.crossOrigin = "anonymous";
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error("LOGO_LOAD_ERROR"));
          el.src = logoUrl;
        });

        const plateSize = Math.round(size * 0.22);
        const px = Math.round((size - plateSize) / 2);
        const py = Math.round((size - plateSize) / 2);
        const radius = Math.round(plateSize * 0.22);

        // Clean rounded background plate for reliable scanning
        ctx.fillStyle = style.bgColor || "#ffffff";
        ctx.beginPath();
        ctx.roundRect(px, py, plateSize, plateSize, radius);
        ctx.fill();

        const pad = Math.round(plateSize * 0.14);
        const avail = plateSize - pad * 2;
        const aspect = img.naturalWidth > 0 && img.naturalHeight > 0
          ? img.naturalWidth / img.naturalHeight
          : 1;
        const drawW = aspect >= 1 ? avail : avail * aspect;
        const drawH = aspect >= 1 ? avail / aspect : avail;
        ctx.drawImage(
          img,
          px + (plateSize - drawW) / 2,
          py + (plateSize - drawH) / 2,
          drawW,
          drawH
        );
      } catch {
        // Proceed without logo if image fails to load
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
