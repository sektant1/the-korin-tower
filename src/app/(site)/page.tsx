import Link from "next/link";
import { Gif } from "@/components/Gif";
import { GIFS } from "@/lib/gifs";
import { getFanart } from "@/lib/fanart";
import { Marquee, BallDivider, Window } from "@/components/Retro";
import { TRACKS_ENABLED } from "@/lib/features";
import { ContinueCard, FloorBackdrop, TowerMap } from "@/components/Tower";
import { NEED_PER_FLOOR } from "@/lib/tower";
import { TrackProgress } from "@/components/TrackProgress";
import { latestChallenges } from "@/lib/challenges";
import { getDaily } from "@/lib/daily";
import { renderConteudo } from "@/lib/render";
import { listTracks } from "@/lib/tracks";
import { getFatos, getMural } from "@/lib/editorial-server";
import { getLocale, getTranslations } from "next-intl/server";
import { formatDay } from "@/lib/biblioteca/kinds";

export default async function Home() {
  const [latest, daily, tracks, { mascot }, locale, t, mural, fatos] = await Promise.all([
    latestChallenges(3),
    getDaily(),
    listTracks(),
    getFanart(),
    getLocale(),
    getTranslations("home"),
    getMural(),
    getFatos(),
  ]);
  const source = fatos[Math.floor(Math.random() * fatos.length)]?.[locale];
  const fact = source ? (await renderConteudo(source, { mode: { kind: "enunciado" }, locale })).html : null;

  return (
    <>
      <Marquee label={t("news")}>
        {latest.map((c) => (
          <span key={c.slug}>
            <Gif gif={GIFS.sphere} height={18} className="marquee-gif" />{" "}
            {t("newChallenge", { title: c.title })} &nbsp;&nbsp;&nbsp;
          </span>
        ))}
        {daily && (
          <span>
            <Gif gif={GIFS.sphere} height={18} className="marquee-gif" />{" "}
            {t("dailyChallenge", { title: daily.title })} &nbsp;&nbsp;&nbsp;
          </span>
        )}
      </Marquee>

      <section className="hero">
        <FloorBackdrop />
        {mascot && (
          // eslint-disable-next-line @next/next/no-img-element -- GIF animado do dono do site
          <img src={mascot} alt="" className="hero-mascot" />
        )}
        <div className="hero-stage">
          <Gif gif={GIFS.gokuElectric} height={170} className="hero-fighter" />
          <ContinueCard />
          <Gif gif={GIFS.piccolo} height={170} className="hero-fighter" />
        </div>
      </section>

      <BallDivider />

      {fact && <Window title={t("factWindow")} className="fact-window">
        <div className="fact markdown" dangerouslySetInnerHTML={{ __html: fact }} />
      </Window>}

      {/* Mapa e mural lado a lado, com a mesma altura: o mapa define a linha e o mural rola por dentro. */}
      <div className="home-grid">
        <div className="home-news">
          <Window title={t("newsWindow")} className="news-window">
            <ul className="news">
              {mural.map((n, k) => (
                <li key={k}>
                  <p className="news-head">
                    <span className="news-date">{formatDay(n.date, locale)}</span>
                    {k === 0 && <span className="new-badge">NEW!</span>}
                  </p>
                  <p className="news-text">{n.text[locale]}</p>
                </li>
              ))}
            </ul>
          </Window>
        </div>

        <Window title={t("mapWindow")} className="map-window">
          <p className="dim small">{t("mapHint", { need: NEED_PER_FLOOR })}</p>
          <TowerMap />
        </Window>
      </div>

      {TRACKS_ENABLED && (
        <Window title={t("tracksWindow")}>
          <p className="dim small">{t("tracksHint")}</p>
          <ul className="track-list">
            {tracks.map((t) => (
              <li key={t.id}>
                <Link href={`/trilhas/${t.id}`}>{t.title}</Link>
                <TrackProgress slugs={t.steps.filter((s) => s.scored).map((s) => s.slug)} />
              </li>
            ))}
          </ul>
        </Window>
      )}
    </>
  );
}
