# Render de Conteúdo em Markdoc Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Todo texto do site (enunciados, notas, dicas, fatos da home e posts) passa a ser Markdoc, renderizado por um único módulo, e o conteúdo existente é migrado sem mudar o HTML que o leitor vê.

**Architecture:** Um módulo `src/lib/render.ts` (Render de Conteúdo) substitui `src/lib/markdown.ts` e `src/lib/biblioteca/render.ts`. O `@markdoc/markdoc` faz o parse e a transformação (tag `callout`, `fence` com `title`, math, task lists). O HTML resultante passa pela mesma cadeia rehype de hoje (KaTeX, nowrap, highlight, âncoras/sumário/links), então classes e CSS não mudam. Loaders (desafios e Biblioteca) validam o Markdoc no seed/verify.

**Tech Stack:** `@markdoc/markdoc@0.5.14`, `rehype-parse`, unified/rehype já instalados, `node:test` via `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-11-30-catalogo-keystatic.md` (decisão 5, achados do spike, Plano B do roteiro).

## Global Constraints

- O HTML gerado para o conteúdo atual não muda de forma visível: mesmas classes (`callout callout-<tipo>`, `callout-title`, `code-box`/`code-head`/`code-title`/`code-lang`, `h-anchor`, `ext`, `katex`, `math-nowrap`, `hljs`), mesmo sumário.
- HTML cru continua descartado (Markdoc escapa; não usar `html: true` no Tokenizer).
- Sintaxe Markdoc no conteúdo: callouts `{% callout type="tip" title="Opcional" %}…{% /callout %}` (tipos: `note`, `tip`, `important`, `warning`, `caution`, `spoiler`); título de bloco de código ```` ```c {% title="main.c" %} ````; exemplos que mostram tags usam `{% process=false %}` no bloco.
- Tabelas GFM, `~~`, `$…$`/`$$…$$` e task lists `- [x]` continuam aceitos no texto (o Markdoc lê tabelas GFM; math e task lists são transformações do módulo).
- Atalhos de link (`desafio:`, `doc:`, `serie:`, `./assets/`) continuam valendo nos posts; nos enunciados, `./assets/x` vira `/challenge-assets/<slug>/x`, como hoje.
- A CLI imprime o enunciado cru e não muda (enunciados não usam callout nem `title=`).
- Commits só com os arquivos da task; `npm run check` verde ao fim de cada task.

## Review Focus

- `$` de dinheiro ou shell dentro do texto (`custa $5 e $10`): não pode virar fórmula. A regra: `$…$` só quando o conteúdo não começa nem termina com espaço e o `$` final não vem seguido de dígito (a mesma regra do remark-math single-dollar). Teste na Task 1.
- `$` dentro de código inline ou bloco (`` `echo $HOME` ``): nunca vira math. Teste na Task 1.
- Tag Markdoc desconhecida ou não fechada num post/enunciado: o seed/verify falha citando o arquivo, e o site não quebra ao renderizar (o render ignora o erro). Testes nas Tasks 1 e 4.
- Código com `{%` sem `%}` (ex.: `printf("{%d}")`) não é tag e passa intacto. Uma tag completa dentro de bloco sem `process=false` (`{% foo %}`) é interpretada, e a validação acusa a tag desconhecida. Testes nas Tasks 1 e 4.
- Post em inglês: título padrão dos callouts em inglês ("Tip", "Note"…). Teste na Task 1.

---

### Task 1: Módulo Render de Conteúdo

**Files:**
- Create: `src/lib/render.ts`, `src/lib/render.test.ts`
- Modify: `package.json`/`package-lock.json` (`npm i @markdoc/markdoc@0.5.14 rehype-parse@9`)

**Interfaces:**
- Produces:
  - `export interface TocEntry { id: string; text: string; depth: 2 | 3 }` (mesmo formato de hoje)
  - `export type RenderMode = { kind: "post" } | { kind: "enunciado"; slug?: string }`
  - `export async function renderConteudo(source: string, opts: { mode: RenderMode; locale?: Locale }): Promise<{ html: string; toc: TocEntry[] }>`. O modo `post` faz âncoras, sumário, `code-box`, reescrita de links e imagens e `ext`. O modo `enunciado` gera o mesmo HTML do `renderMarkdown` atual (sem âncoras nem `code-box`) e reescreve `./assets/` quando há `slug`.
  - `export function validarConteudo(source: string): string[]` (mensagens `linha N: …` do `Markdoc.validate` com a config do módulo; vazio = ok)
  - `export function slugify(s: string): string` (movido de `biblioteca/render.ts`, mesmo comportamento)
  - `export const CALLOUTS` (movido; mesmos rótulos pt/en)

- [ ] **Step 1: Failing tests** em `src/lib/render.test.ts`. Os de `src/lib/biblioteca/biblioteca.test.ts:111-150` são portados para a nova sintaxe, e entram os novos:
  - `post: sumário, âncoras e ids sem repetição` (mesmas asserções de hoje).
  - `post: callouts`: `{% callout type="tip" title="Atalho" %}\nUse \`-O2\`.\n{% /callout %}` → contém `<aside class="callout callout-tip">` e `<p class="callout-title">Atalho</p>`; `type="note"` sem título → `>Nota<` em pt e `>Note<` com `locale: "en"`; `type="spoiler"` → `<details class="callout callout-spoiler"><summary class="callout-title">`.
  - `post: atalhos de link, imagens e links externos` (mesmas asserções de hoje).
  - `post: bloco de código com título e linguagem; HTML cru some`: ```` ```c {% title="main.c" %}\nint x;\n``` ```` → `code-box`, `<span class="code-title">main.c</span>`, `<span class="code-lang">c</span>`, `hljs`; `<script>` não aparece como tag.
  - `process=false mostra as tags literais`: ```` ```md {% process=false %}\n{% callout %}x{% /callout %}\n``` ```` → o texto `{% callout %}` aparece escapado dentro do `<pre>`.
  - `math inline e em bloco`: `custo $O(n \log n)$.` → contém `class="katex"` e `math-nowrap`; `$$\n\sum i\n$$` → `katex-display`.
  - `dinheiro não é math`: `custa $5 e $10` → sem `katex`; `` `echo $HOME` `` → sem `katex`.
  - `task list`: `- [x] feito\n- [ ] falta` → `<input type="checkbox" checked disabled>` e `<input type="checkbox" disabled>`, `class="task-list-item"`.
  - `URL solta vira link`: `veja https://example.com` → `<a href="https://example.com"`.
  - `tabela GFM com alinhamento`: `| a | b |\n|---|--:|\n| 1 | 2 |` → `<table>` com `align="right"` (ou `style="text-align:right"`, o que o Markdoc gerar).
  - `enunciado: assets e sem âncoras`: `![x](./assets/a.png)\n\n## Entrada` com `{ kind: "enunciado", slug: "s" }` → `src="/challenge-assets/s/a.png"` e nenhum `h-anchor`.
  - `validarConteudo acusa tag desconhecida e não fechada`: `{% foo %}` e `{% callout type="tip" %}sem fim` → arrays não vazios com `linha`; texto válido → `[]`.
  - `slugify` (mesmos casos de hoje).
