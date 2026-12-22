import type {
    Article,
    Direction,
    Algorithm,
    Difficulty,
    NeighborsResponse,
    PathResponse,
    Challenge,
    HintResponse,
    Score,
    VerifyRequest,
    NeighborSort
} from "../types/graph";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function request<T>(
    endpoint: string,
    options?: RequestInit
): Promise<T> {
    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        options
    );

    if (!response.ok) {
        throw new Error(
            `API request failed: ${response.status}`
        );
    }

    return response.json();
}

export function searchArticles(
    query: string,
    limit: number = 10
): Promise<Article[]> {
    const params = new URLSearchParams({
        q: query,
        limit: String(limit)
    });

    return request<Article[]>(`/api/search?${params}`);
}

export function getArticle(articleId: number): Promise<Article> {
    return request<Article>(`/api/articles/${articleId}`);
}

export function getNeighbors(
    articleId: number,
    direction: Direction = "outgoing",
    limit: number = 50,
    offset: number = 0,
    q: string = "",
    sort: NeighborSort = "default"
): Promise<NeighborsResponse> {

    const params = new URLSearchParams({
        direction,
        limit: String(limit),
        offset: String(offset),
        q,
        sort
    });

    return request<NeighborsResponse>(
        `/api/articles/${articleId}/neighbors?${params}`
    );
}

export function getPath(
    startId: number,
    endId: number,
    algorithm: Algorithm = "bidirectional"
): Promise<PathResponse> {
    const params = new URLSearchParams({
        start_id: String(startId),
        end_id: String(endId),
        algorithm
    });

    return request<PathResponse>(`/api/path?${params}`);
}

export function getChallenge(
    difficulty: Difficulty = "medium"
): Promise<Challenge> {
    const params = new URLSearchParams({ difficulty });

    return request<Challenge>(`/api/challenge?${params}`);
}

export function getCustomChallenge(
    startId: number,
    endId: number
): Promise<Challenge> {
    const params = new URLSearchParams({
        start_id: String(startId),
        end_id: String(endId)
    });

    return request<Challenge>(
        `/api/challenge/custom?${params}`
    );
}

export function getHint(
    currentId: number,
    endId: number
): Promise<HintResponse> {
    const params = new URLSearchParams({
        current_id: String(currentId),
        end_id: String(endId)
    });

    return request<HintResponse>(
        `/api/challenge/hint?${params}`
    );
}

export function verifyChallenge(
    data: VerifyRequest
): Promise<Score> {
    return request<Score>("/api/challenge/verify", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });
}