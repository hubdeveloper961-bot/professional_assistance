"use client";

import { CROP_PRESETS, type CropOptions } from "@/lib/imageTools";
import type { QueueItem } from "@/lib/types";
import type { ExtraToolCopy } from "@/lib/toolCopy";

interface CropPreviewProps {
  item: QueueItem | null;
  options: CropOptions;
  extra: ExtraToolCopy;
}

export function CropPreview({ item, options, extra }: CropPreviewProps) {
  const aspect =
    options.preset === "free"
      ? Math.max(0.25, Math.min(4, (options.customWidth || 1080) / Math.max(1, options.customHeight || 1080)))
      : CROP_PRESETS[options.preset].aspect;

  const targetW =
    options.preset === "free" ? options.customWidth || 1080 : CROP_PRESETS[options.preset].width;
  const targetH =
    options.preset === "free" ? options.customHeight || 1080 : CROP_PRESETS[options.preset].height;

  const objPosX = `${Math.round(Math.max(0, Math.min(1, options.panX)) * 100)}%`;
  const objPosY = `${Math.round(Math.max(0, Math.min(1, options.panY)) * 100)}%`;

  return (
    <div className="surface-luxury rounded-2xl p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[var(--ink)]">{extra.crop.previewLabel}</span>
        <span className="font-mono text-[var(--ink-muted)] tabular-nums">
          {targetW} × {targetH} px
        </span>
      </div>

      {item?.previewUrl ? (
        <div className="flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-4 sm:p-6">
          <div
            className="relative w-full overflow-hidden rounded-lg border border-[var(--border-strong)] shadow-sm"
            style={{
              aspectRatio: `${aspect}`,
              maxHeight: "320px",
              maxWidth: aspect >= 1 ? "460px" : `${Math.round(320 * aspect)}px`,
              backgroundColor: options.format === "jpeg" ? options.backgroundColor : "transparent",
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
            {/* Subtle rule-of-thirds crop guide */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35">
              <div className="border-r border-b border-white/70" />
              <div className="border-r border-b border-white/70" />
              <div className="border-b border-white/70" />
              <div className="border-r border-b border-white/70" />
              <div className="border-r border-b border-white/70" />
              <div className="border-b border-white/70" />
              <div className="border-r border-white/70" />
              <div className="border-r border-white/70" />
              <div />
            </div>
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