- [ ] **Step 2:** `npx tsx --test src/lib/render.test.ts` → FAIL (módulo não existe).
- [ ] **Step 3: Implementar** `src/lib/render.ts`. Pipeline:
  1. `new Markdoc.Tokenizer({ linkify: true })` → `Markdoc.parse(tokens)`;
  2. `Markdoc.transform` com uma config que define:
     - `tags.callout`: atributos `type` (matches dos 6 tipos), `title`; título padrão pelo `variables.locale`.
     - `nodes.fence`: atributos `title`, `process`; gera `<pre><code class="language-x" data-title="…">`.
     - `nodes.text` e `nodes.paragraph`: math, `$$…$$` sozinho no parágrafo → `<div class="math-display">`, `$…$` → `<span class="math-inline">`.
     - `nodes.item`: `[x] `/`[ ] ` no começo → checkbox.
     - `nodes.document`: devolve só os filhos, sem `<article>`.
  3. `Markdoc.renderers.html` → string;
  4. `unified().use(rehypeParse, { fragment: true })`, depois `rehypeKatex`, `rehypeMathNowrap`, `rehypeHighlight({ detect: false, ignoreMissing: true })`, depois o plugin de post (o `rehypeDoc` atual movido, lendo o título de `data-title` em vez de `data.meta`) só no modo `post`, e por fim `rehypeStringify`.

  `validarConteudo` usa o mesmo Tokenizer e a mesma config.
- [ ] **Step 4:** `npx tsx --test src/lib/render.test.ts` → PASS.
- [ ] **Step 5: Commit** (`render.ts`, `render.test.ts`, `package.json`, `package-lock.json`).

### Task 2: Migrar o conteúdo para o dialeto Markdoc, provando equivalência

**Files:**
- Modify: `biblioteca/**/*.md` que usam `> [!…]` ou `title=` em bloco de código (hoje 4 arquivos em `biblioteca/bastidores/`)
- Create (temporário, fora do repo): script de comparação no scratchpad

**Interfaces:**
- Consumes: `renderConteudo` (Task 1); `renderDoc`/`renderMarkdown` antigos ainda existem.

