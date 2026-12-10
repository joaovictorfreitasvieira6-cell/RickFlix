import { KIND_LABELS } from '../domain/kinds';
import { titleRef, titleUrl } from '../titles/titlePaths';
import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useCatalog } from "../state/useCatalog";
import {
  averageRating,
  ratingDistribution,
  reviewsForWork,
} from "../domain/stats";
import { WorkCover } from "../components/WorkCover";
import { StarRating } from "../components/StarRating";
import { ReviewForm } from "../components/ReviewForm";
import { ReviewList } from "../components/ReviewList";
import { RatingDistribution } from "../components/Charts";
import {
  getInitialThreadsForWork,
  type DemoReply,
  type DemoThread,
} from "../data/demoThreads";

function IconChevronUp() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.5 10L8 5.5L12.5 10"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconShield() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8 1.75L13.25 3.75V7.75C13.25 11.05 11.02 13.72 8 14.5C4.98 13.72 2.75 11.05 2.75 7.75V3.75L8 1.75Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M8 5.5V8.5M8 10.75H8.01"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconBookmark({ filled }: { filled: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill={filled ? "currentColor" : "none"}
      aria-hidden="true"
    >
      <path
        d="M4 2.5H12V13.75L8 11L4 13.75V2.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconPlus() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8 3.25V12.75M3.25 8H12.75"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconArrowLeft() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M10 3.5L5.5 8L10 12.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconMessage() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.5 3.5H13.5V10.75H6.5L3.5 13V10.75H2.5V3.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WorkPage() {
  const { workId } = useParams();
  const {
    snapshot,
    currentMemberId,
    addReview,
    addToWatchlist,
    setWatchStatus,
  } = useCatalog();
  const work = snapshot.works.find((item) => item.id === workId);

  const [threadsByWork, setThreadsByWork] = useState<
    Record<string, DemoThread[]>
  >({});
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [upvotedIds, setUpvotedIds] = useState<Record<string, boolean>>({});
  const [revealedSpoilers, setRevealedSpoilers] = useState<
    Record<string, boolean>
  >({});
  const [spoilerShieldOn, setSpoilerShieldOn] = useState(true);
  const [threadFilter, setThreadFilter] = useState<"hot" | "safe">("hot");
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [draftSpoiler, setDraftSpoiler] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");
  const [replySpoiler, setReplySpoiler] = useState(false);
  const nextPreviewId = useRef(0);

  if (!work) {
    return (
      <div className="page">
        <p className="empty">
          Obra não encontrada. <Link to="/explore">Voltar ao catálogo</Link>
        </p>
      </div>
    );
  }

  const ref = titleRef(work);
  if (ref) return <Navigate to={titleUrl(ref)} replace />;

  const workReviews = reviewsForWork(snapshot.reviews, work.id);
  const avg = averageRating(workReviews);
  const mine = workReviews.find(
    (review) => review.memberId === currentMemberId
  );
  const friendReviews = workReviews.filter(
    (review) => review.memberId !== currentMemberId
  );
  const watchlistEntry = snapshot.watchlist.find(
    (entry) => entry.workId === work.id && entry.memberId === currentMemberId
  );
  const currentMember = snapshot.members.find((m) => m.id === currentMemberId);

  const baseThreads =
    threadsByWork[work.id] ?? getInitialThreadsForWork(work.id, work.title);
  const visibleThreads = baseThreads
    .filter((thread) => (threadFilter === "safe" ? !thread.hasSpoiler : true))
    .slice()
    .sort((a, b) => {
      const scoreA = a.upvotes + (upvotedIds[a.id] ? 1 : 0);
      const scoreB = b.upvotes + (upvotedIds[b.id] ? 1 : 0);
      return scoreB - scoreA;
    });

  const openThread = activeThreadId
    ? (baseThreads.find((t) => t.id === activeThreadId) ?? null)
    : null;

  function toggleUpvote(id: string) {
    setUpvotedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function revealSpoiler(id: string) {
    setRevealedSpoilers((prev) => ({ ...prev, [id]: true }));
  }

  function handleCreateThread(event: FormEvent) {
    event.preventDefault();
    if (!work) return;
    const title = draftTitle.trim();
    const body = draftBody.trim();
    if (!title || !body) return;

    const created: DemoThread = {
      id: `t-new-${++nextPreviewId.current}`,
      workId: work.id,
      title,
      authorName: currentMember?.name ?? "Você",
      authorHandle: (currentMember?.name ?? "voce")
        .toLowerCase()
        .replace(/\s+/g, "."),
      inCircle: true,
      createdAt: "agora",
      body,
      upvotes: 1,
      hasSpoiler: draftSpoiler,
      replies: [],
    };
    setThreadsByWork((prev) => ({
      ...prev,
      [work.id]: [created, ...(prev[work.id] ?? baseThreads)],
    }));
    setUpvotedIds((prev) => ({ ...prev, [created.id]: true }));
    setDraftTitle("");
    setDraftBody("");
    setDraftSpoiler(false);
    setComposerOpen(false);
    setActiveThreadId(created.id);
  }

  function handleAddReply(event: FormEvent) {
    event.preventDefault();
    if (!work || !openThread) return;
    const body = replyDraft.trim();
    if (!body) return;

    const newReply: DemoReply = {
      id: `r-new-${++nextPreviewId.current}`,
      authorName: currentMember?.name ?? "Você",
      authorHandle: (currentMember?.name ?? "voce")
        .toLowerCase()
        .replace(/\s+/g, "."),
      inCircle: true,
      createdAt: "agora",
      body,
      upvotes: 1,
      hasSpoiler: replySpoiler,
    };

    setThreadsByWork((prev) => {
      const current = prev[work.id] ?? baseThreads;
      return {
        ...prev,
        [work.id]: current.map((t) =>
          t.id === openThread.id
            ? { ...t, replies: [...t.replies, newReply] }
            : t
        ),
      };
    });
    setReplyDraft("");
    setReplySpoiler(false);
  }

  function handleWatchlistClick() {
    if (!work) return;
    if (!watchlistEntry) {
      addToWatchlist(work.id);
      return;
    }
    setWatchStatus(
      watchlistEntry.id,
      watchlistEntry.status === "done" ? "want" : "done"
    );
  }

  const kindLabel = KIND_LABELS[work.kind];

  return (
    <div className="page work-page">
      <section className="work-stage-hero" aria-labelledby="work-title">
        <div className="work-stage-hero__cover">
          <WorkCover work={work} />
        </div>

        <div className="work-stage-hero__main">
          <p className="work-stage-hero__meta mono-meta">
            {kindLabel} · {work.year ?? "Ano desconhecido"} · {work.genres.join(" / ")}
          </p>

          <h1 id="work-title" className="work-stage-hero__title">
            {work.title}
          </h1>

          <p className="work-stage-hero__synopsis">{work.synopsis}</p>

          <div className="work-stage-hero__actions">
            <button
              type="button"
              className={watchlistEntry ? "button button--primary" : "button"}
              onClick={handleWatchlistClick}
            >
              <IconBookmark filled={Boolean(watchlistEntry)} />
              {!watchlistEntry
                ? "Adicionar à Minha Dimensão"
                : watchlistEntry.status === "done"
                  ? "Minha Dimensão · Concluída"
                  : "Minha Dimensão · Na fila"}
            </button>

            <button
              type="button"
              className="button button--ghost"
              aria-pressed={spoilerShieldOn}
              onClick={() => setSpoilerShieldOn((prev) => !prev)}
            >
              <IconShield />
              {spoilerShieldOn
                ? "Escudo Spoiler: ativo"
                : "Escudo Spoiler: livre"}
            </button>
          </div>
        </div>

        <aside
          className="work-stage-hero__score"
          aria-label="Resumo das avaliações"
        >
          <div className="score-readout">
            <span className="score-readout__value">
              {workReviews.length > 0 ? avg.toFixed(1) : "—"}
            </span>
            <div className="score-readout__meta">
              <StarRating value={Math.round(avg)} label="Média do grupo" />
              <span className="mono-meta">
                {workReviews.length} avaliação(ões)
              </span>
            </div>
          </div>

          <RatingDistribution counts={ratingDistribution(workReviews)} />
        </aside>
      </section>

      <div className="work-workspace">
        <section className="threads-section" aria-labelledby="threads-title">
          <p className="muted">Prévia local: tópicos, respostas e votos não são salvos nem compartilhados.</p>
          {openThread ? (
            <div className="thread-channel">
              <header className="section-head">
                <button
                  type="button"
                  className="button button--ghost button--compact"
                  onClick={() => setActiveThreadId(null)}
                >
                  <IconArrowLeft />
                  Todas as threads
                </button>
                <span className="mono-meta">
                  Canal da thread · {openThread.replies.length} resposta(s)
                </span>
              </header>

              <article className="thread-channel__op">
                <button
                  type="button"
                  className={
                    upvotedIds[openThread.id]
                      ? "upvote-rail upvote-rail--active"
                      : "upvote-rail"
                  }
                  aria-pressed={Boolean(upvotedIds[openThread.id])}
                  aria-label={`Votar na thread ${openThread.title}`}
                  onClick={() => toggleUpvote(openThread.id)}
                >
                  <IconChevronUp />
                  <span>
                    {openThread.upvotes + (upvotedIds[openThread.id] ? 1 : 0)}
                  </span>
                </button>

                <div>
                  <div className="thread-row__meta">
                    <strong>{openThread.authorName}</strong>
                    <span className="mono-meta">
                      @{openThread.authorHandle}
                    </span>
                    {openThread.inCircle && (
                      <span className="badge-quiet">Círculo</span>
                    )}
                    <span className="mono-meta">{openThread.createdAt}</span>
                    {openThread.hasSpoiler && (
                      <span className="badge-spoiler">Spoiler</span>
                    )}
                  </div>
                  <h2 id="threads-title" className="thread-channel__title">
                    {openThread.title}
                  </h2>
                  {openThread.hasSpoiler &&
                  spoilerShieldOn &&
                  !revealedSpoilers[openThread.id] ? (
                    <div
                      className="spoiler-gate"
                      role="region"
                      aria-label="Conteúdo protegido por spoiler"
                    >
                      <div className="spoiler-gate__copy">
                        <IconShield />
                        <span>
                          Descrição do tópico marcada com spoiler. Confirme para
                          revelar.
                        </span>
                      </div>
                      <button
                        type="button"
                        className="button button--compact"
                        onClick={() => revealSpoiler(openThread.id)}
                      >
                        Revelar spoiler
                      </button>
                    </div>
                  ) : (
                    <p className="thread-row__text">{openThread.body}</p>
                  )}
                </div>
              </article>

              <div className="thread-channel__conversation">
                <h3>Conversa ({openThread.replies.length})</h3>
                {openThread.replies.length === 0 ? (
                  <p className="empty">
                    Nenhuma resposta ainda. Inicie a conversa abaixo.
                  </p>
                ) : (
                  <ul className="reply-list">
                    {openThread.replies.map((reply) => {
                      const replyGated =
                        reply.hasSpoiler &&
                        spoilerShieldOn &&
                        !revealedSpoilers[reply.id];
                      const replyUpvoted = Boolean(upvotedIds[reply.id]);
                      const replyScore = reply.upvotes + (replyUpvoted ? 1 : 0);
                      return (
                        <li key={reply.id} className="reply-item">
                          <button
                            type="button"
                            className={
                              replyUpvoted
                                ? "upvote-rail upvote-rail--compact upvote-rail--active"
                                : "upvote-rail upvote-rail--compact"
                            }
                            aria-pressed={replyUpvoted}
                            aria-label={`Votar na resposta de ${reply.authorName}`}
                            onClick={() => toggleUpvote(reply.id)}
                          >
                            <IconChevronUp />
                            <span>{replyScore}</span>
                          </button>

                          <div className="reply-item__body">
                            <div className="reply-item__meta">
                              <strong>{reply.authorName}</strong>
                              <span className="mono-meta">
                                @{reply.authorHandle}
                              </span>
                              <span className="mono-meta">
                                {reply.createdAt}
                              </span>
                              {reply.hasSpoiler && (
                                <span className="badge-spoiler">Spoiler</span>
                              )}
                            </div>
                            {replyGated ? (
                              <div className="spoiler-gate spoiler-gate--compact">
                                <span>Resposta com spoiler protegida.</span>
                                <button
                                  type="button"
                                  className="button button--compact"
                                  onClick={() => revealSpoiler(reply.id)}
                                >
                                  Revelar
                                </button>
                              </div>
                            ) : (
                              <p>{reply.body}</p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <form className="reply-composer" onSubmit={handleAddReply}>
                  <label className="field">
                    <span>Responder neste tópico</span>
                    <textarea
                      rows={2}
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder="Escreva sua resposta para continuar a conversa..."
                      required
                    />
                  </label>
                  <div className="thread-composer__footer">
                    <label className="checkbox-inline">
                      <input
                        type="checkbox"
                        checked={replySpoiler}
                        onChange={(e) => setReplySpoiler(e.target.checked)}
                      />
                      <span>Contém spoiler</span>
                    </label>
                    <button
                      type="submit"
                      className="button button--primary button--compact"
                    >
                      Enviar resposta
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <>
              <header className="section-head">
                <div className="section-head__title-group">
                  <h2 id="threads-title">Threads da obra</h2>
                  <span className="mono-meta">
                    {baseThreads.length} tópicos · exemplo local
                  </span>
                </div>

                <div className="section-head__controls">
                  <button
                    type="button"
                    className={
                      threadFilter === "hot" ? "chip chip--active" : "chip"
                    }
                    onClick={() => setThreadFilter("hot")}
                  >
                    Em alta
                  </button>
                  <button
                    type="button"
                    className={
                      threadFilter === "safe" ? "chip chip--active" : "chip"
                    }
                    onClick={() => setThreadFilter("safe")}
                  >
                    Sem spoiler
                  </button>
                  <button
                    type="button"
                    className="button button--primary button--compact"
                    onClick={() => setComposerOpen((prev) => !prev)}
                  >
                    <IconPlus />
                    Nova thread
                  </button>
                </div>
              </header>

              {composerOpen && (
                <form className="thread-composer" onSubmit={handleCreateThread}>
                  <label className="field">
                    <span>Título do tópico</span>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="Ex.: O ritmo do segundo ato muda na reassistida"
                      required
                    />
                  </label>
                  <label className="field">
                    <span>Descrição do tópico</span>
                    <textarea
                      rows={3}
                      value={draftBody}
                      onChange={(e) => setDraftBody(e.target.value)}
                      placeholder="Contextualize o assunto para abrir o canal de conversa..."
                      required
                    />
                  </label>
                  <div className="thread-composer__footer">
                    <label className="checkbox-inline">
                      <input
                        type="checkbox"
                        checked={draftSpoiler}
                        onChange={(e) => setDraftSpoiler(e.target.checked)}
                      />
                      <span>Marcar tópico com spoiler</span>
                    </label>
                    <div className="thread-composer__actions">
                      <button
                        type="button"
                        className="button button--ghost"
                        onClick={() => setComposerOpen(false)}
                      >
                        Cancelar
                      </button>
                      <button type="submit" className="button button--primary">
                        Abrir thread
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {visibleThreads.length === 0 ? (
                <p className="empty">
                  Nenhuma thread sem spoiler registrada para esta obra ainda.
                </p>
              ) : (
                <ol className="thread-list">
                  {visibleThreads.map((thread) => {
                    const isUpvoted = Boolean(upvotedIds[thread.id]);
                    const score = thread.upvotes + (isUpvoted ? 1 : 0);
                    const isGated =
                      thread.hasSpoiler &&
                      spoilerShieldOn &&
                      !revealedSpoilers[thread.id];

                    return (
                      <li key={thread.id} className="thread-row">
                        <button
                          type="button"
                          className={
                            isUpvoted
                              ? "upvote-rail upvote-rail--active"
                              : "upvote-rail"
                          }
                          aria-pressed={isUpvoted}
                          aria-label={`Votar na thread ${thread.title}`}
                          onClick={() => toggleUpvote(thread.id)}
                        >
                          <IconChevronUp />
                          <span>{score}</span>
                        </button>

                        <div className="thread-row__body">
                          <header className="thread-row__meta">
                            <strong>{thread.authorName}</strong>
                            <span className="mono-meta">
                              @{thread.authorHandle}
                            </span>
                            {thread.inCircle && (
                              <span className="badge-quiet">Círculo</span>
                            )}
                            <span className="mono-meta">
                              {thread.createdAt}
                            </span>
                            {thread.hasSpoiler && (
                              <span className="badge-spoiler">Spoiler</span>
                            )}
                          </header>

                          <h3 className="thread-row__title">
                            <button
                              type="button"
                              className="thread-title-link"
                              onClick={() => setActiveThreadId(thread.id)}
                            >
                              {thread.title}
                            </button>
                          </h3>

                          {isGated ? (
                            <div
                              className="spoiler-gate"
                              role="region"
                              aria-label="Conteúdo protegido por spoiler"
                            >
                              <div className="spoiler-gate__copy">
                                <IconShield />
                                <span>
                                  Tópico marcado com spoiler. Confirme para
                                  pré-visualizar ou entre na thread.
                                </span>
                              </div>
                              <button
                                type="button"
                                className="button button--compact"
                                onClick={() => revealSpoiler(thread.id)}
                              >
                                Revelar spoiler
                              </button>
                            </div>
                          ) : (
                            <p className="thread-row__text thread-row__excerpt">
                              {thread.body}
                            </p>
                          )}

                          <div className="thread-row__footer">
                            <button
                              type="button"
                              className="thread-open-btn"
                              onClick={() => setActiveThreadId(thread.id)}
                            >
                              <IconMessage />
                              Abrir conversa · {thread.replies.length}{" "}
                              resposta(s)
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </>
          )}
        </section>

        <aside className="work-rail">
          <section className="rail-block" aria-labelledby="my-review-title">
            <h2 id="my-review-title">
              {mine ? "Sua avaliação" : "Avaliar obra"}
            </h2>
            <ReviewForm
              key={mine?.id ?? "new"}
              initialRating={mine?.rating ?? 0}
              initialText={mine?.text ?? ""}
              onSubmit={(rating, text) => {
                addReview(work.id, rating, text);
              }}
            />
          </section>

          <section
            className="rail-block"
            aria-labelledby="friends-reviews-title"
          >
            <div className="section-head section-head--compact">
              <h2 id="friends-reviews-title">Avaliações dos amigos</h2>
              <span className="mono-meta">{friendReviews.length}</span>
            </div>
            <ReviewList
              reviews={friendReviews}
              members={snapshot.members}
              emptyText="Nenhum amigo avaliou esta obra ainda."
            />
          </section>
        </aside>
      </div>
    </div>
  );
}
