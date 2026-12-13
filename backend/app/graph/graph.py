import json
from pathlib import Path
from .bfs import bfs
from .bidirectional_bfs import bidirectional_bfs
from .challenge import generate_challenge
from .game import calculate_score, generate_custom_challenge, get_hint, validate_article, validate_move, validate_path
from .search import search_articles


class KnowledgeGraph:

    def __init__(self, graph_path):
        with open(graph_path, encoding="utf-8") as file:
            data = json.load(file)

        self.articles = data["articles"]
        self.outgoing = data["outgoing"]
        self.incoming = data["incoming"]

        self.title_to_id = {article["title"].casefold(): article["id"] for article in self.articles}

    def get_article(self, article_id):
        return self.articles[article_id]

    def get_article_id(self, title):
        return self.title_to_id.get(title.strip().casefold()) #casefold stronger than .lower()

    def get_outgoing(self, article_id):
        return self.outgoing[article_id]

    def get_incoming(self, article_id):
        return self.incoming[article_id]

    def get_stats(self):
        return {
            "articles": len(self.articles),
            "edges": sum(
                len(edges) for edges in self.outgoing
            )
        }
        
    def shortest_path(self, start_title, target_title, algorithm="bidirectional"):
        start_id = self.get_article_id(start_title)
        target_id = self.get_article_id(target_title)

        if start_id is None:
            raise ValueError(f"Article not found: {start_title}")
        if target_id is None:
            raise ValueError(f"Article not found: {target_title}")

        if algorithm == "bfs":
            path = bfs(self, start_id, target_id)
        elif algorithm == "bidirectional":
            path = bidirectional_bfs(self, start_id, target_id)
        else:
            raise ValueError(f"Unknown algorithm: {algorithm}")

        if path is None:
            return None
        return [self.get_article(article_id) for article_id in path]
    
    def search(self, query, limit=10):
        return search_articles(self.articles, query, limit)
    
    def generate_challenge(self, difficulty="medium"):
        return generate_challenge(self, difficulty)
    
    def calculate_score(self, path, start_id, end_id):
        return calculate_score(self, path, start_id, end_id)
    
    def generate_custom_challenge(self, start_id, end_id):
        return generate_custom_challenge(self, start_id, end_id)
    
    def get_hint(self, current_id, end_id):
        return get_hint(self, current_id, end_id)

    def validate_article(self, article_id):
        return validate_article(self, article_id)
    
    def validate_move(self, current_id, next_id):
        return validate_move(self, current_id, next_id)
    
    def validate_path(self, path, start_id, end_id):
        return validate_path(self, path, start_id, end_id)