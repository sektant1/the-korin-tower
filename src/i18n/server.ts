import "server-only";
// Ajuda as consultas ao banco a trazerem o conteúdo no idioma da requisição.
import { getLocale } from "next-intl/server";
import type { Locale } from "./config";
import { CATEGORY_TEXT_FIELDS, localize, TRACK_TEXT_FIELDS, withChallengeTranslation } from "./content";

export { getLocale };

/**
 * Seleção da tradução de um desafio para um `select`/`include` do Prisma.
 * Traz só os campos pedidos da linha do idioma. Em pt não há linha (o pt mora no Challenge),
 * então a lista volta vazia e o original fica.
 */
export function challengeTr<const F extends "title" | "statement" | "notes" | "hints">(locale: Locale, ...fields: F[]) {
  return {
    where: { locale },
    select: Object.fromEntries(fields.map((f) => [f, true])) as { [K in F]: true },
  };
}

/** Desafio (ou resumo) com o título/enunciado do idioma, a partir da relação `translations`. */
export function localizeChallenge<T extends { title: string; translations?: unknown }>(row: T): Omit<T, "translations"> {
  const { translations, ...rest } = row;
  return withChallengeTranslation(rest as Omit<T, "translations"> & { title: string }, translations as never);
}

export function localizeCategory<T extends { name: string; description?: string; translations?: unknown }>(row: T, locale: Locale) {
  const { translations, ...rest } = row;
  return localize(rest, translations, locale, CATEGORY_TEXT_FIELDS.filter((f) => f in rest) as (keyof typeof rest)[]);
}

export function localizeTrack<T extends { title: string; description?: string; translations?: unknown }>(row: T, locale: Locale) {
  const { translations, ...rest } = row;
  return localize(rest, translations, locale, TRACK_TEXT_FIELDS.filter((f) => f in rest) as (keyof typeof rest)[]);
}
