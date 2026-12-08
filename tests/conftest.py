import sqlite3
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from okhome._app import create_app
from okhome._d1_store import D1Store
from okhome._sqlite_store import SqliteStore
from okhome._store import SCHEMA_PATH, Store


class FakeD1:
    """Stands in for the Worker's D1 binding: same prepare/bind/all/run calls, backed by sqlite3."""

    def __init__(self) -> None:
        self._conn = sqlite3.connect(":memory:")
        self._conn.row_factory = sqlite3.Row
        self._conn.executescript(SCHEMA_PATH.read_text())

    def prepare(self, sql: str) -> "FakeStatement":
        return FakeStatement(self._conn, sql)


class FakeStatement:
    def __init__(self, conn: sqlite3.Connection, sql: str) -> None:
        self._conn = conn
        self._sql = sql
        self._params: tuple[str, ...] = ()

    def bind(self, *params: str) -> "FakeStatement":
        self._params = params
        return self

    async def all(self) -> dict[str, Any]:
        with self._conn:
            rows = self._conn.execute(self._sql, self._params).fetchall()
        return {"results": [dict(row) for row in rows], "success": True}

    async def run(self) -> dict[str, Any]:
        return await self.all()


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
def db_path(tmp_path: Path) -> Path:
    return tmp_path / "okhome.db"


@pytest.fixture(params=["sqlite", "d1"])
def store(request: pytest.FixtureRequest, db_path: Path) -> Store:
    if request.param == "sqlite":
        return SqliteStore(db_path)
    return D1Store(FakeD1())


@pytest.fixture
def client(db_path: Path) -> TestClient:
    return TestClient(create_app(db_path))


@pytest.fixture
def milk() -> dict:
    return {
        "name": "Milk 3%",
        "emoji": "🥛",
        "brand": "Tnuva",
        "category": "Dairy",
        "area": "Fridge",
        "store": "Supermarket",
        "owner": "Or",
        "freqN": 3,
        "freqU": "d",
        "qty": 1,
        "unit": "cartons",
        "minQty": None,
        "last": "2026-12-07",
        "lastBy": "Or",
        "notes": "",
        "history": [{"d": "2026-12-07", "by": "Or", "q": 1}],
    }


@pytest.fixture
def electricity() -> dict:
    return {
        "name": "Electricity",
        "emoji": "💡",
        "amount": 420,
        "day": 15,
        "freq": 2,
        "start": "2026-11",
        "category": "Utilities",
        "payer": "Shared",
        "method": "Credit card",
        "auto": False,
        "notes": "",
        "paid": {"2026-11": {"by": "Kobi", "d": "2026-11-14", "amt": 418.5}},
    }
