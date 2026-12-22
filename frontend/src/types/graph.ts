export interface Article {
    id: number;
    title: string;
    slug: string;
}

export type Direction = "outgoing" | "incoming";
export type Algorithm = "bfs" | "bidirectional";
export type Difficulty = "easy" | "medium" | "hard";

export interface NeighborsResponse {
    article: Article;
    direction: Direction;
    total: number;
    offset: number;
    limit: number;
    neighbors: Article[];
}

export interface PathResponse {
    start: Article;
    target: Article;
    algorithm: Algorithm;
    found: boolean;
    distance: number | null;
    execution_time_ms: number;
    path: Article[];
}

export interface Challenge {
    start: Article;
    target: Article;
    optimal_distance: number;
    difficulty: Difficulty | "custom";
}

export interface Hint {
    next_article: Article;
    remaining_distance: number;
}

export interface HintResponse {
    available: boolean;
    hint: Hint | null;
}

export interface Score {
    player_moves: number;
    optimal_moves: number;
    extra_moves: number;
    efficiency: number;
    perfect: boolean;
    optimal_path: Article[];
}

export interface VerifyRequest {
    start_id: number;
    end_id: number;
    path: number[];
}

export interface GraphLink {
    source: number;
    target: number;
}

export interface GraphData {
    nodes: Article[];
    links: GraphLink[];
}

export type NodeAction = | "expand" | "collapse" | "pin" | "focus" | "hide";

export type NeighborSort = | "default" | "pagerank" | "related" | "niche";