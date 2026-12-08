"""Cloudflare Worker entry point: the OK Home API on the D1 database bound as DB."""

from fastapi import Request
from workers import asgi

from okhome._api import create_api
from okhome._d1_store import D1Store
from okhome._store import Store


def provide_store(request: Request) -> Store:
    return D1Store(request.scope["env"].DB)


app = create_api(provide_store)
Default = asgi.entrypoint(app)
