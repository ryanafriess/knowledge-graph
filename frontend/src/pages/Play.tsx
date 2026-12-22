import { useMemo, useState } from "react";
import { Undo2 } from "lucide-react";

import GraphVisualization from "../components/GraphVisualization";
import ArticleSidebar from "../components/ArticleSidebar";

import {
    getChallenge,
    getNeighbors
} from "../api/client";

import type {
    Article,
    Challenge,
    Difficulty,
    GraphData,
    GraphLink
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

    async function startGame() {
        if (loading) return;

        setLoading(true);
        setError("");

        try {
            const nextChallenge =
                await getChallenge(difficulty);

            const response = await getNeighbors(
                nextChallenge.start.id,
                "outgoing",
                TOP_K,
                0,
                "",
                "pagerank"
            );

            setChallenge(nextChallenge);
            setPath([nextChallenge.start]);
            setNeighbors(response.neighbors);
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
                setNeighbors([]);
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
                <h1>How far will you go?</h1>

                <p>
                    Reach your destination in as few
                    connections as possible.
                </p>
            </header>

            <div className="explore-expansion-controls">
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

                <button
                    className="expand-button"
                    disabled={loading}
                    onClick={startGame}
                >
                    {loading
                        ? "Loading..."
                        : challenge
                            ? "New challenge"
                            : "Start challenge"}
                </button>
            </div>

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
                            <aside className="article-sidebar">
                                <h2>Destination reached!</h2>

                                <p>
                                    You completed the challenge
                                    in {moves} moves.
                                </p>
                            </aside>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}