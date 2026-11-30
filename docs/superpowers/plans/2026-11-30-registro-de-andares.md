# Registro de Andares Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Andares passam a ser dados (`conteudo/andares/*.yml`) lidos por um único módulo, e cada desafio declara seu `floor:` separado da `difficulty`, destravando os andares 6–8.

**Architecture:** Um módulo puro `src/lib/andares.ts` valida e descreve os andares; `src/lib/andares-load.ts` os lê do disco (usado por seed, verify e servidor). O manifesto da Torre (`TowerData`) passa a carregar a lista de andares já traduzida, e toda regra (`floors`, `currentFloor`, conquistas, cenários) usa `data.andares.length` e `challenge.floor` em vez de constantes.

**Tech Stack:** TypeScript, Next 16.4 (App Router), Prisma 7 + Postgres, `yaml`, `node:test` via `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-11-30-catalogo-keystatic.md` (decisões 2 e 3; Plano A do roteiro). Vocabulário: `GLOSSARY.md` (Andar, Dificuldade, Cenário).

## Global Constraints

- Antes da Task 1, a árvore de trabalho precisa estar limpa (hoje há ~160 arquivos modificados do usuário). Não commitar mudanças alheias: cada commit faz `git add` só dos arquivos da task.
- `difficulty` continua inteiro 1..5; `floor` é inteiro 1..N, N = número de arquivos em `conteudo/andares/`.
- Número do andar = posição pela `ordem` (ordens únicas e contíguas a partir de 1).
- Imagens dos andares continuam em `public/andares/`; `imagem` no YAML é o caminho público (`/andares/...`).
- Os ids de conquista (`andar-2`, `andar-3`, `andar-5`, `topo`) não mudam (estão gravados no banco).
- Textos de erro em português, com o arquivo citado (padrão de `ChallengeError`/`DocError`).
- Os testes da própria task passam ao fim de cada task. `npm run check` (typecheck + todos os testes) só passa de novo ao fim da Task 4, porque as Tasks 2–3 mudam tipos que os consumidores só acompanham na 4. Por isso, as quatro tasks vão no mesmo branch.
- Ler o guia relevante em `node_modules/next/dist/docs/` antes de mexer em rotas/`next.config.ts` (AGENTS.md).

## Review Focus

- Andar com `ordem` faltando no meio (1, 2, 4): erro claro citando o arquivo, nunca um andar "fantasma". Teste na Task 1.
- `imagem` apontando para arquivo inexistente em `public/`: `loadAndares` falha com o caminho. Teste na Task 2.
- Desafio com `floor` maior que N (andar removido do YAML): seed e verify falham citando o desafio. Teste na Task 3.
- Inglês sem `en.nome`: cai no nome em português, sem string vazia. Teste na Task 1.
- Banco migrado antes do seed (todo `floor` = 1 pelo default): `db:deploy` já roda migrate + seed juntos; o default existe só para a migração não falhar. Verificação manual na Task 3.

---

### Task 1: Módulo puro de andares

**Files:**
- Create: `src/lib/andares.ts`
- Test: `src/lib/andares.test.ts`

**Interfaces:**
- Produces:
  - `export interface Andar { n: number; slug: string; nome: string; imagem: string; foco: string; en: { nome: string } | null }`
  - `export interface AndarView { n: number; nome: string; imagem: string; foco: string }` (já no idioma)
  - `export class AndarError extends Error {}`
  - `export function parseAndares(files: { file: string; raw: string }[]): Andar[]` (ordena por `ordem`, atribui `n` 1..N)
  - `export function viewAndares(andares: Andar[], locale: "pt" | "en"): AndarView[]`
  - `export function andarScene(a: Pick<AndarView, "imagem" | "foco">): { backgroundImage: string; backgroundPosition: string }`
  - `export function pickScene(key: string, total: number): number` (hash estável 1..total; o mesmo algoritmo do `hashPick` atual em `src/lib/biblioteca/parse.ts:16-20`)

