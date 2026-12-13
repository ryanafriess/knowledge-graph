import json
from pathlib import Path
from .bfs import bfs
from .bidirectional_bfs import bidirectional_bfs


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