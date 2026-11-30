import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import type React from "react";
import type { Post } from "@/lib/social";
import { andarScene, type AndarView } from "@/lib/andares";
import { Avatar } from "./Avatar";
import { UserText } from "./UserText";

/** Cor estável por jogador: o mesmo nome sempre ganha o mesmo matiz (claro o bastante para o fundo escuro). */
function authorHash(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return h;
}

/** Cenário do cabeçalho: um dos andares da torre, também fixo por jogador. */
const authorScene = (name: string, andares: AndarView[]) => (andares.length ? andarScene(andares[authorHash(name) % andares.length]) : undefined);


/** Recados do guestbook e comentários: mesmo cartão, com botão de apagar para o autor e para admins. */
export function PostList({
  posts,
  onDelete,
  empty,
  andares,
}: {
  posts: Post[];
  onDelete(id: string): Promise<void>;
  empty: string;
  /** andares do Registro: o cenário do cabeçalho de cada recado */
  andares: AndarView[];
}) {
  const t = useTranslations("posts");
  const format = useFormatter();
  if (!posts.length) return <p className="dim">{empty}</p>;
  return (
    <ul className="posts">
      {posts.map((p) => (
        <li key={p.id} className="post" style={{ "--post-hue": authorHash(p.username) % 360 } as React.CSSProperties}>
          <div className="post-head" style={authorScene(p.username, andares)}>
            <Avatar id={p.avatar} size="sm" className="post-avatar" />
            <Link href={`/jogador/${p.username}`} className="post-author">
              {p.username}
            </Link>
            <time dateTime={p.createdAt.toISOString()}>{format.dateTime(p.createdAt, { dateStyle: "short", timeStyle: "short" })}</time>
            {p.mine && (
              <form action={onDelete.bind(null, p.id)}>
                <button type="submit" className="btn98 small" aria-label={t("deleteLabel", { name: p.username })}>
                  {t("delete")}
                </button>
              </form>
            )}
          </div>
          <UserText text={p.text} />
        </li>
      ))}
    </ul>
  );
}
