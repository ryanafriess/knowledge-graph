def jaccard_similarity(set_a, set_b):
    intersection = len(set_a & set_b)
    union = len(set_a) + len(set_b) - intersection
    if union == 0:
        return 0.0

    return intersection / union


def rank_related(graph, article_id, neighbors):
    article_neighbors = set(graph.get_outgoing(article_id))
    scores = {}

    for neighbor_id in neighbors:
        neighbor_connections = set(graph.get_outgoing(neighbor_id))
        scores[neighbor_id] = jaccard_similarity(article_neighbors, neighbor_connections)

    return sorted(neighbors, key=lambda neighbor_id: (-scores[neighbor_id], neighbor_id))