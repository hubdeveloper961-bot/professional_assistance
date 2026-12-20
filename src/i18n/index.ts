import en from "./messages/en.json";
import sw from "./messages/sw.json";
import ha from "./messages/ha.json";
import yo from "./messages/yo.json";
import am from "./messages/am.json";
import zu from "./messages/zu.json";
import fr from "./messages/fr.json";
import ar from "./messages/ar.json";
import es from "./messages/es.json";
import pt from "./messages/pt.json";

export type AppLocale =
  | "sw"
  | "ha"
  | "yo"
  | "am"
  | "zu"
  | "en"
  | "fr"
  | "ar"
  | "es"
  | "pt";

export type MessageSchema = typeof en;

/**
 * Compile-time strict key parity check: every language JSON MUST match en.json identically.
 */
export const MESSAGES: Record<AppLocale, MessageSchema> = {
  en,
  sw,
  ha,
  yo,
  am,
  zu,
  fr,
  ar,
  es,
  pt,
} satisfies Record<AppLocale, MessageSchema>;

type Join<K, P> = K extends string
  ? P extends string
    ? `${K}.${P}`
    : never
  : never;

type Paths<T> = T extends object
  ? {
      [K in keyof T]-?: T[K] extends object ? Join<K, Paths<T[K]>> : K;
    }[keyof T]
  : never;

export type MessageKey = Paths<MessageSchema>;

function readPath(obj: unknown, path: string): string | undefined {
  const parts = path.split(".");
  let curr: unknown = obj;
  for (const part of parts) {
    if (curr && typeof curr === "object" && part in (curr as Record<string, unknown>)) {
      curr = (curr as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof curr === "string" ? curr : undefined;
}

/**
 * Deterministic translation helper with fallback: locale -> en -> key.
 * Supports {var} interpolation.
 */
export function translate(
  locale: AppLocale,
  key: string,
  vars?: Record<string, string | number>
): string {
  let raw = readPath(MESSAGES[locale], key) ?? readPath(MESSAGES.en, key) ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      raw = raw.replaceAll(`{${k}}`, String(v));
    }
  }
  return raw;
}
