import "./HeroGraph.css";

const nodes = [
    { id: 0, x: 350, y: 150, radius: 10 },
    { id: 1, x: 210, y: 70, radius: 6 },
    { id: 2, x: 490, y: 65, radius: 7 },
    { id: 3, x: 200, y: 230, radius: 7 },
    { id: 4, x: 510, y: 230, radius: 6 },
    { id: 5, x: 80, y: 115, radius: 4 },
    { id: 6, x: 315, y: 25, radius: 4 },
    { id: 7, x: 610, y: 125, radius: 5 },
    { id: 8, x: 570, y: 25, radius: 4 },
    { id: 9, x: 90, y: 265, radius: 3 },
    { id: 10, x: 315, y: 280, radius: 4 },
    { id: 11, x: 630, y: 265, radius: 4 }
];

const edges = [
    [0, 1], [0, 2], [0, 3], [0, 4],
    [1, 5], [1, 6], [2, 7], [2, 8],
    [3, 9], [3, 10], [4, 7], [4, 11],
    [1, 2], [3, 4], [5, 3], [6, 2],
    [10, 4], [0, 6]
];

export default function HeroGraph() {
    return (
        <svg
            className="hero-graph"
            viewBox="0 0 700 300"
            aria-hidden="true"
        >
            <defs>
                <radialGradient id="graph-glow">
                    <stop
                        offset="0%"
                        stopColor="var(--primary)"
                        stopOpacity="0.15"
                    />
                    <stop
                        offset="100%"
                        stopColor="var(--primary)"
                        stopOpacity="0"
                    />
                </radialGradient>
            </defs>

            <ellipse
                cx={350}
                cy={150}
                rx={340}
                ry={150}
                fill="url(#graph-glow)"
            />

            {edges.map(([source, target]) => (
                <line
                    key={`${source}-${target}`}
                    x1={nodes[source].x}
                    y1={nodes[source].y}
                    x2={nodes[target].x}
                    y2={nodes[target].y}
                    className="hero-edge"
                />
            ))}

            {nodes.map(node => (
                <g key={node.id}>
                    <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.radius * 3}
                        className="hero-node-glow"
                    />

                    <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.radius}
                        className="hero-node"
                    />
                </g>
            ))}
        </svg>
    );
}