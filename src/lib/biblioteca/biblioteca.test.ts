import assert from "node:assert/strict";
import { test } from "node:test";
import { loadLibrary } from "./load";
import { checkLibrary, countWords, DOC_TRANSLATION_RE, formatDay, DocError, groupSeries, headingsOf, isPublished, meta, parseDoc, parseDocTranslation, parseSeries, recentOrder, sceneOf, seriesScene, translateDoc } from "./parse";

const doc = (front: string, body = "Texto.") => `---\n${front}\n---\n${body}\n`;
const serie = (id: string, data: Record<string, unknown>) => parseSeries({ id, file: `conteudo/series/${id}.yml`, data });

test("parseDoc: padrões e slug a partir do caminho", () => {
  const d = parseDoc(doc("title: Olá\ndate: 2026-11-12"), "pasta/meu-post.md");
  assert.equal(d.slug, "meu-post");
  assert.equal(d.kind, "artigo");
  assert.equal(d.date, "2026-11-12");
  assert.equal(d.series, null);
  assert.deepEqual(d.tags, []);
  assert.equal(d.draft, false);
  assert.equal(parseDoc(doc("title: X\ndate: 2026-01-01"), "guia-x/index.md").slug, "guia-x");
  assert.equal(parseDoc(doc("title: X\ndate: 2026-01-01\nslug: outro"), "a.md").slug, "outro");
});

test("parseDoc: campos completos", () => {
  const d = parseDoc(
    doc("title: T\ndate: 2026-11-12\nupdated: 2026-11-20\nkind: tutorial\nseries: s1\npart: 2\ntags: [C, Ponteiros]\nlevel: 3\nchallenges: fizzbuzz\ndraft: true"),
    "t.md",
  );
  assert.equal(d.kind, "tutorial");
  assert.equal(d.part, 2);
  assert.deepEqual(d.tags, ["c", "ponteiros"]);
  assert.deepEqual(d.challenges, ["fizzbuzz"]);
  assert.equal(d.updated, "2026-11-20");
  assert.equal(d.level, 3);
  assert.equal(d.draft, true);
});

test("post trata campos opcionais vazios do Keystatic como ausentes", () => {
  const d = parseDoc(doc('title: T\ndate: 2026-11-12\nseries: ""\nscene: null\nchallenges: []'), "t.md");
  assert.equal(d.series, null);
  assert.equal(d.scene, null);
  assert.deepEqual(d.challenges, []);
});

test("parseDoc: erros de quem escreve", () => {
  assert.throws(() => parseDoc(doc("date: 2026-01-01"), "a.md"), /falta 'title'/);
  assert.throws(() => parseDoc(doc("title: A"), "a.md"), /falta 'date'/);
  assert.throws(() => parseDoc(doc("title: A\ndate: ontem"), "a.md"), /AAAA-MM-DD/);
  assert.throws(() => parseDoc(doc("title: A\ndate: 2026-01-01\nkind: receita"), "a.md"), /'kind'/);
  assert.throws(() => parseDoc(doc("title: A\ndate: 2026-01-01\npart: 0"), "a.md"), /'part'/);
  assert.throws(() => parseDoc(doc("title: A\ndate: 2026-01-01\nlevel: 9"), "a.md"), /'level'/);
  assert.throws(() => parseDoc(doc("title: A\ndate: 2026-01-01"), "Com Espaço.md"), /slug/);
});

test("checkLibrary: slug repetido, série inexistente e parte repetida", () => {
  const series = [serie("s1", { title: "Série 1" })];
  const a = parseDoc(doc("title: A\ndate: 2026-01-01\nseries: s1\npart: 1"), "a.md");
  const b = parseDoc(doc("title: B\ndate: 2026-01-01\nseries: s1\npart: 1"), "b.md");
  assert.throws(() => checkLibrary([a, b], series, 8), /duas partes 1/);
  assert.throws(() => checkLibrary([a, { ...b, slug: "a", part: 2 }], series, 8), /repetido/);
  assert.throws(() => checkLibrary([{ ...a, series: "nada" }], series, 8), DocError);
  checkLibrary([a, { ...b, part: 2 }], series, 8);
});

test("publicação, ordem e séries", () => {
  const mk = (f: string, file: string) => parseDoc(doc(f), file);
  const p1 = mk("title: P1\ndate: 2026-11-01\nseries: s\npart: 1", "p1.md");
  const p2 = mk("title: P2\ndate: 2026-11-10\nseries: s\npart: 2", "p2.md");
  const rascunho = mk("title: R\ndate: 2026-11-01\ndraft: true", "r.md");
  const futuro = mk("title: F\ndate: 2026-12-25", "f.md");
  assert.equal(isPublished(p1, "2026-11-12"), true);
  assert.equal(isPublished(rascunho, "2026-11-12"), false);
  assert.equal(isPublished(futuro, "2026-11-12"), false);
  assert.equal(isPublished(futuro, "2026-12-25"), true);
  assert.deepEqual([p1, p2].sort(recentOrder).map((d) => d.slug), ["p2", "p1"]);
  const vazia = serie("vazia", { title: "V" });
  const [s] = groupSeries([serie("s", { title: "S" }), vazia], [p2, p1]);
  assert.deepEqual(s.docs.map((d) => d.slug), ["p1", "p2"]);
  assert.equal(groupSeries([vazia], [p1]).length, 0);
});

