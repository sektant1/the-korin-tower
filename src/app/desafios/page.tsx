import type { Metadata } from "next";
import Link from "next/link";
import { ChallengeList } from "@/components/ChallengeList";
import { PageBanner, UnderConstruction } from "@/components/Retro";
import { FloorHeading } from "@/components/Tower";
import { listCategories, listChallenges } from "@/lib/challenges";
import { floorOf } from "@/lib/tower";
import { getAndarViews } from "@/lib/andares-server";
import { PAGE_SCENES } from "@/lib/scenes";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("nav"))("tower") };
}

type Props = { searchParams: Promise<{ sala?: string }> };

// A torre inteira, andar por andar. `?sala=<categoria>` filtra por tema.
export default async function ChallengesPage({ searchParams }: Props) {
  const { sala } = await searchParams;
  const [categories, all, t, andares] = await Promise.all([
    listCategories(),
    listChallenges(),
    getTranslations("challenges"),
    getAndarViews(),
  ]);
  const names = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const active = categories.find((c) => c.id === sala) ?? null;
  const challenges = active
    ? all.filter((c) => c.categoryId === active.id)
    : all;

  return (
    <>
      <PageBanner
        title={t("bannerTitle")}
        image={PAGE_SCENES.torre}
        focus="center 30%"
        lead={t("lead")}
        stats={[
          { n: all.length, label: t("statChallenges") },
          { n: andares.length, label: t("statFloors") },
          { n: categories.length, label: t("statThemes") },
        ]}
      >
        <p className="page-banner-extra">
          <Link href="/aleatorio">{t("random")}</Link>
        </p>
      </PageBanner>
      <nav className="chips" aria-label={t("filterLabel")}>
        <Link href="/desafios" className={active ? "chip" : "chip on"}>
          {t("all")}
        </Link>
        {categories
          .filter((c) => c.count > 0)
          .map((c) => (
            <Link
              key={c.id}
              href={`/desafios?sala=${c.id}`}
              className={active?.id === c.id ? "chip on" : "chip"}
            >
              {c.name} <span className="count">{c.count}</span>
            </Link>
          ))}
      </nav>
      {active && <p className="center dim small">{active.description}</p>}

      {andares.map(({ n }) => {
        const items = challenges.filter((c) => floorOf(c) === n);
        if (active && items.length === 0) return null;
        return (
          <section
            key={n}
            className="floor-section"
            aria-labelledby={`andar-${n}`}
          >
            <FloorHeading n={n} />
            {items.length > 0 ? (
              <ChallengeList items={items} categoryNames={names} />
            ) : (
              <UnderConstruction />
            )}
          </section>
        );
      })}
    </>
  );
}
