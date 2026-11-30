import type { Metadata } from "next";
import { Avatar } from "@/components/Avatar";
import Link from "next/link";
import { Gif } from "@/components/Gif";
import { GIFS } from "@/lib/gifs";
import { Blink, PageBanner } from "@/components/Retro";
import { getCurrentUser } from "@/lib/auth/session";
import { hallOfFame } from "@/lib/progress";
import { DAILY_BONUS, HINT_PENALTY } from "@/lib/scoring";
import { PAGE_SCENES } from "@/lib/scenes";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("hallOfFame"))("metaTitle") };
}

const SIZE = 10;
const ordinal = (n: number) =>
  `${n}${n === 1 ? "ST" : n === 2 ? "ND" : n === 3 ? "RD" : "TH"}`;

export default async function HallOfFamePage() {
  const [entries, me, t] = await Promise.all([hallOfFame(SIZE), getCurrentUser(), getTranslations("hallOfFame")]);
  const rows = [
    ...entries,
    ...Array.from({ length: Math.max(0, 5 - entries.length) }, () => null),
  ];

  return (
    <>
      <PageBanner
        title="HALL OF FAME"
        image={PAGE_SCENES.hallDaFama}
        focus="center 40%"
        kicker={t("kicker")}
        lead={t("lead", { n: SIZE })}
        stats={[{ n: entries.length, label: t("statPlayers", { n: entries.length }) }]}
      />
      {/* Campeão no centro; de um lado quem treina, do outro o rival de braços cruzados. */}
      <div className="arena" aria-hidden="true">
        <Gif gif={GIFS.powerUp} height={110} className="arena-left" />
        <Gif gif={GIFS.gokuWon} height={130} className="arena-champion" />
        <Gif gif={GIFS.vegeta} height={110} className="arena-right" />
      </div>
      <div className="highscores">
        <p className="hs-title">
          <Blink>HIGH SCORES</Blink>
        </p>
        <table className="hs-table">
          <thead>
            <tr>
              <th scope="col">RANK</th>
              <th scope="col">SCORE</th>
              <th scope="col">NAME</th>
              <th scope="col">STAGES</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e, i) => (
              <tr
                key={i}
                className={
                  e && e.username === me?.username ? "hs-me" : undefined
                }
              >
                <td>{ordinal(i + 1)}</td>
                <td>{String(e?.points ?? 0).padStart(6, "0")}</td>
                <td>
                  {e ? (
                    <Link href={`/jogador/${e.username}`} className="hs-name">
                      <Avatar id={e.avatar} size="xs" />
                      {e.username.toUpperCase()}
                    </Link>
                  ) : (
                    "---"
                  )}
                </td>
                <td>{e?.solved ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hs-foot">
          {entries.length === 0
            ? t("nobody")
            : me
              ? t("keepClimbing")
              : t("signInToAppear")}
        </p>
      </div>
      <p className="center dim small">
        {t("rules", { hint: HINT_PENALTY * 100, daily: DAILY_BONUS * 100 })}{" "}
        {!me && t.rich("signInLink", { link: (chunks) => <Link href="/entrar?next=/hall-da-fama">{chunks}</Link> })}
      </p>
    </>
  );
}
