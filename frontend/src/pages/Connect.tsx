import { useState, useRef } from "react";
import { ArrowRight, Route, ExternalLink } from "lucide-react";

import Dropdown from "../components/Dropdown";
import ArticleSearch from "../components/ArticleSearch";
import { getPath } from "../api/client";

import type {
    Article,
    Algorithm,
    PathResponse
} from "../types/graph";

import "./Connect.css";

export default function Connect() {
    const [start, setStart] = useState<Article | null>(null);
    const [target, setTarget] = useState<Article | null>(null);

    const [algorithm, setAlgorithm] =
        useState<Algorithm>("bidirectional");

    const [result, setResult] =
        useState<PathResponse | null>(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const requestId = useRef(0);

    function resetResult() {
        requestId.current += 1;
        setResult(null);
        setError("");
        setLoading(false);
    }

    async function handleConnect() {
        if (!start || !target) return;

        const id = ++requestId.current;

        setLoading(true);
        setError("");
        setResult(null);

        try {
            const response = await getPath(
                start.id,
                target.id,
                algorithm
            );

            if (id === requestId.current) {
                setResult(response);
            }
        } catch (err) {
            if (id === requestId.current) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to find a connection"
                );
            }
        } finally {
            if (id === requestId.current) {
                setLoading(false);
            }
        }
    }

    return (
        <div className="connect-page">
            <header className="connect-header">
                <span className="connect-label">
                    CONNECT ANYTHING
                </span>

                <h1>Find a path between two articles.</h1>

                <p>
                    Choose a starting article and destination to see
                    the shortest route through outgoing links.
                </p>
            </header>

            <section className="connect-form">
                <div className="connect-inputs">
                    <ArticleSearch
                        label="Starting article"
                        value={start}
                        onChange={article => {
                            setStart(article);
                            resetResult();
                        }}
                    />

                    <ArticleSearch
                        label="Destination article"
                        value={target}
                        onChange={article => {
                            setTarget(article);
                            resetResult();
                        }}
                    />
                </div>

                <div className="connect-controls">
                    <Dropdown
                        label="Search algorithm"
                        value={algorithm}
                        onChange={value => {
                            setAlgorithm(value as Algorithm);
                            resetResult();
                        }}
                        options={[
                            {
                                value: "bidirectional",
                                label: "Bidirectional BFS",
                                description: "Search from both endpoints"
                            },
                            {
                                value: "bfs",
                                label: "Breadth-First Search",
                                description: "Explore one layer at a time"
                            }
                        ]}
                    />

                    <button
                        className="connect-button"
                        disabled={!start || !target || loading}
                        onClick={handleConnect}
                    >
                        <Route size={18} />

                        {loading ? "Searching..." : "Find connection"}
                    </button>
                </div>
            </section>

            {error && (
                <p className="connect-error">{error}</p>
            )}

            {result && !result.found && (
                <section className="connect-result">
                    <h2>No path found</h2>

                    <p>
                        No path leads from {result.start.title} to{" "}
                        {result.target.title} when following links
                        in this direction.
                    </p>

                    <p>
                        Try reversing the articles or
                        choosing another destination.
                    </p>
                </section>
            )}

            {result && result.found && (
                <section className="connect-result">
                    <h2>Shortest path found</h2>

                    <div className="connect-stats">
                        <div>
                            <strong>{result.distance}</strong>
                            <span>Degrees of separation</span>
                        </div>

                        <div>
                            <strong>{result.path.length}</strong>
                            <span>Articles</span>
                        </div>

                        <div>
                            <strong>
                                {result.execution_time_ms} ms
                            </strong>
                            <span>Execution time</span>
                        </div>
                    </div>

                    <div className="connection-path">
                        {result.path.map((article, index) => (
                            <div
                                key={article.id}
                                className="path-step"
                            >
                                {index > 0 && (
                                    <ArrowRight
                                        size={20}
                                        className="path-arrow"
                                    />
                                )}

                                <a
                                    className={`path-node ${
                                        index === 0
                                            ? "path-start"
                                            : index === result.path.length - 1
                                            ? "path-target"
                                            : ""
                                    }`}
                                    href={`https://en.wikipedia.org/wiki/${article.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <span className="path-number">
                                        {index + 1}
                                    </span>

                                    {article.title}

                                    <ExternalLink size={14} />
                                </a>
                            </div>
                        ))}
                    </div>

                    <p className="algorithm-note">
                        Calculated using {
                            result.algorithm === "bidirectional"
                                ? "Bidirectional BFS"
                                : "Breadth-First Search"
                        }
                    </p>
                </section>
            )}
        </div>
    );
}