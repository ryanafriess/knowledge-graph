from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_root():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "running"


def test_stats():
    response = client.get("/api/stats")
    assert response.status_code == 200


def test_search():
    response = client.get("/api/search", params={"q": "computer"})
    assert response.status_code == 200
    results = response.json()
    assert len(results) > 0
    assert all("computer" in article["title"].casefold()
               for article in results)


def test_search_no_results():
    response = client.get("/api/search", params={"q": "naadadsafdsdajaaaaaaaa"})
    assert response.status_code == 200
    assert response.json() == []


def test_get_article():
    response = client.get("/api/articles/1")
    assert response.status_code == 200
    assert response.json()["id"] == 1


def test_invalid_article():
    response = client.get("/api/articles/-1")
    assert response.status_code == 404


def test_neighbors():
    response = client.get("/api/articles/1/neighbors", params={"limit": 5})
    assert response.status_code == 200
    assert len(response.json()["neighbors"]) == 5


def test_invalid_direction():
    response = client.get("/api/articles/1/neighbors", params={"direction": "invalid"})
    assert response.status_code == 422


def test_same_article_path():
    response = client.get("/api/path", params={"start_id": 1, "end_id": 1})
    assert response.status_code == 200
    assert response.json()["found"] is True
    assert response.json()["distance"] == 0


def test_unreachable_path():
    response = client.get("/api/path", params={"start_id": 0, "end_id": 1})
    assert response.status_code == 200
    assert response.json()["found"] is False
    assert response.json()["distance"] is None


def test_cors():
    response = client.get("/api/stats", headers={"Origin": "http://localhost:5173"})
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"
    
def test_gameplay():
    response = client.get("/api/challenge", params={"difficulty": "medium"})
    assert response.status_code == 200
    
    challenge = response.json()
    start_id = challenge["start"]["id"]
    end_id = challenge["target"]["id"]
    assert challenge["optimal_distance"] == 4
    
    response = client.get("/api/path", params={"start_id": start_id, "end_id": end_id})
    assert response.status_code == 200

    solution = response.json()
    assert solution["found"] is True
    assert solution["distance"] == 4

    path = [article["id"] for article in solution["path"]]
    
    response = client.get("/api/challenge/custom", params={"start_id": start_id, "end_id": end_id})
    assert response.status_code == 200
    assert response.json()["optimal_distance"] == 4


    response = client.get("/api/challenge/hint", params={"current_id": start_id, "end_id": end_id})
    assert response.status_code == 200
    assert response.json()["available"] is True
    assert response.json()["hint"]["remaining_distance"] == 3

    response = client.post("/api/challenge/verify",
        json={
            "start_id": start_id,
            "end_id": end_id,
            "path": path
        }
    )
    assert response.status_code == 200
    score = response.json()
    assert score["perfect"] is True
    assert score["efficiency"] == 100.0
    assert score["extra_moves"] == 0

    response = client.post("/api/challenge/verify",
        json={
            "start_id": start_id,
            "end_id": end_id,
            "path": [start_id, end_id]
        }
    )
    assert response.status_code == 400