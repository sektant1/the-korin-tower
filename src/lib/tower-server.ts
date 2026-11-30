import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { getDaily } from "@/lib/daily";
import { getAndarViews } from "@/lib/andares-server";
import type { ChallengeKind } from "@/lib/languages";
import type { TowerData } from "@/lib/tower";
import { TRACKS_ENABLED } from "@/lib/features";
import { challengeTr, getLocale, localizeCategory, localizeChallenge, localizeTrack } from "@/i18n/server";

/** Manifesto da torre: tudo que as regras de progressão precisam, memoizado por requisição. */
export const getTowerData = cache(async (): Promise<TowerData> => {
  const locale = await getLocale();
  const [challenges, tracks, daily, andares] = await Promise.all([
    prisma.challenge.findMany({
      orderBy: [{ category: { order: "asc" } }, { order: "asc" }, { difficulty: "asc" }, { title: "asc" }],
      select: {
        slug: true,
        title: true,
        difficulty: true,
        floor: true,
        kind: true,
        categoryId: true,
        category: { select: { name: true, translations: true } },
        translations: challengeTr(locale, "title"),
      },
    }),
    TRACKS_ENABLED ? prisma.track.findMany({ orderBy: { order: "asc" }, select: { id: true, title: true, steps: true, translations: true } }) : [],
    getDaily(),
    getAndarViews(),
  ]);
  return {
    challenges: challenges.map(localizeChallenge).map((c) => ({
      slug: c.slug,
      title: c.title,
      difficulty: c.difficulty,
      floor: c.floor,
      kind: c.kind as ChallengeKind,
      categoryId: c.categoryId,
      categoryName: localizeCategory(c.category, locale).name,
    })),
    tracks: tracks.map((t) => ({ id: t.id, title: localizeTrack(t, locale).title, steps: t.steps as string[] })),
    daily: daily?.slug ?? null,
    andares,
  };
});
