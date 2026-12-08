from types import SimpleNamespace

import pytest

from okhome._d1_store import D1Store

pytestmark = pytest.mark.anyio


class AttributeResultD1:
    """A D1 binding whose results come back as objects, not dicts, as some SDK versions return."""

    def prepare(self, sql: str) -> "AttributeResultD1":
        return self

    def bind(self, *params: str) -> "AttributeResultD1":
        return self

    async def all(self) -> SimpleNamespace:
        return SimpleNamespace(results=[{"id": "a1", "data": '{"name": "Rice"}'}])


async def test_reads_results_returned_as_attributes() -> None:
    assert await D1Store(AttributeResultD1()).list("items") == [{"name": "Rice", "id": "a1"}]
