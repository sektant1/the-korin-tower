import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProgressBadge } from "@/components/ClientEffects";
import { Difficulty, PageBanner, Window } from "@/components/Retro";
import { TrackNext, TrackProgress } from "@/components/TrackProgress";
import { getTrack } from "@/lib/tracks";
import { PAGE_SCENES } from "@/lib/scenes";
import { TRACKS_ENABLED } from "@/lib/features";
import { TracksUnderConstruction } from "@/components/TracksUnderConstruction";
import { getTranslations } from "next-intl/server";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return { title: (await getTrack((await params).id))?.title ?? (await getTranslations("tracks"))("fallbackTitle") };
}

export default async function TrackPage({ params }: Params) {
  if (!TRACKS_ENABLED) return <TracksUnderConstruction />;
  const [track, t] = await Promise.all([getTrack((await params).id), getTranslations("tracks")]);
  if (!track) notFound();

  return (
    <>
      <PageBanner
        title={track.title}
        image={PAGE_SCENES.detonado}
        kicker={t("kicker")}
        sub={track.description}
        stats={[
          {
            n: track.steps.length,
            label: t("statSteps", { n: track.steps.length }),
          },
        ]}
      />
      <Window title={`${track.title}.txt`}>
        <nav className="crumbs" aria-label={t("breadcrumbs")}>
          <Link href="/trilhas">{t("metaTitle")}</Link> » {track.title}
        </nav>
        <TrackProgress
          slugs={track.steps.filter((s) => s.scored).map((s) => s.slug)}
        />
        <TrackNext
          trackId={track.id}
          steps={track.steps.filter((s) => s.scored)}
        />
        <ol className="track-steps">
          {track.steps.map((s, i) => (
            <li key={s.slug}>
              <span className="floor-n">
                {t("stepN", { n: String(i + 1).padStart(2, "0") })}
              </span>
              <Link href={`/desafio/${s.slug}?trilha=${track.id}`}>
                {s.title}
              </Link>
              <span className="dim small">{s.categoryName}</span>
              <Difficulty level={s.difficulty} />
              {s.scored ? (
                <ProgressBadge slug={s.slug} />
              ) : (
                <span className="tag" title={t("freeTitle")}>
                  {t("free")}
                </span>
              )}
            </li>
          ))}
        </ol>
      </Window>
    </>
  );
}
