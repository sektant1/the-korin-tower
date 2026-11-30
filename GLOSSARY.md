# A Torre de Korin

Site de desafios de programação em forma de torre: o jogador sobe andares resolvendo desafios, e a Biblioteca guarda posts de estudo.

## Torre

**Torre**:
A progressão inteira do jogador, vista como uma subida de andares.

**Andar**:
Um degrau da Torre, com nome e cenário próprios. Abre quando o andar de baixo tem resolvidos suficientes.
_Avoid_: nível, level, fase

**Em obras**:
Estado de um andar que ainda não pode ser escalado: marcado assim no Registro de Andares, ou ainda sem desafios. Não abre e tranca os andares de cima.
_Avoid_: disabled, under construction, desativado

**Dificuldade**:
O peso de um desafio (1 a 5) que define quantos pontos ele vale. Independe do andar onde o desafio está.
_Avoid_: andar (como sinônimo), level

**Desafio**:
Um problema com enunciado, linguagens aceitas e testes. Mora num andar e pertence a uma categoria.
_Avoid_: exercício, problema, challenge (na prosa)

**Categoria**:
Agrupamento temático de desafios (C, Rust, Sistemas...), ortogonal aos andares.

**Trilha**:
Sequência ordenada de desafios. O próximo passo de uma trilha começada abre mesmo com o andar trancado.
_Avoid_: detonado (nome antigo da página)

**Desafio do dia**:
Um desafio sorteado por dia, sempre aberto e com bônus de pontos.

## Conteúdo

**Registro de Andares**:
A lista ordenada dos andares da Torre, com nome, cenário e estado (em obras ou não). Define quantos andares existem.

**Catálogo**:
Todo o conteúdo editorial versionado no repositório (andares, categorias, trilhas, desafios, posts, séries, mural, fatos), lido e validado como um conjunto.
_Avoid_: CMS (é a ferramenta de edição, não o conteúdo), seed

**Biblioteca**:
A coleção de posts de estudo em Markdown, organizados opcionalmente em séries.

**Série**:
Posts da Biblioteca lidos em ordem, que compartilham o cenário.

**Mural**:
A lista de novidades da home, mais recente primeiro.
_Avoid_: news, changelog

**Cenário**:
A imagem de fundo associada a um andar, reaproveitada em faixas, posts e séries.
