# Desempenho do site e do Keystatic em desenvolvimento

O Keystatic deve listar o catálogo sem ler arquivos alheios à edição. Hoje, o
endpoint `/api/keystatic/tree` leva 2,8–3,6 s com a rota já compilada. Em uma
cópia do catálogo, excluir somente os testes dos desafios reduziu a varredura
de 183–334 ms para 37–64 ms.

O site deve conseguir usar o PostgreSQL do projeto mesmo quando outro serviço
ocupa a porta 5432. O banco isolado confirmou que a configuração atual pode
causar HTTP 500, mas não explica a demora restante: a home ainda levou
1,8–2,3 s após compilar.

## Abordagem aprovada

- Limitar a listagem do Keystatic ao conteúdo editável, sem atrasar a chegada
  de mudanças do disco por cache. Manter a leitura de blobs e as gravações
  com o adaptador oficial, e preservar o bloqueio fora do desenvolvimento.
- Usar 55432 como porta padrão do PostgreSQL no host, com opção de
  sobrescrever via `POSTGRES_PORT`. A porta interna continua 5432 e o
  volume não muda. Quem já tem `.env` ajusta `DATABASE_URL` local para
  a nova porta ou configura `POSTGRES_PORT=5432` para manter a antiga.
- Comparar as mesmas rotas com banco saudável e medir o custo da renderização
  antes de propor mudanças no site. Não mudar cache, sessão ou regras de jogo
  sem evidência de que resolvem o gargalo medido.

Esperar por uma atualização do Keystatic não resolve o problema na versão
instalada. Ignorar os testes em `.gitignore` encurta a varredura, mas pode
ocultar novas fixtures do Git. A listagem delimitada evita os dois problemas.
