# Package Checking (frontend)

Angular app that replaces paper checklists when checking packages in a logistics operation. Import the expected list, scan the barcodes, and see right away what matches, what is missing and what is extra.

![Recording of a package check: the sample list is imported, four codes are scanned and the totals change to three matched, two missing and one extra](docs/images/check.gif)

Checks are saved by the [backend](https://github.com/GustaAzevedo/MLConf-Back). The interface is in Portuguese.

**To run the whole system with one command, start from the [backend repository](https://github.com/GustaAzevedo/MLConf-Back#run-the-whole-system).** You only need Docker.

## Features

- Import the expected list from a spreadsheet, with the issue reason for each package
- Register scanned codes, ignoring duplicates
- Classify packages as matched, missing or extra in real time
- Finalize the check and keep the result
- Bring the current check back after a page reload
- Dashboard with totals and a breakdown by issue reason

## Architecture

Events and state are kept apart:

```
scan         →  RxJS stream         →  API  →  Signals store  →  UI
spreadsheet  →  parse and validate  →  API  →  Signals store  →  UI
```

- **The backend is the source of truth.** The store is replaced by each response, so the screen never shows something that wasn't saved.
- **Scans are sent one at a time, in order.** If one fails, the operator is told which code to scan again.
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

Angular 21, TypeScript, RxJS, Signals, Angular Material, SheetJS, Jasmine and Karma

## Develop

Requires Node 22 and the [backend](https://github.com/GustaAzevedo/MLConf-Back#develop) running on port 8080. The development server forwards `/api` to it.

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

- Session history and returns

## License

[MIT](LICENSE)
