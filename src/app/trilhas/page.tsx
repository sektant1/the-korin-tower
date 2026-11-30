import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner, Window } from "@/components/Retro";
import { TracksUnderConstruction } from "@/components/TracksUnderConstruction";
import { TRACKS_ENABLED } from "@/lib/features";
import { TrackProgress } from "@/components/TrackProgress";
import { listTracks } from "@/lib/tracks";
import { PAGE_SCENES } from "@/lib/scenes";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("tracks"))("metaTitle") };
}

export default async function TracksPage() {
  if (!TRACKS_ENABLED) return <TracksUnderConstruction />;
  const [tracks, t] = await Promise.all([listTracks(), getTranslations("tracks")]);
  return (
    <>
      <PageBanner
        title={t("title")}
        image={PAGE_SCENES.detonados}
        lead={t("lead")}
        stats={[
          {
            n: tracks.length,
            label: t("statTracks", { n: tracks.length }),
          },
        ]}
      />
      {tracks.length === 0 && <p className="dim">{t("none")}</p>}
      {tracks.map((tr) => (
        <Window key={tr.id} title={`${tr.title}.txt`}>
          <h2 className="track-title">
            <Link href={`/trilhas/${tr.id}`}>{tr.title}</Link>
          </h2>
          <p>{tr.description}</p>
          <TrackProgress
            slugs={tr.steps.filter((s) => s.scored).map((s) => s.slug)}
          />
          <p>
            <Link href={`/trilhas/${tr.id}`} className="btn98 play">
              {t("open")}{" "}
              <span className="arrow" aria-hidden="true">
                ►
              </span>
            </Link>
          </p>
        </Window>
      ))}
    </>
  );
}
