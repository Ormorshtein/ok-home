# OK Home

A shared household app for Or and Kobi, styled like a native iPhone app.

**Live:** https://ok-home-6k0.pages.dev · **Changes:** [CHANGELOG.md](CHANGELOG.md)

- **Stock**: items the home must keep in stock, with how often each is bought, how many are left, brand, store, home area and who is responsible. Views: To buy / By store / By area. Items are flagged 3 days before they are due.
- **People**: pick Or, Kobi or Shared to see that person's items and this month's payments.
- **Payments**: monthly and bi-monthly bills, who pays each, and how much is paid and left this month.
- **Configuration**: switch user, reminder window, and the lists of stores, areas and categories.

## How it is built

```
web/                     the iPhone-style web app (HTML, CSS, vanilla JS, no build step)
src/okhome/              FastAPI backend
  _api.py                the JSON API, shared by the local server and the Worker
  _routes.py             REST endpoints
  _schemas.py            validation for items, payments and settings
  _store.py              storage interface and shared SQL
  _sqlite_store.py       local SQLite storage
  _d1_store.py           Cloudflare D1 storage
  _app.py                local server: API plus the web app
  schema.sql             database tables (used by both SQLite and D1)
src/worker.py            Cloudflare Worker entry point
run.py                   local server entry point
pages/                   Cloudflare Pages config, plus a function that forwards /api/* to the Worker
wrangler.jsonc           Cloudflare Worker config (Python, D1 binding)
tests/                   pytest suite
```

On Cloudflare there are two parts:

- **Pages** (`ok-home`) serves `web/` at https://ok-home-6k0.pages.dev and forwards `/api/*` to the Worker through a service binding.
- **The Worker** (`ok-home-api`) runs the FastAPI app in Python, on the D1 database `ok-home`. It has no public URL of its own.

Run locally, the same API uses a SQLite file, `data/okhome.db`.

The database has one table each for items and payments, where every row is a JSON document, and a `settings` table for the lists. The web app reloads every 15 seconds, and whenever it comes back to the foreground, so changes made on one phone show up on the other.

### API

| Method | Path | |
|---|---|---|
| GET | `/api/items` | all items |
| PUT | `/api/items/{id}` | create or replace an item |
| DELETE | `/api/items/{id}` | delete an item |
| GET / PUT / DELETE | `/api/payments`, `/api/payments/{id}` | same, for payments |
| GET / PUT | `/api/config` | stores, areas, categories and the reminder window |

## Development

Needs [uv](https://docs.astral.sh/uv/) and Node.js. uv installs Python 3.13 itself.

```bash
uv sync                              # install dependencies
uv run python run.py                 # http://127.0.0.1:8000, API docs at /docs
uv run python run.py --host 0.0.0.0  # reachable from phones on the same Wi-Fi
uv run pytest                        # tests
```

## Deploying to Cloudflare

```bash
uv run pywrangler deploy                    # the Python Worker (API)
cd pages && npx wrangler pages deploy --branch main   # the web app
```

When `schema.sql` changes, apply it to D1 first:

```bash
npx wrangler d1 execute ok-home --remote --file src/okhome/schema.sql
```

Record every feature change in [CHANGELOG.md](CHANGELOG.md) under *Unreleased*, and give it a version number when you deploy.

There is no login yet. Anyone with the link can read and change the data. To restrict it, put the site behind Cloudflare Access (Zero Trust), or add a passcode.

y on your home network, or put it behind authentication before hosting it publicly.

The product spec is in [`docs/SPEC.md`](docs/SPEC.md).
