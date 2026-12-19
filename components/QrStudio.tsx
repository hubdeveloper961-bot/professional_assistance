"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Download } from "lucide-react";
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
import { NagaFileLogo } from "./NagaFileLogo";
import type { ScanGatePhase } from "./HolographicScanGate";

interface QrStudioProps {
  extra: ExtraToolCopy;
  onNotify: (msg: string) => void;
  onRunScan?: (phase: ScanGatePhase, action: () => void, label?: string) => void;
}

const FG_SWATCHES = ["#09090b", "#18181b", "#0f172a", "#065f46", "#1e3a8a"];
const BG_SWATCHES = ["#ffffff", "#fafafa", "#f4f4f5", "#fefce8"];

export function QrStudio({ extra, onNotify, onRunScan }: QrStudioProps) {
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
    includeLogo: true,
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

    generateQrPngBlob(payload, style, 560)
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
  }, [payload, style]);

  const handleDownloadPng = async () => {
    if (!payload) return;
    const blob = await generateQrPngBlob(payload, style, 1024);
    const fileName = `nagafile-qr-${state.mode}.png`;
    const exec = () => {
      const url = URL.createObjectURL(blob);
      triggerDownload(url, fileName);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotify(extra.qr.downloadedPng);
    };
    if (onRunScan) onRunScan("qr", exec, fileName);
    else exec();
  };

  const handleDownloadSvg = async () => {
    if (!payload) return;
    const svg = await generateQrSvgString(payload, style);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const fileName = `nagafile-qr-${state.mode}.svg`;
    const exec = () => {
      const url = URL.createObjectURL(blob);
      triggerDownload(url, fileName);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotify(extra.qr.downloadedSvg);
    };
    if (onRunScan) onRunScan("qr", exec, fileName);
    else exec();
  };

  const modeBtn = (active: boolean) =>
    `inline-flex h-8 min-w-0 items-center justify-center rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-all ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-hairline)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  const inputCls =
    "h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 text-xs sm:text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15";

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* Left: Form Inputs */}
      <div className="surface-luxury space-y-5 rounded-2xl p-5 sm:p-6 lg:col-span-7">
        <div>
          <label className="mb-2 block text-xs font-medium text-[var(--ink-secondary)]">
            {extra.qr.modeLabel}
          </label>
          <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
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
                onClick={() => setState((prev) => ({ ...prev, mode: m.id }))}
                className={modeBtn(state.mode === m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {state.mode === "url" && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.qr.urlLabel}
            </label>
            <input
              type="url"
              value={state.url}
              onChange={(e) => setState((p) => ({ ...p, url: e.target.value }))}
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
                onChange={(e) => setState((p) => ({ ...p, whatsappPhone: e.target.value }))}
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
                onChange={(e) => setState((p) => ({ ...p, whatsappMessage: e.target.value }))}
                placeholder={extra.qr.waMessagePlaceholder}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 py-2.5 text-xs sm:text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15"
              />
            </div>
          </div>
        )}

        {state.mode === "wifi" && (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.qr.wifiSsid}
              </label>
              <input
                type="text"
                value={state.wifiSsid}
                onChange={(e) => setState((p) => ({ ...p, wifiSsid: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                  {extra.qr.wifiSecurity}
                </label>
                <select
                  value={state.wifiEncryption}
                  onChange={(e) =>
                    setState((p) => ({
                      ...p,
                      wifiEncryption: e.target.value as "WPA" | "WEP" | "nopass",
                    }))
                  }
                  className={inputCls}
                >
                  <option value="WPA">WPA / WPA2</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">{extra.qr.wifiOpen}</option>
                </select>
              </div>
              {state.wifiEncryption !== "nopass" && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                    {extra.qr.wifiPassword}
                  </label>
                  <input
                    type="text"
                    value={state.wifiPassword}
                    onChange={(e) => setState((p) => ({ ...p, wifiPassword: e.target.value }))}
                    className={inputCls}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {state.mode === "vcard" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
                {extra.qr.vcardName}
              </label>
              <input
                type="text"
                value={state.vcardName}
                onChange={(e) => setState((p) => ({ ...p, vcardName: e.target.value }))}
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
                onChange={(e) => setState((p) => ({ ...p, vcardPhone: e.target.value }))}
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
                onChange={(e) => setState((p) => ({ ...p, vcardEmail: e.target.value }))}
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
                onChange={(e) => setState((p) => ({ ...p, vcardOrg: e.target.value }))}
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
              onChange={(e) => setState((p) => ({ ...p, text: e.target.value }))}
              placeholder={extra.qr.textPlaceholder}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--canvas)] px-3 py-2.5 text-xs sm:text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)] focus:ring-2 focus:ring-[var(--ink)]/15"
            />
          </div>
        )}

        <div className="h-px bg-[var(--border-hairline)]" />

        {/* Style & Locked NagaFile Center Mark */}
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
                      ? "border-[var(--ink)] scale-110 ring-2 ring-[var(--ink)]/25"
                      : "border-[var(--border-strong)] hover:scale-105"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                type="color"
                aria-label={extra.qr.fgColor}
                value={style.fgColor}
                onChange={(e) => setStyle((s) => ({ ...s, fgColor: e.target.value }))}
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
                      ? "border-[var(--ink)] scale-110 ring-2 ring-[var(--ink)]/25"
                      : "border-[var(--border-strong)] hover:scale-105"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input
                type="color"
                aria-label={extra.qr.bgColor}
                value={style.bgColor}
                onChange={(e) => setStyle((s) => ({ ...s, bgColor: e.target.value }))}
                className="h-6 w-6 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent p-0"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
              {extra.qr.errorLevel}
            </label>
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
              {(["L", "M", "Q", "H"] as QrErrorLevel[]).map((lvl) => {
                const effective = style.includeLogo ? "H" : style.errorLevel;
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={style.includeLogo && lvl !== "H"}
                    onClick={() => setStyle((s) => ({ ...s, errorLevel: lvl }))}
                    className={`${modeBtn(effective === lvl)} disabled:opacity-40`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-2.5">
              <NagaFileLogo size={20} />
              <span className="font-medium text-[var(--ink)]">{extra.qr.includeLogo}</span>
            </span>
            <input
              type="checkbox"
              checked={style.includeLogo}
              onChange={(e) => setStyle((s) => ({ ...s, includeLogo: e.target.checked }))}
              className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
            />
          </label>
        </div>

        {style.includeLogo && (
          <p className="text-[11px] text-[var(--ink-muted)]">{extra.qr.logoAutoNote}</p>
        )}
      </div>

      {/* Right: Live Preview + Export */}
      <aside className="surface-luxury rounded-2xl p-5 sm:p-6 lg:col-span-5 lg:sticky lg:top-24">
        <div
          className="flex aspect-square w-full items-center justify-center rounded-xl border border-[var(--border-hairline)] p-6"
          style={{ backgroundColor: style.bgColor }}
        >
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="NagaFile QR code preview"
              className="h-full w-full max-w-[280px] max-h-[280px] object-contain"
            />
          ) : (
            <p className="max-w-[220px] text-center text-xs leading-relaxed text-[var(--ink-muted)]">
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
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-5 text-sm font-medium text-[var(--canvas)] transition-opacity hover:opacity-92 disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{extra.qr.downloadPng}</span>
          </motion.button>

          <button
            type="button"
            disabled={!payload}
            onClick={handleDownloadSvg}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{extra.qr.downloadSvg}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
