import "server-only";
// Validação comum de recados e comentários, com a mensagem de erro no idioma de quem escreve.
import { getTranslations } from "next-intl/server";
import { postingLimit } from "@/lib/social";
import { cleanUserText } from "@/lib/user-text";

/** Texto pronto para salvar, ou o erro já traduzido. */
export async function checkPost(userId: string, raw: unknown, max: number): Promise<{ text: string } | { error: string }> {
  const t = await getTranslations("posting");
  const clean = cleanUserText(raw, max);
  if (!clean.ok) {
    const e = clean.error;
    return { error: e.code === "tooLong" ? t("tooLong", { length: e.length, max: e.max }) : t(e.code) };
  }
  const wait = await postingLimit(userId);
  if (wait) return { error: t("slowDown", { seconds: wait }) };
  return { text: clean.text };
}
