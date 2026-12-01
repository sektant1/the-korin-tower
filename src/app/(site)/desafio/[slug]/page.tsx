import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostForm } from "@/components/PostForm";
import { PostList } from "@/components/PostList";
import { getAndarViews } from "@/lib/andares-server";
import { Difficulty } from "@/components/Retro";
import { ChallengeGate, FloorStrip, TrackBar } from "@/components/Tower";
import { getTrack } from "@/lib/tracks";
import { floorOf } from "@/lib/tower";
import { ChallengeWorkspace } from "@/components/workspace/ChallengeWorkspace";
import { SplitColumns } from "@/components/workspace/SplitColumns";
import { getCurrentUser } from "@/lib/auth/session";
import { docsForChallenge } from "@/lib/biblioteca";
import { getTranslations } from "next-intl/server";
import { getChallenge } from "@/lib/challenges";
import { getDaily } from "@/lib/daily";
import { LANGUAGES, languageList } from "@/lib/languages";
import { renderConteudo } from "@/lib/render";
import { getChallengeProgress } from "@/lib/progress";
import { getRecords, type RecordRow } from "@/lib/records";
import { DAILY_BONUS } from "@/lib/scoring";
import { COMMENT_MAX, listComments } from "@/lib/social";
import { addComment, deleteComment } from "./actions";

type Params = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ trilha?: string }>;
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const c = await getChallenge((await params).slug);
  return { title: c?.title ?? (await getTranslations("challenge"))("fallbackTitle") };
}

const clip = (s: string, empty: string) =>
  s.length > 1500 ? s.slice(0, 1500) + "\n…" : s || empty;

