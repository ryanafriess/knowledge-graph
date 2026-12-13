from .bidirectional_bfs import bidirectional_bfs
from .reverse_bfs import reverse_bfs

def validate_article(graph, article_id):
    return type(article_id) is int and 0 <= article_id < len(graph.articles)

def validate_move(graph, current_id, next_id):
    if not validate_article(graph, current_id):
        return False
    if not validate_article(graph, next_id):
        return False
    return next_id in graph.get_outgoing(current_id)

def validate_path(graph, path, start_id, end_id):
    if not path:
        return False
    if not validate_article(graph, start_id) or not validate_article(graph, end_id):
        return False
    if path[0] != start_id or path[-1] != end_id:
        return False
    if not all(validate_article(graph, article_id) for article_id in path):
        return False
    if end_id in path[:-1]:
        return False
    for current_id, next_id in zip(path, path[1:]): # zip pairs of consecutive articles in the path
        if not validate_move(graph, current_id, next_id):
            return False
    return True

def calculate_score(graph, path, start_id, end_id):
    if not validate_path(graph, path, start_id, end_id):
        raise ValueError("Invalid path")
    
    optimal = bidirectional_bfs(graph, start_id, end_id)
    if optimal is None:
        raise ValueError("No path exists between the start and end articles")
    
    player_moves = len(path) - 1
    optimal_moves = len(optimal) - 1
    
    efficiency_score = (optimal_moves / player_moves) * 100 if player_moves > 0 else 100.0
    
    return {
        "player_moves": player_moves,
        "optimal_moves": optimal_moves,
        "extra_moves": player_moves - optimal_moves,
        "efficiency": round(efficiency_score, 2),
        "perfect": player_moves == optimal_moves,
        "optimal_path": [graph.get_article(article_id) for article_id in optimal]
    }
    
def generate_custom_challenge(graph, start_id, end_id):
    if not validate_article(graph, start_id):
        raise ValueError(f"Invalid start article ID: {start_id}")
    if not validate_article(graph, end_id):
        raise ValueError(f"Invalid end article ID: {end_id}")
    if start_id == end_id:
        raise ValueError("Start and end articles must be different")
    
    optimal = bidirectional_bfs(graph, start_id, end_id)
    if optimal is None:
        raise ValueError("No path exists between the start and end articles")
    
    return {
        "start": graph.get_article(start_id),
        "target": graph.get_article(end_id),
        "optimal_distance": len(optimal) - 1,
        "difficulty": "custom"
    }
    
def get_hint(graph, current_id, end_id):
    if not validate_article(graph, current_id):
        raise ValueError("Invalid current article")
    if not validate_article(graph, end_id):
        raise ValueError("Invalid ending article")
    if current_id == end_id:
        return None
    
    distances = reverse_bfs(graph, end_id)
    if current_id not in distances:
        return None

    current_distance = distances[current_id]
    for neighbor in graph.get_outgoing(current_id):
        if distances.get(neighbor) == current_distance - 1:
            return {
                "next_article": graph.get_article(neighbor),
                "remaining_distance": distances[neighbor]
            }

    return None
    
