import { useEffect, useMemo, useRef, useState } from "react";
import ForceGraph2D from "react-force-graph-2d";

import type { GraphData } from "../types/graph";

import "./GraphVisualization.css";

interface GraphVisualizationProps {
    data: GraphData;
    selectedId?: number;
    onNodeClick: (articleId: number) => void;
}

export default function GraphVisualization({
    data,
    selectedId,
    onNodeClick
}: GraphVisualizationProps) {
    const containerRef = useRef<HTMLDivElement>(null);

    const [width, setWidth] = useState(0);

    useEffect(() => {
        const container = containerRef.current;

        if (!container) return;

        const observer = new ResizeObserver(entries => {
            setWidth(entries[0].contentRect.width);
        });

        observer.observe(container);

        return () => observer.disconnect();
    }, []);

    const graphData = useMemo(() => ({
        nodes: data.nodes.map(node => ({ ...node })),
        links: data.links.map(link => ({ ...link }))
    }), [data]);

    return (
        <div
            ref={containerRef}
            className="graph-container"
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

                    nodeColor={node =>
                        node.id === selectedId
                            ? "#1d4ed8"
                            : "#4f8df5"
                    }

                    linkColor={() => "#a9c2e8"}
                    linkWidth={1.2}

                    linkDirectionalArrowLength={4}
                    linkDirectionalArrowRelPos={1}

                    onNodeClick={node => {
                        if (typeof node.id === "number") {
                            onNodeClick(node.id);
                        }
                    }}

                    enableNodeDrag={true}
                    cooldownTicks={150}
                />
            )}
        </div>
    );
}