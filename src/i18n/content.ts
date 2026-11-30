// Conteúdo traduzido guardado no banco (coluna `translations`).
// Português fica nas colunas normais; cada idioma traz só o que foi traduzido,
// e o que faltar cai no português. Puro: usado pelo loader, pelo seed e pelas páginas.
import type { Locale } from "./config";

export type Translations<T> = Partial<Record<Exclude<Locale, "pt">, Partial<T>>>;

export interface ChallengeText {
  title: string;
  statement: string;
  notes: string | null;
  hints: string[];
}

export interface CategoryText {
  name: string;
  description: string;
}

export interface TrackText {
  title: string;
  description: string;
}

/** Os campos de `base` sobrescritos pela tradução de `locale`, quando existir. */
export function localize<T extends object, K extends keyof T>(
  base: T,
  translations: unknown,
  locale: Locale,
  fields: readonly K[],
): T {
  if (locale === "pt" || !translations || typeof translations !== "object") return base;
  const tr = (translations as Record<string, unknown>)[locale];
  if (!tr || typeof tr !== "object") return base;
  const out = { ...base };
  for (const f of fields) {
    const v = (tr as Record<string, unknown>)[f as string];
    if (v !== undefined && v !== null && v !== "") out[f] = v as T[K];
  }
  return out;
}

/**
 * Aplica a linha de ChallengeTranslation (já filtrada pelo idioma) sobre o desafio em pt.
 * `notes` traduzida ausente não apaga as notas: o pt continua aparecendo.
 */
export function withChallengeTranslation<T extends { title: string }>(
  base: T,
  rows: readonly Partial<ChallengeText>[] | undefined,
): T {
  const tr = rows?.[0];
  if (!tr) return base;
  const out: Record<string, unknown> = { ...base };
  for (const f of ["title", "statement", "notes", "hints"] as const) {
    const v = tr[f];
    if (f in base && v !== undefined && v !== null && v !== "") out[f] = v;
  }
  return out as T;
}
export const CATEGORY_TEXT_FIELDS = ["name", "description"] as const;
export const TRACK_TEXT_FIELDS = ["title", "description"] as const;
