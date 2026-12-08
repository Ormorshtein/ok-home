"""Behaviour every Store must share, run against both the SQLite file and D1."""

import pytest

from okhome._store import Store, UnknownCollectionError

pytestmark = pytest.mark.anyio


async def test_put_then_list_returns_document_with_id(store: Store) -> None:
    await store.put("items", "a1", {"name": "חלב"})

    assert await store.list("items") == [{"name": "חלב", "id": "a1"}]


async def test_put_existing_id_replaces_document(store: Store) -> None:
    await store.put("items", "a1", {"name": "Milk"})
    await store.put("items", "a1", {"name": "Oat milk"})

    assert await store.list("items") == [{"name": "Oat milk", "id": "a1"}]


async def test_list_keeps_insertion_order_after_updates(store: Store) -> None:
    await store.put("items", "b", {"name": "First"})
    await store.put("items", "a", {"name": "Second"})
    await store.put("items", "b", {"name": "First, edited"})

    assert [doc["id"] for doc in await store.list("items")] == ["b", "a"]


async def test_delete_reports_whether_document_existed(store: Store) -> None:
    await store.put("payments", "p1", {"name": "Rent"})

    assert await store.delete("payments", "p1") is True
    assert await store.delete("payments", "p1") is False
    assert await store.list("payments") == []


async def test_collections_are_independent(store: Store) -> None:
    await store.put("items", "x", {"name": "Eggs"})

    assert await store.list("payments") == []


async def test_unknown_collection_is_rejected(store: Store) -> None:
    with pytest.raises(UnknownCollectionError):
        await store.list("users; DROP TABLE items")


async def test_config_is_empty_until_saved(store: Store) -> None:
    assert await store.get_config() is None

    await store.put_config({"lead": 5})

    assert await store.get_config() == {"lead": 5}
