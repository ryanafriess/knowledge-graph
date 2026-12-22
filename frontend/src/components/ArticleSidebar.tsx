import { useEffect, useState } from "react";
import {
    Plus,
    Minus,
    ExternalLink,
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import { getNeighbors } from "../api/client";

import type {
    Article,
    NeighborsResponse
} from "../types/graph";

import "./ArticleSidebar.css";

const PAGE_SIZE = 20;

interface ArticleSidebarProps {
    article: Article;
    visibleIds: Set<number>;
    onReveal: (article: Article) => void;
    onHide: (article: Article) => void;
}

export default function ArticleSidebar({
    article,
    visibleIds,
    onReveal,
    onHide
}: ArticleSidebarProps) {

    const [offset, setOffset] = useState(0);

    const [response, setResponse] =
        useState<NeighborsResponse | null>(null);

    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        getNeighbors(
            article.id,
            "outgoing",
            PAGE_SIZE,
            offset
        )
            .then(data => {
                if (!cancelled) {
                    setResponse(data);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setError("Unable to load connections.");
                }
            });

        return () => {
            cancelled = true;
        };
    }, [article.id, offset]);

    function changePage(newOffset: number) {
        setResponse(null);
        setError("");
        setOffset(newOffset);
    }

    return (
        <aside className="article-sidebar">
            <div className="sidebar-header">
                <span className="sidebar-label">
                    SELECTED ARTICLE
                </span>

                <h2>{article.title}</h2>

                <a
                    href={`https://en.wikipedia.org/wiki/${article.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Read on Wikipedia
                    <ExternalLink size={13} />
                </a>
            </div>

            <div className="sidebar-connections-header">
                <h3>Outgoing connections</h3>

                {response && (
                    <span>
                        {response.total.toLocaleString()} connections
                    </span>
                )}
            </div>

            <div className="sidebar-neighbors">
                {error && <p>{error}</p>}

                {!response && !error && (
                    <p>Loading connections...</p>
                )}

                {response?.neighbors.map(neighbor => {
                    const visible = visibleIds.has(neighbor.id);

                    return (
                        <button
                            key={neighbor.id}
                            className={`sidebar-neighbor ${
                                visible ? "visible" : ""
                            }`}
                            aria-label={`${visible ? "Hide" : "Reveal"} ${neighbor.title}`}
                            onClick={() => {
                                if (visible) {
                                    onHide(neighbor);
                                } else {
                                    onReveal(neighbor);
                                }
                            }}
                        >
                            <span>{neighbor.title}</span>

                            {visible
                                ? <Minus size={16} />
                                : <Plus size={16} />
                            }
                        </button>
                    );
                })}

                {response?.total === 0 && (
                    <p>No outgoing connections.</p>
                )}
            </div>

            {response && response.total > 0 && (
                <div className="sidebar-pagination">
                    <button
                        disabled={offset === 0}
                        aria-label="Previous page"
                        onClick={() =>
                            changePage(
                                Math.max(0, offset - PAGE_SIZE)
                            )
                        }
                    >
                        <ChevronLeft size={18} />
                    </button>

                    <span>
                        {offset + 1}–
                        {offset + response.neighbors.length}
                        {" of "}
                        {response.total}
                    </span>

                    <button
                        disabled={
                            offset + PAGE_SIZE >= response.total
                        }
                        aria-label="Next page"
                        onClick={() =>
                            changePage(offset + PAGE_SIZE)
                        }
                    >
                        <ChevronRight size={18} />
                    </button>
                </div>
            )}
        </aside>
    );
}