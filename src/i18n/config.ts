// Idiomas do site. Português é a língua de origem (todo conteúdo nasce em pt);
// inglês é a tradução. Sem prefixo na URL: o idioma vem do cookie ou é detectado.
export const LOCALES = ["pt", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "pt";

/** Escolha explícita do visitante (botão de idioma). Vale um ano. */
export const LOCALE_COOKIE = "korin-lang";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Valor do atributo `lang` do <html> e de `Intl`. */
export const HTML_LANG: Record<Locale, string> = { pt: "pt-BR", en: "en" };

export const LOCALE_LABEL: Record<Locale, string> = { pt: "Português", en: "English" };

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}
