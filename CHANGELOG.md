# Changelog

All notable feature changes and additions to OK Home are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- **Home screen icon.** Adding the site to your home screen now shows the hand-drawn icon of two sleepy cookies sharing a heart (from `assets/icon.JPG`), on iPhone and Android.
- **Or and Kobi avatars.** Each person now has their own cartoon portrait in place of a coloured letter. It's shown large on the "Who's here?" screen and small in the top bar, item and payment rows, the People tab and Configuration. Shared and unassigned keep their badges.

### Changed
- The Stock tab's title is now **Inventory** in every view. The view switcher below it still shows To buy, Store or Area.
- **Settings** is renamed **Configuration**.
- The top bar shows just the two cookies next to "OK Home", without the square tile behind them. Empty screens use the same mark.
- The tab bar is centred. It had room for five tabs, which left an empty gap after the last one.

### Removed
- The **+** button in the top-right corner. Use the **+ Add item** / **+ Add payment** button at the bottom.
- The Everyone / Mine / Kobi's filter in Stock → To buy. To buy now always lists everything the home needs, and the People tab is where you see one person's items.

## [0.2.0] - 2026-12-09

### Added
- **Online at https://ok-home-6k0.pages.dev.** The app is hosted on Cloudflare Pages, with its data in a Cloudflare D1 database. Or and Kobi open the same link on their phones and share one list.
- **Shared database.** Items, payments and settings are saved on the server, not in the browser, so nothing is lost when a phone's browser data is cleared.
- **Live-ish sync.** The app refreshes the list every 15 seconds, and whenever it comes back to the foreground, so a change on one phone shows up on the other.
- **Checks on save.** The server refuses broken data, such as an empty name, a negative quantity, an unknown person, a bad date or a 32nd day of the month. The app then shows "Couldn't save" and puts the previous value back.
- **Run it on your own computer.** `uv run python run.py` starts the same app against a local SQLite file, for trying changes before deploying.
- A JSON API (`/api/items`, `/api/payments`, `/api/config`) behind the app, with interactive docs at `/docs` when running locally.
- An automated test suite.

### Changed
- The app's code is split into `web/index.html`, `web/styles.css` and `web/app.js`, plus a Python backend in `src/okhome/`.

### Removed
- Preview mode with sample data. A new home now starts with an empty list.
- Storage in the Claude artifact database. The published artifact still runs version 0.1.0 with its own separate data.

### Known limitations
- There is no login. Anyone who has the link can see and change the data.

## [0.1.0] - 2026-12-08

### Added
- A single-page household app for Or and Kobi, styled like a native iPhone app.
- **Stock:** items the home keeps in stock, with how often each is bought, how many are left, brand, store, home area and who is responsible. Views are To buy, By store and By area. Items are flagged 3 days before they are due, or when they run low.
- **Mark as bought:** a one-tap flow that records who bought what and when, keeps a purchase history, and has an Undo option.
- **Payments:** monthly and bi-monthly bills, who pays each, automatic payments, and how much is paid and left this month.
- **People:** each person's items and this month's payments.
- **Settings:** switch user, change the reminder window, and edit the lists of stores, areas, categories, payment categories and payment methods.
- Data saved in the Claude artifact database, or in the browser when opened from disk.
