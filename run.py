"""Start the OK Home server: python run.py [--host 0.0.0.0] [--port 8000] [--db path]."""

from __future__ import annotations

import argparse
from pathlib import Path

import uvicorn

from okhome._app import create_app

DEFAULT_DB = Path(__file__).resolve().parent / "data" / "okhome.db"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run the OK Home server.")
    parser.add_argument("--host", default="127.0.0.1", help="use 0.0.0.0 to reach it from phones on your Wi-Fi")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--db", type=Path, default=DEFAULT_DB, help="SQLite database file")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    uvicorn.run(create_app(args.db), host=args.host, port=args.port)


if __name__ == "__main__":
    main()
