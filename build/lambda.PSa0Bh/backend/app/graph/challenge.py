import random

from .reverse_bfs import reverse_bfs


DIFFICULTIES = {
    "easy": (2, 3),
    "medium": (4, 4),
    "hard": (5, float("inf"))
}


def generate_challenge(graph, difficulty="medium", max_attempts=50):
    if difficulty not in DIFFICULTIES:
        raise ValueError(f"Invalid difficulty: {difficulty}")

    min_distance, max_distance = DIFFICULTIES[difficulty]
    for _ in range(max_attempts):
        target_id = random.randrange(len(graph.articles))
        distances = reverse_bfs(graph, target_id)
        candidates = [article_id for article_id, distance in distances.items() if min_distance <= distance <= max_distance]
        if not candidates:
            continue

        start_id = random.choice(candidates)
        return {
            "start": graph.get_article(start_id),
            "target": graph.get_article(target_id),
            "optimal_distance": distances[start_id],
            "difficulty": difficulty
        }

    raise RuntimeError("Unable to generate a suitable challenge in the given number of attempts.")