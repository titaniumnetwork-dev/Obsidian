import { browser } from "$app/env";
import en from "./i18n/en.json";

export type Messages = typeof en;

type PluralMessage = Partial<Record<Intl.LDMLPluralRule, string>> & {
  other: string;
};

type Join<P extends string, K extends string> = P extends "" ? K : `${P}.${K}`;

type Keys<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? Join<P, K>
    : T[K] extends { other: string }
      ? Join<P, K>
      : Keys<T[K], Join<P, K>>;
}[keyof T & string];

export type MessageKey = Keys<Messages>;

export type MessageParams = Record<string, string | number>;

export const LOCALES = [
  { code: "en", name: "English" },
  { code: "es", name: "Español" },
  { code: "fr", name: "Français" },
  { code: "de", name: "Deutsch" },
  { code: "it", name: "Italiano" },
  { code: "pt-BR", name: "Português (Brasil)" },
  { code: "nl", name: "Nederlands" },
  { code: "pl", name: "Polski" },
  { code: "tr", name: "Türkçe" },
  { code: "ru", name: "Русский" },
  { code: "uk", name: "Українська" },
  { code: "id", name: "Bahasa Indonesia" },
  { code: "vi", name: "Tiếng Việt" },
  { code: "fil", name: "Filipino" },
  { code: "hi", name: "हिन्दी" },
  { code: "ja", name: "日本語" },
  { code: "ko", name: "한국어" },
  { code: "zh-CN", name: "简体中文" },
  { code: "zh-TW", name: "繁體中文" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];

export const AUTO_LOCALE = "auto";

const loaders = import.meta.glob<Messages>(
  ["./i18n/*.json", "!./i18n/en.json"],
  {
    import: "default",
  },
);

class I18n {
  locale = $state<Locale>("en");
  messages = $state.raw<Messages>(en);
}

export const i18n = new I18n();

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((locale) => locale.code === value);
}

export function localeName(code: string) {
  return LOCALES.find((locale) => locale.code === code)?.name ?? code;
}

export function matchLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const tag = language.toLowerCase();
    const exact = LOCALES.find((locale) => locale.code.toLowerCase() === tag);
    if (exact) return exact.code;

    const [base, ...rest] = tag.split("-");
    if (base === "zh") {
      return rest.some((part) => ["tw", "hk", "mo", "hant"].includes(part))
        ? "zh-TW"
        : "zh-CN";
    }
    if (base === "pt") return "pt-BR";
    if (base === "tl") return "fil";
    const partial = LOCALES.find(
      (locale) => locale.code.split("-")[0] === base,
    );
    if (partial) return partial.code;
  }
  return "en";
}

export function resolveLocale(setting: string | undefined): Locale {
  if (setting && setting !== AUTO_LOCALE && isLocale(setting)) return setting;
  return browser
    ? matchLocale(navigator.languages ?? [navigator.language])
    : "en";
}

export async function setLocale(locale: Locale) {
  const messages =
    locale === "en"
      ? en
      : await loaders[`./i18n/${locale}.json`]?.().catch(() => undefined);
  i18n.messages = messages ?? en;
  i18n.locale = messages ? locale : "en";
  if (browser) document.documentElement.lang = i18n.locale;
}

export function storedLocale() {
  let setting: string | undefined;
  try {
    setting = JSON.parse(localStorage.getItem("settings") || "{}").language;
  } catch {}
  return resolveLocale(setting);
}

export function initI18n() {
  return setLocale(storedLocale());
}

function lookup(
  messages: unknown,
  key: string,
): string | PluralMessage | undefined {
  let value = messages;
  for (const part of key.split(".")) {
    if (!value || typeof value !== "object") return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "other" in value) {
    return value as PluralMessage;
  }
  return undefined;
}

const pluralRules = new Map<string, Intl.PluralRules>();

function pluralCategory(locale: string, count: number) {
  let rules = pluralRules.get(locale);
  if (!rules) {
    rules = new Intl.PluralRules(locale);
    pluralRules.set(locale, rules);
  }
  return rules.select(count);
}

export function t(key: MessageKey, params?: MessageParams): string {
  const value = lookup(i18n.messages, key) ?? lookup(en, key) ?? key;
  const text =
    typeof value === "string"
      ? value
      : (value[pluralCategory(i18n.locale, Number(params?.count ?? 0))] ??
        value.other);
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
