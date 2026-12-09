# RickFlix

Catálogo colaborativo de filmes e jogos que combina avaliações, lista pessoal, discussões em comunidade por obra e espaços privados entre amigos.

## Language

**Obra**:
Um filme ou jogo cadastrado no catálogo global por importação canônica de provedores externos (TMDB para filmes, RAWG para jogos).
_Avoid_: Filme (quando incluir jogos), título, item, mídia

**Usuário**:
Uma conta global na plataforma, autenticada via provedor externo (OAuth), que pode avaliar **Obras**, manter sua **Watchlist**, participar de **Threads** públicas e ingressar em **Círculos**.
_Avoid_: Membro (no sentido global), conta, perfil

**Review**:
A avaliação individual de um **Usuário** sobre uma **Obra**, composta por nota (1 a 5) e texto opcional; cada **Usuário** tem no máximo uma **Review** por **Obra**.
_Avoid_: Comentário, crítica, post

**Thread**:
Um tópico de discussão pública ligado a uma **Obra**, iniciado por qualquer **Usuário**, com corpo, comentários em dois níveis e votos (**Upvote** / **Downvote**); o comentário raiz mais votado sem **Spoiler** pode aparecer em destaque nos detalhes da **Obra**.
_Avoid_: Chat, fórum, review

**Upvote**:
Um voto positivo (`+1`) de um **Usuário** em uma **Thread** ou comentário, alternável com **Downvote** (um voto ativo por alvo), que compõe o saldo (`score`) usado para ordenar discussões e eleger destaques na **Obra**.
_Avoid_: Like, curtida, reação

**Downvote**:
Um voto negativo (`-1`) de um **Usuário** em uma **Thread** ou comentário, alternável com **Upvote** (um voto ativo por alvo), que reduz o saldo (`score`) para ordenação e recolhimento de comentários muito negativados.
_Avoid_: Dislike, denúncia, bloqueio

**Círculo**:
Um grupo privado de amigos dentro da plataforma onde **Usuários** convidados compartilham e comparam **Reviews**, **Watchlists** e recomendações sobre o catálogo global.
_Avoid_: Comunidade, sala, servidor

**Watchlist**:
A lista pessoal de um **Usuário** ("Minha Dimensão") com **Obras** marcadas para assistir/jogar (`want`) ou já concluídas (`done`).
_Avoid_: Backlog (na interface), favoritos, biblioteca

**Spoiler**:
Marcação explícita em uma **Thread** ou comentário que indica conteúdo revelador sobre a **Obra**, ocultando o texto até confirmação intencional do **Usuário** conforme sua preferência.
_Avoid_: Alerta, censura, blur