- [ ] **Step 1: Write the failing tests** em `src/lib/andares.test.ts`:
  - `parseAndares ordena pela ordem e numera 1..N`: arquivos `b.yml` (`ordem: 2`) e `a.yml` (`ordem: 1`) → `[{ n: 1, slug: "a" }, { n: 2, slug: "b" }]`; `foco` ausente vira `"center"`.
  - `ordem com buraco é erro`: ordens 1, 2, 4 → `assert.throws(..., /andares\/.*ordem/)`.
  - `ordem repetida é erro` e `nome obrigatório` (mensagem cita `conteudo/andares/<arquivo>`).
  - `imagem precisa começar com /andares/`.
  - `viewAndares em inglês usa en.nome e cai no pt sem tradução`.
  - `pickScene é estável e fica em 1..total`: `pickScene("bastidores", 8) === pickScene("bastidores", 8)`, e para 50 chaves o valor fica em `[1, 8]`.
- [ ] **Step 2:** `npx tsx --test src/lib/andares.test.ts` → FAIL (módulo não existe).
- [ ] **Step 3:** Implementar `src/lib/andares.ts` (sem `node:fs`, seguro no cliente; YAML com o pacote `yaml`). Slug = nome do arquivo sem `.yml`, validado por `/^[a-z0-9]+(-[a-z0-9]+)*$/`.
- [ ] **Step 4:** Rodar de novo → PASS.
- [ ] **Step 5:** Criar os 8 arquivos `conteudo/andares/<slug>.yml` com os valores atuais de `FLOOR_NAMES`, `FLOOR_IMAGES`, `FLOOR_FOCUS` (`src/lib/tower.ts:56-84`) e `en.nome` de `src/i18n/messages/en.json` → `floorNames`. Slugs: `kame-house`, `torneio`, `torre-de-karin`, `templo-de-kami`, `planeta-do-kaioh`, `namek`, `jogos-de-cell`, `reino-dos-kaioshin`. Formato:
  ```yaml
  nome: Kame House
  ordem: 1
  imagem: /andares/1-kame-house.jpg
  foco: center 60%
  en:
    nome: Kame House
  ```
- [ ] **Step 6: Commit** `git add src/lib/andares.ts src/lib/andares.test.ts conteudo/andares && git commit -m "feat(andares): andares como dados em conteudo/andares"`

### Task 2: Leitura do disco e manifesto da Torre

**Files:**
- Create: `src/lib/andares-load.ts`
- Modify: `src/lib/tower.ts`, `src/lib/tower.test.ts`, `src/lib/tower-server.ts`, `next.config.ts` (`outputFileTracingIncludes["/**"]` ganha `"./conteudo/**/*.yml"`)
- Test: `src/lib/andares.test.ts` (load), `src/lib/tower.test.ts`

**Interfaces:**
- Consumes: Task 1 (`parseAndares`, `viewAndares`, `AndarView`, `AndarError`).
- Produces:
  - `export async function loadAndares(repoRoot: string): Promise<Andar[]>` (lê `conteudo/andares/*.yml`; checa `existsSync(path.join(repoRoot, "public", imagem))`)
  - `TowerChallenge` ganha `floor: number`; `TowerData` ganha `andares: AndarView[]`
  - `floorOf(c: Pick<TowerChallenge, "floor">): number` (= `c.floor`)
  - `floorCount(data: Pick<TowerData, "andares">): number`
  - Removidos de `tower.ts`: `FLOORS`, `FLOOR_NAMES`, `FLOOR_IMAGES`, `FLOOR_FOCUS`, `floorScene`. `NEED_PER_FLOOR` fica.

- [ ] **Step 1: Failing tests.**
  - Em `andares.test.ts`: `loadAndares falha se a imagem não existe` (diretório temporário com `conteudo/andares/x.yml` e sem `public/andares/x.jpg` → rejects `/public\/andares\/x.jpg/`), e `loadAndares lê o repositório real` (`(await loadAndares(process.cwd())).length === 8`).
  - Em `tower.test.ts`: a fixture `ch(slug, floor, kind)` passa a preencher `floor` (e `difficulty: 1`), e `data.andares` tem 5 andares. Novo teste `desafio de dificuldade 1 no andar 6 fica no andar 6`: com 6 andares e um desafio `floor: 6`, `floors(data, {})[5].total === 1`. O teste existente do topo usa `floorCount(data)` em vez de constante.
