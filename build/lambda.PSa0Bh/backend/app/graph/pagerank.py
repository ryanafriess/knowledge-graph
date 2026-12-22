def compute_pagerank(graph, damping=0.85, max_iterations=200, tolerance=1e-9):
    num_nodes = len(graph.articles)
    if num_nodes == 0:
        return []

    scores = [1.0 / num_nodes] * num_nodes
    outgoing = [graph.get_outgoing(article_id) for article_id in range(num_nodes)]
    for _ in range(max_iterations):
        dangling = sum(scores[article_id] for article_id in range(num_nodes) if not outgoing[article_id])
        base_score = ((1 - damping) / num_nodes + damping * dangling / num_nodes)
        new_scores = [base_score] * num_nodes

        for source_id, neighbors in enumerate(outgoing):
            if not neighbors:
                continue

            contribution = (damping * scores[source_id] / len(neighbors))
            for target_id in neighbors:
                new_scores[target_id] += contribution

        difference = sum(abs(old - new) for old, new in zip(scores, new_scores))
        scores = new_scores

        if difference < tolerance:
            break

    return scores