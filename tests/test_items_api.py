import pytest
from fastapi.testclient import TestClient


def test_items_list_starts_empty(client: TestClient) -> None:
    assert client.get("/api/items").json() == []


def test_put_item_round_trips_in_web_app_format(client: TestClient, milk: dict) -> None:
    saved = client.put("/api/items/i1", json=milk)

    assert saved.status_code == 200
    [listed] = client.get("/api/items").json()
    assert listed == {**milk, "id": "i1"}


def test_put_item_fills_defaults_for_a_name_only_item(client: TestClient) -> None:
    client.put("/api/items/i2", json={"name": "Coffee"})

    [item] = client.get("/api/items").json()
    assert (item["freqN"], item["freqU"], item["qty"], item["owner"]) == (1, "w", 0, "")


def test_delete_item_removes_it(client: TestClient, milk: dict) -> None:
    client.put("/api/items/i1", json=milk)

    assert client.delete("/api/items/i1").status_code == 204
    assert client.get("/api/items").json() == []


def test_delete_missing_item_is_not_found(client: TestClient) -> None:
    assert client.delete("/api/items/nope").status_code == 404


@pytest.mark.parametrize(
    "change",
    [
        {"name": ""},
        {"qty": -1},
        {"freqU": "y"},
        {"owner": "Dana"},
        {"last": "yesterday"},
        {"unexpected": True},
    ],
)
def test_invalid_item_is_rejected(client: TestClient, milk: dict, change: dict) -> None:
    response = client.put("/api/items/i1", json={**milk, **change})

    assert response.status_code == 422
    assert client.get("/api/items").json() == []
