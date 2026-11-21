# Lumen

Column-arithmetic practice for one family, kindergarten through eighth grade. Problems are generated on this device. Nothing is sent over the network.

This repository is the shell and the arithmetic core: exact decimals, the K–8 skill table, a seeded generator, and an independent checker. The practice screens come later. `docs/SPEC.md` is the working product spec and `docs/PLAN.md` is the build order. The original attachments were not on disk when those files were written; both documents say so at the top.

## Run

```bash
npm install
npm run dev
```

The dev server listens on [http://127.0.0.1:43123](http://127.0.0.1:43123).

## Check

```bash
npm run typecheck
npm run lint
npm run test
npm run e2e
```

`npm run e2e` installs nothing by itself. Install the Playwright browser once with `npx playwright install chromium`. Screenshots land in `artifacts/playwright/`.

`npm run fixtures` rewrites `src/core/fixtures/problems.json` from seeds 1 and 2, one pair of problems per skill, for a future Swift port.

## Core

`src/core` does not import the DOM, Preact, or the network. A number is a sign, a non-negative integer magnitude, and a decimal scale from 0 to 3. The generator refuses a problem wider than 6 place columns.
