import { useCallback, useEffect, useMemo, useState } from "react";
import { Undo2, Share2, Lightbulb } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import GraphVisualization from "../components/GraphVisualization";
import ArticleSidebar from "../components/ArticleSidebar";
import ArticleSearch from "../components/ArticleSearch";

import {
    getChallenge,
    getNeighbors,
    verifyChallenge,
    getHint,
    getCustomChallenge
} from "../api/client";

import type {
    Article,
    Challenge,
    Difficulty,
    GraphData,
    GraphLink,
    Hint,
    Score
} from "../types/graph";

import "./Explore.css";
import "./Play.css";

const DIFFICULTIES: Difficulty[] = [
    "easy",
    "medium",
    "hard"
];

const TOP_K = 10;
const EMPTY_PINS = new Set<number>();

export default function Play() {
    const [difficulty, setDifficulty] =
        useState<Difficulty>("medium");

    const [challenge, setChallenge] =
        useState<Challenge | null>(null);

    const [mode, setMode] =
        useState<"random" | "custom">("random");
    const [customStart, setCustomStart] =
        useState<Article | null>(null);
    const [customTarget, setCustomTarget] =
        useState<Article | null>(null);

    const [searchParams, setSearchParams] = useSearchParams();

    const [shareUrl, setShareUrl] = useState("");
    const [shareMessage, setShareMessage] = useState("");

    const sharedStart = searchParams.get("start");
    const sharedTarget = searchParams.get("target");

    const [path, setPath] = useState<Article[]>([]);

    const [neighbors, setNeighbors] =
        useState<Article[]>([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const current = path[path.length - 1];

    const moves = Math.max(0, path.length - 1);

    const finished =
        challenge !== null &&
        current?.id === challenge.target.id;
    
            
    const [score, setScore] = useState<Score | null>(null);
    const [scoreError, setScoreError] = useState("");

    const [hint, setHint] = useState<Hint | null>(null);
    const [hintsUsed, setHintsUsed] = useState(0);
    const [hintError, setHintError] = useState("");

    const initializeGame = useCallback((
        nextChallenge: Challenge,
        nextNeighbors: Article[]
    ) => {
        setChallenge(nextChallenge);
        setPath([nextChallenge.start]);
        setNeighbors(nextNeighbors);

        setScore(null);
        setScoreError("");

        setHint(null);
        setHintsUsed(0);
        setHintError("");

        setShareUrl("");
        setShareMessage("");
    }, []);

    useEffect(() => {
        if (sharedStart === null && sharedTarget === null) {
            setLoading(false);
            return;
        }

        if (
            sharedStart === null ||
            sharedTarget === null ||
            !/^\d+$/.test(sharedStart) ||
            !/^\d+$/.test(sharedTarget)
        ) {
            setError("Invalid challenge URL.");
            setLoading(false);
            return;
        }

        const startId = Number(sharedStart);
        const targetId = Number(sharedTarget);

        if (
            !Number.isSafeInteger(startId) ||
            !Number.isSafeInteger(targetId) ||
            startId === targetId
        ) {
            setError("Invalid challenge URL.");
            setLoading(false);
            return;
        }

        let cancelled = false;

        async function loadSharedChallenge() {
            setLoading(true);
            setError("");

            try {
                const nextChallenge = await getCustomChallenge(
                    startId,
                    targetId
                );

                if (cancelled) return;

                const response = await getNeighbors(
                    nextChallenge.start.id,
                    "outgoing",
                    TOP_K,
                    0,
                    "",
                    "pagerank"
                );

                if (cancelled) return;

                initializeGame(
                    nextChallenge,
                    response.neighbors
                );

                setMode("custom");
                setCustomStart(nextChallenge.start);
                setCustomTarget(nextChallenge.target);
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Unable to load shared challenge."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void loadSharedChallenge();

        return () => {
            cancelled = true;
        };
    }, [sharedStart, sharedTarget, initializeGame]);

    async function startGame() {
        if (loading) return;

        setLoading(true);
        setError("");

        try {
            let nextChallenge: Challenge;

            if (mode === "custom") {
                if (!customStart || !customTarget) {
                    throw new Error("Select both articles.");
                }

                if (customStart.id === customTarget.id) {
                    throw new Error(
                        "Starting and destination articles must be different."
                    );
                }

                nextChallenge = await getCustomChallenge(
                    customStart.id,
                    customTarget.id
                );
            } else {
                nextChallenge = await getChallenge(difficulty);
            }

            const response = await getNeighbors(
                nextChallenge.start.id,
                "outgoing",
                TOP_K,
                0,
                "",
                "pagerank"
            );

            initializeGame(nextChallenge, response.neighbors);
            if (sharedStart !== null || sharedTarget !== null) {
                const params = new URLSearchParams(searchParams);

                params.delete("start");
                params.delete("target");

                setSearchParams(params, { replace: true });
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to start challenge"
            );
        } finally {
            setLoading(false);
        }
    }

    async function submitScore(finalPath: Article[]) {
        if (!challenge) return;

        setLoading(true);
        setScoreError("");

        try {
            const response = await verifyChallenge({
                start_id: challenge.start.id,
                end_id: challenge.target.id,
                path: finalPath.map(article => article.id)
            });

            setScore(response);
        } catch (err) {
            setScoreError(
                err instanceof Error
                    ? err.message
                    : "Unable to verify score"
            );
        } finally {
            setLoading(false);
        }
    }

    async function requestHint() {
        if (!challenge || !current || loading || finished || hint) {
            return;
        }

        setLoading(true);
        setHintError("");

        try {
            const response = await getHint(
                current.id,
                challenge.target.id
            );

            if (!response.available || !response.hint) {
                setHintError(
                    "No path to the destination exists from this article."
                );
                return;
            }

            const nextHint = response.hint;

            setHint(nextHint);
            setHintsUsed(previous => previous + 1);

            setNeighbors(previous => {
                const exists = previous.some(
                    article => article.id === nextHint.next_article.id
                );

                return exists
                    ? previous
                    : [...previous, nextHint.next_article];
            });
        } catch (err) {
            setHintError(
                err instanceof Error
                    ? err.message
                    : "Unable to get hint"
            );
        } finally {
            setLoading(false);
        }
    }

    async function moveTo(article: Article) {
        if (!challenge || !current || loading || finished) {
            return;
        }

        setLoading(true);
        setError("");

        try {
            const nextPath = [...path, article];

            if (article.id === challenge.target.id) {
                setPath(nextPath);
                setHint(null);
                setHintError("");
                setNeighbors([]);

                await submitScore(nextPath);
                return;
            }

            const response = await getNeighbors(
                article.id,
                "outgoing",
                TOP_K,
                0,
                "",
                "pagerank"
            );

            setPath(nextPath);
            setHint(null);
            setHintError("");
            setNeighbors(response.neighbors);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to make move"
            );
        } finally {
            setLoading(false);
        }
    }

    async function undoMove() {
        if (path.length <= 1 || loading || finished) {
            return;
        }

        setLoading(true);
        setError("");

        try {
            const nextPath = path.slice(0, -1);

            const previous = nextPath[nextPath.length - 1];

            const response = await getNeighbors(
                previous.id,
                "outgoing",
                TOP_K,
                0,
                "",
                "pagerank"
            );

            setPath(nextPath);
            setHint(null);
            setHintError("");
            setNeighbors(response.neighbors);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to undo move"
            );
        } finally {
            setLoading(false);
        }
    }

    async function shareChallenge() {
        if (!challenge) return;

        const url = new URL(window.location.href);

        url.searchParams.set(
            "start",
            String(challenge.start.id)
        );

        url.searchParams.set(
            "target",
            String(challenge.target.id)
        );

        setShareUrl(url.toString());

        try {
            await navigator.clipboard.writeText(url.toString());
            setShareMessage("Link copied!");
        } catch {
            setShareMessage("Copy the link below.");
        }
    }

    const graphData = useMemo<GraphData>(() => {
        const nodes = new Map<number, Article>();
        const links = new Map<string, GraphLink>();

        function addLink(source: number, target: number) {
            links.set(`${source}-${target}`, {
                source,
                target
            });
        }

        for (const article of path) {
            nodes.set(article.id, article);
        }

        for (let i = 1; i < path.length; i++) {
            addLink(path[i - 1].id, path[i].id);
        }

        const current = path[path.length - 1];

        if (current) {
            for (const neighbor of neighbors) {
                nodes.set(neighbor.id, neighbor);
                addLink(current.id, neighbor.id);
            }
        }

        return {
            nodes: Array.from(nodes.values()),
            links: Array.from(links.values())
        };
    }, [path, neighbors]);

    function handleNodeClick(articleId: number) {
        const neighbor = neighbors.find(
            article => article.id === articleId
        );

        if (neighbor) {
            void moveTo(neighbor);
        }
    }

    return (
        <div className="explore-page play-page">
            <header className="explore-header">
                <h1>Connect the two articles.</h1>

                <p>
                    Follow links from the starting article to the
                    destination. Each link counts as one move; try to
                    use as few as possible.
                </p>
            </header>

            <div className="play-mode-selector">
                <div className="expansion-options">
                    <button
                        className={mode === "random" ? "active" : ""}
                        disabled={loading}
                        aria-pressed={mode === "random"}
                        onClick={() => setMode("random")}
                    >
                        Random challenge
                    </button>

                    <button
                        className={mode === "custom" ? "active" : ""}
                        disabled={loading}
                        aria-pressed={mode === "custom"}
                        onClick={() => setMode("custom")}
                    >
                        Custom challenge
                    </button>
                </div>
            </div>

            {mode === "custom" && (
                <div className="custom-challenge-inputs">
                    <ArticleSearch
                        label="Starting article"
                        value={customStart}
                        onChange={setCustomStart}
                    />

                    <ArticleSearch
                        label="Destination article"
                        value={customTarget}
                        onChange={setCustomTarget}
                    />
                </div>
            )}

            <div className="explore-expansion-controls">
                {mode === "random" && (
                    <div className="expansion-limit">
                        <span>Difficulty</span>

                        <div className="expansion-options">
                            {DIFFICULTIES.map(option => (
                                <button
                                    key={option}
                                    className={
                                        difficulty === option
                                            ? "active"
                                            : ""
                                    }
                                    disabled={loading}
                                    aria-pressed={difficulty === option}
                                    onClick={() => setDifficulty(option)}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {challenge && (
                    <button
                        className="undo-button"
                        disabled={path.length <= 1 || loading || finished}
                        onClick={undoMove}
                    >
                        <Undo2 size={16} />
                        Undo move
                    </button>
                )}

                {challenge && !finished && (
                    <button
                        className="hint-button"
                        disabled={loading || hint !== null}
                        onClick={requestHint}
                    >
                        <Lightbulb size={16} />
                        Get hint
                    </button>
                )}

                {challenge && (
                    <button
                        className="share-button"
                        disabled={loading}
                        onClick={shareChallenge}
                    >
                        <Share2 size={16} />
                        Share challenge
                    </button>
                )}

                <button
                    className="expand-button"
                    disabled={
                        loading ||
                        (
                            mode === "custom" &&
                            (
                                !customStart ||
                                !customTarget ||
                                customStart.id === customTarget.id
                            )
                        )
                    }
                    onClick={startGame}
                >
                    {loading
                        ? "Loading..."
                        : mode === "custom"
                            ? "Start custom challenge"
                            : challenge
                                ? "New challenge"
                                : "Start challenge"}
                </button>
            </div>

            {shareUrl && (
                <div className="share-challenge-link">
                    <span role="status">{shareMessage}</span>

                    <input
                        aria-label="Shareable challenge URL"
                        value={shareUrl}
                        readOnly
                        onFocus={event => event.target.select()}
                    />
                </div>
            )}

            {error && (
                <p className="explore-error">{error}</p>
            )}

            {challenge && current && (
                <>
                    <div className="game-endpoints">
                        <div>
                            <span>Starting article</span>
                            <h2>{challenge.start.title}</h2>
                        </div>

                        <div>
                            <span>Destination</span>
                            <h2>{challenge.target.title}</h2>
                        </div>
                    </div>

                    <div className="game-stats">
                        <div>
                            <strong>{moves}</strong>
                            <span>Moves taken</span>
                        </div>

                        <div>
                            <strong>{hintsUsed}</strong>
                            <span>Hints used</span>
                        </div>

                        <div>
                            <strong>
                                {challenge.optimal_distance}
                            </strong>
                            <span>Optimal moves</span>
                        </div>
                    </div>

                    <div className="game-journey">
                        {path.map((article, index) => (
                            <div
                                key={index}
                                className="journey-step"
                            >
                                {index > 0 && <span>→</span>}

                                <strong>{article.title}</strong>
                            </div>
                        ))}
                    </div>

                    {hint && (
                        <div className="hint-panel">
                            <Lightbulb size={20} />

                            <div>
                                <span>Suggested next move</span>
                                <strong>{hint.next_article.title}</strong>
                            </div>

                            <button
                                disabled={loading}
                                onClick={() => void moveTo(hint.next_article)}
                            >
                                Follow hint
                            </button>
                        </div>
                    )}

                    {hintError && (
                        <p className="explore-error">{hintError}</p>
                    )}

                    <div className="explore-workspace">
                        <GraphVisualization
                            key={`${challenge.start.id}-${challenge.target.id}`}
                            data={graphData}
                            selectedId={current.id}
                            rootId={challenge.start.id}
                            pinnedIds={EMPTY_PINS}
                            loading={loading}
                            journey={path.map(article => article.id)}
                            onNodeClick={handleNodeClick}
                            onNodeAction={() => {}}
                        />

                        {!finished ? (
                            <ArticleSidebar
                                key={current.id}
                                article={current}
                                ranking="pagerank"
                                visibleIds={
                                    new Set(
                                        neighbors.map(
                                            article => article.id
                                        )
                                    )
                                }
                                disabled={loading}
                                onMove={article => {
                                    void moveTo(article);
                                }}
                            />
                        ) : (
                            <aside className="article-sidebar game-results">
                                <h2>Destination reached!</h2>

                                {loading && <p>Verifying your journey...</p>}

                                {scoreError && (
                                    <>
                                        <p>{scoreError}</p>

                                        <button
                                            className="expand-button"
                                            disabled={loading}
                                            onClick={() => void submitScore(path)}
                                        >
                                            Retry verification
                                        </button>
                                    </>
                                )}

                                {score && (
                                    <>
                                        <div className="result-efficiency">
                                            <strong>{score.efficiency}%</strong>
                                            <span>Efficiency score</span>
                                        </div>

                                        {score.perfect && (
                                            <p>Perfect! You found a shortest path.</p>
                                        )}

                                        <div className="result-stat">
                                            <span>Your moves</span>
                                            <strong>{score.player_moves}</strong>
                                        </div>

                                        <div className="result-stat">
                                            <span>Optimal moves</span>
                                            <strong>{score.optimal_moves}</strong>
                                        </div>

                                        <div className="result-stat">
                                            <span>Extra moves</span>
                                            <strong>{score.extra_moves}</strong>
                                        </div>

                                        <h3>Optimal journey</h3>

                                        <div className="optimal-journey">
                                            {score.optimal_path.map((article, index) => (
                                                <div key={index}>
                                                    {article.title}
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </aside>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}