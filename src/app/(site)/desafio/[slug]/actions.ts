"use server";
import { refresh, revalidatePath } from "next/cache";
import { syncAchievementsQuietly } from "@/lib/achievements-server";
import type { PostState } from "@/components/PostForm";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getTranslations } from "next-intl/server";
import { checkPost } from "@/lib/posting";
import { COMMENT_MAX } from "@/lib/social";

export async function addComment(_prev: PostState, form: FormData): Promise<PostState> {
  const me = await getCurrentUser();
  const t = await getTranslations("posting");
  if (!me) return { error: t("signInToComment") };
  const slug = form.get("slug");
  const challenge = typeof slug === "string" ? await prisma.challenge.findUnique({ where: { slug }, select: { id: true } }) : null;
  if (!challenge) return { error: t("challengeNotFound") };
  const post = await checkPost(me.id, form.get("text"), COMMENT_MAX);
  if ("error" in post) return post;
  await prisma.comment.create({ data: { challengeId: challenge.id, userId: me.id, body: post.text } });
  // Conquista nova: refresh() traz o layout de volta com o aviso pendente (toast).
  if ((await syncAchievementsQuietly(me.id)).length) refresh();
  revalidatePath(`/desafio/${slug}`);
  return { ok: Date.now() };
}

/** O autor apaga o próprio comentário; admin apaga qualquer um. */
export async function deleteComment(id: string) {
  const me = await getCurrentUser();
  if (!me) return;
  const where = me.isAdmin ? { id } : { id, userId: me.id };
  const found = await prisma.comment.findFirst({ where, select: { challenge: { select: { slug: true } } } });
  if (!found) return;
  await prisma.comment.deleteMany({ where });
  revalidatePath(`/desafio/${found.challenge.slug}`);
}
