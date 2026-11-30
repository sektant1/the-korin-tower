import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageBanner, Window } from "@/components/Retro";
import { githubConfig } from "@/lib/auth/github";
import { getCurrentUser, safeNext } from "@/lib/auth/session";
import { LoginForm, RegisterForm } from "./AuthForms";
import { PAGE_SCENES } from "@/lib/scenes";
import { getTranslations } from "next-intl/server";
import { authError, isAuthErrorCode } from "@/lib/auth/errors";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("auth"))("metaTitle") };
}

type Props = {
  searchParams: Promise<{ next?: string; erro?: string; convite?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { next, erro, convite } = await searchParams;
  const target = safeNext(next);
  if (await getCurrentUser()) redirect(target);
  const github = githubConfig() !== null;
  const t = await getTranslations("auth");
  const errorText = isAuthErrorCode(erro) ? await authError(erro) : null;

  return (
    <>
      <PageBanner
        title={t("title")}
        image={PAGE_SCENES.entrar}
        lead={t("lead")}
        sub={t.rich("sub", { link: (chunks) => <Link href="/hall-da-fama">{chunks}</Link> })}
      />
      {errorText && (
        <p className="out-warn center" role="alert">
          (!) {errorText}
        </p>
      )}
      <div className="two-col">
        <Window title={t("loginWindow")}>
          <LoginForm next={target} />
          {github && (
            <p className="auth-alt">
              <a href="/api/auth/github" className="btn98">
                {t("github")}
              </a>
            </p>
          )}
        </Window>
        <Window title={t("registerWindow")}>
          <p className="dim small">{t("inviteOnly")}</p>
          <RegisterForm next={target} invite={convite ?? ""} />
          {github && (
            <form action="/api/auth/github" method="get" className="auth-alt">
              <label htmlFor="gh-invite" className="dim small">
                {t("githubInvite")}
              </label>
              <span className="auth-inline">
                <input
                  id="gh-invite"
                  name="invite"
                  className="input98"
                  defaultValue={convite ?? ""}
                  placeholder="KORIN-XXXX-XXXX"
                  required
                />
                <button type="submit" className="btn98">
                  GitHub
                </button>
              </span>
            </form>
          )}
        </Window>
      </div>
    </>
  );
}
