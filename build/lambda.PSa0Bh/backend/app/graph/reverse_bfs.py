from collections import deque

# Reverse BFS computes the shortest distance from every node that can reach target node
# Used to generate solvable challenges with a specified difficulty

def reverse_bfs(graph, target_id):
    queue = deque([target_id])
    distances = {target_id: 0}

    while queue:
        current = queue.popleft()
        for neighbor in graph.get_incoming(current):
            if neighbor in distances:
                continue
            distances[neighbor] = distances[current] + 1
            queue.append(neighbor)

    return distances