import { useState, useRef } from "react";
import { RotateCcw } from "lucide-react";

import ArticleSearch from "../components/ArticleSearch";
import GraphVisualization from "../components/GraphVisualization";
import ArticleSidebar from "../components/ArticleSidebar";

import { getNeighbors } from "../api/client";

import type {
    Article,
    GraphData
} from "../types/graph";

import "./Explore.css";

const EMPTY_GRAPH: GraphData = {
    nodes: [],
    links: []
};

const EXPANSION_LIMITS = [5, 10, 20, 50];

export default function Explore() {
    const [start, setStart] =
        useState<Article | null>(null);

    const [selected, setSelected] =
        useState<Article | null>(null);

    const [data, setData] =
        useState<GraphData>(EMPTY_GRAPH);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const requestId = useRef(0);

    const [topK, setTopK] = useState(20);

    async function expandArticle(
        article: Article,
        reset = false
    ) {
        const id = ++requestId.current;

        setSelected(article);
        setLoading(true);
        setError("");

        if (reset) {
            setData({
                nodes: [article],
                links: []
            });
        }

        try {
            const response = await getNeighbors(
                article.id,
                "outgoing",
                topK
            );

            if (id !== requestId.current) return;

            setData(previous => {
                const nodes = new Map(
                    previous.nodes.map(node => [node.id, node])
                );

                const links = new Map(
                    previous.links.map(link => [
                        `${link.source}-${link.target}`,
                        link
                    ])
                );

                nodes.set(article.id, article);

                for (const neighbor of response.neighbors) {
                    nodes.set(neighbor.id, neighbor);

                    links.set(
                        `${article.id}-${neighbor.id}`,
                        {
                            source: article.id,
                            target: neighbor.id
                        }
                    );
                }

                return {
                    nodes: Array.from(nodes.values()),
                    links: Array.from(links.values())
                };
            });

        } catch (err) {
            if (id === requestId.current) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to expand article"
                );
            }
        } finally {
            if (id === requestId.current) {
                setLoading(false);
            }
        }
    }

    function resetGraph() {
        requestId.current += 1;

        setStart(null);
        setSelected(null);
        setData(EMPTY_GRAPH);
        setLoading(false);
        setError("");
    }

    function handleSelection(article: Article | null) {
        if (!article) {
            resetGraph();
            return;
        }

        setStart(article);
        void expandArticle(article, true);
    }

    function handleNodeClick(articleId: number) {
        if (loading) return;

        const article = data.nodes.find(
            node => node.id === articleId
        );

        if (article) {
            setSelected(article);
        }
    }

    return (
        <div className="explore-page">
            <header className="explore-header">
                <span className="explore-label">
                    EXPLORE THE NETWORK
                </span>

                <h1>Follow your curiosity.</h1>

                <p>
                    Discover how the world's knowledge
                    is connected, one article at a time.
                </p>
            </header>

            <div className="explore-controls">
                <ArticleSearch
                    label="Starting article"
                    value={start}
                    onChange={handleSelection}
                />

                <button
                    className="explore-reset"
                    onClick={resetGraph}
                >
                    <RotateCcw size={17} />
                    Reset
                </button>
            </div>

            {error && (
                <p className="explore-error">{error}</p>
            )}

            <div className="explore-expansion-controls">
                <div className="expansion-limit">
                    <span>Expansion limit</span>

                    <div className="expansion-options">
                        {EXPANSION_LIMITS.map(limit => (
                            <button
                                key={limit}
                                className={
                                    topK === limit ? "active" : ""
                                }
                                aria-pressed={topK === limit}
                                onClick={() => setTopK(limit)}
                            >
                                {limit}
                            </button>
                        ))}
                    </div>
                </div>

                <button
                    className="expand-button"
                    disabled={!selected || loading}
                    onClick={() => {
                        if (selected) {
                            void expandArticle(selected);
                        }
                    }}
                >
                    {loading
                        ? "Expanding..."
                        : `Expand ${topK} connections`}
                </button>
            </div>

            <div className="explore-toolbar">
                <span>
                    {data.nodes.length} articles ·{" "}
                    {data.links.length} connections
                </span>

                {loading && <span>Expanding...</span>}
            </div>

            {data.nodes.length > 0 ? (
                <div className="explore-workspace">
                    <GraphVisualization
                        data={data}
                        selectedId={selected?.id}
                        onNodeClick={handleNodeClick}
                    />

                    {selected && (
                        <ArticleSidebar
                            key={selected.id}
                            article={selected}
                            visibleIds={
                                new Set(
                                    data.links
                                        .filter(link =>
                                            link.source === selected.id
                                        )
                                        .map(link => link.target)
                                )
                            }
                            onReveal={revealNeighbor}
                            onHide={hideNeighbor}
                        />
                    )}
                </div>
            ) : (
                <div className="explore-empty">
                    <h2>Where will you start?</h2>
                    <p>
                        Search for an article to begin
                        exploring the knowledge graph.
                    </p>
                </div>
            )}

            {/* {selected && (
                <div className="explore-selected">
                    <div>
                        <span>Selected article</span>
                        <h2>{selected.title}</h2>
                    </div>

                    <a
                        href={`https://en.wikipedia.org/wiki/${selected.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Read on Wikipedia ↗
                    </a>
                </div>
            )} */}

            <p className="explore-instructions">
                Click a node to expand · Drag to reposition ·
                Scroll to zoom
            </p>
        </div>
    );

    function revealNeighbor(neighbor: Article) {
        if (!selected) return;

        const sourceId = selected.id;

        setData(previous => {
            const nodeExists = previous.nodes.some(
                node => node.id === neighbor.id
            );

            const linkExists = previous.links.some(
                link =>
                    link.source === sourceId &&
                    link.target === neighbor.id
            );

            return {
                nodes: nodeExists
                    ? previous.nodes
                    : [...previous.nodes, neighbor],

                links: linkExists
                    ? previous.links
                    : [
                        ...previous.links,
                        {
                            source: sourceId,
                            target: neighbor.id
                        }
                    ]
            };
        });
    }

    function hideNeighbor(neighbor: Article) {
        if (!selected || !start) return;

        const sourceId = selected.id;
        const rootId = start.id;

        setData(previous => {
            const links = previous.links.filter(
                link => !(
                    link.source === sourceId &&
                    link.target === neighbor.id
                )
            );

            const adjacency = new Map<number, number[]>();

            for (const link of links) {
                if (!adjacency.has(link.source)) {
                    adjacency.set(link.source, []);
                }

                if (!adjacency.has(link.target)) {
                    adjacency.set(link.target, []);
                }

                adjacency.get(link.source)!.push(link.target);
                adjacency.get(link.target)!.push(link.source);
            }

            const visited = new Set<number>([rootId]);
            const stack = [rootId];

            while (stack.length > 0) {
                const current = stack.pop()!;

                for (const next of adjacency.get(current) ?? []) {
                    if (!visited.has(next)) {
                        visited.add(next);
                        stack.push(next);
                    }
                }
            }

            return {
                nodes: previous.nodes.filter(
                    node => visited.has(node.id)
                ),
                links: links.filter(
                    link =>
                        visited.has(link.source) &&
                        visited.has(link.target)
                )
            };
        });
    }
}