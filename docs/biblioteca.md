# Biblioteca

Posts da página `/biblioteca`: tutoriais, guias, referências e artigos, em Markdown.
Os arquivos daqui são o próprio conteúdo, sem seed nem banco. O post entra no ar no próximo deploy.

- `*.md` em qualquer subpasta viram posts (exceto `README.md`, arquivos começando com `_` e a pasta `assets/`).
- `conteudo/series/<id>.yaml` define uma série por arquivo.
- `assets/` guarda imagens; no Markdown use `![alt](./assets/arquivo.png)`.

Guia completo: [Escrevendo um post](../biblioteca/bastidores/escrevendo-um-post.md). Rode `npm run dev` e abra `/keystatic` para editar os posts.

Validação: `npm test` inclui um teste que carrega esta pasta inteira e falha se algum frontmatter estiver errado.
