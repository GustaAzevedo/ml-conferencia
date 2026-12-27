# Package Checking (frontend)

Angular app that replaces paper checklists when checking packages in a logistics operation. Import the expected list, scan the barcodes, and see right away what matches, what is missing and what is extra.

> **Status: proof of concept.** State lives in memory and is lost on refresh. The app isn't connected to the [backend](https://github.com/GustaAzevedo/MLConf-Back) yet. The interface is in Portuguese.

## Features

- Import the expected list from a spreadsheet, with the issue reason for each package
- Register scanned codes, ignoring duplicates
- Classify packages as matched, missing or extra in real time
- Dashboard with totals and a breakdown by issue reason

## Architecture

Events and state are kept apart:

```
scan         →  RxJS stream         →  Signals store  →  UI
spreadsheet  →  parse and validate  →  Signals store  →  UI
```

- **RxJS for events:** every scan goes through a single stream, whatever the input.
- **Signals for state:** the store keeps two lists, and everything else (totals, tables, breakdowns) is derived with `computed`, so the numbers can't drift apart.
- **Organized by domain,** with standalone components and lazy-loaded routes.

| Route | Purpose |
|---|---|
| `/` | Dashboard with totals |
| `/importacao` | Import the expected list |
| `/scanner` | Register scans and follow the result |

More detail in [docs/architecture.md](docs/architecture.md) (in Portuguese).

## Stack

Angular 17, TypeScript, RxJS, Signals, Angular Material, AG Grid, SheetJS, Jasmine and Karma

## Run locally

```bash
npm ci
npm start
```

Open `http://localhost:4200`.

## Tests

```bash
npm test
```

## Next steps

- Connect to the backend and persist sessions
- Session history and returns
