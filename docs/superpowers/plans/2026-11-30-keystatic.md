# Keystatic Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Editar todo o Catálogo (andares, categorias, trilhas, séries, mural, fatos, posts e o README dos desafios) por uma UI local em `/keystatic` (só em `npm run dev`) que grava arquivos no repositório, com a cara do site ou, onde não der, estilo web 1.0.

**Architecture:** Listas viram um arquivo por item em `conteudo/` (categorias, trilhas, séries, mural, fatos). Os loaders leem as pastas, e o seed e as páginas não mudam de contrato. O layout raiz vira só `<html>`/`<body>`: o site inteiro passa para `src/app/(site)/` dentro de um `SiteShell`, e o Keystatic ganha um ramo próprio, sem o CSS do site. O `keystatic.config.ts` descreve cada coleção com o schema completo do frontmatter. Em produção, `/keystatic` e `/api/keystatic` respondem 404. O editor de desafios do painel admin sai (ADR 0001).

**Tech Stack:** `@keystatic/core@0.6.10`, `@keystatic/next@5.0.5`, Next 16.4 (route groups), `yaml`, `node:test`.

**Spec:** `docs/superpowers/specs/2026-11-30-catalogo-keystatic.md` (decisões 1, 4, 6, 7; achados do spike; Plano C). Planos A e B já estão no branch: `conteudo/andares`, `floor`, Render de Conteúdo em Markdoc.

## Global Constraints

- `storage: { kind: "local" }`. Em `NODE_ENV === "production"`, a página e a API do Keystatic respondem 404: a API grava no disco do servidor.
- O schema de cada coleção cobre **todos** os campos que os arquivos atuais têm. Campo fora do schema impede abrir a entrada (achado do spike).
- Abrir e salvar uma entrada sem mudar nada não pode alterar o significado do arquivo. Normalização de formato (YAML em bloco, `process=true` explícito) é aceita uma vez.
- Campos opcionais que o Keystatic grava vazios (`""`, `null`, `[]`) são tratados como ausentes pelos loaders.
- Ids e slugs existentes não mudam: arquivo de categoria `c.yml` = id `c`, trilha = id da trilha, série = id da série. Ids de categoria e trilha estão no banco.
- Tom do texto e comentários em português, sem jargão de IA. Commits só com os arquivos da task. `npm run check` verde ao fim de cada task.

## Review Focus

