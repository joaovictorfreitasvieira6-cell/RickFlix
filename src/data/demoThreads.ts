/**
 * Synthetic PT-BR Threads, replies, Upvotes and Spoiler flags for the V1 UI
 * before backend Thread contracts exist.
 */

export interface DemoReply {
  id: string;
  authorName: string;
  authorHandle: string;
  inCircle: boolean;
  createdAt: string;
  body: string;
  upvotes: number;
  hasSpoiler: boolean;
}

export interface DemoThread {
  id: string;
  workId: string;
  title: string;
  authorName: string;
  authorHandle: string;
  inCircle: boolean;
  createdAt: string;
  body: string;
  upvotes: number;
  hasSpoiler: boolean;
  replies: DemoReply[];
}

const THREADS_BY_WORK: Record<string, DemoThread[]> = {
  interstellar: [
    {
      id: "t-int-1",
      workId: "interstellar",
      title:
        "A cena das ondas em Miller ainda é o melhor uso de relógio como tensão sonora",
      authorName: "Ana Lima",
      authorHandle: "ana.lima",
      inCircle: true,
      createdAt: "há 3h",
      body: "Cada tique da trilha do Hans Zimmer equivale a um dia inteiro na Terra. Quando você percebe isso na segunda assistida, o ritmo da sequência muda completamente e o silêncio ao voltar pra nave pesa o dobro.",
      upvotes: 42,
      hasSpoiler: false,
      replies: [
        {
          id: "r-int-1a",
          authorName: "Bruno Reis",
          authorHandle: "bruno.reis",
          inCircle: true,
          createdAt: "há 2h",
          body: "Exato. E o corte seco direto para as mensagens acumuladas de 23 anos faz a teoria da relatividade virar soco emocional sem precisar de exposição.",
          upvotes: 19,
          hasSpoiler: false,
        },
        {
          id: "r-int-1b",
          authorName: "Marina Costa",
          authorHandle: "marina.c",
          inCircle: false,
          createdAt: "há 52min",
          body: 'No final, quando o Cooper descobre que o "fantasma" no quarto da Murph era ele mesmo dentro do tesserato enviando os dados quânticos pelo ponteiro do relógio, o tema do tempo fecha em círculo perfeito.',
          upvotes: 11,
          hasSpoiler: true,
        },
      ],
    },
    {
      id: "t-int-2",
      workId: "interstellar",
      title: "O plano B do Dr. Brand e a mentira da equação da gravidade",
      authorName: "Lucas Sato",
      authorHandle: "lucas.sato",
      inCircle: false,
      createdAt: "há 7h",
      body: "O professor Brand já sabia há décadas que a equação nunca fechava sem os dados da singularidade. Ele mandou a tripulação sabendo que a humanidade na Terra não seria salva e apostou tudo nos embriões congelados. A Murph descobrindo isso no leito de morte dele é brutal.",
      upvotes: 28,
      hasSpoiler: true,
      replies: [
        {
          id: "r-int-2a",
          authorName: "Carla Nunes",
          authorHandle: "carla.nunes",
          inCircle: true,
          createdAt: "há 5h",
          body: "E faz a traição do Dr. Mann parecer quase um espelho covarde da mesma desesperança.",
          upvotes: 14,
          hasSpoiler: true,
        },
      ],
    },
    {
      id: "t-int-3",
      workId: "interstellar",
      title:
        "TARS e CASE continuam sendo os robôs mais originais da ficção recente",
      authorName: "Bruno Reis",
      authorHandle: "bruno.reis",
      inCircle: true,
      createdAt: "ontem",
      body: "Zero tentativa de fazer rosto humanoide. São monólitos articulados com humor calibrável em porcentagem e ainda assim têm mais carisma que metade dos coadjuvantes sci-fi da última década.",
      upvotes: 17,
      hasSpoiler: false,
      replies: [],
    },
  ],
  rdr2: [
    {
      id: "t-rdr-1",
      workId: "rdr2",
      title:
        "O ritmo lento do Capítulo 2 é justamente o que faz o acampamento parecer lar",
      authorName: "Bruno Reis",
      authorHandle: "bruno.reis",
      inCircle: true,
      createdAt: "há 4h",
      body: "Muita gente reclama de cortar lenha e jogar dominó em Horseshoe Overlook, mas sem essas conversas banais ao redor da fogueira você não sentiria o peso da gangue se desfazendo depois.",
      upvotes: 36,
      hasSpoiler: false,
      replies: [
        {
          id: "r-rdr-1a",
          authorName: "Ana Lima",
          authorHandle: "ana.lima",
          inCircle: true,
          createdAt: "há 2h",
          body: "Concordo totalmente. O diário ilustrado do Arthur é metade da alma do jogo.",
          upvotes: 12,
          hasSpoiler: false,
        },
      ],
    },
    {
      id: "t-rdr-2",
      workId: "rdr2",
      title: "A última cavalgada do Arthur voltando para Beaver Hollow",
      authorName: "Carla Nunes",
      authorHandle: "carla.nunes",
      inCircle: true,
      createdAt: "há 9h",
      body: 'Com a tuberculose já avançada e "That\'s the Way It Is" tocando enquanto ecoam as falas de quem ele ajudou, o jogo deixa de ser faroeste de ação e vira elegia pura. Entregar o chapéu ao John no final destrói qualquer um.',
      upvotes: 51,
      hasSpoiler: true,
      replies: [],
    },
  ],
};

export function getInitialThreadsForWork(
  workId: string,
  workTitle: string
): DemoThread[] {
  if (THREADS_BY_WORK[workId]) {
    return THREADS_BY_WORK[workId];
  }
  return [
    {
      id: `t-${workId}-1`,
      workId,
      title: `O que mais te marcou em ${workTitle}?`,
      authorName: "Ana Lima",
      authorHandle: "ana.lima",
      inCircle: true,
      createdAt: "há 4h",
      body: `Abrindo discussão sem spoilers sobre ritmo, direção e o que faz ${workTitle} se destacar no catálogo.`,
      upvotes: 24,
      hasSpoiler: false,
      replies: [
        {
          id: `r-${workId}-1a`,
          authorName: "Bruno Reis",
          authorHandle: "bruno.reis",
          inCircle: true,
          createdAt: "há 2h",
          body: "A construção de atmosfera segura a atenção mesmo nos momentos mais calmos.",
          upvotes: 9,
          hasSpoiler: false,
        },
      ],
    },
    {
      id: `t-${workId}-2`,
      workId,
      title: `Análise do ato final e reviravolta de ${workTitle}`,
      authorName: "Carla Nunes",
      authorHandle: "carla.nunes",
      inCircle: true,
      createdAt: "há 8h",
      body: `O desfecho inverte a premissa inicial e explica cada pista deixada no primeiro ato de ${workTitle}. Vale rever a cena de abertura depois de terminar.`,
      upvotes: 18,
      hasSpoiler: true,
      replies: [],
    },
  ];
}
