"use client";

import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import type {
  FitMode,
  HorizontalAlign,
  LayoutConfig,
  PageOrientation,
  PageSize,
  QueueItem,
  RotationDeg,
  VerticalAlign,
} from "@/lib/types";
import type { Translations } from "@/lib/i18n";
import { LiveMiniPreview } from "./LiveMiniPreview";

interface LayoutControlsProps {
  globalLayout: LayoutConfig;
  selectedItem: QueueItem | null;
  selectedIndex: number;
  scope: "global" | "file";
  onScopeChange: (scope: "global" | "file") => void;
  onUpdateLayout: (patch: Partial<LayoutConfig>) => void;
  onResetFileOverride: () => void;
  backgroundColor: string;
  onBackgroundColorChange: (color: string) => void;
  t: Translations;
}

export function LayoutControls({
  globalLayout,
  selectedItem,
  selectedIndex,
  scope,
  onScopeChange,
  onUpdateLayout,
  onResetFileOverride,
  backgroundColor,
  onBackgroundColorChange,
  t,
}: LayoutControlsProps) {
  const isFileScope = scope === "file" && selectedItem !== null;
  const effective: LayoutConfig =
    isFileScope && selectedItem?.layoutOverride
      ? { ...globalLayout, ...selectedItem.layoutOverride }
      : globalLayout;
  const hasOverride = Boolean(
    selectedItem?.layoutOverride && Object.keys(selectedItem.layoutOverride).length > 0
  );

  const bgSwatches = [
    { color: "#ffffff", label: t.layout.colors.white },
    { color: "#f4f4f5", label: t.layout.colors.mist },
    { color: "#fafaf9", label: t.layout.colors.ivory },
    { color: "#09090b", label: t.layout.colors.black },
  ];

  const btnCls = (active: boolean) =>
    `flex-1 inline-flex h-8 min-w-0 items-center justify-center gap-1 rounded-md px-1.5 text-[11.5px] font-medium whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] active:scale-[0.97] ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] shadow-[0_1px_2px_rgba(0,0,0,0.06)] border border-[var(--border-hairline)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  return (
    <div className="space-y-5">
      {/* Scope Switcher (Global vs Per-File) */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label={t.layout.scopeAria}
          className="flex flex-1 items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isFileScope}
            onClick={() => onScopeChange("global")}
            className={btnCls(!isFileScope)}
          >
            {t.layout.global}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isFileScope}
            disabled={!selectedItem}
            onClick={() => onScopeChange("file")}
            className={`${btnCls(isFileScope)} disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            {selectedItem ? t.layout.fileN(selectedIndex + 1) : t.layout.thisFile}
          </button>
        </div>

        {isFileScope && hasOverride && (
          <button
            type="button"
            onClick={onResetFileOverride}
            title={t.layout.resetTitle}
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)] whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.layout.reset}</span>
          </button>
        )}
      </div>

      {/* Live Mini Preview */}
      <LiveMiniPreview
        layout={effective}
        item={selectedItem}
        itemIndex={selectedIndex}
        backgroundColor={backgroundColor}
        scopeLabel={isFileScope ? t.layout.scopeCustom : t.layout.scopeGlobal}
        t={t}
      />

      <div className="h-px bg-[var(--border-hairline)]" />

      {/* Horizontal & Vertical Alignment */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
            {t.layout.horizontal}
          </label>
          <div className="flex items-center gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
            {(
              [
                { v: "left", label: t.layout.left, Icon: AlignStartHorizontal },
                { v: "center", label: t.layout.center, Icon: AlignCenterHorizontal },
                { v: "right", label: t.layout.right, Icon: AlignEndHorizontal },
              ] as Array<{ v: HorizontalAlign; label: string; Icon: typeof AlignStartHorizontal }>
            ).map(({ v, label, Icon }) => (
              <button
                key={v}
                type="button"
                aria-label={label}
                title={label}
                onClick={() => onUpdateLayout({ horizontalAlign: v })}
                className={btnCls(effective.horizontalAlign === v)}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
            {t.layout.vertical}
          </label>
          <div className="flex items-center gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
            {(
              [
                { v: "top", label: t.layout.top, Icon: AlignStartVertical },
                { v: "middle", label: t.layout.middle, Icon: AlignCenterVertical },
                { v: "bottom", label: t.layout.bottom, Icon: AlignEndVertical },
              ] as Array<{ v: VerticalAlign; label: string; Icon: typeof AlignStartVertical }>
            ).map(({ v, label, Icon }) => (
              <button
                key={v}
                type="button"
                aria-label={label}
                title={label}
                onClick={() => onUpdateLayout({ verticalAlign: v })}
                className={btnCls(effective.verticalAlign === v)}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Fit / Scale Mode */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
          {t.layout.fitLabel}
        </label>
        <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
          {(
            [
              { v: "fit", label: t.layout.fit },
              { v: "fill", label: t.layout.fill },
              { v: "stretch", label: t.layout.stretch },
              { v: "original", label: t.layout.original },
            ] as Array<{ v: FitMode; label: string }>
          ).map(({ v, label }) => (
            <button
              key={v}
              type="button"
              onClick={() => onUpdateLayout({ fitMode: v })}
              className={btnCls(effective.fitMode === v)}
            >
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Page Size & Orientation */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
            {t.layout.pageSize}
          </label>
          <div className="flex items-center gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
            {(
              [
                { v: "a4", label: "A4" },
                { v: "letter", label: "Letter" },
                { v: "auto", label: t.layout.auto },
              ] as Array<{ v: PageSize; label: string }>
            ).map(({ v, label }) => (
              <button
                key={v}
                type="button"
                onClick={() => onUpdateLayout({ pageSize: v })}
                className={btnCls(effective.pageSize === v)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
            {t.layout.orientation}
          </label>
          <div className="flex items-center gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
            {(
              [
                { v: "portrait", label: t.layout.portrait },
                { v: "landscape", label: t.layout.landscape },
                { v: "auto", label: t.layout.auto },
              ] as Array<{ v: PageOrientation; label: string }>
            ).map(({ v, label }) => (
              <button
                key={v}
                type="button"
                onClick={() => onUpdateLayout({ orientation: v })}
                className={btnCls(effective.orientation === v)}
              >
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Rotation */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-medium text-[var(--ink-secondary)]">
            {t.layout.rotation}
          </label>
          <button
            type="button"
            onClick={() =>
              onUpdateLayout({
                rotation: (((effective.rotation + 90) % 360) as RotationDeg),
              })
            }
            className="inline-flex items-center gap-1 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)] whitespace-nowrap transition-colors"
          >
            <RotateCw className="h-3 w-3" aria-hidden="true" />
            <span>{t.layout.rotate90}</span>
          </button>
        </div>
        <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
          {([0, 90, 180, 270] as RotationDeg[]).map((deg) => (
            <button
              key={deg}
              type="button"
              onClick={() => onUpdateLayout({ rotation: deg })}
              className={`${btnCls(effective.rotation === deg)} font-mono tabular-nums`}
            >
              {deg}°
            </button>
          ))}
        </div>
      </div>

      {/* Margins / Padding */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label
            htmlFor="margin-slider"
            className="text-xs font-medium text-[var(--ink-secondary)]"
          >
            {t.layout.margins}
          </label>
          <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
            {effective.marginPt} pt
          </span>
        </div>
        <input
          id="margin-slider"
          type="range"
          min={0}
          max={80}
          step={2}
          value={effective.marginPt}
          onChange={(e) => onUpdateLayout({ marginPt: Number(e.target.value) })}
          className="range-luxury"
        />
      </div>

      {/* Page background color */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--ink-secondary)]">
          {t.layout.pageColor}
        </span>
        <div className="flex items-center gap-2">
          {bgSwatches.map((swatch) => (
            <button
              key={swatch.color}
              type="button"
              title={swatch.label}
              aria-label={swatch.label}
              onClick={() => onBackgroundColorChange(swatch.color)}
              className={`h-6 w-6 rounded-full border transition-transform duration-150 ${
                backgroundColor.toLowerCase() === swatch.color
                  ? "border-[var(--ink)] scale-110 ring-2 ring-[var(--ink)]/20"
                  : "border-[var(--border-strong)] hover:scale-105"
              }`}
              style={{ backgroundColor: swatch.color }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
