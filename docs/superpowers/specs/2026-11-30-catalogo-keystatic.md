# Catálogo editável pelo Keystatic

Data: 2026-11-30. Decisões tomadas na revisão de arquitetura (ver `GLOSSARY.md` e `docs/adr/0001-catalogo-no-git-editado-pelo-keystatic.md`).

## Objetivo

Adicionar e editar conteúdo (andares, categorias, trilhas, desafios, posts, séries, mural, fatos) sem mexer em código TypeScript, por uma UI local (Keystatic em `npm run dev`) que grava arquivos no repositório. Tudo continua versionado no git e validado no CI.

## Decisões

1. **Keystatic, `storage: { kind: "local" }`.** UI em `/keystatic` só em desenvolvimento; em produção a rota e a API dele respondem 404. Payload recusado (ADR 0001).
2. **Andar separado de Dificuldade.** Todo desafio ganha `floor:` obrigatório (1..N, N = número de andares cadastrados). `difficulty` continua 1..5 e só define pontos e conquistas por dificuldade. Migração: cada README recebe `floor: <difficulty atual>`.
3. **Andares são dados**: um arquivo YAML por andar em `conteudo/andares/<slug>.yml` com `nome`, `ordem`, `imagem`, `foco` e `en.nome`. O número do andar é a posição pela `ordem` (1..N, contígua). Substitui `FLOORS`, `FLOOR_NAMES`, `FLOOR_IMAGES`, `FLOOR_FOCUS`, `SCENES` e `floorNames` das mensagens.
4. **Listas viram um arquivo por item** (categorias, trilhas, séries, mural, fatos), com campo `ordem`. Sai `categories.yml`/`tracks.yml`/`series.yml` como lista na raiz.
5. **Formato do texto passa a ser Markdoc** (`.md` com tags `{% %}`), porque o Keystatic regrava o corpo no dialeto Markdoc. O site renderiza com `@markdoc/markdoc`, num único módulo de render para enunciados, notas, dicas e posts.
7. **A UI do Keystatic segue a identidade do site, na medida do possível**: `ui.brand` (nome "A Torre de Korin" + marca do site) e uma folha de estilo injetada no `layout.tsx` do `/keystatic` que sobrescreve as variáveis de cor e tipografia do Keystar UI com as do `globals.css` (fonte, roxo `#201738`, acentos). O layout interno continua o do Keystatic. O que não der para igualar ao site recebe estilo old web / web 1.0 (neocities): bordas chanfradas, botões em relevo, fonte bitmap/monoespaçada, cores chapadas e sem sombras modernas.
6. **Desafios no Keystatic: só README** (frontmatter + enunciado) e `README.en.md`. Templates, soluções, drivers e testes continuam arquivos editados no editor. O editor de desafios do painel admin sai.

## Achados do spike (Keystatic 0.6.10 / @keystatic/next 5.0.5, Next 16.4.6)

- Peer deps aceitam Next ≥14 e React 19. Instalação: `keystatic.config.ts`, `src/app/keystatic/{keystatic.ts,layout.tsx,[[...params]]/page.tsx}`, `src/app/api/keystatic/[...params]/route.ts`. O `layout.tsx` do Keystatic precisa ficar fora do layout raiz do site (header, TowerProvider, i18n).
- `path: "challenges/**/README"` funciona: slug `c/fizzbuzz`, arquivo `challenges/c/fizzbuzz/README.md`. `path: "biblioteca/**"` idem para posts.
- **O schema precisa listar todo campo do frontmatter**: campo desconhecido impede abrir a entrada ("Key on object value \"challenges\" is not allowed").
- `fields.markdoc({ extension: "md" })` regrava Markdown GFM: tabelas viram `{% table %}`, `title="x"` em blocos de código some, `> [!NOTE]` perde o `>` da continuação, `2.` vira `1.`, alinhamento de coluna some.
- `fields.mdx` não serve: lê `{n(n+1)}` do LaTeX como expressão JS e recusa abrir.
- Com o conteúdo já no dialeto Markdoc, o round-trip é estável: callouts `{% callout type="tip" title="..." %}` (componente `wrapper`), ```` ```c {% title="hello.c" %} ```` (`options.codeBlock.schema.title`) e `$...$`/`$$...$$` sobrevivem; o 2º salvamento só muda a linha editada.
- **Markdoc processa `{% %}` dentro de blocos de código** (padrão `process=true`). Exemplos de sintaxe precisam de `{% process=false %}`; o schema do codeBlock precisa de `process` (checkbox, padrão true), e o Keystatic escreve `process=true` explícito em todo bloco na 1ª gravação (normalização única).
- Frontmatter é normalizado uma vez (listas em bloco, strings longas com `>-`), estável depois.
- `@markdoc/markdoc` renderiza o arquivo normalizado sem erro de validação; math continua como texto `$...$` e precisa de uma transformação KaTeX própria.

## Roteiro

- **Plano A**: Registro de Andares + `floor` nos desafios (sem Keystatic). Corrige os andares 6–8 inalcançáveis.
- **Plano B**: Render único em Markdoc (enunciados, notas, dicas, posts, CLI) + migração do conteúdo existente para o dialeto Markdoc.
- **Plano C**: Keystatic (coleções de andares, categorias, trilhas, séries, mural, fatos, posts, desafios), listas em um arquivo por item, remoção do editor de desafios do admin.
