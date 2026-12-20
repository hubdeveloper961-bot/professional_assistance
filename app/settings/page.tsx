"use client";

import { useState } from "react";
import { useAppState } from "@/components/AppStateProvider";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { PWAInstallButton } from "@/components/PWAInstallButton";

export default function SettingsPage() {
  const {
    isDark,
    toggleTheme,
    settings,
    updateSettings,
    resetAllLocalData,
    localeOption,
    t,
    translate,
  } = useAppState();
  const [cleared, setCleared] = useState(false);

  const nextMode = isDark ? t.common.lightMode : t.common.darkMode;

  return (
    <div className="nf-container py-8 sm:py-12 max-w-2xl space-y-6">
      <header className="space-y-1">
        <h1 className="font-display nf-section-title font-semibold text-[var(--ink)]">
          {t.pages.settingsTitle}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">
          {t.pages.settingsSubtitle}
        </p>
      </header>

      <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]/95">
        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">{t.lang.switchLabel}</p>
            <p className="text-xs text-[var(--ink-muted)]">
              {localeOption.nativeName} ({localeOption.name})
            </p>
          </div>
          <LanguageSwitcher />
        </div>

        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">{t.settings.appearance}</p>
            <p className="text-xs text-[var(--ink-muted)]">
              {isDark ? t.common.darkMode : t.common.lightMode}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="min-h-9 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-medium"
          >
            {translate("settings.switchTo", { mode: nextMode })}
          </button>
        </div>

        <label className="flex items-center justify-between gap-4 p-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">{t.settings.autoDownload}</p>
            <p className="text-xs text-[var(--ink-muted)]">{t.settings.autoDownloadDesc}</p>
          </div>
          <input
            type="checkbox"
            checked={settings.autoDownload}
            onChange={(e) => updateSettings({ autoDownload: e.target.checked })}
            className="h-4 w-4"
          />
        </label>

        <label className="flex items-center justify-between gap-4 p-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">{t.settings.zipExport}</p>
            <p className="text-xs text-[var(--ink-muted)]">{t.settings.zipExportDesc}</p>
          </div>
          <input
            type="checkbox"
            checked={settings.defaultZipExport}
            onChange={(e) => updateSettings({ defaultZipExport: e.target.checked })}
            className="h-4 w-4"
          />
        </label>

        <label className="flex items-center justify-between gap-4 p-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">{t.settings.largeText}</p>
            <p className="text-xs text-[var(--ink-muted)]">{t.settings.largeTextDesc}</p>
          </div>
          <input
            type="checkbox"
            checked={settings.largeText}
            onChange={(e) => updateSettings({ largeText: e.target.checked })}
            className="h-4 w-4"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">{t.settings.installPwa}</p>
            <p className="text-xs text-[var(--ink-muted)]">{t.settings.installPwaDesc}</p>
          </div>
          <PWAInstallButton />
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]/95 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[var(--ink)]">{t.settings.resetData}</p>
          <p className="text-xs text-[var(--ink-muted)]">{t.settings.resetDataDesc}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetAllLocalData();
            setCleared(true);
            window.setTimeout(() => setCleared(false), 2500);
          }}
          className="min-h-9 rounded-lg border border-red-500/40 px-3.5 text-xs font-semibold text-red-600 dark:text-red-400"
        >
          {cleared ? t.settings.cleared : t.settings.resetBtn}
        </button>
      </div>
    </div>
  );
}
