import "server-only";
// Mensagens de erro de login/cadastro no idioma da requisição.
import { getTranslations } from "next-intl/server";
import type { Messages } from "next-intl";
import { PASSWORD_MIN } from "./password";

export type AuthErrorCode = keyof Messages["auth"]["errors"];

export function isAuthErrorCode(v: unknown): v is AuthErrorCode {
  return typeof v === "string" && /^[a-zA-Z]+$/.test(v) && v in AUTH_ERROR_CODES;
}
// Lista fixa (não a do catálogo carregado): o ?erro= da URL só aceita estes.
const AUTH_ERROR_CODES: Record<AuthErrorCode, true> = {
  tooManyAttempts: true,
  fillBoth: true,
  wrongCredentials: true,
  needInvite: true,
  passwordsDiffer: true,
  badUsername: true,
  passwordShort: true,
  passwordLong: true,
  usernameTaken: true,
  adminExists: true,
  invalidInvite: true,
  inviteUsed: true,
  githubExpired: true,
  githubFailed: true,
  githubNoAccount: true,
};

export async function authError(code: AuthErrorCode, seconds = 0): Promise<string> {
  const t = await getTranslations("auth.errors");
  if (code === "tooManyAttempts") return t(code, { seconds });
  if (code === "passwordShort") return t(code, { min: PASSWORD_MIN });
  return t(code);
}
