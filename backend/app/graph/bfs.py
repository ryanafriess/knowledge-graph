from collections import deque

def bfs(graph, start_id, target_id):
    queue = deque([start_id])
    parent = {start_id: None}

    while queue:
        current = queue.popleft()
        if current == target_id:
            path = []
            while current is not None:
                path.append(current)
                current = parent[current]
            return path[::-1]

        for neighbor in graph.get_outgoing(current):
            if neighbor not in parent:
                parent[neighbor] = current
                queue.append(neighbor)

    return None