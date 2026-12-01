"use server";
import { checkCredentials, hashPassword, verifyPassword } from "@/lib/auth/password";
import { getCurrentUser, startSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getTranslations } from "next-intl/server";
import { authError } from "@/lib/auth/errors";

const accountError = async (key: "sessionExpired" | "wrongPassword" | "unknownAvatar" | "avatarLocked") =>
  (await getTranslations("account.errors"))(key);

export type PasswordState = { error?: string; ok?: boolean } | undefined;

// Trocar (ou criar, para quem entrou só com GitHub) a senha. Derruba as outras sessões.
export async function changePassword(_prev: PasswordState, form: FormData): Promise<PasswordState> {
  const me = await getCurrentUser();
  if (!me) return { error: await accountError("sessionExpired") };
  const user = await prisma.user.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
  const current = form.get("current");
  const next = form.get("password");
  if (user?.passwordHash && (typeof current !== "string" || !(await verifyPassword(current, user.passwordHash)))) {
    return { error: await accountError("wrongPassword") };
  }
  const bad = checkCredentials(me.username, next);
  if (bad) return { error: await authError(bad) };
  if (next !== form.get("password2")) return { error: await authError("passwordsDiffer") };

  await prisma.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(next as string) } });
  await prisma.session.deleteMany({ where: { userId: me.id } });
  await startSession(me.id);
  return { ok: true };
}

// ---- Fase 6: tokens da CLI

import { revalidatePath } from "next/cache";
import { createApiToken, revokeApiToken } from "@/lib/auth/tokens";

export type TokenState = { error?: string; token?: string; name?: string } | undefined;

/** Cria um token e devolve o segredo em claro, uma única vez. */
export async function newApiToken(_prev: TokenState, form: FormData): Promise<TokenState> {
  const me = await getCurrentUser();
  if (!me) return { error: await accountError("sessionExpired") };
  const name = form.get("name");
  const r = await createApiToken(me.id, typeof name === "string" ? name : "");
  if ("error" in r) return { error: (await getTranslations("account.errors"))(r.error, { max: r.max }) };
  revalidatePath("/conta");
  return { token: r.token, name: String(name).trim() };
}

export async function dropApiToken(form: FormData) {
  const me = await getCurrentUser();
  const id = form.get("id");
  if (!me || typeof id !== "string") return;
  await revokeApiToken(me.id, id);
  revalidatePath("/conta");
}

// ---- Avatar de perfil

import { refresh } from "next/cache";
import { listUnlocked } from "@/lib/achievements-server";
import { AVATARS, isAvatarUnlocked } from "@/lib/avatars";

export type AvatarState = { error?: string; ok?: string } | undefined;

/** Equipa um avatar. Confere no servidor se ele está liberado: o formulário não basta. */
export async function chooseAvatar(_prev: AvatarState, form: FormData): Promise<AvatarState> {
  const me = await getCurrentUser();
  if (!me) return { error: await accountError("sessionExpired") };
  const avatar = AVATARS.find((a) => a.id === form.get("avatar"));
  if (!avatar) return { error: await accountError("unknownAvatar") };
  const unlocked = new Set((await listUnlocked(me.id)).map((u) => u.id));
  if (!isAvatarUnlocked(avatar, { achievements: unlocked, isAdmin: me.isAdmin })) return { error: await accountError("avatarLocked") };
  await prisma.user.update({ where: { id: me.id }, data: { avatar: avatar.id } });
  refresh(); // o avatar novo aparece no layout (caixa PLAYER) sem recarregar a página
  return { ok: avatar.id };
}
