"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  APP_LOCALES,
  UI_STRINGS,
  getLocaleOption,
  type AppLocale,
  type LocaleOption,
  type UIStrings,
} from "@/lib/locales";
import type { StudioSlug } from "@/data/tools";

export interface ToolHistoryItem {
  id: string;
  toolId: string;
  studio: StudioSlug;
  title: string;
  href: string;
  timestamp: number;
  note?: string;
}

export interface UserSettings {
  autoDownload: boolean;
  defaultZipExport: boolean;
  largeText: boolean;
}

const DEFAULT_SETTINGS: UserSettings = {
  autoDownload: true,
  defaultZipExport: true,
  largeText: false,
};

interface AppStateContextValue {
  locale: AppLocale;
  localeOption: LocaleOption;
  dir: "ltr" | "rtl";
  t: UIStrings;
  setLocale: (next: AppLocale) => void;
  isDark: boolean;
  toggleTheme: () => void;
  favorites: string[];
  toggleFavorite: (toolId: string) => void;
  isFavorite: (toolId: string) => boolean;
  history: ToolHistoryItem[];
  recordHistory: (entry: Omit<ToolHistoryItem, "id" | "timestamp">) => void;
  clearHistory: () => void;
  settings: UserSettings;
  updateSettings: (patch: Partial<UserSettings>) => void;
  resetAllLocalData: () => void;
  isOnline: boolean;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

const STORAGE_KEYS = {
  locale: "nagafile-locale-v2",
  theme: "nagafile-theme",
  favorites: "nagafile-favorites-v2",
  history: "nagafile-history-v2",
  settings: "nagafile-settings-v2",
};

function isAppLocale(val: string | null): val is AppLocale {
  return !!val && APP_LOCALES.some((l) => l.code === val);
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>("en");
  const [isDark, setIsDark] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [history, setHistory] = useState<ToolHistoryItem[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setIsDark(document.documentElement.classList.contains("dark"));
      setIsOnline(navigator.onLine);

      try {
        const savedLocale = localStorage.getItem(STORAGE_KEYS.locale) ?? localStorage.getItem("nagafile-lang");
        if (isAppLocale(savedLocale)) {
          setLocaleState(savedLocale);
        }

        const savedFav = localStorage.getItem(STORAGE_KEYS.favorites);
        if (savedFav) {
          const parsed: unknown = JSON.parse(savedFav);
          if (Array.isArray(parsed)) {
            setFavorites(parsed.filter((x): x is string => typeof x === "string"));
          }
        }

        const savedHist = localStorage.getItem(STORAGE_KEYS.history);
        if (savedHist) {
          const parsed: unknown = JSON.parse(savedHist);
          if (Array.isArray(parsed)) {
            setHistory(parsed.slice(0, 60));
          }
        }

        const savedSettings = localStorage.getItem(STORAGE_KEYS.settings);
        if (savedSettings) {
          const parsed = JSON.parse(savedSettings) as Partial<UserSettings>;
          setSettings({ ...DEFAULT_SETTINGS, ...parsed });
        }
      } catch {
        // Ignore storage errors in private browsing
      }
    });

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const localeOption = useMemo(() => getLocaleOption(locale), [locale]);
  const dir = localeOption.dir;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  useEffect(() => {
    document.documentElement.classList.toggle("nagafile-large-text", settings.largeText);
  }, [settings.largeText]);

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEYS.locale, next);
      if (next === "en" || next === "sw" || next === "fr") {
        localStorage.setItem("nagafile-lang", next);
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.setItem(STORAGE_KEYS.theme, next ? "dark" : "light");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleFavorite = useCallback((toolId: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(toolId);
      const next = exists ? prev.filter((id) => id !== toolId) : [toolId, ...prev];
      try {
        localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const isFavorite = useCallback((toolId: string) => favorites.includes(toolId), [favorites]);

  const recordHistory = useCallback((entry: Omit<ToolHistoryItem, "id" | "timestamp">) => {
    setHistory((prev) => {
      const filtered = prev.filter((item) => item.toolId !== entry.toolId);
      const next: ToolHistoryItem[] = [
        {
          ...entry,
          id: `${entry.toolId}-${Date.now()}`,
          timestamp: Date.now(),
        },
        ...filtered,
      ].slice(0, 60);
      try {
        localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEYS.history);
    } catch {
      // ignore
    }
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const resetAllLocalData = useCallback(() => {
    setFavorites([]);
    setHistory([]);
    setSettings(DEFAULT_SETTINGS);
    try {
      localStorage.removeItem(STORAGE_KEYS.favorites);
      localStorage.removeItem(STORAGE_KEYS.history);
      localStorage.removeItem(STORAGE_KEYS.settings);
      localStorage.removeItem("nagafile-planner-tasks");
      localStorage.removeItem("nagafile-flashcards");
      localStorage.removeItem("nagafile-timetable");
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<AppStateContextValue>(
    () => ({
      locale,
      localeOption,
      dir,
      t: UI_STRINGS[locale],
      setLocale,
      isDark,
      toggleTheme,
      favorites,
      toggleFavorite,
      isFavorite,
      history,
      recordHistory,
      clearHistory,
      settings,
      updateSettings,
      resetAllLocalData,
      isOnline,
    }),
    [
      locale,
      localeOption,
      dir,
      setLocale,
      isDark,
      toggleTheme,
      favorites,
      toggleFavorite,
      isFavorite,
      history,
      recordHistory,
      clearHistory,
      settings,
      updateSettings,
      resetAllLocalData,
      isOnline,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error("useAppState must be used inside AppStateProvider");
  }
  return ctx;
}