- [ ] **Step 1: Converter** cada `> [!TIPO] Título\n> corpo…` em `{% callout type="<tipo canônico>" title="Título" %}\ncorpo\n{% /callout %}`, usando os aliases de `CALLOUTS` (`DICA`→`tip`, `NOTA`/`INFO`→`note`, etc.). Converter cada ```` ```lang title="x" ```` em ```` ```lang {% title="x" %} ````. Blocos que **mostram** a sintaxe (exemplos em `referencia-do-markdown.md`, `escrevendo-um-post.md`, `criando-um-desafio.md`) ganham `{% process=false %}`, e o texto desses exemplos passa a ensinar a sintaxe nova (callout, `{% title %}`, `process=false`).
- [ ] **Step 2: Equivalência.** Script no scratchpad: para cada `challenges/*/*/{README,README.en,NOTES,NOTES.en}.md` (corpo e cada dica) e cada `biblioteca/**/*.md`, renderizar o **original** (de `git show HEAD:<arquivo>`) com o renderer antigo e o **migrado** com `renderConteudo`, normalizar espaços entre tags e comparar.
  Esperado: igual em todos os desafios. Nos posts, diferenças só nos trechos de exemplo reescritos de propósito (Step 1). Listar cada diferença e revisar uma a uma; qualquer outra diferença é bug da Task 1 (corrigir lá, com teste).
- [ ] **Step 3: Commit** dos `.md` migrados.

### Task 3: Trocar os callers e apagar os renderers antigos

**Files:**
- Modify: `src/app/page.tsx:27`, `src/app/desafio/[slug]/page.tsx:78-79`, `src/app/api/challenges/[slug]/hints/[n]/route.ts:24`, `src/app/biblioteca/[slug]/page.tsx:37`, `src/components/Biblioteca.tsx:10`, `src/lib/biblioteca/biblioteca.test.ts` (remover os testes de render movidos)
- Delete: `src/lib/markdown.ts`, `src/lib/biblioteca/render.ts`; remover `remark-parse`, `remark-gfm`, `remark-math`, `remark-rehype` do `package.json` se nada mais importar

**Interfaces:**
- Consumes: `renderConteudo`, `TocEntry` (Task 1).

- [ ] **Step 1:** Trocar as chamadas:
  - `renderMarkdown(c.statement, c.slug)` → `(await renderConteudo(c.statement, { mode: { kind: "enunciado", slug: c.slug } })).html`; o mesmo para `notes`.
  - Dicas e fato da home → `mode: { kind: "enunciado" }`.
  - Post → `renderConteudo(doc.body, { mode: { kind: "post" }, locale })`.
  - `TocEntry` passa a vir de `@/lib/render`.
- [ ] **Step 2:** Apagar os módulos antigos e as dependências `remark-*` sem uso (`grep -rn "remark-" src` sem resultado).
- [ ] **Step 3:** `npm run check` → PASS. Com `npm run dev:db`: abrir `/desafio/fizzbuzz` (math), `/desafio/ray-tracer-esfera` (imagem de assets), `/biblioteca/referencia-do-markdown` (callouts, código com título, tabela, task list, math) e a home (fato), em pt e en. Comparar com o site antes da mudança: mesma aparência, sem erro no console.
- [ ] **Step 4: Commit.**

### Task 4: Validação do Markdoc no seed/verify e documentação

**Files:**
- Modify: `src/lib/challenge-loader.ts` (`loadChallenge`, `loadChallengeEn`), `src/lib/biblioteca/parse.ts` (`parseDoc`, `parseDocTranslation`), `src/lib/challenge-loader.test.ts`, `src/lib/biblioteca/biblioteca.test.ts`, `README.md` (seção de conteúdo), `GLOSSARY.md` só se surgir termo novo

**Interfaces:**
- Consumes: `validarConteudo` (Task 1).

- [ ] **Step 1: Failing tests:**
  - `parseDoc acusa Markdoc inválido`: corpo `{% callout type="tip" %}sem fim` → throws `DocError` com `/biblioteca\/a\.md: Markdoc inválido \(linha \d+/`.
  - `loadChallenge acusa Markdoc inválido no enunciado e nas dicas`: um diretório temporário com README cujo corpo tem `{% foo %}` → `ChallengeError` com o caminho; uma dica `{% foo %}` → idem, citando `dica 1`.
  - `printf com {%d} passa`: corpo ```` ```c\nprintf("{%d}");\n``` ```` → sem erro; ```` ```md\n{% foo %}\n``` ```` (sem `process=false`) → erro de tag desconhecida.
- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Chamar `validarConteudo` no corpo, nas notas e em cada dica (pt e en) do loader de desafios, e no corpo do post e da tradução no parse da Biblioteca, com o arquivo na mensagem. O render em runtime continua tolerante.
- [ ] **Step 4:** `npm run check` e `npm run verify` (estrutura ok, sem erro de Markdoc no conteúdo real).
- [ ] **Step 5:** README: trocar a menção a "Markdown GFM" por "Markdoc (Markdown + tags `{% %}`)", com link para `referencia-do-markdown`.
- [ ] **Step 6: Commit.**
