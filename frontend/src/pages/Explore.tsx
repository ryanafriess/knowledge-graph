import { useState, useRef } from "react";
import { RotateCcw } from "lucide-react";

import ArticleSearch from "../components/ArticleSearch";
import GraphVisualization from "../components/GraphVisualization";
import ArticleSidebar from "../components/ArticleSidebar";

import { getNeighbors } from "../api/client";

import type {
    Article,
    GraphData,
    GraphLink,
    NodeAction,
    NeighborSort
} from "../types/graph";

import "./Explore.css";

const EMPTY_GRAPH: GraphData = {
    nodes: [],
    links: []
};

const EXPANSION_LIMITS = [5, 10, 20, 50];

const RANKING_OPTIONS = [
    { value: "pagerank", label: "Popular" },
    { value: "related", label: "Related" },
    { value: "niche", label: "Hidden gems" }
] as const;

function getReachable(
    data: GraphData,
    roots: number[]
): Map<number, GraphLink | null> {
    const adjacency = new Map<
        number,
        { id: number; link: GraphLink }[]
    >();

    for (const link of data.links) {
        if (!adjacency.has(link.source)) {
            adjacency.set(link.source, []);
        }

        if (!adjacency.has(link.target)) {
            adjacency.set(link.target, []);
        }

        adjacency.get(link.source)!.push({
            id: link.target,
            link
        });

        adjacency.get(link.target)!.push({
            id: link.source,
            link
        });
    }

    const parents = new Map<number, GraphLink | null>();
    const queue = [...new Set(roots)];

    for (const root of queue) {
        parents.set(root, null);
    }

    for (let i = 0; i < queue.length; i++) {
        const current = queue[i];

        for (const neighbor of adjacency.get(current) ?? []) {
            if (!parents.has(neighbor.id)) {
                parents.set(neighbor.id, neighbor.link);
                queue.push(neighbor.id);
            }
        }
    }

    return parents;
}

function pruneGraph(
    data: GraphData,
    rootId: number,
    pinnedIds: Set<number>
): GraphData {
    const reachable = getReachable(
        data,
        [rootId, ...pinnedIds]
    );

    return {
        nodes: data.nodes.filter(
            node => reachable.has(node.id)
        ),

        links: data.links.filter(
            link =>
                reachable.has(link.source) &&
                reachable.has(link.target)
        )
    };
}

