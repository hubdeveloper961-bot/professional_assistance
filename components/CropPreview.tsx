"use client";

import { CROP_PRESETS, PHOTO_SHEET_SPECS, type CropOptions } from "@/lib/imageTools";
import type { QueueItem } from "@/lib/types";
import type { ExtraToolCopy } from "@/lib/toolCopy";

interface CropPreviewProps {
  item: QueueItem | null;
  options: CropOptions;
  extra: ExtraToolCopy;
}

export function CropPreview({ item, options, extra }: CropPreviewProps) {
  const isPassport =
    options.preset !== "free" && Boolean(CROP_PRESETS[options.preset].isPassport);

  const aspect =
    options.preset === "free"
      ? Math.max(
          0.25,
          Math.min(4, (options.customWidth || 1080) / Math.max(1, options.customHeight || 1080))
        )
      : CROP_PRESETS[options.preset].aspect;

  const targetW =
    options.preset === "free"
      ? options.customWidth || 1080
      : CROP_PRESETS[options.preset].width;
  const targetH =
    options.preset === "free"
      ? options.customHeight || 1080
      : CROP_PRESETS[options.preset].height;

  const objPosX = `${Math.round(Math.max(0, Math.min(1, options.panX)) * 100)}%`;
  const objPosY = `${Math.round(Math.max(0, Math.min(1, options.panY)) * 100)}%`;

  const sheetInfo =
    options.sheet !== "none" ? PHOTO_SHEET_SPECS[options.sheet].label : null;

  return (
    <div className="surface-luxury rounded-2xl p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[var(--ink)]">{extra.crop.previewLabel}</span>
        <span className="font-mono text-[var(--ink-muted)] tabular-nums">
          {targetW} × {targetH} px{sheetInfo ? ` · ${sheetInfo}` : ""}
        </span>
      </div>

      {item?.previewUrl ? (
        <div className="flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4 sm:p-6">
          <div
            className="relative w-full overflow-hidden rounded-lg border border-[var(--border-strong)] shadow-sm"
            style={{
              aspectRatio: `${aspect}`,
              maxHeight: "340px",
              maxWidth: aspect >= 1 ? "460px" : `${Math.round(340 * aspect)}px`,
              backgroundColor:
                options.format === "jpeg" || options.sheet !== "none"
                  ? options.backgroundColor
                  : "transparent",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.previewUrl}
              alt={item.name}
              className="h-full w-full object-cover select-none transition-transform duration-100 ease-out"
              style={{
                objectPosition: `${objPosX} ${objPosY}`,
                transform: `scale(${Math.max(1, Math.min(3, options.zoom))})`,
                transformOrigin: `${objPosX} ${objPosY}`,
              }}
            />

            {/* Rule-of-thirds guide */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-30">
              <div className="border-r border-b border-white/80" />
              <div className="border-r border-b border-white/80" />
              <div className="border-b border-white/80" />
              <div className="border-r border-b border-white/80" />
              <div className="border-r border-b border-white/80" />
              <div className="border-b border-white/80" />
              <div className="border-r border-white/80" />
              <div className="border-r border-white/80" />
              <div />
            </div>

            {/* Biometric passport head & eye framing guide */}
            {isPassport && options.showGuide && (
              <svg
                viewBox="0 0 100 120"
                className="pointer-events-none absolute inset-0 h-full w-full"
                preserveAspectRatio="xMidYMid meet"
                aria-hidden="true"
              >
                {/* Head oval */}
                <ellipse
                  cx="50"
                  cy="47"
                  rx="24"
                  ry="30"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="1.2"
                  strokeDasharray="3 2.5"
                  opacity="0.9"
                />
                {/* Eye line */}
                <line
                  x1="14"
                  y1="44"
                  x2="86"
                  y2="44"
                  stroke="#10b981"
                  strokeWidth="0.9"
                  strokeDasharray="2 2"
                  opacity="0.95"
                />
                {/* Shoulders arc */}
                <path
                  d="M 10 120 Q 50 78 90 120"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="1.1"
                  strokeDasharray="3 2.5"
                  opacity="0.7"
                />
              </svg>
            )}
          </div>
        </div>
      ) : (
        <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 px-4 text-center text-xs text-[var(--ink-muted)]">
          {extra.crop.emptyHint}
        </div>
      )}
    </div>
  );
}
