"use client";

import { motion } from "framer-motion";
import type { LayoutConfig, QueueItem } from "@/lib/types";
import type { Translations } from "@/lib/i18n";
import { computePageDimensions } from "@/lib/pdfEngine";

interface LiveMiniPreviewProps {
  layout: LayoutConfig;
  item: QueueItem | null;
  itemIndex: number;
  backgroundColor: string;
  scopeLabel: string;
  t: Translations;
}

export function LiveMiniPreview({
  layout,
  item,
  itemIndex,
  backgroundColor,
  scopeLabel,
  t,
}: LiveMiniPreviewProps) {
  const dims = computePageDimensions(layout, item?.width, item?.height);
  const ratio = dims.width / dims.height;

  const maxStageW = 212;
  const maxStageH = 192;
  let pageW = maxStageW;
  let pageH = maxStageW / ratio;
  if (pageH > maxStageH) {
    pageH = maxStageH;
    pageW = maxStageH * ratio;
  }

  const marginRatioX = Math.min(0.4, layout.marginPt / Math.max(dims.width, 1));
  const marginRatioY = Math.min(0.4, layout.marginPt / Math.max(dims.height, 1));
  const padX = Math.round(pageW * marginRatioX);
  const padY = Math.round(pageH * marginRatioY);

  const justifyMap = {
    left: "flex-start",
    center: "center",
    right: "flex-end",
  } as const;

  const alignMap = {
    top: "flex-start",
    middle: "center",
    bottom: "flex-end",
  } as const;

  const isDoc = item && ["docx", "pptx", "txt", "html", "pdf"].includes(item.kind);
  const isImage = item?.kind === "image" && Boolean(item.previewUrl);

  const objectFit =
    layout.fitMode === "fill"
      ? "cover"
      : layout.fitMode === "stretch"
      ? "fill"
      : "contain";

  const objectPosX =
    layout.horizontalAlign === "left"
      ? "left"
      : layout.horizontalAlign === "right"
      ? "right"
      : "center";
  const objectPosY =
    layout.verticalAlign === "top"
      ? "top"
      : layout.verticalAlign === "bottom"
      ? "bottom"
      : "center";

  const orientationLabel =
    layout.orientation === "landscape"
      ? t.layout.landscape
      : layout.orientation === "auto"
      ? t.layout.auto
      : t.layout.portrait;
  const pageSizeLabel =
    layout.pageSize === "letter"
      ? "Letter"
      : layout.pageSize === "auto"
      ? t.layout.auto
      : "A4";

  const rot = layout.rotation;
  const isSwapped = rot === 90 || rot === 270;

  return (
    <div className="flex flex-col items-center">
      <div className="flex w-full items-center justify-between gap-2 pb-2.5">
        <span className="text-xs font-medium text-[var(--ink-secondary)]">
          {t.layout.previewLabel}
        </span>
        <span className="text-xs text-[var(--ink-muted)] truncate">
          {scopeLabel}
          {item ? ` · #${itemIndex + 1}` : ""}
        </span>
      </div>

      <div className="flex h-[222px] w-full items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3">
        <motion.div
          layout
          transition={{ type: "spring", stiffness: 360, damping: 32 }}
          className="relative overflow-hidden shadow-[0_8px_24px_-12px_rgba(0,0,0,0.22)] border border-[var(--border-strong)]"
          style={{
            width: `${Math.round(pageW)}px`,
            height: `${Math.round(pageH)}px`,
            backgroundColor: backgroundColor || "#ffffff",
          }}
        >
          <div
            className="absolute inset-0 flex overflow-hidden"
            style={{
              padding: `${padY}px ${padX}px`,
              justifyContent: justifyMap[layout.horizontalAlign],
              alignItems: alignMap[layout.verticalAlign],
            }}
          >
            <div
              className="relative flex h-full w-full overflow-hidden border border-dashed border-zinc-400/45"
              style={{
                justifyContent: justifyMap[layout.horizontalAlign],
                alignItems: alignMap[layout.verticalAlign],
              }}
            >
              {isImage && item?.previewUrl ? (
                <div
                  className="flex h-full w-full overflow-hidden"
                  style={{
                    justifyContent: justifyMap[layout.horizontalAlign],
                    alignItems: alignMap[layout.verticalAlign],
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.previewUrl}
                    alt={item.name}
                    className={
                      layout.fitMode === "original"
                        ? "max-h-[62%] max-w-[62%]"
                        : layout.fitMode === "stretch"
                        ? "h-full w-full"
                        : layout.fitMode === "fill"
                        ? "h-full w-full"
                        : "max-h-full max-w-full"
                    }
                    style={{
                      objectFit,
                      objectPosition: `${objectPosX} ${objectPosY}`,
                      transform: rot
                        ? `rotate(${rot}deg)${isSwapped && layout.fitMode === "fit" ? " scale(0.76)" : ""}`
                        : undefined,
                      transformOrigin: "center center",
                      transition: "transform 220ms cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                  />
                </div>
              ) : isDoc ? (
                <div
                  className={`flex w-full flex-col gap-1.5 p-2.5 ${
                    layout.horizontalAlign === "center"
                      ? "items-center"
                      : layout.horizontalAlign === "right"
                      ? "items-end"
                      : "items-start"
                  }`}
                >
                  <div className="h-2 w-3/5 rounded-[2px] bg-zinc-800/75" />
                  <div className="mt-1 h-1 w-full rounded-[2px] bg-zinc-400/60" />
                  <div className="h-1 w-11/12 rounded-[2px] bg-zinc-400/60" />
                  <div className="h-1 w-4/5 rounded-[2px] bg-zinc-400/60" />
                  <div className="mt-1.5 h-1 w-full rounded-[2px] bg-zinc-400/50" />
                  <div className="h-1 w-3/4 rounded-[2px] bg-zinc-400/50" />
                </div>
              ) : (
                <div
                  className="flex h-1/2 w-2/3 flex-col items-center justify-center rounded-[3px] border border-zinc-400/50 bg-zinc-200/70 text-[10px] font-medium text-zinc-600"
                  style={{
                    transform: rot ? `rotate(${rot}deg)` : undefined,
                    transition: "transform 220ms cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                >
                  {t.layout.previewPlaceholder(layout.fitMode)}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      <p className="mt-2.5 text-center font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
        {pageSizeLabel} · {orientationLabel} · {t.layout.margins} {layout.marginPt}pt · {layout.rotation}°
      </p>
    </div>
  );
}
