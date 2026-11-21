# Lumen — architecture and build order (Lumen · Build, Nov 21 2026)
Source of truth: /workspace/lumen/SPEC.md. Nothing on its Do-not-build list is built.

## Stack, and why
- **Vite + TypeScript + Preact** (3 kB UI layer). Free, fast, static output; no server.
- **Pure TS core** (`src/core/`, zero DOM/browser imports): numbers, curriculum, generator, checker, layout model, input model, mastery/fluency, marks, recommendation, storage schema. Small pure functions over plain data, so a SwiftUI app can mirror them module for module, and the same JSON test fixtures can drive Swift tests later.
- **Storage: one localStorage JSON record** (`lumen.v1`), versioned with migrations. Read synchronously before first render, so the page never flashes empty (IndexedDB is async and would). Recent sessions are capped to stay well under the ~5 MB quota.
- **PWA** via vite-plugin-pwa: precached app shell, works offline, installable. No network or AI calls at runtime.
- **Tests:** Vitest for core (plus fast-check property tests: thousands of random draws per skill must self-check and fit 6 columns). Playwright (Chromium + WebKit) for input handling and overflow at 360, 390 and 1280 px, with saved screenshots.
- **Cost:** $0 to build and run. Hosting is optional and only with Daylan's OK.

## Core data model
- `Num = { digits: bigint-free integer (number), scale: 0..3 }` e.g. 12.5 = {125, 1}. Align by rescaling to a common scale; all arithmetic is integer.
- `Problem = { skillId, op, operands: Num[], answer, work }` where `work` holds carries/borrows per column, partial products, long-division steps, remainder, sign.
- `Layout` = a grid of cells (column index, row role) built from a Problem; width = place columns. Generator rejects and redraws if width > 6 or if `check(problem)` fails (recomputes answer, partial products, remainder independently).
- `AnswerEntry` = ones-first digit model: typing fills right to left, leading blanks are empty (not zero), decimal point fixed by layout.
- `Attempt = { op, skillId, written, correct, seconds, neededTrade, isFact }`; `Session` summary; `Learner` settings.

## Build order (each phase ends with tests green + screenshots)
0. Repo scaffold, CI (typecheck, lint, Vitest, Playwright), PWA shell, design tokens from SPEC (paper #f3f1ec, ink #1c1a16, green #0f6b5c).
1. Core numbers + curriculum table (K–8 skills in spec order) + generator + self-check, with property tests.
2. Layout model + input model (ones-first, leading blanks, decimal alignment, partial-product rows, division bracket), with tests.
3. Mastery/fluency (95%, set-size rules, median time vs budget), marks (exactly the 7 in spec), recommendation, storage + migrations.
4. UI: setup (4 steps) → home (path, streak, start) → practice → summary. Phone-first; on-screen digit pad + physical keyboard.
5. Walkthrough (step ask/reveal: carry, trade incl. across zero, partial product, decimal point, sign).
6. Family view, Paper print page (≤12, optional key, no controls printed).
7. Overflow/a11y pass at 360/390/1280, offline/install check, real-browser screenshots, report.

## Inputs from the team (reconciled when they land)
- Product & Curriculum (/workspace/lumen/product/): skill catalog per grade (id, name, one-line description, number ranges, op, whether it is a fact, timing budget), acceptance criteria. Until then I derive skills directly from SPEC.
- Design (/workspace/lumen/design/): screens and tokens. Until then SPEC's look section governs.

## Decisions relayed after kickoff (Nov 21, via Lumen · Design; SPEC.md not yet updated)
- Paper: the answer key prints when the adult turns it on; screen controls never print. (Overrides SPEC "key does not print".)
- Family view is gated by a parent PIN (replaces press-and-hold; SPEC.md updated by Jarvis). PIN stored hashed locally; length, setup and reset rule pending Product proposal + Daylan approval.
- Word problems: later phase, unlocked once a learner has mostly mastered facts; not in first build. Keep skill/op model extensible for a non-column problem kind.
- Daylan's answers, 1:04 PM Nov 21 (questions 1–8, now in SPEC.md):
  - 0 is allowed in kindergarten.
  - Grade 1 has no division.
  - Grades 7–8 add integer subtraction, e.g. 15 − (−8).
  - The quotient is typed left to right, which overrides ones-first entry for that row only.
  - Scratch boxes for carries and trades are in. They are optional, never graded, and sit as a row above the columns, so they add no width. Product confirmed at 1:06 PM: the cursor never moves into them on its own; the child taps one, and after typing the cursor returns to its place in the answer (see product/scratch.md).
  - Questions 3, 4 and 5 keep their defaults.
- Daylan's answers, 1:09 PM Nov 21 (questions 9–16):
  - Q9: the child places the decimal point in decimal × digit.
  - Q10: in 2-digit multiplication, both partial products and the sum must all be right.
  - Q11: mastery is stricter than 8 right in a row or at most 1 miss in 20. Product defines the exact rule.
  - Q12: start with one pass in path order, then shuffle.
  - Q13: a 4-digit PIN, set on first run with no skip, asked every time Family opens.
  - Q14: a wrong PIN goes back to Student; after 5 misses, each try waits 30 seconds.
  - Q15: a one-time 8-character recovery code.
  - Q16: turning on the answer key needs the PIN.
- Scratch layout (Design and Product, 1:10 PM): one carry row above the top number, plus a carry row above the sum line for adding partial products. Subtraction trades go in the box above the digit, and the old digit gets a light strike. Long-division working uses the same cells as the Walkthrough rows. Scratch clears on the next problem, and Paper prints it as blank boxes.
- Decimal marking (Product, 1:20 PM; marking.md §4): an answer counts if it has the same value and no more decimal places than the decimal factor. A bare trailing point is "Not yet." The leading zero is optional, so ".6", "0.6" and "0.60" are all accepted for 0.15 × 4.
- In the product files by 1:20 PM: there are 83 skills, including g7/g8 sub.int; the quotient cursor starts in the leftmost slot; Start practice does one pass in path order, then shuffles (generator.md §9.2); mastery is read from SKILL_MASTERY in mastery.md (Daylan hasn't picked the rule yet); scratch boxes are in scratch.md, cover 64 skills, and are never marked or stored.
- Daylan's last answers, 1:31 PM Nov 21:
  - Q11: a skill is Mastered when its last 10 are all right and each is within its time limit. Product is defining how this works for untimed learners.
  - Q17: word problems unlock once 80% of a grade's fact skills are mastered.
  - Q18: word problems are for grades 2–8, in a later phase.
  - The time limits in budgets.json are OK as starting guesses.
  - The demo is a GO (1:31 PM). It stays a private preview, and Hostinger only after Daylan's OK.
