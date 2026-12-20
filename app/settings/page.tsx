"use client";

import { useState } from "react";
import { useAppState } from "@/components/AppStateProvider";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { PWAInstallButton } from "@/components/PWAInstallButton";

export default function SettingsPage() {
  const { isDark, toggleTheme, settings, updateSettings, resetAllLocalData, localeOption, t } = useAppState();
  const [cleared, setCleared] = useState(false);

  return (
    <div className="nf-container py-8 sm:py-12 max-w-2xl space-y-6">
      <header className="space-y-1">
        <h1 className="font-display nf-section-title font-semibold text-[var(--ink)]">
          {t.pages.settingsTitle}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">{t.pages.settingsSubtitle}</p>
      </header>

      <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)]">
        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">{t.lang.switchLabel}</p>
            <p className="text-xs text-[var(--ink-muted)]">{localeOption.nativeName} ({localeOption.name})</p>
          </div>
          <LanguageSwitcher />
        </div>

        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">Appearance</p>
            <p className="text-xs text-[var(--ink-muted)]">{isDark ? t.common.darkMode : t.common.lightMode}</p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="min-h-9 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-medium"
          >
            Switch to {isDark ? t.common.lightMode : t.common.darkMode}
          </button>
        </div>

        <label className="flex items-center justify-between gap-4 p-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">Auto-download processed files</p>
            <p className="text-xs text-[var(--ink-muted)]">Start downloads automatically once conversion finishes.</p>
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
            <p className="text-sm font-medium text-[var(--ink)]">Bundle multiple outputs into ZIP</p>
            <p className="text-xs text-[var(--ink-muted)]">Recommended when processing batches of PDFs or images.</p>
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
            <p className="text-sm font-medium text-[var(--ink)]">Larger text size</p>
            <p className="text-xs text-[var(--ink-muted)]">Increases base font scale for easier readability.</p>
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
            <p className="text-sm font-medium text-[var(--ink)]">Install as App (PWA)</p>
            <p className="text-xs text-[var(--ink-muted)]">Launch NagaFile full-screen from your home screen.</p>
          </div>
          <PWAInstallButton />
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[var(--ink)]">Reset local data</p>
          <p className="text-xs text-[var(--ink-muted)]">Clears favorites, history, tasks, flashcards, and settings.</p>
        </div>
        <button
          type="button"
          onClick={() => { resetAllLocalData(); setCleared(true); setTimeout(() => setCleared(false), 2500); }}
          className="min-h-9 rounded-lg border border-red-500/40 px-3.5 text-xs font-semibold text-red-600 dark:text-red-400"
        >
          {cleared ? "Cleared!" : "Reset Local Data"}
        </button>
      </div>
    </div>
  );
}
