import { type ReactNode, createContext, useCallback, useMemo, useState } from "react";
import { type Locale, defaultLocale, localeStorageKey, parseLocale } from "./locale";
import { type Messages, messagesByLocale } from "./messages";

export type I18nContextValue = {
  locale: Locale;
  messages: Messages;
  setLocale: (locale: Locale) => void;
};

export const I18nContext = createContext<I18nContextValue | null>(null);

export const readStoredLocale = () => {
  if (typeof window === "undefined") return defaultLocale;

  return parseLocale(window.localStorage.getItem(localeStorageKey));
};

export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const [locale, setLocaleState] = useState<Locale>(() => readStoredLocale());

  const setLocale = useCallback((nextLocale: Locale) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(localeStorageKey, nextLocale);
    }

    setLocaleState(nextLocale);
  }, []);

  const value = useMemo(
    () => ({
      locale,
      messages: messagesByLocale[locale],
      setLocale,
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};
