from pathlib import Path

from backend.app.graph.graph import KnowledgeGraph
from backend.app.graph.bfs import bfs


ROOT_DIR = Path("/Users/ryanfriess/projects/knowledge-graph")
GRAPH_PATH = ROOT_DIR / "data" / "processed" / "graph.json"

def main():
    graph = KnowledgeGraph(GRAPH_PATH)
    for difficulty in ["easy", "medium", "hard"]:
        print(f"--- {difficulty.upper()} ---")
        for _ in range(5):
            challenge = graph.generate_challenge(difficulty)

            start = challenge["start"]
            target = challenge["target"]
            distance = challenge["optimal_distance"]

            print(f"\nStart: {start['title']}")
            print(f"Target: {target['title']}")
            print(f"Optimal distance: {distance}")

            path = bfs(graph, start["id"], target["id"])
            assert path is not None
            assert len(path) - 1 == distance

            if difficulty == "easy":
                assert 2 <= distance <= 3
            elif difficulty == "medium":
                assert distance == 4
            else:
                assert distance >= 5

            titles = [
                graph.get_article(article_id)["title"]
                for article_id in path
            ]

            print("Solution:", " -> ".join(titles))

    print("All challenge validation checks passed!")


if __name__ == "__main__":
    main()