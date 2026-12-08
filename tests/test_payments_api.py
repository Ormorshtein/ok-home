import pytest
from fastapi.testclient import TestClient


def test_put_payment_round_trips_with_paid_months(client: TestClient, electricity: dict) -> None:
    client.put("/api/payments/p1", json=electricity)

    [listed] = client.get("/api/payments").json()
    assert listed == {**electricity, "id": "p1"}


def test_delete_payment_removes_it(client: TestClient, electricity: dict) -> None:
    client.put("/api/payments/p1", json=electricity)

    client.delete("/api/payments/p1")

    assert client.get("/api/payments").json() == []


@pytest.mark.parametrize(
    "change",
    [
        {"day": 32},
        {"payer": "Nobody"},
        {"start": "2026-13"},
        {"paid": {"November": {"by": "Or", "d": "2026-11-01", "amt": 1}}},
        {"paid": {"2026-11": {"by": "Or", "d": "2026-11-01", "amt": -5}}},
    ],
)
def test_invalid_payment_is_rejected(client: TestClient, electricity: dict, change: dict) -> None:
    assert client.put("/api/payments/p1", json={**electricity, **change}).status_code == 422
