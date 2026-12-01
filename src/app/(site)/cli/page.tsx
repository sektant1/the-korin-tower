import type { Metadata } from "next";
import Link from "next/link";
import { PageBanner, Window } from "@/components/Retro";
import { getCurrentUser } from "@/lib/auth/session";
import { siteUrl } from "@/lib/site-url";
import { PAGE_SCENES } from "@/lib/scenes";
import { getTranslations } from "next-intl/server";

export const metadata: Metadata = { title: "CLI (korin)" };

type CmdKey = "next" | "status" | "list" | "tracks" | "daily" | "pick" | "run" | "test" | "submit" | "push" | "hint" | "open" | "doctor" | "update";
const COMMANDS: [string, CmdKey][] = [
  ["korin next [--pick]", "next"],
  ["korin status", "status"],
  ["korin list [-a andar] [-c cat] [--todo]", "list"],
  ["korin tracks", "tracks"],
  ["korin daily [--pick]", "daily"],
  ["korin pick slug [-l ling] [-d pasta]", "pick"],
  ["korin run [-i entrada]", "run"],
  ["korin test [--local]", "test"],
  ["korin submit", "submit"],
  ["korin push", "push"],
  ["korin hint · solution · giveup", "hint"],
  ["korin open · show", "open"],
  ["korin doctor", "doctor"],
  ["korin update", "update"],
];

// Fase 6: a CLI é um único arquivo Node servido pelo próprio site em /cli/korin.mjs.
export default async function CliPage() {
  const [url, me, t] = await Promise.all([siteUrl(), getCurrentUser(), getTranslations("cli")]);
  const code = (chunks: React.ReactNode) => <code>{chunks}</code>;
  const dl = `${url}/cli/korin.mjs`;
  return (
    <>
      <PageBanner
        title="KORIN CLI"
        image={PAGE_SCENES.cli}
        lead={t("lead")}
        sub={t("sub")}
      />
      <div className="two-col">
        <Window title={t("installFile")}>
          <p className="small">{t("linuxMac")}</p>
          <pre className="code-block">
            <code>{`curl -fsSL ${url}/install.sh | bash`}</code>
          </pre>
          <p className="small">{t("windows")}</p>
          <pre className="code-block">
            <code>{`irm ${url}/install.ps1 | iex`}</code>
          </pre>
          <p className="small dim">
            {t.rich("installerNote", { code, manual: `curl -fsSL ${dl} -o korin && chmod +x korin` })}
          </p>
          <ol className="cli-steps">
            <li>
              {t.rich("step1", { link: (chunks) => <Link href={me ? "/conta" : "/entrar?next=/conta"}>{chunks}</Link> })}
              <pre className="code-block">
                <code>{`korin login`}</code>
              </pre>
            </li>
            <li>
              {t("step2")}
              <pre className="code-block">
                <code>{`korin next --pick
cd fizzbuzz && vim main.c
korin test
korin submit`}</code>
              </pre>
            </li>
          </ol>
          <p className="small dim">
            {t.rich("tokenNote", { code })}
          </p>
        </Window>
        <Window title={t("commandsFile")}>
          <table className="table98">
            <tbody>
              {COMMANDS.map(([cmd, what]) => (
                <tr key={cmd}>
                  <td>
                    <code>{cmd}</code>
                  </td>
                  <td>{t(`cmd.${what}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small dim">
            {t.rich("leetcode", { link: (chunks) => <Link href="/categoria/leetcode">{chunks}</Link> })}
          </p>
        </Window>
      </div>
    </>
  );
}
