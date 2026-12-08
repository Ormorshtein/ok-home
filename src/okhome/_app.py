"""The local server: the API on a SQLite file, plus the web app at /."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from okhome._api import create_api
from okhome._sqlite_store import SqliteStore
from okhome._store import Store

WEB_DIR = Path(__file__).resolve().parents[2] / "web"


def create_app(db_path: Path, web_dir: Path = WEB_DIR) -> FastAPI:
    store = SqliteStore(db_path)

    def provide_store() -> Store:
        return store

    app = create_api(provide_store)
    app.mount("/", StaticFiles(directory=web_dir, html=True), name="web")
    return app
