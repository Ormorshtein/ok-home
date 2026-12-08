from fastapi.testclient import TestClient

LISTS = {
    "cats": ["Dairy"],
    "areas": ["Fridge"],
    "stores": ["Supermarket"],
    "payCats": ["Housing"],
    "methods": ["Cash"],
    "lead": 4,
}


def test_config_is_null_until_saved(client: TestClient) -> None:
    assert client.get("/api/config").json() is None


def test_put_config_round_trips(client: TestClient) -> None:
    client.put("/api/config", json=LISTS)

    assert client.get("/api/config").json() == LISTS


def test_reminder_window_over_two_weeks_is_rejected(client: TestClient) -> None:
    assert client.put("/api/config", json={**LISTS, "lead": 30}).status_code == 422


def test_web_app_is_served_at_root(client: TestClient) -> None:
    response = client.get("/")

    assert response.status_code == 200
    assert "app.js" in response.text
