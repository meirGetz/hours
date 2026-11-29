# Hours – work-hours reporting

A mobile web app (PWA) for clocking in and out, absences, monthly reports, NetSuite CSV and team management.
It runs on **GitHub Pages** with **Firebase** (Google sign-in + Firestore). No build step: the browser loads the ES modules directly.

## Project structure

```
index.html              Markup only
css/                    base (theme variables) · layout · components · weather
js/
  main.js               Entry point: wires controllers, router and timers
  routes/               router.js (go(name, …args), tabs) · routes.js (route → controller table)
  controllers/          One file per screen / sheet: handles user actions, calls services, renders views
  views/                HTML rendering only (no logic, no data access)
    sheets/             Templates of the bottom sheets
  services/             Business logic: statistics, payroll, CSV, NetSuite, WhatsApp text, day saving
  entities/             Domain model and pure rules: work day, absence, settings, project, org tree, join code
  infrastructure/       Everything that talks to the outside world
    firebase.js         Firebase init (SDK version set in one place)
    weatherApi.js       Open-Meteo + general location
    repositories/       Firestore access (one repository per area) and localStorage (localStore.js)
  core/                 Shared helpers: state, DOM, time, formatting, icons, files, logger
tests/
  unit/                 Pure logic tests (Node, no browser)
  e2e/                  Full app in headless Chrome against an in-memory fake Firebase
scripts/update-sw.mjs   Regenerates the offline file list in sw.js
```

**Dependency direction** (each layer uses only the layers below it):

```
routes → controllers → views / services → entities → core
                    ↘ infrastructure (repositories, firebase, weather) ↗
```

* Views never touch Firebase; repositories never touch the DOM.
* Controllers open other screens through the router (`go('settings')`), never by importing each other.
* All shared runtime data lives in `core/state.js`.

### Adding a feature

1. Domain rule → `entities/`; calculation → `services/` (+ a unit test in `tests/unit/`).
2. New Firestore data → a function in the matching `infrastructure/repositories/*.js` (and update `firestore.rules`).
3. New screen → template in `views/sheets/`, controller in `controllers/`, one line in `routes/routes.js`.
4. Run `node scripts/update-sw.mjs` so the new files work offline.

## Data (unchanged by the refactor)

| Where | What |
|---|---|
| `businesses/{bid}/users/{uid}/data/m-YYYY-MM` | Days of a month |
| `businesses/{bid}/users/{uid}/data/settings` | Daily standard, NetSuite defaults |
| `businesses/{bid}/users/{uid}/audit/*` | Change log (written in the same batch as every change) |
| `businesses/{bid}/users/{uid}/files/{date}` | Sick note (one per day) |
| `businesses/{bid}/org/{uid}` | Org tree, approval, blocking |
| `memberships`, `joinCodes`, `ownerData` | Businesses and join codes (hash only) |
| localStorage `hours.*` | Device copy of the data, appearance, weather |

Wage and leave balances are never stored.

## Logs

Off by default (no cost in regular use). Open the app with `?debug=1` to turn them on for this device, `?debug=0` to turn off.
Only the last 200 entries are kept in memory. In the browser console: `hoursLogs()` to read, `hoursLogs.download()` to save a file.

## Holidays and weather preview

Holidays are computed on the device from the Hebrew calendar (no network). From 17:00 the app shows the day that starts at sunset;
Hanukkah lights the candles of each evening. To preview any combination, open the app with:

```
?holiday=hanukkah:3&scene=rain&night=1      (holiday: rosh, kippur, sukkot, hanukkah:N, tubishvat, purim, pesach,
?holiday=none&scene=snow                     shoah, zikaron, atzmaut, lag, yerushalayim, shavuot, tishabeav)
```

## Tests

```bash
npm test                          # unit tests  → tests/logs/unit.log
python3 tests/e2e/run_all.py      # e2e tests   → tests/logs/e2e.log + tests/screenshots/
```

The e2e expectations (`tests/e2e/expected.json`) were recorded from the previous single-file version,
so a passing run means the screens, texts and database writes are the same as before.
E2E needs `pip install playwright` and Google Chrome (set `CHROME=/path/to/chrome` if it is not in `/usr/bin`).

## Deploy

Push to the `main` branch – GitHub Pages serves the repository root. After changing files, run
`node scripts/update-sw.mjs` so phones pick up the new version.
