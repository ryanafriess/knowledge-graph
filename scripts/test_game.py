from pathlib import Path

from backend.app.graph.graph import KnowledgeGraph
from backend.app.graph.bfs import bfs


ROOT_DIR = Path("/Users/ryanfriess/projects/knowledge-graph")
GRAPH_PATH = ROOT_DIR / "data" / "processed" / "graph.json"


def main():
    graph = KnowledgeGraph(GRAPH_PATH)
    challenge = graph.generate_challenge("medium")

    start_id = challenge["start"]["id"]
    end_id = challenge["target"]["id"]

    print("Generated challenge:")
    print("Start:", challenge["start"]["title"])
    print("Target:", challenge["target"]["title"])
    print("Optimal distance:", challenge["optimal_distance"])

    path = bfs(graph, start_id, end_id)
    assert path is not None
    assert len(path) - 1 == challenge["optimal_distance"]

    assert graph.validate_move(path[0], path[1])
    assert not graph.validate_move(start_id, -1)
    assert not graph.validate_move(start_id, len(graph.articles))
    print("Move validation passed")


    assert graph.validate_path(path, start_id, end_id)
    assert not graph.validate_path([], start_id, end_id)
    assert not graph.validate_path(path[:-1], start_id, end_id)
    assert not graph.validate_path(path[1:], start_id, end_id)
    print("Path validation passed")

    score = graph.calculate_score(path, start_id, end_id)
    assert score["efficiency"] == 100.0
    assert score["perfect"]
    assert score["extra_moves"] == 0
    print("Score calculation passed")


    custom = graph.generate_custom_challenge(start_id, end_id)
    assert custom["optimal_distance"] == len(path) - 1
    assert custom["start"]["id"] == start_id
    assert custom["target"]["id"] == end_id
    print("Custom challenge generation passed")

    hint = graph.get_hint(start_id, end_id)
    assert hint is not None
    next_id = hint["next_article"]["id"]
    assert graph.validate_move(start_id, next_id)
    assert hint["remaining_distance"] == len(path) - 2
    remaining_path = bfs(graph, next_id, end_id)
    assert remaining_path is not None
    assert len(remaining_path) - 1 == hint["remaining_distance"]
    assert graph.get_hint(end_id, end_id) is None
    print("Hint generation passed")

    print("All game engine tests passed!")


if __name__ == "__main__":
    main()