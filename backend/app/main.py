from pathlib import Path
from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import Literal
from time import perf_counter
from pydantic import BaseModel, StrictInt
import os


from .graph.graph import KnowledgeGraph
from .graph.bfs import bfs
from .graph.bidirectional_bfs import bidirectional_bfs
from .graph.pagerank import compute_pagerank
from .graph.similarity import rank_related

class VerifyRequest(BaseModel):
    start_id: StrictInt
    end_id: StrictInt
    path: list[StrictInt]

ROOT_DIR = Path(__file__).resolve().parents[2]
GRAPH_PATH = ROOT_DIR / "data" / "processed" / "graph.json"

app = FastAPI(
    title="Knowledge Graph API",
    description="Wikipedia knowledge graph exploration and navigation",
    version="0.1.0"
)

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
#     allow_credentials=False,
#     allow_methods=["GET", "POST"],
#     allow_headers=["Content-Type"]
# )

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"]
)

graph = KnowledgeGraph(GRAPH_PATH)
pagerank_scores = compute_pagerank(graph)

@app.get("/")
def root():
    return {
        "name": "Knowledge Graph API",
        "status": "running"
    }
    
@app.get("/api/stats")
def get_stats():
    return graph.get_stats()

@app.get("/api/search")
def search(
    q: str = Query(..., min_length=1),
    limit: int = Query(10, ge=1, le=50)
):
    return graph.search(q, limit)

@app.get("/api/articles/{article_id}")
def get_article(article_id: int):
    if not graph.validate_article(article_id):
        raise HTTPException(
            status_code=404,
            detail="Article not found"
        )

    return graph.get_article(article_id)

@app.get("/api/articles/{article_id}/neighbors")
def get_neighbors(
    article_id: int,
    direction: Literal["outgoing", "incoming"] = "outgoing",
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    q: str = "",
    sort: Literal["default", "pagerank", "related", "niche"] = "default"
):
    if not graph.validate_article(article_id):
        raise HTTPException(
            status_code=404,
            detail="Article not found"
        )

    if direction == "outgoing":
        neighbors = graph.get_outgoing(article_id)
    else:
        neighbors = graph.get_incoming(article_id)
        
    query = q.strip().casefold()
    if query:
        neighbors = [neighbor_id for neighbor_id in neighbors if query in graph.get_article(neighbor_id)["title"].casefold()]

    if sort == "pagerank":
        neighbors = sorted(neighbors, key=lambda neighbor_id: (-pagerank_scores[neighbor_id], neighbor_id))

    elif sort == "related":
        neighbors = rank_related(graph, article_id, neighbors)

    elif sort == "niche":
        neighbors = sorted(neighbors, key=lambda neighbor_id: (pagerank_scores[neighbor_id], neighbor_id))

    return {
        "article": graph.get_article(article_id),
        "direction": direction,
        "total": len(neighbors),
        "offset": offset,
        "limit": limit,
        "neighbors": [graph.get_article(neighbor_id) for neighbor_id in neighbors[offset:offset + limit]]
    }

@app.get("/api/path")
def get_path(
    start_id: int,
    end_id: int,
    algorithm: Literal["bfs", "bidirectional"] = "bidirectional"
):
    if not graph.validate_article(start_id):
        raise HTTPException(
            status_code=404,
            detail="Starting article not found"
        )

    if not graph.validate_article(end_id):
        raise HTTPException(
            status_code=404,
            detail="Ending article not found"
        )

    start_time = perf_counter()
    if algorithm == "bfs":
        path = bfs(graph, start_id, end_id)
    else:
        path = bidirectional_bfs(graph, start_id, end_id)
    elapsed = (perf_counter() - start_time) * 1000

    return {
        "start": graph.get_article(start_id),
        "target": graph.get_article(end_id),
        "algorithm": algorithm,
        "found": path is not None,
        "distance": len(path) - 1 if path is not None else None,
        "execution_time_ms": round(elapsed, 4),
        "path": [graph.get_article(article_id) for article_id in path] if path is not None else []
    }
    
@app.get("/api/challenge")
def get_challenge(
    difficulty: Literal["easy", "medium", "hard"] = "medium"
):
    try:
        return graph.generate_challenge(difficulty)
    except RuntimeError as e:
        raise HTTPException(
            status_code=503,
            detail=str(e)
        )

@app.get("/api/challenge/custom")
def get_custom_challenge(start_id: int, end_id: int):
    try:
        return graph.generate_custom_challenge(start_id, end_id)
    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )
        
@app.get("/api/challenge/hint")
def get_hint(current_id: int, end_id: int):
    try:
        hint = graph.get_hint(current_id, end_id)
        return {
            "available": hint is not None,
            "hint": hint
        }
    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )
        
@app.post("/api/challenge/verify")
def verify_challenge(request: VerifyRequest):
    try:
        return graph.calculate_score(
            request.path,
            request.start_id,
            request.end_id
        )
    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )