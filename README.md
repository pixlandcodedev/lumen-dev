# Lumen

Column-arithmetic practice for one family, kindergarten through eighth grade. Problems are generated on this device. Answers are marked on this device. Nothing is sent over the network.

The practice screens are Setup, a parent PIN with a one-time recovery code, Home, Practice, Summary, and Family. Family stays behind the PIN. Walkthrough and Paper are not in this build.

## Run

```bash
npm install
npm run dev
```

The dev server listens on [http://127.0.0.1:43123](http://127.0.0.1:43123).

A production build, including the offline cache, is:

```bash
npm run build
npx vite preview --host 127.0.0.1 --port 43124 --strictPort
```

## Check

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run e2e
```

`npm run e2e` serves the production build on port 43124 and needs a prior `npm run build`. Install the Playwright browser once with `npx playwright install chromium`.

## Core

`src/core` does not import the DOM, Preact, or the network. A number is an integer and a decimal scale from 0 to 3. The generator refuses a problem wider than 6 columns. The saved record is `lumen.v1` in localStorage.
