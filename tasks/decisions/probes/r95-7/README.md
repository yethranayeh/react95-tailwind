# R95-7 interaction probes

## What this is

Research evidence for R95-7 (`tasks/decisions/R95-7-interaction-layer.md`): two fixtures that were
run against a real Chrome to measure popup placement, focus and dismissal, API fit and bundle cost
for `@ui-sdk/react` and for Radix.

Nothing here is built, imported by `src`, published (`package.json` ships `/dist` only) or run in
CI. It is a record, not a test suite of the library. Delete this directory once the decision is
settled if it is no longer useful.

## Layout

- `ui-sdk/` — the `@ui-sdk/react` + `@ui-sdk/core` probe: `probe.mjs` (round 1, 89 assertions),
  `round2.mjs` (round 2, 61 assertions), `bundle.mjs` (bundle builds), fixtures `index.html`,
  `main.jsx`, `styles.css`, `r2.html`, `r2.jsx`, `r2-plain.css`, `bundle-entries/`, `type-check/`,
  screenshots, and `RESULTS.md` with the raw numbers and every assertion line.
- `radix/` — the baseline: the same edge, focus, touch and cost measurements against
  `@radix-ui/react-popover` and `@radix-ui/react-select`, plus `RESULTS.md` with the raw numbers.

Each directory has its own `RESULTS.md` holding the numbers the decision record quotes.

## Versions

Pinned exact in the two `package.json` files, no ranges:

| | `ui-sdk/` | `radix/` |
| --- | --- | --- |
| dependencies | `@ui-sdk/core` 0.1.0-beta.25, `@ui-sdk/react` 0.1.0-beta.25, `react` 19.3.1, `react-dom` 19.3.1 | `@radix-ui/react-popover` 1.3.4, `@radix-ui/react-select` 2.4.4, `react` 19.3.1, `react-dom` 19.3.1 |
| devDependencies | `@vitejs/plugin-react` 6.3.1, `playwright-core` 1.66.0, `typescript` 7.0.2, `vite` 8.4.2 | `playwright-core` 1.66.0, `vite` 8.4.2 |

Environment of the recorded runs: Node 26.13.0, npm 11.20.0, Chrome 159.0.8154.58 on macOS arm64,
Vite 8.4.2 (rolldown, oxc minifier).

No browser binary is downloaded. Both scripts launch
`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` through `playwright-core`, so they
need macOS with Chrome installed at that path.

## How to run

Copy a probe directory to a temporary location first, `npm install` there, then `./run.sh`:

```sh
cp -R tasks/decisions/probes/r95-7/ui-sdk /tmp/r95-7-ui-sdk
cd /tmp/r95-7-ui-sdk && npm install && ./run.sh
```

Running it inside the repository would create a nested `node_modules` in the tree.

Ports: `ui-sdk` uses 5181, `radix` uses 5199; both are `--strictPort`, so a busy port is an error
rather than a silent move. `PROBE_URL` overrides the `ui-sdk` base URL; `BASE_URL` does the same for
`radix`. The `ui-sdk` `run.sh` also runs `npm install` itself when `node_modules` is missing; the
`radix` one expects it to exist.

Each `run.sh` starts Vite, waits for it to serve, runs the assertions, stops Vite, and prints one
`PASS`/`FAIL` line per assertion. `ui-sdk/run.sh` runs `probe.mjs`, then `round2.mjs`, then
`bundle.mjs`. The run logs (`vite.log`, `run.log`, `r2-run.log`) are produced by the run and are not
committed.

## Expected results

`ui-sdk/`:

- `probe.mjs` — 89 assertions, 88 pass. The one failure is the closed `SelectContent` never
  unmounting in 0.1.0-beta.25.
- `round2.mjs` — 61 assertions, 60 pass. The same defect, re-checked with
  `keepMounted={false}` set explicitly.
- `bundle.mjs` — reports two bundle sizes and one intentional failure: `@ui-sdk/react` has no root
  export, so the root build fails.
- Exit status 1 is expected, because of the failing assertions.

`radix/`:

- `probe.mjs` — 59 assertions, 59 pass, exit 0.

## What the suites establish

- Edge placement: both candidates flip away from the bottom edge and stay inside 800x600, and both
  keep the content inside after a resize to 400x300 while open.
- The `@ui-sdk/core` JavaScript fallback is exercised by stubbing `CSS.supports`: geometry is
  identical to the anchor-positioning path, down to the same screenshot bytes.
- Focus return and dismissal: the SDK returns focus to the trigger on Escape, outside press and
  trigger toggle, and closes with a `focus-out` reason when the user tabs away.
- SDK Select in a touch context opens, selects and returns focus with no keyboard, and its typeahead
  picks the next match after the highlight rather than the first match.
- API shapes: SDK Tree ids are `string` only, Calendar takes and returns ISO strings, and weekday
  and month formatting and week start come from `Intl`.
- `position` alone costs 18,897 B raw / 6,533 B gzip across 6 modules, with no component pulled in.
- The SDK components inject two runtime `<style>` tags, and `max-height: var(--available-height)`
  comes from `web.css` — without it a tall panel leaves the viewport.
- Radix brings a body-level portal wrapper, two focus guards, a Tab loop that cannot be escaped, and
  an always-modal Select with scroll lock and `aria-hidden` on the page siblings.

## Limits

- Only Chromium was executed. Safari and Firefox were not run; cross-engine verification belongs to
  R95-8.
- Calendar and date output depend on runtime ICU data, so formatted strings can differ between
  Node/browser builds.
- Bundle figures come from Vite 8's oxc minifier and are not comparable with esbuild numbers.

## Not installed in the library

Neither candidate was added to this repository's `package.json` or lockfile. This directory carries
its own pins, and installing them happens in a temporary copy only.
