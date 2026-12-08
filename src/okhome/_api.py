"""The JSON API on its own, served under /api, shared by the local server and the Worker."""

from fastapi import FastAPI

from okhome._routes import build_router
from okhome._store import StoreProvider


def create_api(provide_store: StoreProvider) -> FastAPI:
    app = FastAPI(title="OK Home")
    app.include_router(build_router(provide_store), prefix="/api")
    return app
