from pathlib import Path

import pytest

from okhome._sqlite_store import SqliteStore

pytestmark = pytest.mark.anyio


async def test_data_survives_reopening_the_file(db_path: Path) -> None:
    await SqliteStore(db_path).put("items", "a1", {"name": "Bread"})

    assert await SqliteStore(db_path).list("items") == [{"name": "Bread", "id": "a1"}]
