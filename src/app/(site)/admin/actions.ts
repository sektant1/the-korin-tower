"use server";
// Toda Server Function aqui é um endpoint público: cada uma confere admin por conta própria.
import { revalidatePath } from "next/cache";
import { createInvite } from "@/lib/auth/invites";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export async function createInviteAction(form: FormData) {
  const me = await requireAdmin();
  const days = Number(form.get("days"));
  await createInvite({ isAdmin: form.get("isAdmin") === "on", createdById: me.id, days: days > 0 ? days : undefined });
  revalidatePath("/admin");
}

export async function revokeInvite(code: string) {
  await requireAdmin();
  await prisma.invite.deleteMany({ where: { code, usedById: null } });
  revalidatePath("/admin");
}

export async function setAdmin(userId: string, isAdmin: boolean) {
  const me = await requireAdmin();
  if (userId === me.id) return; // não dá para se rebaixar (evita ficar sem admin)
  await prisma.user.update({ where: { id: userId }, data: { isAdmin } });
  if (!isAdmin) await prisma.session.deleteMany({ where: { userId } });
  revalidatePath("/admin");
}

export async function deleteUser(userId: string, form: FormData) {
  const me = await requireAdmin();
  if (userId === me.id || form.get("confirm") !== "on") return;
  await prisma.user.delete({ where: { id: userId } }); // cascata: sessões, progresso, rascunhos
  revalidatePath("/admin");
  revalidatePath("/hall-da-fama");
}
