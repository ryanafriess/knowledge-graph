from pathlib import Path
from backend.app.graph.graph import KnowledgeGraph


ROOT_DIR = Path("/Users/ryanfriess/projects/knowledge-graph")

GRAPH_PATH = (ROOT_DIR / "data" / "processed" / "graph.json")


def main():
    graph = KnowledgeGraph(GRAPH_PATH)

    print("Graph statistics:")
    print(graph.get_stats())

    article_id = graph.get_article_id("Spain")
    if article_id is None:
        print("Article not found")
        return

    print("\nSelected article:")
    print(graph.get_article(article_id))

    outgoing = graph.get_outgoing(article_id)
    incoming = graph.get_incoming(article_id)
    print(f"\nTotal outgoing connections: {len(outgoing)}")
    print(f"Total incoming connections: {len(incoming)}")

    print("\nOutgoing connections:")
    for neighbor_id in outgoing[:10]:
        print(graph.get_article(neighbor_id)["title"])

    print("\nIncoming connections:")
    for neighbor_id in incoming[:10]:
        print(graph.get_article(neighbor_id)["title"])


if __name__ == "__main__":
    main()