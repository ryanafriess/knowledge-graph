def search_articles(articles, query, limit=10):
    query = query.strip().casefold()
    results = []
    
    if not query:
        return results
    
    matches = []
    #Assign score for each article
    for article in articles:
        title = article["title"].casefold()
        if title == query:
            score = 0
        elif title.startswith(query):
            score = 1
        elif any(word.startswith(query) for word in title.split()):
            score = 2
        elif query in title:
            score = 3
        else:
            continue
    
        matches.append((score, article))
        
    matches.sort(key=lambda match: (match[0], len(match[1]["title"]), match[1]["title"].casefold()))
    return [article for _, article in matches[:limit]]