- [ ] **Step 2:** `npx tsx --test src/lib/andares.test.ts src/lib/tower.test.ts` → FAIL.
- [ ] **Step 3:** Implementar `loadAndares`; em `tower.ts` trocar `FLOORS` por `floorCount(data)` em `floors()` e `floorOf` por `c.floor` (sem clamp: o loader garante a faixa). Em `tower-server.ts`, `getTowerData` seleciona `floor` e inclui `andares: viewAndares(await getAndares(), locale)`, onde `getAndares = cache(() => loadAndares(process.cwd()))` mora em `src/lib/andares-server.ts` (`import "server-only"`).
- [ ] **Step 4:** Testes → PASS. `npm run typecheck` vai acusar os consumidores. Eles são corrigidos na Task 4; a Task 3 entra antes por causa do schema.
- [ ] **Step 5: Commit** dos arquivos desta task.

### Task 3: `floor` nos desafios (loader, banco, seed, migração dos READMEs)

**Files:**
- Modify: `src/lib/challenge-loader.ts` (`parseMeta`, `loadChallenge`, `loadAll`), `prisma/schema.prisma`, `scripts/seed.ts`, `scripts/verify-challenges.ts`, `src/app/admin/actions.ts`, `src/app/admin/desafios/ChallengeForm.tsx`, `src/lib/admin-challenges.ts`, todos os `challenges/*/*/README.md`
- Create: `prisma/migrations/20261201000000_andar_do_desafio/migration.sql`, `src/lib/challenge-loader.test.ts`

**Interfaces:**
- Consumes: `loadAndares` (Task 2).
- Produces:
  - `parseMeta(fm, where, ctx: { categories: Set<string>; floors: number }, defaults)`: o 3º parâmetro vira objeto
  - `ChallengeMeta`/`LoadedChallenge` ganham `floor: number`
  - `loadAll(repoRoot)` também devolve `andares: Andar[]` e acumula `AndarError` em `errors`
  - Prisma: `Challenge.floor Int @default(1)`
  - `ChallengeInput` ganha `floor: number`

- [ ] **Step 1: Failing tests** em `challenge-loader.test.ts`, com o frontmatter mínimo do fizzbuzz:
  - `floor obrigatório`: sem `floor` → throws `/'floor'/`.
  - `floor acima do número de andares`: `floor: 9` com `floors: 8` → throws `/'floor' deve ser inteiro de 1 a 8/`.
  - `floor independe da difficulty`: `difficulty: 1, floor: 6` → `meta.floor === 6`, `meta.difficulty === 1`.
- [ ] **Step 2:** `npx tsx --test src/lib/challenge-loader.test.ts` → FAIL.
- [ ] **Step 3:** Implementar no loader (`floor` com o `positiveInt` existente, máximo `ctx.floors`); `loadAll` carrega os andares antes dos desafios. Migration SQL: `ALTER TABLE "Challenge" ADD COLUMN "floor" INTEGER NOT NULL DEFAULT 1;`. O `seed.ts` já espalha `...rest`, então `floor` vai junto. No `verify-challenges.ts`, só confirmar que os erros de andar aparecem na lista de erros de estrutura. No admin, o campo numérico "Andar" (1..N) passa por `parseMeta` com `floors` vindo de `getAndares()`.
- [ ] **Step 4: Migrar os READMEs.** Inserir `floor: <difficulty>` logo após a linha `difficulty:` de cada `challenges/*/*/README.md`, por edição de texto, sem reserializar o YAML:
  `for f in challenges/*/*/README.md; do d=$(grep -m1 '^difficulty:' "$f" | awk '{print $2}'); sed -i "0,/^difficulty:.*/s//&\nfloor: $d/" "$f"; done`
  Conferir com `grep -L '^floor:' challenges/*/*/README.md` (sem saída). Atualizar o exemplo de frontmatter em `biblioteca/bastidores/criando-um-desafio.md`.
- [ ] **Step 5:** `npx tsx --test src/lib/challenge-loader.test.ts` → PASS; `npx prisma generate`; com o banco local de pé, `npx prisma migrate deploy && npm run seed` → termina com "N desafio(s) ... importados" sem erros.
- [ ] **Step 6: Commit** (loader, teste, schema, migration, seed, verify, admin, READMEs, post de bastidores).

### Task 4: Consumidores leem o Registro (páginas, CLI, Biblioteca, conquistas)

