"use server";
import { refresh, revalidatePath } from "next/cache";
import { syncAchievementsQuietly } from "@/lib/achievements-server";
import type { PostState } from "@/components/PostForm";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getTranslations } from "next-intl/server";
import { checkPost } from "@/lib/posting";
import { GUESTBOOK_MAX } from "@/lib/social";

export async function signGuestbook(_prev: PostState, form: FormData): Promise<PostState> {
  const me = await getCurrentUser();
  if (!me) return { error: (await getTranslations("posting"))("signInToSign") };
  const post = await checkPost(me.id, form.get("text"), GUESTBOOK_MAX);
  if ("error" in post) return post;
  await prisma.guestbookEntry.create({ data: { userId: me.id, message: post.text } });
  // Conquista nova: refresh() traz o layout de volta com o aviso pendente (toast).
  if ((await syncAchievementsQuietly(me.id)).length) refresh();
  revalidatePath("/guestbook");
  return { ok: Date.now() };
}

/** O autor apaga o próprio recado; admin apaga qualquer um. */
export async function deleteGuestbookEntry(id: string) {
  const me = await getCurrentUser();
  if (!me) return;
  await prisma.guestbookEntry.deleteMany({ where: me.isAdmin ? { id } : { id, userId: me.id } });
  revalidatePath("/guestbook");
}
