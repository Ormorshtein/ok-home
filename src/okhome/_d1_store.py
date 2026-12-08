"""Store backed by a Cloudflare D1 database, used when OK Home runs as a Worker."""

from __future__ import annotations

import json
from typing import Any

from okhome._store import (
    CONFIG_KEY,
    SELECT_SETTINGS_SQL,
    UPSERT_SETTINGS_SQL,
    Document,
    delete_sql,
    list_sql,
    to_json,
    upsert_sql,
    utc_now,
)


class D1Store:
    def __init__(self, database: Any) -> None:
        """`database` is the D1 binding from the Worker's env (env.DB)."""
        self._database = database

    async def list(self, collection: str) -> list[Document]:
        rows = await self._all(list_sql(collection))
        return [{**json.loads(row["data"]), "id": row["id"]} for row in rows]

    async def put(self, collection: str, doc_id: str, document: Document) -> None:
        now = utc_now()
        await self._run(upsert_sql(collection), doc_id, to_json(document), now, now)

    async def delete(self, collection: str, doc_id: str) -> bool:
        return bool(await self._all(delete_sql(collection), doc_id))

    async def get_config(self) -> Document | None:
        rows = await self._all(SELECT_SETTINGS_SQL, CONFIG_KEY)
        return json.loads(rows[0]["data"]) if rows else None

    async def put_config(self, config: Document) -> None:
        await self._run(UPSERT_SETTINGS_SQL, CONFIG_KEY, to_json(config), utc_now())

    async def _all(self, sql: str, *params: str) -> list[dict[str, Any]]:
        result = await self._database.prepare(sql).bind(*params).all()
        return _rows_from(result)

    async def _run(self, sql: str, *params: str) -> None:
        await self._database.prepare(sql).bind(*params).run()


def _rows_from(result: Any) -> list[dict[str, Any]]:
    # The Workers SDK converts D1 results to Python objects, but depending on its version
    # the result arrives as a dict or as an object with a `results` attribute.
    rows = result["results"] if isinstance(result, dict) else result.results
    if hasattr(rows, "to_py"):
        rows = rows.to_py()
    return [dict(row) for row in rows]
