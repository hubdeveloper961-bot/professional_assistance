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
}

const BG_SWATCHES = [
  { color: "#ffffff", label: "Nyeupe" },
  { color: "#f4f4f5", label: "Kijivu hafifu" },
  { color: "#fafaf9", label: "Ivory" },
  { color: "#09090b", label: "Nyeusi" },
];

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
}: LayoutControlsProps) {
  const isFileScope = scope === "file" && selectedItem !== null;
  const effective: LayoutConfig =
    isFileScope && selectedItem?.layoutOverride
      ? { ...globalLayout, ...selectedItem.layoutOverride }
      : globalLayout;
  const hasOverride = Boolean(selectedItem?.layoutOverride && Object.keys(selectedItem.layoutOverride).length > 0);

  const btnCls = (active: boolean) =>
    `flex-1 inline-flex h-8 items-center justify-center gap-1 rounded-md px-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
      active
        ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm border border-[var(--border-hairline)]"
        : "text-[var(--ink-secondary)] border border-transparent hover:text-[var(--ink)]"
    }`;

  return (
    <div className="space-y-5">
      {/* Scope Switcher (Global vs Per-File) */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Wigo wa mipangilio"
          className="flex flex-1 items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isFileScope}
            onClick={() => onScopeChange("global")}
            className={btnCls(!isFileScope)}
          >
            Jumla
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isFileScope}
            disabled={!selectedItem}
            onClick={() => onScopeChange("file")}
            className={`${btnCls(isFileScope)} disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            {selectedItem ? `Faili #${selectedIndex + 1}` : "Faili Hii"}
          </button>
        </div>

        {isFileScope && hasOverride && (
          <button
            type="button"
            onClick={onResetFileOverride}
            title="Rudisha mipangilio ya jumla"
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Rudisha</span>
          </button>
        )}
      </div>

      {/* Live Mini Preview */}
      <LiveMiniPreview
        layout={effective}
        item={selectedItem}
        itemIndex={selectedIndex}
        backgroundColor={backgroundColor}
        scopeLabel={isFileScope ? "Binafsi" : "Jumla"}
      />

      <div className="h-px bg-[var(--border-hairline)]" />

      {/* Horizontal & Vertical Alignment */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
            Mlalo
          </label>
          <div className="flex items-center gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
            {(
              [
                { v: "left", label: "Kushoto", Icon: AlignStartHorizontal },
                { v: "center", label: "Katikati", Icon: AlignCenterHorizontal },
                { v: "right", label: "Kulia", Icon: AlignEndHorizontal },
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
            Wima
          </label>
          <div className="flex items-center gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
            {(
              [
                { v: "top", label: "Juu", Icon: AlignStartVertical },
                { v: "middle", label: "Kati", Icon: AlignCenterVertical },
                { v: "bottom", label: "Chini", Icon: AlignEndVertical },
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
          Ukubwa ndani ya ukurasa
        </label>
        <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
          {(
            [
              { v: "fit", label: "Toshea" },
              { v: "fill", label: "Jaza/Kata" },
              { v: "stretch", label: "Vuta" },
              { v: "original", label: "Asili" },
            ] as Array<{ v: FitMode; label: string }>
          ).map(({ v, label }) => (
            <button
              key={v}
              type="button"
              onClick={() => onUpdateLayout({ fitMode: v })}
              className={btnCls(effective.fitMode === v)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Page Size & Orientation */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
            Saizi ya ukurasa
          </label>
          <div className="flex items-center gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
            {(
              [
                { v: "a4", label: "A4" },
                { v: "letter", label: "Letter" },
                { v: "auto", label: "Oto" },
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
            Mwelekeo
          </label>
          <div className="flex items-center gap-0.5 rounded-lg bg-[var(--surface-subtle)] p-1">
            {(
              [
                { v: "portrait", label: "Wima" },
                { v: "landscape", label: "Mlalo" },
                { v: "auto", label: "Oto" },
              ] as Array<{ v: PageOrientation; label: string }>
            ).map(({ v, label }) => (
              <button
                key={v}
                type="button"
                onClick={() => onUpdateLayout({ orientation: v })}
                className={btnCls(effective.orientation === v)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Rotation */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-medium text-[var(--ink-secondary)]">
            Mzunguko
          </label>
          <button
            type="button"
            onClick={() =>
              onUpdateLayout({
                rotation: (((effective.rotation + 90) % 360) as RotationDeg),
              })
            }
            className="inline-flex items-center gap-1 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)] whitespace-nowrap"
          >
            <RotateCw className="h-3 w-3" aria-hidden="true" />
            <span>Zungusha 90°</span>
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
            Pambizo (Margins)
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
          Rangi ya ukurasa
        </span>
        <div className="flex items-center gap-2">
          {BG_SWATCHES.map((swatch) => (
            <button
              key={swatch.color}
              type="button"
              title={swatch.label}
              aria-label={`Rangi ${swatch.label}`}
              onClick={() => onBackgroundColorChange(swatch.color)}
              className={`h-6 w-6 rounded-full border transition-transform ${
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
