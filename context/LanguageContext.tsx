"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import es from "../locales/es.json";
import en from "../locales/en.json";
import pt from "../locales/pt.json";

export type Locale = "es" | "en" | "pt";

const LOCALES: Record<Locale, Record<string, unknown>> = { es, en, pt };
const STORAGE_KEY = "kard_locale";

function getNestedValue(obj: Record<string, unknown>, path: string): string {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return path;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "string" ? current : path;
}

interface LanguageContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "es",
  setLocale: () => {},
  t: (key) => key,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("es");

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (stored && stored in LOCALES) setLocaleState(stored);
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    localStorage.setItem(STORAGE_KEY, l);
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>): string => {
      const dict = LOCALES[locale] as Record<string, unknown>;
      let str = getNestedValue(dict, key);
      if (str === key) {
        // fallback to Spanish
        str = getNestedValue(LOCALES.es as Record<string, unknown>, key);
      }
      if (vars) {
        str = str.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
      }
      return str;
    },
    [locale]
  );

  return (
    <LanguageContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function useT() {
  return useContext(LanguageContext).t;
}
