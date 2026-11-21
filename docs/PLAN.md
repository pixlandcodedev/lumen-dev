# Lumen build plan

> The attached `uploads/PLAN.md` was not present on disk (`/agent/uploads/PLAN_d52b.md` did not exist) when this repository was created. This file records the architecture and order from the phase 0–1 task. Later phases were in that missing file and are not invented here. Do not build them until the original plan is restored.

The core is pure TypeScript with no DOM or browser imports, so a SwiftUI app can mirror it module for module.

## Phase 0 — shell

Vite, TypeScript in strict mode, and Preact. ESLint, Vitest, and Playwright. `vite-plugin-pwa` precaches the built app for offline use and ships an installable manifest named Lumen. Theme colors are paper `#f3f1ec`, ink `#1c1a16`, and green `#0f6b5c`.

The home screen is a placeholder in those tokens. Scripts: `typecheck`, `lint`, `test`, `e2e`.

## Phase 1 — core (`src/core`)

| Module | Responsibility |
| --- | --- |
| `exact.ts` | Integer magnitude, sign, scale 0..3, alignment, place-column count |
| `rng.ts` | Seeded integer draws |
| `types.ts` | Skill, column step, partial product, division step, worked solution |
| `curriculum.ts` | Ordered K–8 skill table. Replace this data; do not fork the generator per id |
| `columns.ts` | Carries, trades, partial products, long division |
| `solve.ts` | Worked solution, including sign rules and decimal placement |
| `check.ts` | Independent recomputation of the answer, partial products, and remainder |
| `width.ts` | Place-column width |
| `generate.ts` | Seeded draw, checker, width limit, bounded retry, `SkillCannotFitError` |
| `fixtures.ts` | JSON samples for a Swift port (`src/core/fixtures/problems.json`) |

Tests are Vitest examples plus fast-check property tests, 2000 draws per skill. Playwright loads the placeholder and checks that 360, 390, and 1280 pixel widths do not scroll sideways, and saves screenshots under `artifacts/playwright/`.
