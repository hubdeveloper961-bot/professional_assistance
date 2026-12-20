"use client";

import { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import QRCode from "qrcode";
import jsQR from "jsqr";
import JSZip from "jszip";
import { Download } from "lucide-react";
import { QrStudio } from "@/components/QrStudio";
import { EXTRA_COPY } from "@/lib/toolCopy";
import type { Locale } from "@/lib/i18n";

export type QrTab = "qr" | "barcode" | "bulk" | "reader";

export function QrEnhancedStudio({
  locale = "en",
  initialTab,
  onNotify = () => {},
}: {
  locale?: Locale;
  initialTab?: QrTab;
  onNotify?: (msg: string, kind?: "info" | "success" | "error") => void;
}) {
  const [tab, setTab] = useState<QrTab>(initialTab ?? "qr");
  const [bcValue, setBcValue] = useState("NAGAFILE-2026");
  const [bcFormat, setBcFormat] = useState("CODE128");
  const [bcError, setBcError] = useState("");
  const svgRef = useRef<SVGSVGElement>(null);

  const [bulkText, setBulkText] = useState("https://nagafile.vercel.app\nhttps://nagafile.vercel.app/all-tools\nWIFI:T:WPA;S:Guest;P:12345678;;");
  const [bulkStatus, setBulkStatus] = useState("");
  const [decoded, setDecoded] = useState("");

  useEffect(() => {
    if (initialTab) {
      const raf = window.requestAnimationFrame(() => setTab(initialTab));
      return () => window.cancelAnimationFrame(raf);
    }
    const h = window.location.hash.replace(/^#/, "");
    if (["qr", "barcode", "bulk", "reader"].includes(h)) {
      const raf = window.requestAnimationFrame(() => setTab(h as QrTab));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [initialTab]);

  useEffect(() => {
    if (tab !== "barcode" || !svgRef.current) return;
    let nextErr = "";
    try {
      JsBarcode(svgRef.current, bcValue || "0", {
        format: bcFormat,
        lineColor: "#09090b",
        background: "#ffffff",
        width: 2,
        height: 76,
        displayValue: true,
      });
    } catch (e) {
      nextErr = e instanceof Error ? e.message : "Invalid barcode value for selected format.";
    }
    const raf = window.requestAnimationFrame(() => setBcError(nextErr));
    return () => window.cancelAnimationFrame(raf);
  }, [tab, bcValue, bcFormat]);

  const downloadBarcodeSvg = () => {
    if (!svgRef.current) return;
    const raw = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([raw], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `barcode-${bcFormat.toLowerCase()}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const generateBulkZip = async () => {
    const lines = bulkText.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return;
    setBulkStatus(`Generating ${lines.length} QR codes...`);
    const zip = new JSZip();
    for (let i = 0; i < lines.length; i++) {
      const dataUrl = await QRCode.toDataURL(lines[i], { width: 512, margin: 2 });
      const b64 = dataUrl.split(",")[1];
      zip.file(`qr-${String(i + 1).padStart(3, "0")}.png`, b64, { base64: true });
    }
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nagafile-bulk-qr.zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBulkStatus(`Downloaded ${lines.length} QR PNGs in ZIP.`);
  };

  const decodeQrImage = async (file: File) => {
    setDecoded("Scanning image...");
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      setDecoded(code ? code.data : "No QR code detected in this image.");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const tabs: Array<{ id: QrTab; label: string }> = [
    { id: "qr", label: "QR Code Studio" },
    { id: "barcode", label: "Barcode Generator" },
    { id: "bulk", label: "Bulk QR (ZIP)" },
    { id: "reader", label: "QR Image Reader" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-hairline)] pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-9 rounded-lg border px-3 text-xs font-medium whitespace-nowrap shrink-0 ${
              tab === item.id
                ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--canvas)]"
                : "border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "qr" && <QrStudio extra={EXTRA_COPY[locale]} onNotify={(m) => onNotify(m, "info")} />}

      {tab === "barcode" && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input value={bcValue} onChange={(e) => setBcValue(e.target.value)} placeholder="Barcode value" className="h-10 rounded-lg border border-[var(--border-strong)] px-3 font-mono" />
            <select value={bcFormat} onChange={(e) => setBcFormat(e.target.value)} className="h-10 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3">
              <option value="CODE128">CODE128</option>
              <option value="CODE39">CODE39</option>
              <option value="EAN13">EAN-13 (12-13 digits)</option>
              <option value="UPC">UPC (11-12 digits)</option>
              <option value="ITF14">ITF-14 (13-14 digits)</option>
            </select>
          </div>
          {bcError && <p className="text-xs text-red-600">{bcError}</p>}
          <div className="flex items-center justify-center rounded-xl bg-white p-6 border border-[var(--border-hairline)] overflow-x-auto">
            <svg ref={svgRef} />
          </div>
          <button type="button" onClick={downloadBarcodeSvg} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]">
            <Download className="h-3.5 w-3.5" />
            Download Barcode SVG
          </button>
        </div>
      )}

      {tab === "bulk" && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 space-y-3">
          <p className="text-xs text-[var(--ink-secondary)]">Enter one URL, Wi-Fi string, or text per line to download all QR codes inside one ZIP.</p>
          <textarea dir="ltr" value={bulkText} onChange={(e) => setBulkText(e.target.value)} rows={6} className="w-full rounded-lg border border-[var(--border-strong)] p-3 font-mono text-xs" />
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => void generateBulkZip()} className="min-h-10 rounded-lg bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--canvas)]">
              Generate Bulk QR ZIP
            </button>
            {bulkStatus && <span className="text-xs text-[var(--ink-muted)]">{bulkStatus}</span>}
          </div>
        </div>
      )}

      {tab === "reader" && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-5 space-y-3">
          <p className="text-xs text-[var(--ink-secondary)]">Upload any photo or screenshot containing a QR code to decode it locally with jsQR.</p>
          <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) void decodeQrImage(f); }} className="text-xs" />
          {decoded && (
            <div className="rounded-lg bg-[var(--surface-subtle)] p-3 text-xs">
              <strong className="block mb-1 text-[var(--ink)]">Decoded Result:</strong>
              <p className="font-mono break-all text-[var(--ink-secondary)]">{decoded}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
