import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocEnhancer, DocToc, KindBadge, ReadToggle, SeriesParts } from "@/components/Biblioteca";
import { Difficulty, Window } from "@/components/Retro";
import { challengeCards, getDocPage } from "@/lib/biblioteca";
import { formatDay } from "@/lib/biblioteca/kinds";
import { renderConteudo } from "@/lib/render";
import { sceneOf } from "@/lib/biblioteca/parse";
import { siteDay } from "@/lib/dates";
import { andarScene } from "@/lib/andares";
import { getAndarViews } from "@/lib/andares-server";
import { getLocale, getTranslations } from "next-intl/server";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const page = await getDocPage((await params).slug).catch(() => null);
  if (!page) return { title: (await getTranslations("library"))("metaTitle") };
  const { doc } = page;
  return {
    title: doc.title,
    description: doc.description || undefined,
    openGraph: { type: "article", title: doc.title, description: doc.description || undefined, publishedTime: doc.date, modifiedTime: doc.updated ?? undefined, tags: doc.tags },
  };
}

export default async function DocPage({ params }: Params) {
  const [page, t, andares, locale] = await Promise.all([
    getDocPage((await params).slug),
    getTranslations("library"),
    getAndarViews(),
    getLocale(),
  ]);
  if (!page) notFound();
  const { doc, series, index, prev, next, related } = page;
  const [{ html, toc }, challenges] = await Promise.all([renderConteudo(doc.body, { mode: { kind: "post" }, locale }), challengeCards(doc.challenges)]);
  const scheduled = !doc.draft && doc.date > siteDay();
  const hasToc = toc.length >= 2;
  const andar = andares[sceneOf(doc, series, andares.length) - 1];

  return (
    <>
      <DocEnhancer slug={doc.slug} bodyId="doc-body" endId="doc-fim" />
      <div className="doc-wrap">
      <div className={`doc-page ${hasToc ? "has-toc" : ""}`}>
        <article className="window98 doc-article" aria-labelledby="doc-title">
          <div className="title-bar">
            <span>{doc.slug}.md</span>
            <span className="title-buttons" aria-hidden="true">
              <span>_</span>
              <span>□</span>
              <span>×</span>
            </span>
          </div>
          <div className="window-body">
            <header className="floor-strip doc-scene" style={andarScene(andar)}>
              <p className="doc-kicker">
                <KindBadge kind={doc.kind} />
                {series && (
                  <span className="doc-part">
                    {t("partOf", { n: index + 1, total: series.docs.length })}
                  </span>
                )}
                {doc.draft && <span className="draft-badge">{t("draft")}</span>}
                {scheduled && <span className="draft-badge">{t("scheduled", { date: formatDay(doc.date, locale) })}</span>}
              </p>
              <h1 id="doc-title" className="doc-title">
                {doc.title}
              </h1>
              {doc.description && <p className="doc-desc">{doc.description}</p>}
              <span className="doc-scene-name" aria-hidden="true">
                {andar.nome}
              </span>
            </header>
            <nav className="crumbs" aria-label={t("breadcrumbs")}>
              <Link href="/biblioteca">{t("metaTitle")}</Link> »{" "}
              {series ? (
                <>
                  <Link href={`/biblioteca/serie/${series.id}`}>{series.title}</Link> »{" "}
                </>
              ) : (
                <>
                  <Link href={`/biblioteca?tipo=${doc.kind}`}>
                    <KindBadge kind={doc.kind} />
                  </Link>{" "}
                  »{" "}
                </>
              )}
              <span aria-current="page">{doc.title}</span>
            </nav>

            <div className="doc-head">
              <p className="doc-meta">
                <span>
                  <time dateTime={doc.date}>{formatDay(doc.date, locale)}</time>
                </span>
                {doc.updated && doc.updated !== doc.date && (
                  <span>
                    {t.rich("updatedOn", {
                      date: formatDay(doc.updated, locale),
                      time: (chunks) => <time dateTime={doc.updated!}>{chunks}</time>,
                    })}
                  </span>
                )}
                <span title={t("words", { n: doc.words })}>{t("readingTime", { min: doc.readingMin })}</span>
                {doc.level && (
                  <span>
                    {t("level")} <Difficulty level={doc.level} />
                  </span>
                )}
              </p>
              {doc.tags.length > 0 && (
                <p className="tags">
                  {doc.tags.map((tag) => (
                    <Link key={tag} href={`/biblioteca?tag=${encodeURIComponent(tag)}`} className="tag">
                      #{tag}
                    </Link>
                  ))}
                </p>
              )}
            </div>

            {series && (
              <details className="series-box" open={index === 0}>
                <summary>
                  {t.rich("seriesBox", { title: series.title, n: index + 1, total: series.docs.length, b: (chunks) => <b>{chunks}</b> })}
                </summary>
                <SeriesParts docs={series.docs} current={doc.slug} />
              </details>
            )}

            {hasToc && (
              <details className="toc-mobile">
                <summary>{t("toc", { n: toc.length })}</summary>
                <DocToc toc={toc} />
              </details>
            )}

            <div id="doc-body" className="markdown doc-body" dangerouslySetInnerHTML={{ __html: html }} />
            <div id="doc-fim" aria-hidden="true" />

            {challenges.length > 0 && (
              <section className="practice" aria-labelledby="pratique">
                <h2 id="pratique" className="practice-title">
                  {t("practice")}
                </h2>
                <ul className="practice-list">
                  {challenges.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/desafio/${c.slug}`}>{c.title}</Link> <Difficulty level={c.difficulty} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="doc-actions">
              <ReadToggle slug={doc.slug} />
              <a href="#doc-title" className="small">
                {t("top")}
              </a>
            </div>

            {(prev || next) && (
              <nav className="doc-pager" aria-label={t("seriesParts")}>
                {prev ? (
                  <Link href={`/biblioteca/${prev.slug}`} className="pager-card prev">
                    <small>{t("prevPart", { n: index })}</small>
                    <span>{prev.title}</span>
                  </Link>
                ) : (
                  <span />
                )}
                {next ? (
                  <Link href={`/biblioteca/${next.slug}`} className="pager-card next">
                    <small>{t("nextPart", { n: index + 2 })}</small>
                    <span>{next.title}</span>
                  </Link>
                ) : (
                  <Link href={`/biblioteca/serie/${series!.id}`} className="pager-card next">
                    <small>{t("endOfSeries")}</small>
                    <span>{t("backTo", { title: series!.title })}</span>
                  </Link>
                )}
              </nav>
            )}
          </div>
        </article>

        {hasToc && (
          <aside className="doc-aside" aria-label={t("tocLabel")}>
            <Window title={t("tocFile")}>
              <DocToc toc={toc} />
            </Window>
          </aside>
        )}
      </div>
      </div>

      {related.length > 0 && (
        <Window title={t("relatedFile")}>
          <ul className="related-list">
            {related.map((d) => (
              <li key={d.slug}>
                <KindBadge kind={d.kind} /> <Link href={`/biblioteca/${d.slug}`}>{d.title}</Link>
                {d.description && <span className="dim small"> — {d.description}</span>}
              </li>
            ))}
          </ul>
        </Window>
      )}
    </>
  );
}