**Files:**
- Modify: `src/components/Tower.tsx`, `src/components/PostList.tsx`, `src/components/Achievements.tsx`, `src/components/Toaster.tsx`, `src/app/page.tsx`, `src/app/desafios/page.tsx`, `src/app/conta/page.tsx`, `src/app/jogador/[username]/page.tsx`, `src/app/biblioteca/page.tsx`, `src/app/biblioteca/[slug]/page.tsx`, `src/app/biblioteca/serie/[id]/page.tsx`, `src/app/api/cli/me/route.ts`, `src/app/api/cli/challenges/route.ts`, `src/lib/achievements.ts`, `src/lib/achievements.test.ts`, `src/lib/achievements-server.ts`, `src/lib/profile.ts`, `src/lib/biblioteca/parse.ts`, `src/lib/biblioteca/load.ts`, `src/lib/biblioteca/biblioteca.test.ts`, `src/i18n/messages/pt.json`, `src/i18n/messages/en.json`, `src/i18n/messages.test.ts` (se checar `floorNames`)

**Interfaces:**
- Consumes: `TowerData.andares`, `floorCount`, `andarScene`, `pickScene`, `getAndares` (Tasks 1–2).
- Produces:
  - `AchievementStats` ganha `floorsTotal: number`; `topo` = `floorsOpen >= floorsTotal`; `andar-3` = `floorsOpen >= midFloor(floorsTotal)`
  - `export const midFloor = (total: number) => Math.ceil(total / 2)` substitui `ACHIEVEMENT_MID_FLOOR`
  - Biblioteca: `SCENES` removido; `seriesScene(s, total)` e `sceneOf(d, series, total)` recebem o total; a faixa de `scene` é validada em `checkLibrary(docs, series, total)`
  - Hook de cliente `useAndares(): AndarView[]` exportado de `Tower.tsx` (lê o contexto)

- [ ] **Step 1: Failing tests.**
  - `achievements.test.ts`: `empty` ganha `floorsTotal: 8`; novo teste `topo segue o número de andares`: `{ floorsOpen: 6, floorsTotal: 6 }` inclui `topo`; `{ floorsOpen: 3, floorsTotal: 6 }` inclui `andar-3`.
  - `biblioteca.test.ts`: `scene acima do total é erro` (`checkLibrary` com `total = 3` e um doc `scene: 4` → throws `/'scene' vai de 1 a 3/`); `sceneOf` passa o total.
- [ ] **Step 2:** `npm test` → FAIL nesses testes.
- [ ] **Step 3:** Implementar. Cliente: componentes trocam `FLOORS`/`floorScene(n)`/`t("floorNames")` por `useAndares()`, `andares.length`, `andarScene(andares[n - 1])` e `andares[n - 1].nome`. Servidor: páginas usam `viewAndares(await getAndares(), locale)`. CLI: `name: tower.andares[f.n - 1].nome`. Remover o bloco `floorNames` dos dois JSON e o tipo `FloorKey`. `achievements-server.ts` e `profile.ts` preenchem `floorsTotal: floorCount(tower)`.
- [ ] **Step 4:** `npm run check` → PASS; `grep -rn "FLOOR_NAMES\|FLOOR_IMAGES\|floorScene\|floorNames\|SCENES\b\|\bFLOORS\b" src` sem resultado.
- [ ] **Step 5: Verificação no app.** `npm run dev:db`. Na home, o mapa mostra 8 andares com nomes e imagens; `/desafios` lista os andares; com o idioma em inglês, os nomes vêm de `en.nome`. Teste de fumaça: criar `conteudo/andares/teste.yml` com `ordem: 9` e uma imagem existente, recarregar e ver o 9º andar "em obras"; depois apagar o arquivo.
- [ ] **Step 6: Commit** dos arquivos desta task.

### Task 3b (pedido do usuário durante a execução): andar `emObras`

- `conteudo/andares/*.yml` aceita `emObras: true|false` (padrão `false`; outro valor é erro).
- `Andar`/`AndarView.emObras`; `FloorStatus.obras` = marcado ou sem desafios.
- Andar em obras: não abre (mesmo com desafios), tranca os de cima, `missingForNext = 0`; seus desafios ficam fechados até para trilha e desafio do dia (o já resolvido continua acessível); `nextStep` não aponta para eles.
- O sorteio do desafio do dia pula andares em obras (`andaresEmObras` + `floor: { notIn }` em `src/lib/daily.ts`).
- Testes: `src/lib/andares.test.ts` (parse, `andaresEmObras`) e `src/lib/tower.test.ts` (3 testes de obras).
- Task 4 usa `FloorStatus.obras` no lugar de `f.total === 0` para a aparência "em obras".