export default function Explore() {
    const [start, setStart] =
        useState<Article | null>(null);

    const [selected, setSelected] =
        useState<Article | null>(null);
    
    const [ranking, setRanking] =
        useState<NeighborSort>("pagerank");

    const [data, setData] =
        useState<GraphData>(EMPTY_GRAPH);

    const [pinnedIds, setPinnedIds] =
        useState<Set<number>>(new Set());

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [topK, setTopK] = useState(10);

    const requestId = useRef(0);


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
            const visibleIds = new Set(
                reset ? [] : data.links.filter(link => link.source === article.id).map(link => link.target)
            );

            const newNeighbors: Article[] = [];

            let offset = 0;
            const pageSize = 50;

            while (newNeighbors.length < topK) {
                const response = await getNeighbors(article.id, "outgoing", pageSize, offset, "", ranking);
                if (id !== requestId.current) return;

                for (const neighbor of response.neighbors) {
                    if (!visibleIds.has(neighbor.id)) {
                        newNeighbors.push(neighbor);
                        visibleIds.add(neighbor.id);
                    }

                    if (newNeighbors.length === topK) break;
                }

                offset += response.neighbors.length;

                if (
                    response.neighbors.length === 0 ||
                    offset >= response.total
                ) {
                    break;
                }
            }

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

                for (const neighbor of newNeighbors) {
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
        setPinnedIds(new Set());
        setLoading(false);
        setError("");
    }

    function handleSelection(article: Article | null) {
        if (!article) {
            resetGraph();
            return;
        }

        setPinnedIds(new Set());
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

    function updateGraph(
        nextData: GraphData,
        nextPins: Set<number> = pinnedIds
    ) {
        if (!start) return;

        const nextGraph = pruneGraph(
            nextData,
            start.id,
            nextPins
        );

        setData(nextGraph);
        setPinnedIds(nextPins);

        if (
            selected &&
            !nextGraph.nodes.some(
                node => node.id === selected.id
            )
        ) {
            setSelected(start);
        }
    }

    function revealNeighbor(neighbor: Article) {
        if (!selected || loading) return;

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
        if (!selected || !start || loading) return;

        const links = data.links.filter(
            link => !(
                link.source === selected.id &&
                link.target === neighbor.id
            )
        );

        updateGraph({
            ...data,
            links
        });
    }

    function handleNodeAction(
        articleId: number,
        action: NodeAction
    ) {
        if (loading || !start) return;

        const article = data.nodes.find(
            node => node.id === articleId
        );

        if (!article) return;

        switch (action) {
            case "expand":
                void expandArticle(article);
                break;

            case "collapse": {
                const reachable = getReachable(
                    data,
                    [start.id, ...pinnedIds]
                );

                const parentLink = reachable.get(articleId);

                const links = data.links.filter(link => {
                    if (link === parentLink) {
                        return true;
                    }

                    return link.source !== articleId;
                });

                updateGraph({
                    ...data,
                    links
                });

                break;
            }

            case "pin": {
                const nextPins = new Set(pinnedIds);

                if (nextPins.has(articleId)) {
                    nextPins.delete(articleId);
                } else {
                    nextPins.add(articleId);
                }

                updateGraph(data, nextPins);

                break;
            }

            case "focus":
                setPinnedIds(new Set());
                setStart(article);

                void expandArticle(article, true);

                break;

            case "hide": {
                // The starting article cannot be hidden
                if (articleId === start.id) return;

                const nextPins = new Set(pinnedIds);
                nextPins.delete(articleId);

                updateGraph(
                    {
                        nodes: data.nodes.filter(
                            node => node.id !== articleId
                        ),

                        links: data.links.filter(
                            link =>
                                link.source !== articleId &&
                                link.target !== articleId
                        )
                    },
                    nextPins
                );

                break;
            }
        }
    }

    return (
        <div className="explore-page">
            <header className="explore-header">
                <span className="explore-label">
                    EXPLORE THE NETWORK
                </span>

                <h1>Explore article connections.</h1>

                <p>
                    Search for an article to see its outgoing links,
                    then expand the graph to follow related pages.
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

                <div className="expansion-limit">
                    <span>Ranking</span>

                    <div className="expansion-options">
                        {RANKING_OPTIONS.map(option => (
                            <button
                                key={option.value}
                                className={
                                    ranking === option.value ? "active" : ""
                                }
                                aria-pressed={ranking === option.value}
                                disabled={loading}
                                onClick={() => setRanking(option.value)}
                            >
                                {option.label}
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

                    {pinnedIds.size > 0 && (
                        <> · {pinnedIds.size} pinned</>
                    )}
                </span>

                {loading && <span>Expanding...</span>}
            </div>

            {start && data.nodes.length > 0 ? (
                <div className="explore-workspace">
                    <GraphVisualization
                        key={start.id}
                        data={data}
                        selectedId={selected?.id}
                        rootId={start.id}
                        pinnedIds={pinnedIds}
                        loading={loading}
                        onNodeClick={handleNodeClick}
                        onNodeAction={handleNodeAction}
                    />

                    {selected && (
                        <ArticleSidebar
                            ranking={ranking}
                            key={`${selected.id}-${ranking}`}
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
                    <h2>Choose an article to begin.</h2>

                    <p>
                        Search by title to load its outgoing links
                        into the graph.
                    </p>
                </div>
            )}

            <p className="explore-instructions">
                Click to select · Right-click for actions ·
                Drag to reposition · Scroll to zoom
            </p>
        </div>
    );
}