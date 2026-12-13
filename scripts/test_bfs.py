from pathlib import Path
from time import perf_counter
from backend.app.graph.graph import KnowledgeGraph


ROOT_DIR = Path("/Users/ryanfriess/projects/knowledge-graph")
GRAPH_PATH = ROOT_DIR / "data" / "processed" / "graph.json"


def main():
    graph = KnowledgeGraph(GRAPH_PATH)
    print("Knowledge Graph - Shortest Path Finder")
    print(graph.get_stats())

    while True:
        start = input("\nStarting topic: ").strip()
        if start.lower() == "exit":
            break
        
        target = input("Destination topic: ").strip()
        if target.lower() == "exit":
            break

        try:
            start_time = perf_counter()
            path = graph.shortest_path(start, target)
            elapsed = (perf_counter() - start_time) * 1000

            if path is None:
                print("No path found.")
                continue

            titles = [article["title"] for article in path]

            print("\nShortest path:")
            print(" -> ".join(titles))

            print(f"\nEdges: {len(path) - 1}")
            print(f"Articles: {len(path)}")
            print(f"Execution time: {elapsed:.3f} ms")

        except ValueError as error:
            print(error)


if __name__ == "__main__":
    main()