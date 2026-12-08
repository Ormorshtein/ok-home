"""What the API needs from storage, and the SQL both storage backends share."""

from __future__ import annotations

import json
from collections.abc import Callable
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Protocol

COLLECTIONS = ("items", "payments")
CONFIG_KEY = "lists"
SCHEMA_PATH = Path(__file__).with_name("schema.sql")

UPSERT_SETTINGS_SQL = (
    "INSERT INTO settings (key, data, updated_at) VALUES (?, ?, ?) "
    "ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
)
SELECT_SETTINGS_SQL = "SELECT data FROM settings WHERE key = ?"

Document = dict[str, Any]


class UnknownCollectionError(ValueError):
    """Raised when a collection name is not one the store manages."""


class Store(Protocol):
    """Stores documents per collection, plus one settings document."""

    async def list(self, collection: str) -> list[Document]: ...

    async def put(self, collection: str, doc_id: str, document: Document) -> None: ...

    async def delete(self, collection: str, doc_id: str) -> bool:
        """Delete a document; return whether it existed."""
        ...

    async def get_config(self) -> Document | None: ...

    async def put_config(self, config: Document) -> None: ...


StoreProvider = Callable[..., Store]


def list_sql(collection: str) -> str:
    return f"SELECT id, data FROM {_table_for(collection)} ORDER BY rowid"


def upsert_sql(collection: str) -> str:
    return (
        f"INSERT INTO {_table_for(collection)} (id, data, created_at, updated_at) VALUES (?, ?, ?, ?) "
        "ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
    )


def delete_sql(collection: str) -> str:
    return f"DELETE FROM {_table_for(collection)} WHERE id = ? RETURNING id"


def to_json(document: Document) -> str:
    return json.dumps(document, ensure_ascii=False)


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _table_for(collection: str) -> str:
    # Table names cannot be bound as SQL parameters, so only whitelisted names reach a query.
    if collection not in COLLECTIONS:
        raise UnknownCollectionError(collection)
    return collection
