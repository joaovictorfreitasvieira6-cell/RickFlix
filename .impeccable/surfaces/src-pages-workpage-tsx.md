---
version: 1
slug: "src-pages-workpage-tsx"
primary_target: "src/pages/WorkPage.tsx"
related_targets: ["src/components/AppShell.tsx"]
---

# Surface Brief: Página da Obra e Navegação Principal

- **Scope:** `src/pages/WorkPage.tsx`, `src/components/AppShell.tsx`, `src/index.css`
- **Visitor Mode:** Operate (dark mode padrão V1, uso noturno recorrente em PT-BR)
- **Audience & Job:** Membros da comunidade e grupos de amigos avaliando filmes/jogos, gerenciando "Minha Dimensão" e debatendo em threads com upvote e proteção contra spoilers.
- **Constraints:** Sem capas com copyright commitadas; sem neon cyberpunk genérico; sem kickers/eyebrows acima de headings; manter os 90 testes Vitest existentes passando.
- **Chosen Sketch:** `.impeccable/mocks/decision/assigned.html`

## Direction contract

- **THESIS:** Dossiê cinematográfico escuro onde a Página da Obra une catálogo, avaliação e debate em threads sob uma moldura tática mínima, recusando o template genérico de cards cinza com brilho neon.
- **OWN-WORLD:** Fundo obsidiana-índigo (`#0b0d14`) com superfícies elevadas (`#111622`), acento carmesim de transmissão (`#dc264c`) para ações primárias e rota ativa, filetes ciano táticos (`#58b5c2`) exclusivamente em colchetes de moldura e foco, ocre-ouro (`#c9a23f`) para notas/estrelas, e tipografia Barlow Condensed + Public Sans + JetBrains Mono tabular.
- **STORY:** Ao abrir uma obra, o visitante identifica título, nota média do círculo e estado na "Minha Dimensão" em segundos, escreve ou edita sua avaliação sem atrito e navega pelas threads votando ou revelando spoilers sob confirmação explícita.
- **FIRST VIEWPORT:** Barra superior horizontal fixa com marca RickFlix e os 5 links reais do app; logo abaixo, banner da Obra emoldurado por colchetes ciano de 1px reunindo capa 2:3, título display espaçado, sinopse, botões de Watchlist/Escudo Spoiler e distribuição tabular de notas; abaixo, workspace de duas colunas com Threads da Comunidade à esquerda e Sua Avaliação + Círculo de Amigos à direita.
- **FORM:** Chromatic Codec Cinema (candidato 5 da lista aterrada), seed:531594b082a929aa.
- **FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
