import { useEffect, useRef, useState } from "react";
import ForceGraph2D from "react-force-graph-2d";

import type { GraphData, NodeAction } from "../types/graph";
import NodeContextMenu from "./NodeContextMenu";

import "./GraphVisualization.css";

interface GraphVisualizationProps {
    data: GraphData;
    selectedId?: number;
    rootId: number;
    pinnedIds: Set<number>;
    loading: boolean;
    onNodeClick: (articleId: number) => void;
    onNodeAction: (
        articleId: number,
        action: NodeAction
    ) => void;
    journey?: number[];
}

function reconcileGraph(
    data: GraphData,
    previous?: GraphData,
    journey?: number[]
): GraphData {
    if (journey && journey.length > 0) {
        const positions = new Map<number, {
            x: number;
            y: number;
        }>();

        const visited = [
            ...new Set([...journey].reverse())
        ].reverse();

        visited.forEach((id, index) => {
            positions.set(id, {
                x: (index - visited.length + 1) * 120,
                y: 0
            });
        });

        const candidates = data.nodes.filter(
            node => !positions.has(node.id)
        );

        candidates.forEach((node, index) => {
            const middle = (candidates.length - 1) / 2;

            const normalized = middle > 0
                ? (index - middle) / middle
                : 0;

            positions.set(node.id, {
                x: 90 + 70 * Math.sqrt(
                    1 - normalized ** 2
                ),
                y: (index - middle) * 35
            });
        });

        return {
            nodes: data.nodes.map(node => {
                const position = positions.get(node.id)!;

                return {
                    ...node,
                    x: position.x,
                    y: position.y,
                    fx: position.x,
                    fy: position.y
                };
            }),

            links: data.links.map(link => ({ ...link }))
        };
    }

    const existingNodes = new Map(
        previous?.nodes.map(node => [node.id, node]) ?? []
    );

    return {
        nodes: data.nodes.map(node => {
            const existing = existingNodes.get(node.id);
            if (existing) {
                return existing;
            }
            return { ...node };
        }),

        links: data.links.map(link => ({ ...link }))
    };
}

function getEndpointId(endpoint: unknown): number | undefined {
    if (typeof endpoint === "number") {
        return endpoint;
    }

    if (
        typeof endpoint === "object" &&
        endpoint !== null &&
        "id" in endpoint &&
        typeof endpoint.id === "number"
    ) {
        return endpoint.id;
    }

    return undefined;
}

export default function GraphVisualization({
    data,
    selectedId,
    rootId,
    pinnedIds,
    loading,
    onNodeClick,
    onNodeAction,
    journey,
}: GraphVisualizationProps) {
    const containerRef = useRef<HTMLDivElement>(null);

    const [width, setWidth] = useState(0);

    const [menu, setMenu] = useState<{
        articleId: number;
        x: number;
        y: number;
    } | null>(null);

    useEffect(() => {
        const container = containerRef.current;

        if (!container) return;

        const observer = new ResizeObserver(entries => {
            setWidth(entries[0].contentRect.width);
        });

        observer.observe(container);

        return () => observer.disconnect();
    }, []);

    const [layout, setLayout] = useState(() => ({
        source: data,
        graph: reconcileGraph(data, undefined, journey)
    }));

    if (layout.source !== data) {
        setLayout({
            source: data,
            graph: reconcileGraph(data, layout.graph, journey)
        });
    }

    const graphData = layout.graph;

    useEffect(() => {
        if (!menu) return;

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setMenu(null);
            }
        }

        function handlePointerDown(event: PointerEvent) {
            if (
                event.target instanceof Element &&
                !event.target.closest(".node-context-menu")
            ) {
                setMenu(null);
            }
        }

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("pointerdown", handlePointerDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("pointerdown", handlePointerDown);
        };
    }, [menu]);

    const menuArticle = data.nodes.find(
        node => node.id === menu?.articleId
    );

    return (
        <div
            ref={containerRef}
            className="graph-container"
            onContextMenu={e => e.preventDefault()}
        >
            {width > 0 && (
                <ForceGraph2D
                    width={width}
                    height={550}
                    graphData={graphData}
                    backgroundColor="#ffffff"

                    nodeId="id"
                    nodeLabel="title"
                    nodeRelSize={5}

                    nodeCanvasObjectMode={() => "after"}

                    nodeCanvasObject={(node, ctx, globalScale) => {
                        if (node.x === undefined || node.y === undefined) {
                            return;
                        }

                        const label = node.title;
                        const fontSize = 12 / globalScale;

                        ctx.font = `${fontSize}px Inter, sans-serif`;
                        ctx.textAlign = "center";
                        ctx.textBaseline = "top";

                        ctx.fillStyle = node.id === selectedId
                            ? "#0f172a"
                            : "#64748b";

                        ctx.fillText(label, node.x, node.y + 8);
                    }}

                    nodeColor={node => {
                        if (node.id === selectedId) {
                            return "#1d4ed8";
                        }

                        if (
                            typeof node.id === "number" &&
                            journey?.includes(node.id)
                        ) {
                            return "#334155";
                        }

                        if (
                            typeof node.id === "number" &&
                            pinnedIds.has(node.id)
                        ) {
                            return "#16a34a";
                        }

                        return "#4f8df5";
                    }}

                    linkColor={link => {
                        const source = getEndpointId(link.source);
                        const target = getEndpointId(link.target);
                        const travelled = journey?.some(
                            (id, index) =>
                                id === target &&
                                index > 0 &&
                                journey[index - 1] === source
                        );

                        return travelled ? "#2563eb" : "#a9c2e8";
                    }}
                    linkWidth={1.2}

                    linkDirectionalArrowLength={4}
                    linkDirectionalArrowRelPos={1}

                    onNodeClick={node => {
                        setMenu(null);

                        if (typeof node.id === "number") {
                            onNodeClick(node.id);
                        }
                    }}

                    onNodeRightClick={(node, event) => {
                        if (journey !== undefined) return;
                        if (
                            loading ||
                            typeof node.id !== "number"
                        ) {
                            return;
                        }

                        const container = containerRef.current;

                        if (!container) return;

                        const rect = container.getBoundingClientRect();

                        setMenu({
                            articleId: node.id,

                            x: Math.max(
                                8,
                                Math.min(
                                    event.clientX - rect.left,
                                    rect.width - 208
                                )
                            ),

                            y: Math.max(
                                8,
                                Math.min(
                                    event.clientY - rect.top,
                                    rect.height - 230
                                )
                            )
                        });
                    }}

                    onBackgroundClick={() => setMenu(null)}

                    onBackgroundRightClick={() => setMenu(null)}

                    enableNodeDrag={journey === undefined}
                    cooldownTicks={150}
                />
            )}

            {menu && menuArticle && !loading && (
                <NodeContextMenu
                    title={menuArticle.title}
                    x={menu.x}
                    y={menu.y}
                    pinned={pinnedIds.has(menuArticle.id)}
                    isRoot={menuArticle.id === rootId}
                    onAction={action => {
                        setMenu(null);
                        onNodeAction(menuArticle.id, action);
                    }}
                />
            )}
        </div>
    );
}