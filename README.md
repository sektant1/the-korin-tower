# 🗼 The Korin Tower

Repositório de desafios de programação (C, C++, Rust e Python: algoritmos, estruturas de dados, sistemas), com cara de homepage pessoal de 1998 e site de games da época, mas funcionando como app moderno: editor com Vim, compilação de verdade em sandbox e testes automáticos. Custo de infraestrutura: zero (Vercel + Supabase, planos grátis).

> Status: **Fase 6 completa** (CLI `korin` no estilo LeetCode, tokens de API, categoria "LeetCode"). Veja o [roadmap](#roadmap).

---

## Arquitetura

```
 Navegador                                      Vercel (Next.js)                     godbolt.org
┌────────────────────────────────────┐  HTTP  ┌──────────────────────────────┐  HTTP ┌──────────────┐
│ CodeMirror 6 + Vim, painel de saída│ ─────▶ │ POST /api/run                │ ────▶ │ Compiler     │
│ Python: Pyodide num Web Worker     │        │   C/C++/Rust: testes do banco│       │ Explorer     │
│   (cache: Service Worker)          │        │   (1 request por lote)       │ ◀──── │ (sandbox)    │
│ :run de C/C++/Rust no /compilador ─┼────────┼──────────────────────────────┼─────▶ │              │
└────────────────────────────────────┘        │ Prisma → PostgreSQL (Supabase)│       └──────────────┘
                                              └──────────────────────────────┘
```

- **Fonte de verdade dos desafios:** arquivos em `/challenges`, versionados no git. `npm run seed` importa para o banco (idempotente).
- **Motor de execução** (`src/lib/runner`, detalhes e medições em [src/lib/runner/README.md](src/lib/runner/README.md)): uma interface, `CodeRunner.runAndTest(code, language, testCases)`, com um motor por linguagem e prazo de 5 s para compilar e rodar o lote inteiro.
  - **C, C++ e Rust** rodam no [Compiler Explorer](https://godbolt.org) (API pública, grátis, sem chave). O `:test`/`:submit` passa por `/api/run`: o navegador manda só o código, e a Vercel manda os testes (até MBs de entrada) num único request, com um driver anexado ao binário que roda cada teste num processo filho e devolve exit code, tempo e o SHA-256 da saída. Assim os testes ocultos não saem do servidor e o veredito é confiável.
  - **Python** roda no navegador: Pyodide num Web Worker dedicado, pré-carregado quando a página abre e guardado pelo Service Worker (`public/runtime-sw.js`) num cache versionado. Na primeira visita aparece um "loading" com barra de progresso (pode seguir em segundo plano). Loop infinito: o Worker é morto com `terminate()` e outro sobe do cache.
- **Correção:** `src/lib/judge/checker.ts` compara a saída (`exact`, que ignora espaços no fim e CRLF, ou `ppm`, pixel a pixel com tolerância). Testes ocultos rodam só no `:submit`, mas não são segredo: o painel mostra entrada e saídas de todos (cortadas em 8 KB).
- **Driver oculto (estilo LeetCode):** `driver.<ext>` no desafio é anexado ao código do jogador antes de compilar. O jogador escreve só as funções/classe; o driver lê o stdin e chama.
- **Contas (Fase 2):** usuário/senha (scrypt) ou GitHub OAuth, cadastro só com convite. Sessão em banco: o cookie `httpOnly` leva um token aleatório e o banco guarda só o sha256. Sem login dá para jogar tudo, com progresso no `localStorage`, mas sem pontos nem solução.
- **Progresso no servidor:** só `/api/run` (submit aprovado) marca "resolvido". A solução de referência só sai de `/api/challenges/<slug>/solution` para quem resolveu ou desistiu. Rascunhos, dicas reveladas e preferências do editor ficam na conta.
- **Comunidade (Fase 3):** trilhas vêm de `conteudo/trilhas/` pelo seed. Guestbook e comentários aceitam texto puro com `` `código` ``, blocos ```` ``` ```` e `||spoiler||`; só quem tem conta escreve. Cada submit aprovado guarda o código (`Submission`), que alimenta "soluções dos outros" (mesma regra da solução de referência) e os recordes. Medalhas não têm tabela: são calculadas do progresso (`src/lib/badges.ts`).
- **Torneio (Fase 5):** desafio do dia com bônus, sequências de dias, recordes de menor código e mais rápido, perfil público (`/jogador/<nome>`) e `/feed.xml`. Design em [docs/fase-5.md](docs/fase-5.md).
- **CLI (Fase 6):** `korin pick <slug>` baixa enunciado, template e testes públicos para uma pasta; `korin test`/`korin submit` usam a mesma `/api/run` do site (C/C++/Rust) ou o `python3` local (Python), autenticados por token pessoal (`Authorization: Bearer korin_...`, gerado em `/conta`). A CLI é um arquivo Node servido pelo próprio site em `/cli/korin.mjs`. Design em [docs/fase-6.md](docs/fase-6.md).
- **Pontos:** 100 × dificuldade; resolver o desafio do dia no próprio dia vale +50%; cada dica revelada antes de resolver tira 20% (mínimo 20%); desistir zera aquele desafio (`src/lib/scoring.ts`).

## A Torre (progressão)

Regras em `src/lib/tower.ts` (puras, com testes), usadas pelo servidor (`/api/run`, perfil, CLI) e pelo navegador (`src/components/Tower.tsx`):

- Os **andares** vêm do Registro de Andares: um arquivo por andar em `conteudo/andares/<slug>.yaml` (`nome`, `ordem`, `imagem` em `public/andares`, `foco`, `emObras`, `en.nome`). Cada desafio diz o seu andar (`floor:`), independente da `difficulty` (que só vale pontos). O andar 1 está sempre aberto; o andar N+1 abre quando o jogador resolve 5 desafios com testes do andar N (ou todos, se há menos que 5). Andar sem desafios, ou marcado `emObras: true`, fica "em obras": não abre e tranca os de cima.
- **Trilhas** (`conteudo/trilhas/`) são escadas: o próximo passo de uma trilha abre mesmo com o andar trancado. O desafio do dia também abre sempre.
- **Esferas do Dragão**: uma por trilha concluída. Medalhas "Meio da Torre" e "Topo da Torre" ao chegar no meio e no último andar.
- Convidado: a tranca é só no navegador (o progresso mora no `localStorage`). Com conta, `/api/run` recusa desafio trancado.
- A home mostra um único "continuar": trilha em andamento, senão o primeiro desafio aberto do andar atual.

## Estrutura de pastas

```
challenges/                    ← desafios (edite aqui)
  <categoria>/<slug>/
    README.md                  ← frontmatter YAML + enunciado em Markdoc
    NOTES.md                   ← notas do professor (opcional)
    template.<ext>             ← código inicial, um por linguagem (só os imports necessários)
    solution.<ext>             ← solução de referência (opcional)
    driver.<ext>               ← main oculto anexado ao código do jogador (opcional)
    tests/public/NN.in, NN.out ← testes visíveis
    tests/hidden/NN.in, NN.out ← testes ocultos
    assets/                    ← imagens usadas no enunciado (./assets/x.svg)
conteudo/                      ← um .yaml por andar, categoria, trilha, série, notícia e fato
biblioteca/                    ← posts em Markdoc; imagens em assets/
prisma/                        ← schema e migrações
scripts/
  seed.ts                      ← importa /challenges para o banco
  verify-challenges.ts         ← roda as soluções contra os testes (motor local)
  local-engine.ts              ← gcc/g++/rustc/python3 da máquina, só para o verify
arquivo/                       ← desafios GLSL/canvas fora do site, guardados para o futuro
cli/                           ← CLI `korin` (um arquivo, sem dependências) + package.json
docs/fase-5.md, fase-6.md      ← design das fases 5 e 6
src/
  app/                         ← páginas e rotas de API (App Router)
    api/run/                   ← C/C++/Rust no Compiler Explorer; registra o resolvido
    api/challenges/[slug]/     ← dicas (uma por vez), solução e testes (para o Python)
    api/cli/                   ← lista, desafio (Markdown cru + testes públicos), desafio do dia, whoami
    (site)/                    ← páginas públicas e painel administrativo
    cli/korin.mjs/             ← download da CLI
    keystatic/                 ← editor local do catálogo
  components/
    workspace/                 ← editor Vim, painel de saída (diagnósticos, diffs, PPM)
    Retro.tsx, PixelSprite.tsx ← marquee, blink, under construction, sprites
  lib/
    languages.ts               ← lista única de linguagens
    challenge-loader.ts        ← lê e valida /challenges
    judge/                     ← checkers e hash da saída normalizada
    diagnostics.ts             ← erros do compilador e de execução em português
    tracks.ts, social.ts       ← trilhas; guestbook e comentários
    badges.ts, profile.ts      ← medalhas e cartão do jogador
    daily.ts, records.ts       ← desafio do dia; códigos aprovados e recordes
    runner/                    ← motor de execução (CodeRunner, Godbolt, Pyodide)
    site-url.ts                ← URL pública (APP_URL ou cabeçalhos)
    client/                    ← estado no navegador e parser de .vimrc
```

## Rodando localmente

Pré-requisitos: Node 22+ e um PostgreSQL (`docker compose up -d db` ou um projeto no Supabase). Para executar código não precisa de nada: C/C++/Rust vão para o Compiler Explorer e Python roda no navegador. Para o `npm run verify`, gcc, g++, rustc e python3 na máquina.

Com `make` (rode `make` sozinho para ver todos os comandos):

```bash
make setup     # npm install, .env, PostgreSQL no Docker, migrações e seed
make invite    # convite do primeiro admin
make dev       # sobe o banco e o Next em http://localhost:3000 (PORT=3001 make dev para trocar)
make check     # typecheck + testes
make verify    # soluções de referência contra os testes (SLUG=fizzbuzz para um só)
make up        # app + banco inteiros no Docker, como na VPS (make down / make logs)
```

Sem `make`, os mesmos fluxos via npm:

```bash
npm install
npm run setup                 # .env, PostgreSQL no Docker, migrações e seed
npm run invite -- --admin     # gera o convite do primeiro admin
npm run dev:db                # sobe o banco e o Next → /entrar → Criar conta
npm run check                 # typecheck + testes
npm run verify                # roda cada solução de referência contra todos os testes (gcc, g++, rustc, python3)
npm run db:down               # para o PostgreSQL (os dados ficam no volume)
```

O PostgreSQL do Docker usa `127.0.0.1:55432` no host. Se você já tem um `.env`
com o banco local na porta `5432`, atualize o host e a porta em `DATABASE_URL`
(e `DIRECT_URL`, se for local) e rode `npm run db:up`. O volume é mantido.
Para usar outra porta no host, defina `POSTGRES_PORT` no `.env` e use a mesma
porta na URL. Entre contêineres, o endereço continua `db:5432`.

Para usar o Supabase em vez do Docker, ajuste `DATABASE_URL` no `.env` e rode `npx prisma migrate deploy && npm run seed`.

## Idiomas (pt / en)

O site fala português e inglês, com [next-intl](https://next-intl.dev) e sem prefixo na URL. O idioma de cada requisição é, nesta ordem: o cookie `korin-lang` (botão PT | EN no cabeçalho), o país do IP (`x-vercel-ip-country` ou `cf-ipcountry`: Brasil → pt, resto → en) e o `Accept-Language` do navegador. Regras em `src/i18n/detect.ts`.

- **Interface:** `src/i18n/messages/pt.json` (fonte) e `en.json`. Server components usam `getTranslations("ns")`; client components, `useTranslations("ns")`. As chaves são tipadas e `npm test` confere que os dois arquivos têm as mesmas chaves, os mesmos parâmetros e que toda mensagem compila.
- **Desafios:** `README.en.md` (frontmatter com `title` e `hints`, corpo é o enunciado) e `NOTES.en.md` ao lado dos originais. O seed grava na tabela `ChallengeTranslation`; sem tradução, aparece o português. `npm run verify` lista os que faltam.
- **Categorias, trilhas e séries:** bloco `en: { name/title, description }` nos arquivos em `conteudo/categorias/`, `conteudo/trilhas/` e `conteudo/series/`.
- **Biblioteca:** um post aparece como foi escrito; `post.en.md` ao lado de `post.md` dá a versão em inglês.
- **Sempre em inglês:** saída do console, mensagens do compilador/juiz, comandos do editor e erros da API.

## Deploy (VPS)

```bash
docker compose up -d --build
```

Sobe `app` (porta 3000) e o PostgreSQL. A cada subida o app roda as migrações e o seed. O código dos jogadores não roda na VPS (vai para o Compiler Explorer ou fica no navegador). Coloque um proxy reverso com HTTPS na frente (Caddy ou nginx). Ele deve **sobrescrever** `X-Forwarded-For`, porque o rate limit usa esse cabeçalho.

Testes dentro do Docker (typecheck e unitários; o `verify` precisa dos compiladores e roda no CI):

```bash
docker compose --profile test run --rm test
```

O compose sobe PostgreSQL 17 (volume `pg-data`), o mesmo motor do Supabase. **GitHub Pages não serve**: o site precisa de servidor Node e banco.

Primeiro admin na VPS: `docker compose exec app npx tsx scripts/invite.ts --admin`. Depois, gere convites em `/admin`.

Login com GitHub (opcional): crie um OAuth App com callback `<APP_URL>/api/auth/github/callback` e defina `APP_URL`, `GITHUB_CLIENT_ID` e `GITHUB_CLIENT_SECRET` (o compose lê do ambiente ou de um `.env` ao lado).

Para atualizar os desafios na VPS: `git pull && docker compose restart app`.

## Deploy (Vercel + Supabase)

O app Next.js inteiro (páginas, `/api`, login) roda na Vercel; o Supabase é só o PostgreSQL. A autenticação continua a própria do site (não usa Supabase Auth).

1. **Supabase:** crie o projeto. Em *Connect*, copie a URL do pooler em modo *Transaction* (porta 6543) para `DATABASE_URL` e a do modo *Session* (porta 5432) para `DIRECT_URL`.
2. **Vercel:** importe o repositório e defina as variáveis `DATABASE_URL`, `DIRECT_URL` e `APP_URL` (ex.: `https://korin.vercel.app`). Não há servidor de execução para configurar; o plano grátis basta. GitHub é opcional (`GITHUB_CLIENT_ID`/`SECRET`).
3. O script `vercel-build` roda `prisma migrate deploy`, o seed de `/challenges` e o build. Cada push atualiza os desafios.
4. Primeiro admin, sem tocar no banco: defina `ADMIN_BOOTSTRAP_CODE` (16+ caracteres, ex.: `openssl rand -hex 16`) na Vercel, faça o redeploy e cadastre-se em `/entrar` usando esse valor como código de convite. Só funciona enquanto não houver admin. Depois, gere convites em `/admin`. Alternativa: `npm run invite -- --admin` da sua máquina com o `.env` apontando para o Supabase.

Limites desse arranjo:
- **Compiler Explorer:** API pública sem SLA. Sem medição de memória; a sandbox deles mata em ~20 s (o nosso prazo é 5 s). Se ele cair, C/C++/Rust param (Python segue no navegador). `GODBOLT_URL` aponta para um espelho próprio, se um dia precisar.
- Rate limit em memória, por instância. Na Vercel cada instância tem o seu, então vale como teto aproximado.

## CI/CD (GitHub Actions)

`.github/workflows/ci.yml` roda em todo PR e push:

- **check:** typecheck, testes unitários, `next build`;
- **database:** Postgres limpo → `prisma migrate deploy` → confere se `schema.prisma` bate com as migrações (pega migração esquecida) → seed duas vezes (idempotente);
- **verify:** roda as soluções de referência contra todos os testes (motor local na VM do Actions). Desafio quebrado barra o deploy;
- **deploy** (só push na `master`, depois dos três acima): `npm run db:deploy` no Supabase (migrações + desafios) e então `vercel build` + `vercel deploy --prebuilt --prod`. Um deploy por vez;
- **deploy-vps** (idem, quando `DEPLOY_TARGET=vps`): entra por SSH na VPS, roda `git pull --ff-only`, `docker compose up -d --build` e remove imagens antigas. O próprio `app` aplica as migrações e o seed ao subir. Também um deploy por vez.

O alvo é escolhido pela variável de repositório `DEPLOY_TARGET` (Settings → Secrets and variables → Actions → Variables): sem ela o deploy vai para a Vercel; com `vps`, vai para a VPS. Para a VPS, crie os segredos `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` (chave privada ed25519 com acesso ao clone) e, se o clone não estiver em `/opt/the-korin-tower`, `VPS_PATH`. A VPS precisa ter Docker + Compose, o repositório clonado com o remoto configurado e um `.env` ao lado do `docker-compose.yml`.

O `vercel.json` desliga o deploy automático da Vercel na `master` (quem faz é o Actions, depois de migrar o banco). PRs continuam ganhando preview pela integração Git da Vercel; o build de preview não mexe no banco.

Configuração da Vercel, uma vez:
1. `npx vercel link` na sua máquina; copie `orgId` e `projectId` de `.vercel/project.json`.
2. Crie um token em vercel.com/account/tokens.
3. No GitHub (Settings → Secrets and variables → Actions) crie `DATABASE_URL`, `DIRECT_URL`, `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`. Opcional: crie o environment `production` com aprovação manual.
4. As variáveis de runtime (`APP_URL`, ...) continuam no painel da Vercel.

Migrações rodam **antes** do código novo subir: prefira migrações que só acrescentam (coluna nova com default, tabela nova). Para remover/renomear, faça em dois deploys.

## CLI (`korin`)

Resolva no seu editor, com a mesma conta e as mesmas regras do site. Instruções completas em `/cli` no site; o resumo:

```bash
curl -fsSL https://<site>/cli/korin.mjs -o ~/.local/bin/korin && chmod +x ~/.local/bin/korin
korin login --url https://<site>      # cole um token gerado em /conta
korin list --todo
korin pick dois-numeros -l rust        # ./dois-numeros/ com README.md, main.rs, tests/ e .korin.json
cd dois-numeros && vim main.rs
korin test --local                     # testes públicos com o rustc da sua máquina
korin submit                           # todos os testes, no servidor (Python: aqui, com seu python3); pontua
```

Outros comandos: `run` (stdin por pipe, `-i arquivo` ou o 1º teste), `push` (salva rascunho na conta), `hint`, `solution`, `giveup`, `daily --pick`, `open`, `config lang=cpp`, `update`. `KORIN_TOKEN`/`KORIN_URL` servem para scripts. O fonte é `cli/korin.mjs`; `cli/package.json` está pronto para um `npm publish` (`npm i -g korin-cli`).

## Editando conteúdo

Rode `npm run dev` e abra [localhost:3000/keystatic](http://localhost:3000/keystatic).
O editor grava no repositório. O servidor de desenvolvimento escuta só na máquina local; não exponha o editor na rede. Não está disponível em produção.

- **Andares, categorias, trilhas, séries, mural e fatos:** um arquivo `.yaml` por item em `conteudo/`.
- **Posts:** arquivos `.md` em `biblioteca/`. Para traduções, mantenha `post.en.md` ao lado de `post.md`.
- **Desafios:** edite `README.md` e `README.en.md` nas coleções de desafios. Use `categoria/slug` como caminho, sem renomear desafios existentes. Templates, soluções, drivers, notas, imagens e testes ficam no editor de código.
- **No editor Markdoc:** use **Fórmula LaTeX** ou **Equação LaTeX** para inserir fórmulas. Para apontar para uma imagem já versionada, use **Imagem do repositório** e informe o Markdown `![descrição](./assets/arquivo.svg)`.

Revise `git diff` antes de commitar. Rode `npm run check` e `npm run verify` para validar o catálogo. Para categorias, trilhas ou desafios, rode `npm run seed` para atualizar o banco local.

## Adicionando um desafio

1. Crie `challenges/<categoria>/<slug>/README.md`:

   ```markdown
   ---
   title: Meu Desafio
   difficulty: 3              # 1 a 5 (pontos)
   floor: 3                   # andar da torre: 1 a N (arquivos em conteudo/andares)
   tags: [ponteiros, parsing]
   languages: [c, cpp, rust, python]  # ids de src/lib/languages.ts
   timeLimitMs: 2000          # por teste, calibrado em C (Python ganha 3x); máx. 5000
   memoryLimitMb: 128         # padrão 256
   checker: exact             # ou: { type: ppm, tolerance: 2, maxBadRatio: 0.01 }
   order: 1                   # ordem dentro da categoria
   hints:
     - "Primeira dica (Markdoc)"
     - "Segunda dica"
   ---

   Enunciado em **[Markdoc](https://markdoc.dev)** (Markdown + tags `{% %}`), com `código`, $fórmulas$ KaTeX e ![imagens](./assets/fig.svg). A sintaxe completa (callouts, título em bloco de código, `process=false`) está no post `biblioteca/bastidores/referencia-do-markdown.md`. O render é um só para enunciados, dicas e posts: `src/lib/render.ts`; `npm run verify` e o seed acusam Markdoc inválido.
   ```

2. Adicione `template.<ext>` para cada linguagem (`c`, `cpp`, `rs`, `py`): só os imports que o desafio precisa e um `main` vazio. Se quiser, `solution.<ext>`, `NOTES.md` e `driver.<ext>` (um `main` oculto anexado ao código do jogador, para ele escrever só as funções; veja `challenges/c/tabela-hash`).
3. Crie os testes: `tests/public/01.in` + `01.out`, `tests/hidden/02.in` + `02.out`...
4. Rode `npm run verify -- <slug>` (a solução precisa passar) e `npm run seed`.

Tradução: crie `README.en.md` com `title`, as mesmas `hints` (mesma quantidade e ordem) e o enunciado em inglês. Palavras que o programa imprime (`sim`, `nao`, `erro`...) não se traduzem.

Categoria nova: adicione `conteudo/categorias/<id>.yaml` (com o bloco `en:`) e crie a pasta `challenges/<id>/`.

Trilha nova: adicione `conteudo/trilhas/<id>.yaml` (`title`, `description`, `steps`, `order`) e rode `npm run seed`.

O painel `/admin` não edita mais desafios. Desafios legados que só existem no banco ficam lá até serem migrados manualmente. `npm run seed -- --prune` apaga desafios versionados que sumiram do disco, junto com o progresso deles.

## Editor

- Vim ligado por padrão (desligue na toolbar ou em Configurações).
- Layout de IDE: enunciado | editor | painel com abas (Saída, Cheat codes, Solução), tudo visível sem rolar a página.
- Comandos ex: `:w` salva rascunho · `:run`/`:make` executa com o stdin da caixa · `:test` testes públicos · `:submit` todos · `:hint` próxima dica · `:stdin` foca a caixa de entrada (lá, `Ctrl+Enter` executa e `Esc` volta ao editor) · `:out` volta para a aba Saída · `:set theme=noite|fosforo|ambar|turbo|win98` · `:q` volta para a lista.
- `.vimrc` simplificado em Configurações: `map`, `nmap`, `imap`, `vmap`, variantes `noremap`, e `set theme=...`.
- Erros de compilação e de execução viram cartões com a linha (clicável), a mensagem e o trecho com `^`; segfault, panic e exceções do Python vêm com o motivo provável em português.
- Se o programa imprime um PPM **P3**, a imagem aparece no terminal de saída. P6 (binário) não sobrevive ao transporte como texto; use P3.

## Imagens próprias (public/fanart)

Coloque arquivos `.gif`, `.png`, `.jpg`, `.webp` ou `.svg` em `public/fanart/`. Não precisa de rebuild:

- `banner.*` aparece no cabeçalho;
- `mascote.*` aparece no topo da home;
- os demais vão para `/galeria` e para um slot aleatório na sidebar.

Textos do portal (mural de novidades e "Você sabia?") ficam em `src/lib/site-content.ts`. Easter egg: ↑↑↓↓←→←→BA fora do editor.

## Segurança

- C/C++/Rust de jogador rodam na sandbox do Compiler Explorer, nunca na Vercel. Python roda no navegador de quem escreveu, num Web Worker (sem acesso à página), morto com `terminate()` no estouro de tempo.
- O veredito de C/C++/Rust é do servidor (os testes saem do banco). O de Python é do navegador: quem quiser trapacear consegue forjar um envio de Python.
- Flags de compilador passam por uma lista de flags permitidas (`src/lib/runner/flags.ts`).
- Rate limit por usuário logado, ou por IP sem login (`RUN_RATE_PER_MINUTE`); login e cadastro: 10/min por IP, em memória.
- Tokens da CLI (`korin_...`) são guardados como sha256, mostrados uma única vez e revogáveis em `/conta`. Valem o mesmo que a sessão do dono; o navegador não os envia sozinho, então não há CSRF por essa via.
- Server Functions do admin conferem `isAdmin` uma a uma; quem não é admin recebe 404. Cookies `SameSite=Lax`, e revelar dica é `POST`, então um link externo não gasta dicas de ninguém.
- Dicas continuam públicas sem login (é um jogo entre convidados: dá para fugir da penalidade abrindo uma aba anônima).
- O Markdoc do conteúdo é tratado como confiável (vem do repositório e, na Fase 2, do admin). HTML cru não é interpretado: aparece como texto.
- Guestbook e comentários **não** passam pelo Markdown: `src/lib/user-text.ts` quebra o texto em pedaços e o React desenha cada um como texto, então não existe HTML de usuário para sanitizar. Só contas escrevem, com limite de 5 mensagens por minuto; autor e admin apagam.
- "Soluções dos outros" segue a regra da solução de referência. O placar de recordes é público, mas só mostra nome, linguagem e número.

## Roadmap

- [x] **Fase 1:** layout retrô, lista por categoria, página do desafio com editor Vim, execução C/C++/Rust com testes stdin/stdout, seed de `/challenges`. Também entraram o preview PPM e o canvas GLSL, necessários para os desafios de exemplo.
- [x] **Fase 2:** login (usuário/senha ou GitHub) e convites, progresso e rascunhos no banco, painel admin, Hall of Fame com pontos, solução liberada pelo servidor.
- [x] **Fase 3:** trilhas (`conteudo/trilhas/`), guestbook, comentários com spoiler, medalhas, soluções dos outros jogadores.
- [x] **Fase 4:** C/C++ com raylib/SDL2 via Emscripten (WASM) no canvas. Removida no motor novo; os desafios estão em `arquivo/`.
- [x] **Fase 5:** torneio: desafio do dia com bônus, sequências, recordes (menor código, mais rápido), perfil público e feed RSS. Design em [docs/fase-5.md](docs/fase-5.md).
- [x] **Fase 6:** CLI `korin` no estilo LeetCode (pick/test/submit do terminal), tokens de API, categoria "LeetCode" com link para os originais e trilha "Maratona de entrevista". Design em [docs/fase-6.md](docs/fase-6.md).

Limitações conhecidas:
- Recordes usam o **último** código aprovado de cada jogador por linguagem; o tempo vem do motor e é ruidoso.
- A torre fala C, C++, Rust e Python. GLSL e canvas (raylib/SDL2) saíram com o motor novo (`arquivo/`).
- Sem medição de memória (o Compiler Explorer não informa; o Pyodide não limita).
