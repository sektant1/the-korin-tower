import "katex/dist/katex.min.css";
import { Avatar, GuestAvatar } from "@/components/Avatar";
import { AchievementNotifier, Toaster } from "@/components/Toaster";
import { RuntimeWarmup } from "@/components/RuntimeWarmup";
import { listUnseen, syncAchievementsQuietly } from "@/lib/achievements-server";
import "./globals.css";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { HTML_LANG } from "@/i18n/config";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Press_Start_2P } from "next/font/google";
import Link from "next/link";
import { AccountProvider, type AccountData } from "@/components/Account";
import {
  SanityToggle,
  SettingsApplier,
  StarTrail,
  VisitCounter,
} from "@/components/ClientEffects";
import { KonamiCode } from "@/components/PortalWidgets";
import { ShenlongGame } from "@/components/ShenlongGame";
import { FloorNav, TowerPlayer, TowerProvider } from "@/components/Tower";
import { getTowerData } from "@/lib/tower-server";
import { Gif } from "@/components/Gif";
import { MobileMenu } from "@/components/MobileMenu";
import { GIFS } from "@/lib/gifs";
import { ButtonWall, Difficulty, BallDivider } from "@/components/Retro";
import { getMural } from "@/lib/editorial-server";
import { formatDay } from "@/lib/biblioteca/kinds";
import { getDaily } from "@/lib/daily";
import { getProgressSummary, hallOfFame } from "@/lib/progress";
import { DAILY_BONUS } from "@/lib/scoring";
import { logout } from "@/app/entrar/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import type { Settings } from "@/lib/client/store";
import { captionOf, getFanart } from "@/lib/fanart";

// Tudo lê o banco em tempo de requisição (nada é pré-renderizado no build).
export const dynamic = "force-dynamic";

const pixel = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-pixel",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: { default: "The Korin Tower", template: "%s :: The Korin Tower" },
    description: t("description"),
    icons: { icon: GIFS.sphere.src },
    alternates: { types: { "application/rss+xml": "/feed.xml" } },
  };
}

/** Esfera do Dragão em CSS no lugar de um "O" do logo (sem texto dentro: a base dela é a das letras). */
function LogoBall() {
  return <span className="logo-ball" />;
}


const MENU = [
  { href: "/", key: "home" },
  { href: "/desafios", key: "tower" },
  { href: "/trilhas", key: "tracks" },
  { href: "/biblioteca", key: "library" },
  { href: "/compilador", key: "compiler" },
  { href: "/cli", key: "cli" },
  { href: "/hall-da-fama", key: "hallOfFame" },
  { href: "/galeria", key: "gallery" },
  { href: "/guestbook", key: "guestbook" },
  { href: "/sobre", key: "about" },
  { href: "/config", key: "options" },
] as const;

async function loadAccount(): Promise<AccountData | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const [summary, row] = await Promise.all([
    getProgressSummary(user.id),
    prisma.user.findUnique({
      where: { id: user.id },
      select: { settings: true, avatar: true, achievementsSyncedAt: true },
    }),
  ]);
  // Conta de antes das conquistas: a primeira conferência registra tudo sem toast.
  if (row && row.achievementsSyncedAt === null) await syncAchievementsQuietly(user.id);
  return {
    username: user.username,
    isAdmin: user.isAdmin,
    points: summary.points,
    progress: summary.map,
    settings: (row?.settings ?? null) as Partial<Settings> | null,
    avatar: row?.avatar ?? null,
    unseen: await listUnseen(user.id),
  };
}

