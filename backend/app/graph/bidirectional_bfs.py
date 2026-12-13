from collections import deque


def reconstruct_path(forward_parent, backward_parent, meeting):
    path = []
    current = meeting

    # Reconstruct the forward path, reversing it to get the correct order
    while current is not None:
        path.append(current)
        current = forward_parent[current]

    path.reverse()

    # Add the backward path, excluding the meeting point
    current = backward_parent[meeting]
    while current is not None:
        path.append(current)
        current = backward_parent[current]

    return path


def bidirectional_bfs(graph, start_id, target_id):
    if start_id == target_id:
        return [start_id]

    queue_start = deque([start_id])
    queue_end = deque([target_id])

    forward_parent = {start_id: None}
    backward_parent = {target_id: None}

    visited_start = forward_parent
    visited_end = backward_parent

    get_neighbors_start = graph.get_outgoing
    get_neighbors_end = graph.get_incoming

    while queue_start and queue_end:

        if len(queue_start) > len(queue_end):
            # Swap the queues and dicts to always expand the smaller search space
            queue_start, queue_end = queue_end, queue_start
            visited_start, visited_end = (visited_end, visited_start)
            get_neighbors_start, get_neighbors_end = (get_neighbors_end, get_neighbors_start)

        for _ in range(len(queue_start)):
            current = queue_start.popleft()
            for neighbor in get_neighbors_start(current):
                if neighbor in visited_start:
                    continue

                visited_start[neighbor] = current
                if neighbor in visited_end:
                    return reconstruct_path(
                        forward_parent,
                        backward_parent,
                        neighbor
                    )

                queue_start.append(neighbor)

    return None