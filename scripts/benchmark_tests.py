import random
from pathlib import Path
from time import perf_counter

from backend.app.graph.graph import KnowledgeGraph
from backend.app.graph.bfs import bfs
from backend.app.graph.bidirectional_bfs import bidirectional_bfs


ROOT_DIR = Path("/Users/ryanfriess/projects/knowledge-graph")
GRAPH_PATH = ROOT_DIR / "data" / "processed" / "graph.json"


def main():
    graph = KnowledgeGraph(GRAPH_PATH)
    rng = random.Random(1)
    num_tests = 1000

    bfs_time = 0
    bidirectional_time = 0

    reachable = 0
    unreachable = 0

    for _ in range(num_tests):
        start, target = rng.sample(range(len(graph.articles)), 2)

        start_time = perf_counter()
        path_bfs = bfs(graph, start, target)
        bfs_time += perf_counter() - start_time

        start_time = perf_counter()
        path_bidirectional = bidirectional_bfs(graph, start, target)
        bidirectional_time += perf_counter() - start_time

        # Verify correctness
        if path_bfs is None:
            assert path_bidirectional is None
            unreachable += 1

        else:
            assert path_bidirectional is not None
            assert len(path_bfs) == len(path_bidirectional)

            assert path_bidirectional[0] == start
            assert path_bidirectional[-1] == target

            for u, v in zip(path_bidirectional, path_bidirectional[1:]):
                assert v in graph.get_outgoing(u)

            reachable += 1

    print(f"Total tests: {num_tests}")
    print(f"Reachable pairs: {reachable}")
    print(f"Unreachable pairs: {unreachable}")

    print("\nAverage execution times:")
    print(f"BFS: {bfs_time / num_tests * 1000:.4f} ms")
    print(f"Bidirectional BFS: " f"{bidirectional_time / num_tests * 1000:.4f} ms")

    print(f"\nSpeedup Factor: {bfs_time / bidirectional_time:.2f}x")
    print("All correctness checks passed!")


if __name__ == "__main__":
    main()