// Aplica o Modo Sanidade antes da primeira pintura (evita um flash de animação).
const EARLY = `try{var s=JSON.parse(localStorage.getItem('korin:settings')||'{}');document.documentElement.dataset.sanity=s.sanity?'on':'off'}catch(e){}`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [tower, fanart, account, daily, top, locale, t, tn, mural] = await Promise.all([
    getTowerData(),
    getFanart(),
    loadAccount(),
    getDaily(),
    hallOfFame(3),
    getLocale(),
    getTranslations("layout"),
    getTranslations("nav"),
    getMural(),
  ]);
  const menu = [
    ...MENU.map((m) => ({ href: m.href, label: tn(m.key) })),
    account
      ? { href: "/conta", label: tn("account") }
      : { href: "/entrar", label: tn("signIn") },
    ...(account?.isAdmin ? [{ href: "/admin", label: tn("admin") }] : []),
  ];
  const sideArt = fanart.gallery.length
    ? fanart.gallery[Math.floor(Math.random() * fanart.gallery.length)]
    : null;

  return (
    <html
      lang={HTML_LANG[locale]}
      className={pixel.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY }} />
        {/* C, C++ e Rust rodam no Compiler Explorer: conexão aberta antes do primeiro :run. */}
        <link rel="preconnect" href="https://godbolt.org" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://cdn.jsdelivr.net" />
      </head>
      <body>
        <NextIntlClientProvider>
        <AccountProvider account={account}>
          <TowerProvider data={tower}>
            <a href="#conteudo" className="skip-link">
              {t("skipToContent")}
            </a>
            <SettingsApplier />
            <StarTrail />
            <KonamiCode />
            <ShenlongGame />
            <Toaster />
            <AchievementNotifier />
            <RuntimeWarmup />

            {/* Cabeçalho: logo em Saiyan Sans (esferas no lugar dos "O") e o subtítulo, sobre o
                cenário em pixel art de public/header-portal.svg. */}
            <header className="site-header">
              <Link href="/" className="site-logo" aria-label={t("logoLabel")}>
                <span className="site-logo-the" aria-hidden="true">
                  THE
                </span>
                <span className="flame site-logo-text" aria-hidden="true">
                  K<LogoBall />
                  RIN T<LogoBall />
                  WER
                </span>
              </Link>
              <p className="site-slogan">{t("slogan")}</p>
              <LanguageSwitch />
            </header>

            <MobileMenu items={menu} />

            <div className="frame">
              <nav className="sidebar" aria-label={t("mainNav")}>
                <div className="side-box">
                  <h2 className="side-title">{t("menu")}</h2>
                  <ul className="nav-list">
                    {menu.map((item) => (
                      <li key={item.href}>
                        <Link href={item.href}>{item.label}</Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="side-box">
                  <h2 className="side-title">{t("floors")}</h2>
                  <FloorNav />
                </div>
              </nav>

              <main id="conteudo" className="content" tabIndex={-1}>
                {children}
              </main>

              {/* Direita: o jogador e o que muda todo dia. A esquerda fica só com navegação. */}
              <aside
                className="sidebar sidebar-right"
                aria-label={t("rightSide")}
              >
                <div className="side-box">
                  <h2 className="side-title">{t("player")}</h2>
                  {account ? (
                    <Link href="/conta#avatar" className="p1-avatar-link" title={t("changeAvatar")}>
                      <Avatar id={account.avatar} size="lg" className="p1-avatar" />
                    </Link>
                  ) : (
                    <GuestAvatar size="lg" className="p1-avatar" />
                  )}
                  <p className="p1-name">
                    {account ? account.username : t("guest")}
                  </p>
                  <TowerPlayer />
                  {account ? (
                    <form action={logout} className="side-action">
                      <button type="submit" className="btn98 small">
                        {tn("signOut")}
                      </button>
                    </form>
                  ) : (
                    <p className="side-action">
                      <Link href="/entrar" className="btn98 small">
                        {tn("signIn")}
                      </Link>
                    </p>
                  )}
                </div>

                {daily && (
                  <div className="side-box">
                    <h2 className="side-title">{t("daily")}</h2>
                    <p className="side-daily-title">
                      <Link href={`/desafio/${daily.slug}`}>{daily.title}</Link>
                    </p>
                    <p className="side-daily-meta">
                      <Difficulty level={daily.difficulty} />{" "}
                      <span>{t("dailyBonus", { percent: DAILY_BONUS * 100 })}</span>
                    </p>
                    <p className="side-action">
                      <Link
                        href={`/desafio/${daily.slug}`}
                        className="btn98 small play"
                        aria-label={t("playDaily", { title: daily.title })}
                      >
                        {t("play")}{" "}
                        <span className="arrow" aria-hidden="true">
                          ►
                        </span>
                      </Link>
                    </p>
                  </div>
                )}

                <div className="side-box">
                  <h2 className="side-title">{t("top3")}</h2>
                  {top.length === 0 ? (
                    <p className="side-empty">{t("nobodyYet")}</p>
                  ) : (
                    <ol className="side-top">
                      {top.map((e, i) => (
                        <li
                          key={e.username}
                          className={
                            account?.username === e.username ? "me" : undefined
                          }
                        >
                          <span className="side-top-rank">{i + 1}</span>
                          <Link href={`/jogador/${e.username}`} className="side-top-name">
                            <Avatar id={e.avatar} size="xs" />
                            {e.username}
                          </Link>
                          <span className="side-top-pts">{e.points}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                  <p className="side-action">
                    <Link href="/hall-da-fama" className="small">
                      {tn("hallOfFame")}
                    </Link>
                  </p>
                </div>

                {sideArt && (
                  <div className="side-box">
                    <h2 className="side-title">{t("gallery")}</h2>
                    <Link href="/galeria" className="side-art">
                      {/* eslint-disable-next-line @next/next/no-img-element -- GIF animado do dono do site */}
                      <img src={sideArt} alt={captionOf(sideArt)} />
                    </Link>
                  </div>
                )}

                <div className="side-box">
                  <h2 className="side-title">{t("buttons")}</h2>
                  <ButtonWall
                    className="side-buttons"
                    kinds={[
                      "dbz-amazing",
                      "vegeta-alliance",
                      "vim",
                      "cpp",
                      "powered-by-asm",
                      "gnu-linux",
                      "cli",
                      "rss-feed",
                      "any-browser",
                      "8-bit",
                    ]}
                  />
                </div>

                <div className="side-box side-misc">
                  <VisitCounter />
                  <SanityToggle />
                </div>
              </aside>
            </div>

            <footer className="site-footer">
              <BallDivider />
              <div className="webring" aria-label="Webring">
                <Link href="/sobre">{t("previous")}</Link>
                <span>
                  <Gif gif={GIFS.sphere} height={16} /> {t("webring")}{" "}
                  <Gif gif={GIFS.sphere} height={16} />
                </span>
                <Link href="/aleatorio">{t("random")}</Link>
                <Link href="/desafios">{t("next")}</Link>
              </div>
              <ButtonWall
                kinds={[
                  "korin",
                  "guest-book",
                  "netscape-now",
                  "made-with-notepad",
                  "best-viewed-800x600",
                  "web-rings",
                  "y2k-neocities",
                  "open-eyes",
                  "ki",
                ]}
              />
              <p className="best-viewed">
                {t("updatedOn", { date: mural[0] ? formatDay(mural[0].date, locale) : "" })} // Best viewed in Netscape
                Navigator 4.0 at 800x600 // © 1998–{new Date().getFullYear()}{" "}
                The Korin Tower //{" "}
                <Link href="/sobre#botao">{t("linkHere")}</Link> //{" "}
                <a href="#conteudo">{t("top")}</a>
              </p>
            </footer>
          </TowerProvider>
        </AccountProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
