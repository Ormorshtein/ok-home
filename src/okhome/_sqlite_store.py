"""Store backed by a local SQLite file, for running OK Home on your own machine."""

from __future__ import annotations

import json
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

from okhome._store import (
    CONFIG_KEY,
    SCHEMA_PATH,
    SELECT_SETTINGS_SQL,
    UPSERT_SETTINGS_SQL,
    Document,
    delete_sql,
    list_sql,
    to_json,
    upsert_sql,
    utc_now,
)


class SqliteStore:
    def __init__(self, db_path: Path) -> None:
        self._db_path = db_path
        db_path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as conn:
            conn.execute("PRAGMA journal_mode=WAL")
            conn.executescript(SCHEMA_PATH.read_text())

    async def list(self, collection: str) -> list[Document]:
        with self._connect() as conn:
            rows = conn.execute(list_sql(collection)).fetchall()
        return [{**json.loads(data), "id": doc_id} for doc_id, data in rows]

    async def put(self, collection: str, doc_id: str, document: Document) -> None:
        now = utc_now()
        with self._connect() as conn:
            conn.execute(upsert_sql(collection), (doc_id, to_json(document), now, now))

    async def delete(self, collection: str, doc_id: str) -> bool:
        with self._connect() as conn:
            deleted = conn.execute(delete_sql(collection), (doc_id,)).fetchall()
        return bool(deleted)

    async def get_config(self) -> Document | None:
        with self._connect() as conn:
            row = conn.execute(SELECT_SETTINGS_SQL, (CONFIG_KEY,)).fetchone()
        return json.loads(row[0]) if row else None

    async def put_config(self, config: Document) -> None:
        with self._connect() as conn:
            conn.execute(UPSERT_SETTINGS_SQL, (CONFIG_KEY, to_json(config), utc_now()))

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(self._db_path)
        try:
            with conn:
                yield conn
        finally:
            conn.close()
