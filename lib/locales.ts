import {
  MESSAGES,
  type AppLocale,
  type MessageSchema,
} from "@/src/i18n";

export type { AppLocale, MessageSchema };
export type UIStrings = MessageSchema;

export type LocaleGroup = "african" | "global";

export interface LocaleOption {
  code: AppLocale;
  shortCode: string;
  name: string;
  nativeName: string;
  flag: string;
  group: LocaleGroup;
  dir: "ltr" | "rtl";
}

export const APP_LOCALES: LocaleOption[] = [
  // African Languages (5)
  {
    code: "sw",
    shortCode: "SW",
    name: "Kiswahili",
    nativeName: "Kiswahili",
    flag: "🇹🇿",
    group: "african",
    dir: "ltr",
  },
  {
    code: "ha",
    shortCode: "HA",
    name: "Hausa",
    nativeName: "Hausa",
    flag: "🇳🇬",
    group: "african",
    dir: "ltr",
  },
  {
    code: "yo",
    shortCode: "YO",
    name: "Yorùbá",
    nativeName: "Yorùbá",
    flag: "🇳🇬",
    group: "african",
    dir: "ltr",
  },
  {
    code: "am",
    shortCode: "AM",
    name: "Amharic",
    nativeName: "አማርኛ",
    flag: "🇪🇹",
    group: "african",
    dir: "ltr",
  },
  {
    code: "zu",
    shortCode: "ZU",
    name: "isiZulu",
    nativeName: "isiZulu",
    flag: "🇿🇦",
    group: "african",
    dir: "ltr",
  },
  // Global Languages (5)
  {
    code: "en",
    shortCode: "EN",
    name: "English",
    nativeName: "English",
    flag: "🌐",
    group: "global",
    dir: "ltr",
  },
  {
    code: "fr",
    shortCode: "FR",
    name: "French",
    nativeName: "Français",
    flag: "🇫🇷",
    group: "global",
    dir: "ltr",
  },
  {
    code: "ar",
    shortCode: "AR",
    name: "Arabic",
    nativeName: "العربية",
    flag: "🇸🇦",
    group: "global",
    dir: "rtl",
  },
  {
    code: "es",
    shortCode: "ES",
    name: "Spanish",
    nativeName: "Español",
    flag: "🇪🇸",
    group: "global",
    dir: "ltr",
  },
  {
    code: "pt",
    shortCode: "PT",
    name: "Portuguese",
    nativeName: "Português",
    flag: "🇧🇷",
    group: "global",
    dir: "ltr",
  },
];

export const UI_STRINGS: Record<AppLocale, UIStrings> = MESSAGES;

export function getLocaleOption(code: AppLocale): LocaleOption {
  return APP_LOCALES.find((l) => l.code === code) ?? APP_LOCALES[5];
}
