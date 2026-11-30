import type { Metadata } from "next";
import Link from "next/link";
import { Gif } from "@/components/Gif";
import { PostForm } from "@/components/PostForm";
import { PostList } from "@/components/PostList";
import { getAndarViews } from "@/lib/andares-server";
import { PageBanner, Window } from "@/components/Retro";
import { getCurrentUser } from "@/lib/auth/session";
import { GIFS } from "@/lib/gifs";
import { GUESTBOOK_MAX, GUESTBOOK_PAGE, listGuestbook } from "@/lib/social";
import { deleteGuestbookEntry, signGuestbook } from "./actions";
import { PAGE_SCENES } from "@/lib/scenes";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("guestbook"))("metaTitle") };
}

export default async function GuestbookPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const page = Math.max(0, (Number((await searchParams).p) || 1) - 1);
  const [me, t, andares] = await Promise.all([getCurrentUser(), getTranslations("guestbook"), getAndarViews()]);
  const { entries, total } = await listGuestbook(me, page);
  const pages = Math.max(1, Math.ceil(total / GUESTBOOK_PAGE));

  return (
    <>
      <PageBanner
        title={t("title")}
        image={PAGE_SCENES.guestbook}
        lead={t("lead")}
        stats={[{ n: total, label: t("statMessages", { n: total }) }]}
      />
      <Window title={t("signWindow")}>
        <p className="center">
          <Gif gif={GIFS.guestbookButton} alt="Guestbook" /> <Gif gif={GIFS.navCommunity} alt="Community" />
        </p>
        {me ? (
          <PostForm
            action={signGuestbook}
            label={t("yourMessage")}
            placeholder={t("placeholder")}
            max={GUESTBOOK_MAX}
            submit={t("submit")}
          />
        ) : (
          <p>{t.rich("signInToSign", { link: (chunks) => <Link href="/entrar?next=/guestbook">{chunks}</Link> })}</p>
        )}
      </Window>
      <Window title={t("messages", { n: total })}>
        <PostList posts={entries} onDelete={deleteGuestbookEntry} empty={t("empty")} andares={andares} />
        {pages > 1 && (
          <nav className="pager" aria-label={t("pages")}>
            {page > 0 && <Link href={`/guestbook?p=${page}`}>{t("newer")}</Link>}
            <span>{t("pageOf", { n: page + 1, total: pages })}</span>
            {page + 1 < pages && <Link href={`/guestbook?p=${page + 2}`}>{t("older")}</Link>}
          </nav>
        )}
      </Window>
    </>
  );
}