test("countWords e headingsOf ignoram código", () => {
  assert.equal(countWords("uma duas três").words, 3);
  assert.equal(countWords("").readingMin, 1);
  assert.deepEqual(headingsOf("## Um\ntexto\n```sh\n## não\n```\n### Dois ##\n#### fora"), ["Um", "Dois"]);
});

test("sceneOf: frontmatter > série > level > slug, sempre 1..total", () => {
  const base = { scene: null, series: null, level: null, slug: "qualquer" };
  assert.equal(sceneOf({ ...base, scene: 6, series: "s", level: 2 }, null, 8), 6);
  assert.equal(sceneOf({ ...base, series: "s", level: 2 }, null, 8), seriesScene({ id: "s", scene: null }, 8));
  assert.equal(sceneOf({ ...base, series: "s" }, { id: "s", scene: 7 }, 8), 7);
  assert.equal(serie("s", { title: "S", scene: 4 }).scene, 4);
  assert.throws(() => serie("s", { title: "S", scene: 0 }), /'scene'/);
  assert.equal(sceneOf({ ...base, level: 2 }, null, 8), 2);
  for (const slug of ["a", "b", "ponteiros", "x-y-z"]) {
    const n = sceneOf({ ...base, slug }, null, 3);
    assert.ok(n >= 1 && n <= 3);
    assert.equal(sceneOf({ ...base, slug }, null, 3), n); // estável
  }
  assert.throws(() => parseDoc(doc("title: A\ndate: 2026-01-01\nscene: 0"), "a.md"), /'scene'/);
});

test("sceneOf: level acima do número de andares cai no sorteio", () => {
  const n = sceneOf({ scene: null, series: null, level: 5, slug: "x" }, null, 3);
  assert.ok(n >= 1 && n <= 3);
});

test("checkLibrary: scene acima do número de andares é erro", () => {
  const d = parseDoc(doc("title: A\ndate: 2026-01-01\nscene: 4"), "a.md");
  assert.throws(() => checkLibrary([d], [], 3), /'scene' vai de 1 a 3/);
  checkLibrary([d], [], 4);
  const s = serie("s", { title: "S", scene: 4 });
  assert.throws(() => checkLibrary([], [s], 3), /'scene' vai de 1 a 3/);
});


test("a pasta biblioteca/ do repositório é válida", async () => {
  const lib = await loadLibrary();
  assert.ok(lib.docs.length > 0);
  // links internos para outros posts apontam para posts que existem
  const slugs = new Set(lib.docs.map((d) => d.slug));
  for (const d of lib.docs) {
    for (const m of d.body.matchAll(/\]\(doc:([a-z0-9-]+)/g)) assert.ok(slugs.has(m[1]), `${d.file}: link para doc:${m[1]} inexistente`);
  }
});

test("tradução de post: título obrigatório, corpo e descrição substituem o pt", () => {
  const doc = meta(parseDoc("---\ntitle: Olá\ndescription: Desc\ndate: 2026-01-01\n---\n## Seção\ntexto", "a/ola.md"));
  const tr = parseDocTranslation("---\ntitle: Hello\n---\n## Section\ntext here", "a/ola.en.md");
  const out = translateDoc(doc, tr);
  assert.equal(out.title, "Hello");
  assert.equal(out.description, "Desc"); // sem descrição traduzida, fica a original
  assert.deepEqual(out.headings, ["Section"]);
  assert.equal("body" in out, false); // DocMeta continua sem corpo
  assert.throws(() => parseDocTranslation("---\n---\ntexto", "x.en.md"), /'title'/);
  assert.throws(() => parseDocTranslation("---\ntitle: X\n---\n", "x.en.md"), /sem texto/);
  assert.ok(DOC_TRANSLATION_RE.test("bastidores/x.en.md"));
  assert.ok(!DOC_TRANSLATION_RE.test("bastidores/x.md"));
});

test("série: bloco en opcional", () => {
  const s = serie("s", { title: "Série", en: { title: "Series", description: "About" } });
  assert.deepEqual(s.translations, { en: { title: "Series", description: "About" } });
  assert.throws(() => serie("s", { title: "S", en: { description: "x" } }), /'en'/);
});

test("formatDay por idioma", () => {
  assert.equal(formatDay("2026-11-02"), "02/11/2026");
  assert.equal(formatDay("2026-11-02", "en"), "Nov 2, 2026");
});

test("parseDoc e a tradução acusam Markdoc inválido", () => {
  assert.throws(() => parseDoc(doc('title: A\ndate: 2026-01-01') + '{% callout type="tip" %}\nsem fim', "a.md"), /biblioteca\/a\.md: Markdoc inválido \(linha \d+/);
  assert.throws(() => parseDocTranslation("---\ntitle: A\n---\n{% foo %}\n", "a.en.md"), /biblioteca\/a\.en\.md: Markdoc inválido/);
});
