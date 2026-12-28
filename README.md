# MLConf, the screens

Package checking for a logistics operation. Import the expected list, scan each box, and read the answer from across the room.

*[Leia em português](README.pt-BR.md)*

![Recording of a check. Codes are scanned one after the other, and the screen turns red when a package is not on the list](docs/images/check.gif)

| The answer on a phone | The list, before starting | The team |
|---|---|---|
| <img src="docs/images/phone.webp" width="180" alt="Phone screen in red: package 77120999 is not on the list"> | <img src="docs/images/import.webp" width="320" alt="Preview of an imported list with 48 packages and one line left out"> | <img src="docs/images/team.webp" width="320" alt="People who can sign in and the form to add someone"> |

**To run the whole system with one command, start from the [backend repository](https://github.com/GustaAzevedo/MLConf-Back#run-it).** You only need Docker.

## What the screens do

- **Answer in one word.** Yellow goes on, black was already read, red goes aside. An icon, a word and a sound say the same thing.
- **Never lose a scan.** A scanner types faster than the network answers, so codes wait in line. One that fails stays on the list to be sent again.
- **Warn when the field loses the focus,** because the next scan would go nowhere.
- **Show what was left out of the spreadsheet** before the check starts.
- **Respect the role.** Operators scan. Managers also import, finish and manage the team. The API checks it again.
- **Work with a keyboard, a screen reader, a phone, and in light or dark.** English and Portuguese, chosen by the browser and kept when changed.

## How it is built

```text
scanner ── queue, one at a time ── API ── signal ── screen
                                    │
                              refused or failed ── can be sent again
```

| Folder | What lives there |
|---|---|
| `src/ui` | Pieces that know nothing about packages: panel, icons, focus, and the shared foundation of sizes, type and controls |
| `src/app/checks` | The list of checks, the spreadsheet reader, and the check itself |
| `src/app/account`, `src/app/team` | Who is signed in and who can be |
| `src/app/shared` | Texts in both languages, dates and error messages |

- **The API is the source of truth.** The screen never shows a scan that wasn't saved.
- **Signals, without a state library.** Totals and lists come from one signal, so the numbers can't disagree.
- **No component library.** The foundation is one CSS file with a 4 px grid, shared with [Na Régua](https://github.com/GustaAzevedo/na-regua). Each product only changes its colors.
- **Both languages have the same type.** A missing text doesn't compile.

## Tests

```bash
npm test -- --watch=false   # rules: reading spreadsheets and the queue of scans
npm run e2e                 # six whole flows in Chrome, with the system running
```

For the second one, start the system from the backend repository and set `MLCONF_MANAGER_PASSWORD` with the value from its `.env` file.

## Develop

Requires Node 22 and the [API](https://github.com/GustaAzevedo/MLConf-Back#tests) on port 8080. The development server forwards `/api` to it.

```bash
npm ci
npm start
```

Open <http://localhost:4200>.

## Stack

Angular 21, TypeScript, Signals, RxJS, SheetJS, Vitest, Playwright, nginx, Docker, GitHub Actions

## License

[MIT](LICENSE)
