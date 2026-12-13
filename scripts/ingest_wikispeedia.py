from pathlib import Path
from urllib.parse import unquote
import json

ROOT_DIR = Path("/Users/ryanfriess/projects/knowledge-graph")
DATA_DIR = (ROOT_DIR / "data" / "raw" / "wikispeedia_paths-and-graph")
OUTPUT_DIR = ROOT_DIR / "data" / "processed"


def load_articles():
    articles = {}
    article_to_id = {}

    with open(DATA_DIR / "articles.tsv", encoding="utf-8") as file:
        for line in file:
            line = line.strip()
            if not line or line.startswith("#"):
                continue

            article_id = len(articles)
            articles[article_id] = {
                "id": article_id,
                "title": unquote(line).replace("_", " "),
                "slug": line
            }
            article_to_id[line] = article_id #slug to id mapping for efficient access

    return articles, article_to_id

def load_links(article_to_id):
    
    outgoing = {article_id: [] for article_id in article_to_id.values()}
    incoming = {article_id: [] for article_id in article_to_id.values()}

    with open(DATA_DIR / "links.tsv", encoding="utf-8") as file:
        for line in file:
            line = line.strip()
            if not line or line.startswith("#"):
                continue

            source, target = line.split("\t")
            source_id = article_to_id[source]
            target_id = article_to_id[target]

            outgoing[source_id].append(target_id)
            incoming[target_id].append(source_id)

    return outgoing, incoming

def export_graph(articles, outgoing, incoming):
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    graph = {
        "articles": list(articles.values()),
        "outgoing": [
            outgoing[i] for i in range(len(articles))
        ],
        "incoming": [
            incoming[i] for i in range(len(articles))
        ]
    }

    output_path = OUTPUT_DIR / "graph.json"
    with open(output_path, "w", encoding="utf-8") as file:
        json.dump(graph, file, ensure_ascii=False)

    print(f"\nGraph exported to: {output_path}")


if __name__ == "__main__":
    articles, article_to_id = load_articles()
    outgoing, incoming = load_links(article_to_id)

    total_articles = len(articles)
    total_outgoing = sum(len(edges) for edges in outgoing.values())
    total_incoming = sum(len(edges) for edges in incoming.values())

    print(f"Total articles: {total_articles}")
    print(f"Total outgoing edges: {total_outgoing}")
    print(f"Total incoming edges: {total_incoming}")

    assert total_outgoing == total_incoming
    
    article_id = article_to_id["%C3%85land"]
    print(f"\nSelected article: {articles[article_id]['title']}")
    print("\nOutgoing connections:")
    for neighbor_id in outgoing[article_id][:10]:
        print(articles[neighbor_id]["title"])
    print("\nIncoming connections:")
    for neighbor_id in incoming[article_id][:10]:
        print(articles[neighbor_id]["title"])
        
    export_graph(articles, outgoing, incoming)