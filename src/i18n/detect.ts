// Escolha do idioma de uma requisição. Função pura (testável sem Next).
//
// Ordem:
//   1. cookie `korin-lang` (o visitante escolheu no botão);
//   2. país do IP, quando o host informa (Vercel, Cloudflare): Brasil -> pt, resto -> en;
//   3. Accept-Language do navegador: o primeiro idioma suportado, por peso (q);
//   4. pt.
import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";

/** Cabeçalhos de geolocalização que os hosts mais comuns preenchem. */
export const COUNTRY_HEADERS = ["x-vercel-ip-country", "cf-ipcountry", "x-country-code"] as const;

export interface LocaleSignals {
  cookie?: string | null;
  /** ISO 3166-1 alfa-2 (ex.: "BR", "US") */
  country?: string | null;
  acceptLanguage?: string | null;
}

/** "pt-BR,pt;q=0.9,en;q=0.8" -> ["pt-br", "pt", "en"], do mais para o menos preferido. */
export function parseAcceptLanguage(header: string): string[] {
  return header
    .split(",")
    .map((part, i) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), weight: Number.isFinite(weight) ? weight : 0, i };
    })
    .filter((l) => l.tag && l.tag !== "*" && l.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.i - b.i)
    .map((l) => l.tag);
}

function fromAcceptLanguage(header: string): Locale | null {
  for (const tag of parseAcceptLanguage(header)) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return null;
}

/** Códigos que não são país: IP desconhecido (XX), Tor (T1), rede privada. */
const UNKNOWN_COUNTRY = new Set(["", "XX", "T1", "A1", "A2", "O1", "EU", "AP"]);

export function detectLocale({ cookie, country, acceptLanguage }: LocaleSignals): Locale {
  if (isLocale(cookie)) return cookie;
  const cc = country?.trim().toUpperCase() ?? "";
  if (/^[A-Z]{2}$/.test(cc) && !UNKNOWN_COUNTRY.has(cc)) return cc === "BR" ? "pt" : "en";
  if (acceptLanguage) return fromAcceptLanguage(acceptLanguage) ?? "en";
  return DEFAULT_LOCALE;
}