async function RecordTable({
  title,
  unit,
  rows,
}: {
  title: string;
  unit: string;
  rows: RecordRow[];
}) {
  const t = await getTranslations("challenge");
  return (
    <table className="table98 records">
      <caption>{title}</caption>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r.username}>
            <td className="num">{t("rank", { n: i + 1 })}</td>
            <td>
              <Link href={`/jogador/${r.username}`}>{r.username}</Link>
            </td>
            <td>{LANGUAGES[r.language].label}</td>
            <td className="num">
              {r.value} {unit}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function ChallengePage({ params, searchParams }: Params) {
  const [{ slug }, { trilha }] = await Promise.all([params, searchParams]);
  const c = await getChallenge(slug);
  if (!c) notFound();

  const [user, t, tk, andares] = await Promise.all([getCurrentUser(), getTranslations("challenge"), getTranslations("docKinds"), getAndarViews()]);
  const [statement, notes, saved, comments, records, daily, track, reading] =
    await Promise.all([
      renderConteudo(c.statement, { mode: { kind: "enunciado", slug: c.slug } }).then((r) => r.html),
      c.notes ? renderConteudo(c.notes, { mode: { kind: "enunciado", slug: c.slug } }).then((r) => r.html) : null,
      user ? getChallengeProgress(user.id, c.id) : null,
      listComments(user, c.id),
      c.kind === "stdio" ? getRecords(c.id) : null,
      getDaily(),
      trilha ? getTrack(trilha) : null,
      docsForChallenge(c.slug),
    ]);
  const inTrack = track?.steps.some((st) => st.slug === c.slug) ? track : null;
  const isDaily = daily?.challengeId === c.id;
  const publicTests = c.tests.filter((t) => !t.hidden);
  const hiddenCount = c.tests.length - publicTests.length;

  const statementPane = (
    <article className="statement window98" aria-labelledby="ch-title">
      <div className="title-bar">
        <span>{t("statementWindow")}</span>
      </div>
      <div className="window-body">
        <FloorStrip n={floorOf(c)} className="statement-scene" />
        <nav className="crumbs" aria-label={t("breadcrumbs")}>
          <Link href="/desafios">{t("tower")}</Link> »{" "}
          <Link href={`/desafios#andar-${floorOf(c)}`}>{t("floorN", { n: floorOf(c) })}</Link>{" "}
          »{" "}
          <Link href={`/desafios?sala=${c.category.id}`}>
            {c.category.name}
          </Link>
        </nav>
        {inTrack && <TrackBar trackId={inTrack.id} current={c.slug} />}
        {/* Só no celular: o enunciado fica empilhado acima do editor. */}
        <a href="#editor" className="btn98 small mobile-only">
          {t("goToEditor")}
        </a>
        <h1 id="ch-title" className="ch-title">
          {c.title}
        </h1>
        <p className="ch-meta">
          <Difficulty level={c.difficulty} /> ·{" "}
          {languageList(c.languages)}
          {c.kind === "stdio" && (
            <>
              {" "}
              · {c.timeLimitMs} ms · {c.memoryLimitMb} MB ·{" "}
              {t("publicTests", { n: publicTests.length })},{" "}
              {t("hiddenTests", { n: hiddenCount })}
            </>
          )}
        </p>
        <p className="tags">
          {c.tags.map((tag) => (
            <span key={tag} className="tag">
              #{tag}
            </span>
          ))}
        </p>
        {isDaily && (
          <p className="daily-flag">
            {t(user ? "dailyFlag" : "dailyFlagGuest", { percent: DAILY_BONUS * 100 })}
          </p>
        )}
        <div
          className="markdown"
          dangerouslySetInnerHTML={{ __html: statement }}
        />

        {publicTests.length > 0 && (
          <details className="samples" open>
            <summary>{t("examples", { n: publicTests.length })}</summary>
            {publicTests.map((test, i) => (
              <div key={test.id} className="sample">
                <div className="sample-head">
                  <b>{t("exampleN", { n: i + 1 })}</b>
                  <span className="dim">{test.name}</span>
                </div>
                <div className="io-label">{t("input")}</div>
                <pre className="sample-pre">{clip(test.input, t("empty"))}</pre>
                <div className="io-label">{t("expectedOutput")}</div>
                <pre className="sample-pre">{clip(test.expected, t("empty"))}</pre>
              </div>
            ))}
          </details>
        )}

        {reading.length > 0 && (
          <details className="teacher-notes">
            <summary>{t("reading", { n: reading.length })}</summary>
            <ul className="star-list">
              {reading.map((d) => (
                <li key={d.slug}>
                  <Link href={`/biblioteca/${d.slug}`}>{d.title}</Link>{" "}
                  <span className="dim small">
                    {t("readingMeta", { kind: tk(`${d.kind}.label`), min: d.readingMin })}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}

        {/* {notes && ( */}
        {/*   <details className="teacher-notes"> */}
        {/*     <summary>Notas do professor (spoiler)</summary> */}
        {/*     <div */}
        {/*       className="markdown" */}
        {/*       dangerouslySetInnerHTML={{ __html: notes }} */}
        {/*     /> */}
        {/*   </details> */}
        {/* )} */}

        {records && (
          <details className="teacher-notes">
            <summary>
              {t("records", {
                summary: records.shortest.length
                  ? t("shortestSummary", { bytes: records.shortest[0].value })
                  : t("nobodyYet"),
              })}
            </summary>
            {records.shortest.length === 0 ? (
              <p className="dim">{t("noRecords")}</p>
            ) : (
              <div className="sample-io">
                <RecordTable
                  title={t("shortest")}
                  unit="bytes"
                  rows={records.shortest}
                />
                {records.fastest.length > 0 && (
                  <RecordTable
                    title={t("fastest")}
                    unit="ms"
                    rows={records.fastest}
                  />
                )}
              </div>
            )}
            <p className="dim small">{t("recordsNote")}</p>
          </details>
        )}

        <details className="teacher-notes" id="comentarios">
          <summary>{t("comments", { n: comments.length })}</summary>
          <PostList
            posts={comments}
            onDelete={deleteComment}
            empty={t("noComments")}
            andares={andares}
          />
          {user ? (
            <PostForm
              action={addComment}
              hidden={{ slug: c.slug }}
              label={t("yourComment")}
              placeholder={t("commentPlaceholder")}
              max={COMMENT_MAX}
              submit={t("commentSubmit")}
            />
          ) : (
            <p>
              {t.rich("signInToComment", {
                link: (chunks) => <Link href={`/entrar?next=/desafio/${c.slug}`}>{chunks}</Link>,
              })}
            </p>
          )}
        </details>
      </div>
    </article>
  );

  return (
    <SplitColumns
      // enunciado | editor | saída em 1/3/1: 20% aqui, e o editor fica com 75% do resto
      storageKey="desafio-v2"
      initial={20}
      min={14}
      max={65}
      className="challenge-page"
      left={statementPane}
      right={
        <ChallengeGate slug={c.slug}>
          <ChallengeWorkspace
            // remonta ao trocar de desafio: estado do editor e rascunhos são por desafio
            key={c.slug}
            slug={c.slug}
            trackId={inTrack?.id ?? null}
            languages={c.languages}
            templates={c.templates}
            checker={c.checker}
            timeLimitMs={c.timeLimitMs}
            pythonDriver={c.drivers.python ?? null}
            hintsTotal={c.hints.length}
            hasSolution={Object.keys(c.solutions).length > 0}
            defaultStdin={publicTests[0]?.input ?? ""}
            publicTests={publicTests.map((t) => ({
              name: t.name,
              input: t.input,
              expected: t.expected,
              hidden: false,
            }))}
            saved={
              saved && {
                drafts: saved.drafts,
                hintsRevealed: saved.hintsRevealed,
              }
            }
          />
        </ChallengeGate>
      }
    />
  );
}
