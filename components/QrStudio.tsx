"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Download, Upload } from "lucide-react";
import {
  buildQrPayload,
  generateQrPngBlob,
  generateQrSvgString,
  type QrErrorLevel,
  type QrMode,
  type QrPayloadState,
  type QrStyleState,
} from "@/lib/qrHelper";
import type { ExtraToolCopy } from "@/lib/toolCopy";
import { triggerDownload } from "@/lib/utils";

interface QrStudioProps {
  brandLogoSrc: string | null;
  extra: ExtraToolCopy;
  onNotify: (msg: string) => void;
}

const FG_SWATCHES = ["#09090b", "#18181b", "#0f172a", "#065f46", "#1e3a8a"];
const BG_SWATCHES = ["#ffffff", "#fafafa", "#f4f4f5", "#fefce8"];

export function QrStudio({ brandLogoSrc, extra, onNotify }: QrStudioProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [state, setState] = useState<QrPayloadState>({
    mode: "url",
    url: "https://nagafile.app",
    whatsappPhone: "",
    whatsappMessage: "",
    wifiSsid: "",
    wifiPassword: "",
    wifiEncryption: "WPA",
    vcardName: "",
    vcardPhone: "",
    vcardEmail: "",
    vcardOrg: "",
    text: "",
  });
  const [style, setStyle] = useState<QrStyleState>({
    fgColor: "#09090b",
    bgColor: "#ffffff",
    errorLevel: "M",
    includeLogo: false,
    logoMode: brandLogoSrc ? "brand" : "monogram",
    customLogoUrl: null,
    sizePx: 1024,
  });

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const payload = useMemo(() => buildQrPayload(state), [state]);

  useEffect(() => {
    let cancelled = false;
    let createdUrl: string | null = null;
    if (!payload) {
      const raf = window.requestAnimationFrame(() => setPreviewUrl(null));
      return () => window.cancelAnimationFrame(raf);
    }

    generateQrPngBlob(payload, style, brandLogoSrc, 560)
      .then((blob) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setPreviewUrl(createdUrl);
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl(null);
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [payload, style, brandLogoSrc]);

  const handleDownloadPng = async () => {
    if (!payload) return;
    const blob = await generateQrPngBlob(payload, style, brandLogoSrc, 1024);
    triggerDownload(blob, `nagafile-qr-${state.mode}.png`);
    onNotify(extra.qr.downloadedPng);
  };

  const handleDownloadSvg = async () => {
    if (!payload) return;
    const svgStr = await generateQrSvgString(payload, style, brandLogoSrc);
    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    triggerDownload(blob, `nagafile-qr-${state.mode}.svg`);
    onNotify(extra.qr.downloadedSvg);
  };

  const handleUploadCustomLogo = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setStyle((prev) => ({
          ...prev,
          includeLogo: true,
          logoMode: "custom",
          customLogoUrl: reader.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const segCls = (active: boolean) =>
    `flex-1 inline-flex h-8 min-w-0 items-center justify-center rounded-md px-2 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] shadow-[0_1px_2px_rgba(0,0,0,0.06)] border border-[var(--border-hairline)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  const inputCls =
    "h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15";

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* Left: Clean input form */}
      <div className="surface-luxury rounded-2xl p-5 sm:p-6 space-y-5 lg:col-span-7 xl:col-span-8">
        <div>
          <label className="mb-2 block text-xs font-medium text-[var(--ink-secondary)]">
            {extra.qr.modeLabel}
          </label>
          <div className="no-scrollbar flex items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1 overflow-x-auto">
            {(
              [
                { id: "url", label: extra.qr.url },
                { id: "whatsapp", label: extra.qr.whatsapp },
                { id: "wifi", label: extra.qr.wifi },
                { id: "vcard", label: extra.qr.vcard },
                { id: "text", label: extra.qr.text },
              ] as Array<{ id: QrMode; label: string }>
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setState((s) => ({ ...s, mode: m.id }))}
                className={segCls(state.mode === m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Payload Inputs */}
        {state.mode === "url" && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.qr.urlLabel}
            </label>
            <input
              type="url"
              value={state.url}
              onChange={(e) => setState((s) => ({ ...s, url: e.target.value }))}
              placeholder={extra.qr.urlPlaceholder}
              className={inputCls}
            />
          </div>
        )}

        {state.mode === "whatsapp" && (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.qr.waPhone}
              </label>
              <input
                type="tel"
                value={state.whatsappPhone}
                onChange={(e) => setState((s) => ({ ...s, whatsappPhone: e.target.value }))}
                placeholder={extra.qr.waPhonePlaceholder}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.qr.waMessage}
              </label>
              <textarea
                rows={3}
                value={state.whatsappMessage}
                onChange={(e) => setState((s) => ({ ...s, whatsappMessage: e.target.value }))}
                placeholder={extra.qr.waMessagePlaceholder}
                className={`${inputCls} h-auto py-2.5 resize-none`}
              />
            </div>
          </div>
        )}

        {state.mode === "wifi" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.qr.wifiSsid}
              </label>
              <input
                type="text"
                value={state.wifiSsid}
                onChange={(e) => setState((s) => ({ ...s, wifiSsid: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.qr.wifiSecurity}
              </label>
              <select
                value={state.wifiEncryption}
                onChange={(e) =>
                  setState((s) => ({
                    ...s,
                    wifiEncryption: e.target.value as "WPA" | "WEP" | "nopass",
                  }))
                }
                className={inputCls}
              >
                <option value="WPA">WPA / WPA2 / WPA3</option>
                <option value="WEP">WEP</option>
                <option value="nopass">{extra.qr.wifiOpen}</option>
              </select>
            </div>
            {state.wifiEncryption !== "nopass" && (
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                  {extra.qr.wifiPassword}
                </label>
                <input
                  type="text"
                  value={state.wifiPassword}
                  onChange={(e) => setState((s) => ({ ...s, wifiPassword: e.target.value }))}
                  className={inputCls}
                />
              </div>
            )}
          </div>
        )}

        {state.mode === "vcard" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.qr.vcardName}
              </label>
              <input
                type="text"
                value={state.vcardName}
                onChange={(e) => setState((s) => ({ ...s, vcardName: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.qr.vcardOrg}
              </label>
              <input
                type="text"
                value={state.vcardOrg}
                onChange={(e) => setState((s) => ({ ...s, vcardOrg: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.qr.vcardPhone}
              </label>
              <input
                type="tel"
                value={state.vcardPhone}
                onChange={(e) => setState((s) => ({ ...s, vcardPhone: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.qr.vcardEmail}
              </label>
              <input
                type="email"
                value={state.vcardEmail}
                onChange={(e) => setState((s) => ({ ...s, vcardEmail: e.target.value }))}
                className={inputCls}
              />
            </div>
          </div>
        )}

        {state.mode === "text" && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.qr.textLabel}
            </label>
            <textarea
              rows={4}
              value={state.text}
              onChange={(e) => setState((s) => ({ ...s, text: e.target.value }))}
              placeholder={extra.qr.textPlaceholder}
              className={`${inputCls} h-auto py-2.5 resize-none`}
            />
          </div>
        )}

        <div className="h-px bg-[var(--border-hairline)]" />

        {/* Style & Color controls */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <span className="mb-2 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.qr.fgColor}
            </span>
            <div className="flex items-center gap-2">
              {FG_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  onClick={() => setStyle((s) => ({ ...s, fgColor: c }))}
                  className={`h-6 w-6 rounded-full border transition-transform ${
                    style.fgColor === c
                      ? "border-[var(--ink)] scale-110 ring-2 ring-[var(--ink)]/20"
                      : "border-[var(--border-strong)]"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                type="color"
                value={style.fgColor}
                onChange={(e) => setStyle((s) => ({ ...s, fgColor: e.target.value }))}
                aria-label={extra.qr.fgColor}
                className="h-6 w-6 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent p-0"
              />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.qr.bgColor}
            </span>
            <div className="flex items-center gap-2">
              {BG_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  onClick={() => setStyle((s) => ({ ...s, bgColor: c }))}
                  className={`h-6 w-6 rounded-full border transition-transform ${
                    style.bgColor === c
                      ? "border-[var(--ink)] scale-110 ring-2 ring-[var(--ink)]/20"
                      : "border-[var(--border-strong)]"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                type="color"
                value={style.bgColor}
                onChange={(e) => setStyle((s) => ({ ...s, bgColor: e.target.value }))}
                aria-label={extra.qr.bgColor}
                className="h-6 w-6 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent p-0"
              />
            </div>
          </div>
        </div>

        {/* Center logo & Error Correction */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
              <input
                type="checkbox"
                checked={style.includeLogo}
                onChange={(e) =>
                  setStyle((s) => ({
                    ...s,
                    includeLogo: e.target.checked,
                    logoMode: brandLogoSrc && s.logoMode === "monogram" ? "brand" : s.logoMode,
                  }))
                }
                className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
              />
              <span>{extra.qr.includeLogo}</span>
            </label>

            {style.includeLogo && (
              <div className="mt-2.5 space-y-2">
                <div className="flex items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                  {brandLogoSrc && (
                    <button
                      type="button"
                      onClick={() => setStyle((s) => ({ ...s, logoMode: "brand" }))}
                      className={segCls(style.logoMode === "brand")}
                    >
                      {extra.qr.logoBrand}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setStyle((s) => ({ ...s, logoMode: "monogram" }))}
                    className={segCls(style.logoMode === "monogram")}
                  >
                    {extra.qr.logoMonogram}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className={segCls(style.logoMode === "custom")}
                  >
                    <Upload className="mr-1 h-3 w-3" aria-hidden="true" />
                    <span>{extra.qr.logoCustom}</span>
                  </button>
                </div>
                <p className="text-[11px] text-[var(--ink-muted)]">{extra.qr.logoAutoNote}</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".png,.svg,.webp,image/png,image/svg+xml,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadCustomLogo(f);
                    e.target.value = "";
                  }}
                  className="sr-only"
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.qr.errorLevel}
            </label>
            <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
              {(["L", "M", "Q", "H"] as QrErrorLevel[]).map((lvl) => {
                const effective = style.includeLogo ? "H" : style.errorLevel;
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={style.includeLogo && lvl !== "H"}
                    onClick={() => setStyle((s) => ({ ...s, errorLevel: lvl }))}
                    className={`${segCls(effective === lvl)} font-mono disabled:opacity-35`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Right: Live QR Preview & Download */}
      <aside className="surface-luxury rounded-2xl p-5 lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24">
        <div
          className="flex aspect-square w-full items-center justify-center rounded-xl border border-[var(--border-hairline)] p-5"
          style={{ backgroundColor: style.bgColor }}
        >
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="NagaFile QR code preview"
              className="h-full w-full max-w-[260px] object-contain"
            />
          ) : (
            <p className="max-w-[180px] text-center text-xs text-zinc-500">
              {extra.qr.emptyPreview}
            </p>
          )}
        </div>

        <div className="mt-5 space-y-2.5">
          <motion.button
            whileTap={{ scale: 0.985 }}
            type="button"
            disabled={!payload}
            onClick={handleDownloadPng}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-4 text-sm font-medium text-[var(--canvas)] transition-opacity hover:opacity-92 disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{extra.qr.downloadPng}</span>
          </motion.button>

          <button
            type="button"
            disabled={!payload}
            onClick={handleDownloadSvg}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] px-4 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{extra.qr.downloadSvg}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
