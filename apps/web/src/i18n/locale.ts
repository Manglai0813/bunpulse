export const supportedLocales = ["ja", "en"] as const;

export type Locale = (typeof supportedLocales)[number];

export const defaultLocale: Locale = "ja";
export const localeStorageKey = "bunpulse.locale";

export const parseLocale = (value: unknown): Locale =>
  value === "ja" || value === "en" ? value : defaultLocale;
