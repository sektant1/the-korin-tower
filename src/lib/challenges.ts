import "server-only";
import { prisma } from "@/lib/db";
import { challengeTr, getLocale, localizeCategory, localizeChallenge } from "@/i18n/server";
import type { ChallengeKind, Checker, LanguageId } from "@/lib/languages";

// Os campos Json do Prisma chegam como `JsonValue`; aqui ficam tipados.
export interface ChallengeSummary {
  slug: string;
  title: string;
  categoryId: string;
  difficulty: number;
  floor: number;
  tags: string[];
  kind: ChallengeKind;
  languages: LanguageId[];
  createdAt: Date;
}

const summarySelect = {
  slug: true,
  title: true,
  categoryId: true,
  difficulty: true,
  floor: true,
  tags: true,
  kind: true,
  languages: true,
  createdAt: true,
} as const;

type SummaryRow = { [K in keyof typeof summarySelect]: unknown } & { translations: { title: string }[] };

function toSummary(r: SummaryRow): ChallengeSummary {
  const s = localizeChallenge(r as unknown as ChallengeSummary & { translations: { title: string }[] });
  return {
    ...s,
    tags: r.tags as string[],
    languages: r.languages as LanguageId[],
  };
}

export async function listCategories() {
  const locale = await getLocale();
  const cats = await prisma.category.findMany({
    orderBy: { order: "asc" },
    include: { _count: { select: { challenges: true } } },
  });
  return cats.map(({ _count, ...c }) => ({ ...localizeCategory(c, locale), count: _count.challenges }));
}

export async function getCategory(id: string) {
  const c = await prisma.category.findUnique({ where: { id } });
  return c ? localizeCategory(c, await getLocale()) : null;
}

async function summaryQuery() {
  return { ...summarySelect, translations: challengeTr(await getLocale(), "title") };
}

export async function listChallenges(categoryId?: string): Promise<ChallengeSummary[]> {
  const rows = await prisma.challenge.findMany({
    where: categoryId ? { categoryId } : undefined,
    orderBy: [{ category: { order: "asc" } }, { order: "asc" }, { difficulty: "asc" }, { title: "asc" }],
    select: await summaryQuery(),
  });
  return rows.map(toSummary);
}

export async function latestChallenges(n: number): Promise<ChallengeSummary[]> {
  const rows = await prisma.challenge.findMany({ orderBy: { createdAt: "desc" }, take: n, select: await summaryQuery() });
  return rows.map(toSummary);
}

/** Desafio completo no idioma da requisição (título, enunciado, notas, dicas e categoria). */
export async function getChallenge(slug: string) {
  const locale = await getLocale();
  const row = await prisma.challenge.findUnique({
    where: { slug },
    include: {
      category: true,
      tests: { orderBy: [{ hidden: "asc" }, { order: "asc" }] },
      translations: challengeTr(locale, "title", "statement", "notes", "hints"),
    },
  });
  if (!row) return null;
  const c = { ...localizeChallenge(row), category: localizeCategory(row.category, locale) };
  return {
    ...c,
    kind: c.kind as ChallengeKind,
    tags: c.tags as string[],
    hints: c.hints as string[],
    languages: c.languages as LanguageId[],
    templates: c.templates as Partial<Record<LanguageId, string>>,
    solutions: c.solutions as Partial<Record<LanguageId, string>>,
    drivers: c.drivers as Partial<Record<LanguageId, string>>,
    checker: c.checker as unknown as Checker,
  };
}

export type FullChallenge = NonNullable<Awaited<ReturnType<typeof getChallenge>>>;