- Entrada salva pelo Keystatic com campo opcional vazio (ex.: `en.nome: ""`, `series: ""`, `scene: null`): o site trata como ausente e não quebra. Testes nas Tasks 1, 2 e 4.
- `/keystatic` em build de produção: 404, nenhuma escrita possível. Verificação na Task 4.
- LaTeX com `\,` (ray-tracer-esfera) salvo pelo Keystatic: o arquivo não pode perder o `\`. Verificação na Task 4. Se perder, a fórmula precisa de um componente próprio no editor ou o desafio sai da edição pelo Keystatic, e a decisão vai para o ledger.
- 404 de URL inexistente continua com a cara do site depois da divisão de layouts. Verificação na Task 3.
- Ordem de categorias e trilhas no menu continua a mesma depois da migração para um arquivo por item. Teste na Task 1.

---

### Task 1: Categorias, trilhas e séries com um arquivo por item

**Files:**
- Create: `conteudo/categorias/<id>.yml` (7), `conteudo/trilhas/<id>.yml` (6), `conteudo/series/<id>.yml` (1); `src/lib/catalogo-load.ts` (leitura genérica de pasta), `src/lib/catalogo-load.test.ts`
- Modify: `src/lib/challenge-loader.ts` (`loadCategories`, `loadTracks`, `loadAll`), `src/lib/biblioteca/load.ts`, `src/lib/biblioteca/parse.ts` (`parseSeries` → por item), testes existentes, `next.config.ts` (tracing de `conteudo/**`, que já cobre), `biblioteca/bastidores/criando-uma-serie.md` e `escrevendo-um-post.md` (onde ficam as séries)
- Delete: `challenges/categories.yml`, `challenges/tracks.yml`, `biblioteca/series.yml`

**Interfaces:**
- Produces:
  - `export async function readYamlDir(repoRoot: string, dir: string): Promise<{ id: string; file: string; data: Record<string, unknown> }[]>` (id = nome do arquivo sem `.yml`, slug validado; erro de YAML cita o arquivo; ordenado por `order` numérico e depois por id)
  - `export const blank = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0)`
  - Formato por item (mesmas chaves de hoje, mais `order`). Categoria: `name`, `icon`, `description`, `order`, `en: { name, description }`. Trilha: `title`, `description`, `steps`, `order`, `en: { title, description }`. Série: `title`, `description`, `scene`, `order`, `en: { title, description }`.
  - `loadCategories(repoRoot)`, `loadTracks(repoRoot, kinds)`, `loadSeries(repoRoot)` devolvem os mesmos tipos de hoje (`LoadedCategory`, `LoadedTrack`, `Series`).

- [ ] **Step 1: Failing tests** em `catalogo-load.test.ts`:
  - `readYamlDir ordena por order e usa o nome do arquivo como id`;
  - `YAML inválido cita o arquivo`;
  - `en com nome vazio vira ausente` (categoria com `en: { name: "" }` → `translations.en` ausente).
  - Teste de repositório real: `categorias reais na mesma ordem de antes`, com os ids `["c","cpp","rust","grafica-3d","sistemas","algoritmos","leetcode"]`. Conferir a ordem exata com `git show HEAD:challenges/categories.yml` antes de escrever o teste.
  - `trilhas reais: 6, na ordem de antes`.
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** Gerar os arquivos a partir dos YAML atuais, com `order` = índice + 1 e os comentários de cabeçalho virando um `README.md` curto em cada pasta. Implementar `readYamlDir` e adaptar os loaders. A validação existente (slug, `en` com nome obrigatório quando presente e não vazio, passos de trilha existentes) se mantém.
- [ ] **Step 4:** `npm run check`; `npm run seed` com o banco local → mesmos totais ("35 desafio(s), 7 categoria(s), 6 trilha(s)").
- [ ] **Step 5: Commit.**

### Task 2: Mural e fatos como dados

**Files:**
- Create: `conteudo/mural/<AAAA-MM-DD>-<slug>.yml`, `conteudo/fatos/<slug>.yml`, `src/lib/editorial.ts` (puro: parse e validação), `src/lib/editorial-load.ts`, `src/lib/editorial-server.ts` (`cache`), `src/lib/editorial.test.ts`
- Modify: `src/lib/site-content.ts` (fica só `KONAMI_LINES`, que é texto do easter egg), `src/app/layout.tsx` ou o `SiteShell`, se a Task 3 já tiver rodado (mural), `src/app/page.tsx` (mural e fato)

**Interfaces:**
- Produces:
  - Item do mural: `data: AAAA-MM-DD`, `pt: string`, `en: string` (en vazio cai no pt). Ordem: data decrescente, depois id.
  - Fato: `pt: string` (Markdoc), `en: string`.
  - `getMural(): Promise<{ date: string; text: Record<Locale, string> }[]>` e `getFatos(): Promise<Record<Locale, string>[]>` (mesmos formatos de `NEWS`/`FACTS` hoje, então os consumidores mudam só a origem).
  - O `validarConteudo` roda nos fatos (seed/verify) via `npm run verify`: `scripts/verify-challenges.ts` chama `loadEditorial(process.cwd())` e imprime erros.

- [ ] **Step 1: Failing tests:**
  - `mural ordena por data decrescente`;
  - `data inválida é erro citando o arquivo`;
  - `en vazio cai no pt`;
  - `fato com Markdoc inválido é erro`;
  - `repositório real: 11 itens no mural, 9 fatos`.
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3:** Gerar os arquivos a partir de `NEWS`/`FACTS`. Slug do mural = data + primeiras palavras do pt; slug do fato = primeiras palavras do pt. Implementar e trocar os consumidores.
- [ ] **Step 4:** `npm run check`; home mostra mural e fato (curl `/` contém o texto do item mais recente).
- [ ] **Step 5: Commit.**

### Task 3: Layout raiz mínimo e o site num route group

**Files:**
- Create: `src/components/SiteShell.tsx` (corpo atual de `src/app/layout.tsx`: providers, cabeçalho, barra lateral, rodapé, imports de `globals.css` e `katex.min.css`), `src/app/(site)/layout.tsx`
- Move: todas as pastas de página e `page.tsx` de `src/app/` para `src/app/(site)/`, exceto `api/`, `layout.tsx`, `not-found.tsx`, `globals.css` e os route handlers na raiz (`feed.xml`, `install.sh`, `install.ps1`, `challenge-assets`, `biblioteca-assets`), que ficam onde estão
- Modify: `src/app/layout.tsx` (só `<html lang>` com a fonte, `<head>` com o script de Modo Sanidade e os preconnects, e `<body>{children}</body>`), `src/app/not-found.tsx` (embrulha o conteúdo em `SiteShell`), imports `@/app/<rota>/…` que mudarem de caminho

**Interfaces:**
- Produces: `export async function SiteShell({ children }: { children: React.ReactNode })`; `src/app/(site)/layout.tsx` com `export const dynamic = "force-dynamic"` e `<SiteShell>{children}</SiteShell>`.

- [ ] **Step 1:** Ler `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route-groups.md` e `layout.md` (root layout).
- [ ] **Step 2:** `git mv` das pastas e ajuste dos imports (`grep -rn '@/app/' src` → caminhos novos); extrair o `SiteShell`.
- [ ] **Step 3:** `npm run check`. Com `npm run dev:db`: `/`, `/desafios`, `/desafio/fizzbuzz`, `/biblioteca`, `/conta`, `/entrar`, `/admin` (redireciona), `/feed.xml`, `/install.sh` e `/nao-existe` respondem como antes. Em `/nao-existe` o 404 aparece com cabeçalho e menu do site. Console sem erros.
- [ ] **Step 4: Commit.**

### Task 4: Keystatic (coleções, rotas e bloqueio em produção)

**Files:**
- Create: `keystatic.config.ts`, `src/app/keystatic/keystatic.tsx` (`"use client"`, `makePage(config)`), `src/app/keystatic/layout.tsx`, `src/app/keystatic/[[...params]]/page.tsx`, `src/app/api/keystatic/[...params]/route.ts`, `src/lib/keystatic-gate.ts` + teste
- Modify: `package.json` (`@keystatic/core@0.6.10`, `@keystatic/next@5.0.5`), loaders para aceitar o que o Keystatic grava (`checker` como `{ discriminant: "ppm", value: { tolerance, maxBadRatio } }` além dos formatos atuais; opcionais vazios), README (seção "Editando conteúdo")

**Interfaces:**
- Consumes: formatos das Tasks 1–2, `conteudo/andares` (Plano A), Markdoc (Plano B).
- Produces:
  - `export const keystaticEnabled = () => process.env.NODE_ENV !== "production"`. Layout e page chamam `notFound()` quando está desligado. A route handler devolve 404 antes de delegar a `makeRouteHandler`.
  - Coleções: `andares` (`conteudo/andares/*`), `categorias`, `trilhas` (passos = `fields.array(fields.relationship({ collection: "desafios" }))` se o slug `c/fizzbuzz` não bater com o slug do desafio; senão `fields.text`, com a decisão no ledger), `series`, `mural`, `fatos`, `posts` (`biblioteca/**`, `fields.markdoc({ extension: "md", options: { codeBlock: { schema: { title, process } } }, components: { callout } })`), `desafios` (`challenges/**/README`) e `desafiosEn` (`challenges/**/README.en`), com todos os campos do frontmatter (title, difficulty 1–5, floor, tags, languages como multiselect dos ids de `LANGUAGES`, timeLimitMs, memoryLimitMb, order, hints, checker condicional, kind).

- [ ] **Step 1: Failing tests:**
  - `parseChecker aceita o formato condicional do Keystatic`;
  - `campos opcionais vazios do Keystatic contam como ausentes` (post com `series: ""`, `scene: null`, `challenges: []`; andar com `en: { nome: "" }`);
  - `keystaticEnabled é false em produção`.
- [ ] **Step 2:** rodar → FAIL; implementar; PASS.
- [ ] **Step 3:** Instalar, configurar as coleções e as rotas.
- [ ] **Step 4: Round-trip no navegador** (`npm run dev:db`, Playwright). Abrir e salvar, com uma mudança mínima desfeita em seguida, uma entrada de cada coleção. Inclui `ray-tracer-esfera` (LaTeX com `\,`), o post `referencia-do-markdown` e uma trilha. Conferir com `git diff` que o significado não mudou. Normalizações aceitas: YAML em bloco, `process=true`, tabelas `{% table %}`. Depois rodar `npm run verify` e `npm test`.
- [ ] **Step 5:** `npm run build && npm start` (porta livre): `/keystatic` e `/api/keystatic/tree` → 404.
- [ ] **Step 6: Commit.**

### Task 5: Tema do Keystatic

**Files:**
- Create: `src/app/keystatic/keystatic.css`
- Modify: `keystatic.config.ts` (`ui.brand`: nome "A Torre de Korin" e a marca do site), `src/app/keystatic/layout.tsx` (importa o CSS)

- [ ] **Step 1:** Ler as variáveis de cor e de fonte de `src/app/globals.css` (fundo, roxo `#201738`, acentos e a fonte pixel `--font-pixel`) e inspecionar no navegador as variáveis CSS que o Keystar UI expõe no `:root`.
- [ ] **Step 2:** Sobrescrever as variáveis de cor, fonte e raio de borda para a paleta do site. O que o Keystar UI não expõe por variável recebe estilo web 1.0: bordas em relevo (`outset`/`inset`), botões chanfrados, raio zero, sem sombras suaves.
- [ ] **Step 3:** Screenshot das telas do Keystatic (lista de coleção, edição de post, edição de desafio), em tema claro e escuro, se o Keystatic alternar. O texto precisa continuar legível (contraste AA nos textos principais).
- [ ] **Step 4: Commit.**

### Task 6: Remover o editor de desafios do admin e documentar

**Files:**
- Delete: `src/app/(site)/admin/desafios/` (pastas `novo`, `[slug]` e `ChallengeForm.tsx`), `src/lib/admin-challenges.ts`
- Modify: `src/app/(site)/admin/actions.ts` (sai `saveChallenge`/`deleteChallenge`/`check`), `src/app/(site)/admin/page.tsx` (links para o editor viram uma nota apontando para `npm run dev` → `/keystatic`), `README.md`, `biblioteca/bastidores/criando-um-desafio.md`, `escrevendo-um-post.md`, `criando-uma-serie.md` (como editar pelo Keystatic)

- [ ] **Step 1:** `grep -rn "admin/desafios\|saveChallenge\|deleteChallenge\|ChallengeInput" src` → remover tudo; `npm run check`.
- [ ] **Step 2:** Docs atualizados. Os posts de bastidores continuam Markdoc válido (`npm run verify`).
- [ ] **Step 3:** `/admin` abre sem erro (logado como admin no dev, ou só o typecheck e o build, se não houver admin local).
- [ ] **Step 4: Commit.**
