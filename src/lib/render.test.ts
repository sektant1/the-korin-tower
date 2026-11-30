import assert from "node:assert/strict";
import { test } from "node:test";
import { renderConteudo, slugify, validarConteudo } from "./render";

const post = (src: string, locale: "pt" | "en" = "pt") => renderConteudo(src, { mode: { kind: "post" }, locale });
const flat = (html: string) => html.replace(/\n/g, "");

test("slugify", () => {
  assert.equal(slugify("Ponteiros & Memória!"), "ponteiros-memoria");
  assert.equal(slugify("???"), "secao");
});

test("post: sumário, âncoras e ids sem repetição", async () => {
  const { html, toc } = await post("## Introdução\n\n### Passo\n\n## Passo\n\n#### Detalhe");
  assert.deepEqual(toc, [
    { id: "introducao", text: "Introdução", depth: 2 },
    { id: "passo", text: "Passo", depth: 3 },
    { id: "passo-2", text: "Passo", depth: 2 },
  ]);
  assert.match(html, /<h2 id="introducao">Introdução<a href="#introducao" class="h-anchor"/);
  assert.match(html, /<h4 id="detalhe">/);
});

test("post: callouts", async () => {
  const { html } = await post(
    '{% callout type="tip" title="Atalho" %}\nUse `-O2`.\n{% /callout %}\n\n{% callout type="note" %}\nNota.\n{% /callout %}\n\n{% callout type="spoiler" %}\n42\n{% /callout %}\n\n> Citação comum',
  );
  const h = flat(html);
  assert.match(h, /<aside class="callout callout-tip"><p class="callout-title">Atalho<\/p><p>Use <code>-O2<\/code>.<\/p><\/aside>/);
  assert.match(h, /<aside class="callout callout-note"><p class="callout-title">Nota<\/p><p>Nota.<\/p><\/aside>/);
  assert.match(h, /<details class="callout callout-spoiler"><summary class="callout-title">Spoiler<\/summary><p>42<\/p><\/details>/);
  assert.match(h, /<blockquote><p>Citação comum<\/p><\/blockquote>/);
});

test("post: título padrão do callout segue o idioma", async () => {
  const { html } = await post('{% callout type="tip" %}\nx\n{% /callout %}', "en");
  assert.match(html, /<p class="callout-title">Tip<\/p>/);
});

test("post: atalhos de link, imagens e links externos", async () => {
  const { html } = await post("[a](desafio:fizzbuzz) [b](doc:outro#secao) [c](serie:s1) [d](https://x.dev) ![e](./assets/p.png)");
  assert.match(html, /href="\/desafio\/fizzbuzz"/);
  assert.match(html, /href="\/biblioteca\/outro#secao"/);
  assert.match(html, /href="\/biblioteca\/serie\/s1"/);
  assert.match(html, /href="https:\/\/x.dev" rel="noopener noreferrer" class="ext"/);
  assert.match(html, /src="\/biblioteca-assets\/p.png"/);
});

test("post: bloco de código com título e linguagem; HTML cru não vira tag", async () => {
  const { html } = await post('```c {% title="main.c" %}\nint x;\n```\n\n<script>alert(1)</script>');
  assert.match(flat(html), /<div class="code-box"><div class="code-head"><span class="code-title">main.c<\/span><span class="code-lang">c<\/span><\/div><pre>/);
  assert.match(html, /class="hljs language-c"/);
  assert.doesNotMatch(html, /<script>/);
});

test("process=false mostra as tags literais", async () => {
  const { html } = await post('```md {% process=false %}\n{% callout %}x{% /callout %}\n```');
  assert.match(html, /\{% callout %\}x\{% \/callout %\}/);
  assert.doesNotMatch(html, /<aside/);
});

test("math inline e em bloco", async () => {
  const { html } = await post("O custo é ($O(n \\log n)$).\n\n$$\n\\sum_{i=1}^{n} i\n$$");
  assert.match(html, /class="katex"/);
  assert.match(html, /math-nowrap/);
  assert.match(html, /katex-display/);
});

test("dinheiro e código não viram math", async () => {
  const { html } = await post("custa $5 e $10 hoje\n\n`echo $HOME e $PATH`\n\n```sh\necho $A $B\n```");
  assert.doesNotMatch(html, /katex/);
});

test("task list", async () => {
  const { html } = await post("- [x] feito\n- [ ] falta");
  assert.match(html, /<li class="task-list-item"><input type="checkbox" checked disabled>/);
  assert.match(html, /<li class="task-list-item"><input type="checkbox" disabled>/);
});

test("URL solta vira link", async () => {
  const { html } = await post("veja https://example.com hoje");
  assert.match(html, /<a href="https:\/\/example.com"/);
});

test("tabela GFM com alinhamento", async () => {
  const { html } = await post("| a | b |\n|---|--:|\n| 1 | 2 |");
  assert.match(html, /<table>/);
  assert.match(html, /<td (align="right"|style="text-align: ?right;?")>2<\/td>/);
});

test("enunciado: assets do desafio e sem âncoras", async () => {
  const { html, toc } = await renderConteudo("![x](./assets/a.png)\n\n## Entrada\n\n```c\nint x;\n```", { mode: { kind: "enunciado", slug: "s" } });
  assert.match(html, /src="\/challenge-assets\/s\/a.png"/);
  assert.doesNotMatch(html, /h-anchor|code-box/);
  assert.match(html, /<h2>Entrada<\/h2>/);
  assert.deepEqual(toc, []);
});

test("render não quebra com Markdoc inválido", async () => {
  const { html } = await post("{% foo %}\n\ntexto");
  assert.match(html, /texto/);
});

test("validarConteudo acusa tag desconhecida e não fechada", () => {
  assert.deepEqual(validarConteudo("texto **ok** com $x$"), []);
  assert.match(validarConteudo("{% foo %}").join("\n"), /linha 1/);
  assert.ok(validarConteudo('{% callout type="tip" %}\nsem fim').length > 0);
  assert.ok(validarConteudo('{% callout type="receita" %}\nx\n{% /callout %}').length > 0, "tipo de callout inválido");
  assert.deepEqual(validarConteudo('```c\nprintf("{%d}");\n```'), []);
  assert.ok(validarConteudo("```md\n{% foo %}\n```").length > 0);
});

test("LaTeX chega cru ao KaTeX: \\, \\{ e \\\\ não são escapes de Markdown", async () => {
  const { html } = await post("raio $O + t\\,\\vec d$ e $\\{a\\}$\n\n$$\na \\\\ b\n$$");
  assert.match(html, /<annotation encoding="application\/x-tex">O \+ t\\,\\vec d<\/annotation>/);
  assert.match(html, /<annotation encoding="application\/x-tex">\\\{a\\\}<\/annotation>/);
  assert.match(html, /<annotation encoding="application\/x-tex">a \\\\ b<\/annotation>/);
});

test("$$x$$ numa linha só é inline, como no remark-math; bloco só com $$ sozinho na linha", async () => {
  const { html } = await post("Dobra:\n\n$$0 \\to 4 \\to 8$$");
  assert.doesNotMatch(html, /katex-display/);
  assert.match(html, /<p><span class="katex">/);
});

test("riscado é <del> e a lista de tarefas marca o <ul>", async () => {
  const { html } = await post("~~velho~~\n\n- [x] a\n- [ ] b");
  assert.match(html, /<del>velho<\/del>/);
  assert.match(html, /<ul class="contains-task-list">/);
});
