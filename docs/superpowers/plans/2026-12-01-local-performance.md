# Local Performance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Acelerar a listagem do catálogo e diagnosticar o tempo do site com um PostgreSQL acessível.

**Architecture:** Restringir somente a árvore do catálogo à origem dos arquivos editáveis. Tornar configurável a porta publicada pelo Compose e comparar o custo do site entre requisições frias e quentes.

**Tech Stack:** Next.js 16.4.6, Keystatic 0.6.10, TypeScript, PostgreSQL, Docker Compose.

**Spec:** [Desempenho local](../specs/2026-12-01-local-performance-design.md).

## Global Constraints

- Sem dependências novas, alterações no volume PostgreSQL, cache persistente do catálogo ou mudanças nas regras do site.
- API e painel do Keystatic continuam habilitados só em desenvolvimento.
- Porta padrão publicada pelo Compose passa a 55432; porta interna continua 5432.

## Review Focus

- Arquivos criados, editados ou removidos fora do painel aparecem na próxima leitura.
- Desafios em português e inglês funcionam; fixtures e código não entram na árvore.
- Blobs usam o mesmo SHA que a árvore; gravações permanecem com o adaptador oficial.
- A árvore continua indisponível em produção e mantém os requisitos de cabeçalho do adaptador.
- A porta configurável afeta só os clientes no host; clientes Docker continuam em `db:5432`.

### Tarefa 1: Restringir a árvore do Keystatic

**Arquivos:** `src/lib/keystatic-tree.ts`, `src/lib/keystatic-tree.test.ts`, `src/app/api/keystatic/[[...params]]/route.ts`.

**Interfaces:** `readKeystaticTree(root: string): Promise<TreeEntry[]>`; `TreeEntry` segue o formato `path`, `mode`, `type`, `sha` do Keystatic instalado.

- [x] Exercitar a árvore atual com `curl -fsS -H 'no-cors: 1'` e confirmar que inclui pelo menos uma entrada sob `challenges/**/tests/`.
- [x] Escrever testes com repositório temporário: listar YAML de `conteudo/`, Markdown de `biblioteca/` e `README.md`/`README.en.md` dos desafios; excluir testes, código e arquivos fora do catálogo. Verificar mudança de SHA em edição, inclusão de arquivo novo e remoção na leitura seguinte.
- [x] Executar `npx tsx --test src/lib/keystatic-tree.test.ts` e confirmar o vermelho antes da implementação.
- [x] Implementar a árvore com paths relativos e hashes Git compatíveis. Percorrer somente os diretórios editoriais e, em `challenges/`, as pastas de categorias e desafios, sem entrar em `tests`, `solutions`, `templates` ou `assets`. Usar a árvore delimitada no GET de `/api/keystatic/tree`; delegar os outros métodos e rotas ao adaptador oficial.
- [x] Confirmar testes verdes, HTTP 400 sem `no-cors: 1`, HTTP 404 em produção e igualdade de hashes de blobs editoriais com a árvore original. Validar listagem, leitura e gravação com uma cópia descartável. Medir novamente a árvore com três requisições quentes.

### Tarefa 2: Mudar a porta padrão do PostgreSQL local para 55432

**Arquivos:** `docker-compose.yml`, `.env.example`, `README.md`.

**Interface:** `POSTGRES_PORT` controla apenas a porta publicada, no endereço `127.0.0.1`.

- [x] Rodar `docker compose config --format json` e verificar que antes da alteração a porta publicada é 5432 em vez de 55432.
- [x] Configurar `127.0.0.1:${POSTGRES_PORT:-55432}:5432`. Alinhar `.env.example` com `127.0.0.1:55432` em `DATABASE_URL`. Documentar a atualização manual do `.env` existente e como manter 5432 via `POSTGRES_PORT=5432`.
- [x] Repetir a verificação sem `POSTGRES_PORT` (porta publicada 55432, alvo 5432) e com `POSTGRES_PORT=55433` (porta publicada 55433, alvo 5432). Conferir que `app` e `test` ainda usam `db:5432` e que `pg-data` não mudou.

### Tarefa 3: Isolar a demora que resta no site

**Arquivos:** `src/components/Avatar.tsx`, `src/components/Avatar.test.ts`.

- [x] Medir `/`, `/sobre`, `/desafios`, `/biblioteca` e `/keystatic` com banco saudável: primeira abertura e três requisições subsequentes.
- [x] Comparar compilação com tempo de aplicação e usar um perfil ou instrumentação temporária no layout comum para distinguir consultas, carregamento de dados e renderização.
- [x] Agrupar os pixels do avatar de visitante por cor, reduzindo seus nós SVG de 265 para 8 sem mudar o desenho. Confirmar o vermelho e o verde em `npx tsx --test src/components/Avatar.test.ts` e comparar as mesmas rotas.
- [x] Rodar `npm run check` e `git diff --check`.

## Resultado local

- A árvore do Keystatic caiu de 236 KB para 22 KB, mantendo os 116 hashes
  editoriais. Requisições quentes passaram de 2,5–2,7 s para 0,23–0,68 s.
  O salvamento continua usando o adaptador oficial.
- A medição encontrou custo na coleta de pilhas de depuração do React. O
  avatar passou de 265 para 8 elementos SVG, com os mesmos 264 pixels.
  A mediana da home após compilação passou de 1,63 s para 1,21 s.
- O PostgreSQL respondeu em `127.0.0.1:55432` com o volume existente e
  35 desafios. Nenhuma migração pendente. Site e Keystatic retornaram 200.
- Verificação final: 208 testes aprovados e typecheck sem erros.
