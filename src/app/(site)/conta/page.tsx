import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/(site)/entrar/actions";
import { PageBanner, Window } from "@/components/Retro";
import { githubConfig } from "@/lib/auth/github";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { achievementCount, AchievementShelf } from "@/components/Achievements";
import { Avatar } from "@/components/Avatar";
import { AVATARS, DEFAULT_AVATAR_ID, isAvatarUnlocked, unlockHint } from "@/lib/avatars";
import { AvatarDialog } from "./AvatarDialog";
import { getPlayerProfile } from "@/lib/profile";
import { getProgressSummary } from "@/lib/progress";
import { listApiTokens } from "@/lib/auth/tokens";
import { getAndarViews } from "@/lib/andares-server";
import { siteUrl } from "@/lib/site-url";
import { dropApiToken } from "./actions";
import { PasswordForm } from "./PasswordForm";
import { TokenForm } from "./TokenForm";
import { PAGE_SCENES } from "@/lib/scenes";
import { getFormatter, getTranslations } from "next-intl/server";
import type { AchievementKey } from "@/lib/achievements";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("account"))("metaTitle") };
}

export default async function AccountPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/entrar?next=/conta");
  const [user, summary, profile, tokens, t, ta, format, andares] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: me.id },
      select: { passwordHash: true, githubId: true, createdAt: true },
    }),
    getProgressSummary(me.id),
    getPlayerProfile(me.username),
    listApiTokens(me.id),
    getTranslations("account"),
    getTranslations("achievements"),
    getFormatter(),
    getAndarViews(),
  ]);
  const day = (d: Date) => format.dateTime(d, { dateStyle: "short" });
  const solved = Object.values(summary.map).filter(
    (s) => s === "solved",
  ).length;
  const gaveUp = Object.values(summary.map).filter(
    (s) => s === "gaveup",
  ).length;
  const unlocked = profile?.achievements ?? [];
  const count = achievementCount(unlocked);
  const owned = { achievements: new Set(unlocked.map((u) => u.id)), isAdmin: me.isAdmin };
  const avatarOptions = AVATARS.map((a) => {
    const open = isAvatarUnlocked(a, owned);
    const hint = unlockHint(a);
    const how =
      hint.kind === "achievement"
        ? t("hint.achievement", { name: ta(`items.${hint.id as AchievementKey}.name`) })
        : hint.kind === "free"
          ? ""
          : t(`hint.${hint.kind}`);
    return { id: a.id, name: a.name, unlocked: open, how: open ? undefined : how };
  });

  return (
    <>
      <PageBanner
        title={t("title")}
        image={PAGE_SCENES.conta}
        focus="center 40%"
        kicker={t("kicker")}
        lead={me.username}
        stats={[
          { n: summary.points, label: t("statPoints") },
          { n: solved, label: t("statSolved", { n: solved }) },
          { n: profile?.floorsOpen ?? 1, label: t("statFloors", { n: andares.length }) },
        ]}
      >
        <p className="page-banner-extra">
          <Link href={`/jogador/${me.username}`}>{t("publicProfile")}</Link>
        </p>
      </PageBanner>
      <div className="account-grid">
        <Window title={t("profile")}>
          <div className="profile-head">
            <AvatarDialog options={avatarOptions} current={profile?.avatar ?? DEFAULT_AVATAR_ID}>
              <Avatar id={profile?.avatar} size="lg" />
            </AvatarDialog>
          </div>
          <dl className="stats98">
            <dt>{t("streak")}</dt>
            <dd>{t("streakValue", { n: profile?.streak.current ?? 0, best: profile?.streak.best ?? 0 })}</dd>
            <dt>{t("gaveUp")}</dt>
            <dd>{gaveUp}</dd>
            <dt>{t("since")}</dt>
            <dd>{day(user.createdAt)}</dd>
            <dt>{t("github")}</dt>
            <dd>
              {user.githubId ? (
                t("githubLinked")
              ) : githubConfig() ? (
                <a href="/api/auth/github" className="btn98 small">
                  {t("linkGithub")}
                </a>
              ) : (
                t("githubOff")
              )}
            </dd>
          </dl>
          <div className="profile-actions">
            {me.isAdmin && <Link href="/admin">{t("adminPanel")}</Link>}
            <form action={logout}>
              <button type="submit" className="btn98">
                {t("signOut")}
              </button>
            </form>
          </div>
        </Window>
        <Window title={t("achievements", { got: count.got, total: count.total })}>
          <AchievementShelf unlocked={unlocked} floorsTotal={andares.length} />
        </Window>
        <Window title={user.passwordHash ? t("changePassword") : t("createPassword")}>
          {!user.passwordHash && <p className="dim small">{t("githubOnly")}</p>}
          <PasswordForm hasPassword={!!user.passwordHash} />
        </Window>
        <Window title={t("tokens")}>
          <p className="small">{t.rich("tokensIntro", { link: (chunks) => <Link href="/cli">{chunks}</Link> })}</p>
          {tokens.length > 0 && (
            <table className="table98 tokens-table">
              <thead>
                <tr>
                  <th>{t("tokenName")}</th>
                  <th>{t("tokenPrefix")}</th>
                  <th>{t("tokenCreated")}</th>
                  <th>{t("tokenLastUsed")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((tk) => (
                  <tr key={tk.id}>
                    <td>{tk.name}</td>
                    <td>
                      <code>{tk.prefix}…</code>
                    </td>
                    <td>{day(tk.createdAt)}</td>
                    <td>{tk.lastUsedAt ? day(tk.lastUsedAt) : t("never")}</td>
                    <td>
                      <form action={dropApiToken}>
                        <input type="hidden" name="id" value={tk.id} />
                        <button type="submit" className="btn98 small">
                          {t("revoke")}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <TokenForm loginUrl={await siteUrl()} />
        </Window>
      </div>
    </>
  );
}
