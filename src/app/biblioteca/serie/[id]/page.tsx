import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocRow, SeriesNext, SeriesProgress } from "@/components/Biblioteca";
import { FlameTitle, Window } from "@/components/Retro";
import { getSeries } from "@/lib/biblioteca";
import { seriesScene } from "@/lib/biblioteca/parse";
import { andarScene } from "@/lib/andares";
import { getAndarViews } from "@/lib/andares-server";
import { getTranslations } from "next-intl/server";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const s = await getSeries((await params).id).catch(() => null);
  return { title: s?.title ?? (await getTranslations("library"))("seriesFallback"), description: s?.description || undefined };
}

export default async function SeriesPage({ params }: Params) {
  const [s, t, andares] = await Promise.all([getSeries((await params).id), getTranslations("library"), getAndarViews()]);
  if (!s) notFound();
  const andar = andares[seriesScene(s, andares.length) - 1];
  const minutes = s.docs.reduce((n, d) => n + d.readingMin, 0);

  return (
    <>
      <FlameTitle>{t("seriesHeading")}</FlameTitle>
      <Window title={`vol${String(s.order + 1).padStart(2, "0")}.dir`}>
        <header className="floor-strip doc-scene" style={andarScene(andar)}>
          <p className="doc-kicker">
            <span className="doc-part">{t("volSeries", { n: String(s.order + 1).padStart(2, "0") })}</span>
          </p>
          <h2 className="doc-title">{s.title}</h2>
          {s.description && <p className="doc-desc">{s.description}</p>}
          <span className="doc-scene-name" aria-hidden="true">
            {andar.nome}
          </span>
        </header>
        <nav className="crumbs" aria-label={t("breadcrumbs")}>
          <Link href="/biblioteca">{t("metaTitle")}</Link> » <span aria-current="page">{s.title}</span>
        </nav>
        <p className="dim small">
          {t("parts", { n: s.docs.length })} · {t("totalReading", { min: minutes })}
        </p>
        <SeriesProgress slugs={s.docs.map((d) => d.slug)} />
        <SeriesNext docs={s.docs} />
        <ul className="doc-list">
          {s.docs.map((d, i) => (
            <DocRow key={d.slug} doc={d} partLabel={t("partN", { n: String(i + 1).padStart(2, "0") })} />
          ))}
        </ul>
      </Window>
    </>
  );
}
