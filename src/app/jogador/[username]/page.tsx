import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { achievementCount, AchievementShelf } from "@/components/Achievements";
import { Avatar } from "@/components/Avatar";
import {
  Difficulty,
  PageBanner,
  Window,
  arcade,
} from "@/components/Retro";
import { normalizeUsername } from "@/lib/auth/password";
import { getPlayerProfile } from "@/lib/profile";
import { getAndarViews } from "@/lib/andares-server";
import { PAGE_SCENES } from "@/lib/scenes";
import { getFormatter, getTranslations } from "next-intl/server";

type Params = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return { title: (await getTranslations("player"))("metaTitle", { name: (await params).username }) };
}

// Perfil público (Fase 5): avatar, pontos, sequência, conquistas e desafios resolvidos. Nunca mostra código.
export default async function PlayerPage({ params }: Params) {
  const [profile, t, ta, format, andares] = await Promise.all([
    getPlayerProfile(normalizeUsername((await params).username)),
    getTranslations("player"),
    getTranslations("account"),
    getFormatter(),
    getAndarViews(),
  ]);
  const day = (d: Date) => format.dateTime(d, { dateStyle: "short" });
  if (!profile) notFound();
  const count = achievementCount(profile.achievements);

  return (
    <>
      <PageBanner
        title={arcade(profile.username.toUpperCase())}
        image={PAGE_SCENES.jogador}
        kicker={t("kicker")}
        stats={[
          { n: profile.points, label: t("statPoints") },
          { n: profile.solved.length, label: t("statSolved", { n: profile.solved.length }) },
          { n: count.got, label: t("statAchievements", { n: count.got }) },
        ]}
      />
      <div className="account-grid">
        <Window title={t("profile")}>
          <div className="profile-head">
            <Avatar id={profile.avatar} size="lg" />
          </div>
          <dl className="stats98">
            <dt>{t("floor")}</dt>
            <dd>{t("floorOf", { n: profile.floorsOpen, total: andares.length })}</dd>
            <dt>{ta("streak")}</dt>
            <dd>{ta("streakValue", { n: profile.streak.current, best: profile.streak.best })}</dd>
            <dt>{ta("since")}</dt>
            <dd>{day(profile.createdAt)}</dd>
          </dl>
          <div className="profile-actions">
            <Link href="/hall-da-fama">{t("viewHall")}</Link>
          </div>
        </Window>
        <Window title={ta("achievements", { got: count.got, total: count.total })}>
          <AchievementShelf unlocked={profile.achievements} floorsTotal={andares.length} />
        </Window>
      </div>
      <Window title={t("solvedWindow")}>
        {profile.solved.length === 0 ? (
          <p className="dim">{t("noneSolved")}</p>
        ) : (
          <div className="table-scroll">
            <table className="table98">
              <thead>
                <tr>
                  <th scope="col">{t("colChallenge")}</th>
                  <th scope="col">{t("colDifficulty")}</th>
                  <th scope="col">{t("colPoints")}</th>
                  <th scope="col">{t("colWhen")}</th>
                </tr>
              </thead>
              <tbody>
                {profile.solved.map((s) => (
                  <tr key={s.slug}>
                    <td>
                      <Link href={`/desafio/${s.slug}`}>{s.title}</Link>
                    </td>
                    <td>
                      <Difficulty level={s.difficulty} />
                    </td>
                    <td className="num">
                      {s.points}
                      {s.dailyBonus && (
                        <span title={t("dailyBonus")}> ★</span>
                      )}
                    </td>
                    <td>
                      {s.solvedAt ? day(s.solvedAt) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Window>
    </>
  );
}
