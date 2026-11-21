# Lumen generator: rules and self-checks

Sources: `../SPEC.md` (Curriculum, Home, Practice, Paper), `skills.json`, `budgets.json`. The reference implementation of the draw and the checks is `tools/validate_skills.py`; the app's generator must behave the same way and pass the same checks.

Problems are made on the device when a set starts. No item bank, no network, no AI call. Every problem is drawn, worked in columns, checked against exact arithmetic, measured for width, and thrown away and redrawn if anything fails. A child never sees an unchecked problem.

Items marked **Proposal** are defaults where the spec is unclear. The ones that change the product are in `open-questions.md`.

## 1. Numbers: integer plus decimal scale

- A number is `{ n: integer, s: 0..3 }`, value `n / 10^s`. 12.5 is `{125, 1}`; 0.045 is `{45, 3}`; −34 is `{−34, 0}`.
- No floating point anywhere in drawing, working or marking.
- To combine two numbers, rescale both to the larger scale (`n × 10^(S − s)`), then use integer arithmetic.
- A drawn decimal never ends in 0: if `s > 0` then `n mod 10 ≠ 0` (4.5 is drawn, 4.50 is not). Answers can end in 0 (2.5 × 4 = 10.0); see `marking.md` for trailing zeros.
- Display text: digits, `.` for the point, no thousands separators inside a problem, real minus `−` (U+2212), `×`, `÷`. Negative second operands are written in brackets: `−34 + (−25)`.

## 2. Drawing one problem for a skill

For skill `k` from `skills.json`:

1. **Operands.** For each operand: pick a scale uniformly from `scales`; if `values` is present pick one of them, else pick an integer uniformly in `[ceil(min·10^s), floor(max·10^s)]`. Reject a decimal that ends in 0.
2. **Order.** If `constraints.swapOrder`, swap the two operands with probability ½ (tables: `7 × 3` and `3 × 7` both appear).
3. **Signs** (signed skills, grades 7–8). Operand sizes are drawn as above, then signs: `same-negative` both −; `different` one −, one +, either order, each ½; `any` each sign ½ independently; `second-negative` (integer subtraction) the second number −, the first + or − each ½.
4. **Work it in columns** (section 4) and get the answer, the carries/trades, partial products, division steps, remainder, sign.
5. **Constraints.** Reject unless all hold:
   - `result.min ≤ answer ≤ result.max` (for division the bound is on the quotient); `result.nonZero`: answer ≠ 0. Signed skills also reject equal sizes (−25 + 25, 30 − 30, −8 − (−8)).
   - Whole-number and decimal subtraction: first number ≥ second (no negative answers outside the signed skills of grades 7–8).
   - `anyDecimal`: at least one operand has `s > 0`. `someScale: 3`: at least one operand has three places.
   - `acrossZero`: the subtraction needs a trade that passes through a 0 digit (503 − 268, 1000 − 365).
   - `multiplierNoZeroDigit`: the two-digit multiplier has no 0 digit (so neither partial product is all zeros).
   - `quotientMinDigits`: the quotient has at least that many digits.
   - `needsTrade`: `never` → no carry or trade anywhere; `always` → at least one; `mixed` → see slot targets below.
   - `needsRemainder`: `none` → remainder 0; `required` → remainder > 0; `mixed` → see slot targets.
6. **Slot targets for mixed skills.** When a slot (one problem position in the set) is opened, decide once: `wantTrade = random < tradeShare` (if the skill is `mixed` and has `tradeShare`), `wantRemainder = random < remainderShare` (if `mixed` and has `remainderShare`). Every redraw for that slot must match those targets. The targets are not re-rolled on each redraw (that would bias the mix toward whatever is easiest to draw).
7. **Self-check** (section 6) and **width check** (section 3). Reject on any failure.
8. **Duplicate check** (section 7).

## 3. Column layout model

The sheet is a grid of equal cells. Every row of a problem uses the same columns, so digits of the same place value sit in one column.

**Cells, left to right**

| Problem | Cells |
|---|---|
| + − × | 1 operator gutter · 1 sign cell (signed skills only) · `I` whole-number cells · `D` decimal cells |
| ÷ | divisor digits · 1 bracket cell · dividend digits |

- `I` = the most whole-number digits in any row: operands, partial products, answer. A value below 1 still has one whole cell (the ones place, which may stay blank; see marking).
- `D` for + and −: the largest operand scale. For ×: the sum of operand scales (decimal × whole, so the decimal's scale).
- The **decimal point** sits on the line between the ones cell and the tenths cell. It takes no cell. All points in a problem share that line. The answer row's point is pre-printed for + and −. In decimal × digit the child places it (`marking.md` §4).
- **A whole number next to a decimal leaves the extra places blank.** In 236 + 14.75 the 236 row has nothing in the tenths and hundredths cells and no point. In 42.3 − 17.85 the 42.3 row has a blank hundredths cell. Blank operand cells count as 0 in the arithmetic.
- **Width** = number of cells as above. It must be ≤ the skill's `maxColumns`, and `maxColumns` ≤ 6. A draw that is wider is thrown away.
- **Place labels** (grade 2 and below, whole numbers only): a caption row above the top number, one label per whole cell: ones, tens, hundreds. A 4th whole cell (only the answer 1000 in grade 2) is labelled thousands. **Proposal.**

**Rows**

- Addition and subtraction: top number, then the operator and the second number under it, a line, the answer row.
- Multiplication by one digit (including facts and decimal × digit): top number, `×` and the digit, a line, the product row.
- Multiplication by two digits: top number, `×` and the multiplier, a line, row 1 = top × ones digit, row 2 = top × tens digit shifted one place left with its ones cell holding a pre-printed muted `0`, a line, the sum row. Rows 1, 2 and the sum count toward `I`.
- Division: divisor, bracket, dividend on one row; quotient row above the dividend, one quotient cell over each dividend digit; the working rows (multiply, subtract, bring down) sit under the dividend inside the dividend's columns. They are filled in only by the Walkthrough; while solving, the same cells are blank scratch cells the child may use (`scratch.md`), never read. The remainder is entered on its own row under the working, marked `r`, right-aligned to the dividend's ones cell, so it adds no width. **Proposal** (see conflicts in `open-questions.md`: Design currently puts `r` after the quotient, which overflows 6 cells for 684 ÷ 14).
- Signed addition and subtraction: the operator gutter holds `+` or `−`; the sign cell of each row holds `−` or is blank for positive. 15 − (−8) is stacked as 15 over `−` gutter, `−` sign, 8. Bracket text is display-only in lists, not in the stacked sheet. Width = 1 gutter + 1 sign cell + the most digits in any row (999 − (−999) = 1998: 6 cells).
- Scratch boxes (`scratch.md`) sit in a row above the top number on + − × skills that can carry or trade, with a second row above the sum line for two-digit ×, and in the working cells under the dividend for long division. They add rows, never a cell, so they are not part of the width.

## 4. How each operation is worked (the `work` record)

All column work is on integers rescaled to the common scale.

- **Addition.** Right to left: column sum = digit + digit + carry; write `sum mod 10`, carry `sum div 10`. `work.carries[col]` records each carry. A final carry makes a new left column. Trade = any carry.
- **Subtraction.** Right to left: if the top digit (after any earlier trade) is smaller than the bottom digit, trade 1 from the next column left. If that digit is 0, keep going left to the first non-zero digit and trade through each 0 (each 0 becomes 9). `work.trades[col]` records each change; `work.acrossZero` is true if any trade passed through a 0. Trade = any trade.
- **Multiplication, one digit.** Right to left: column product = digit × multiplier + carry; write `mod 10`, carry `div 10`. Single-digit × single-digit facts are one step with no carry (trade = no). For decimal × digit, work the integer `n × digit`; the answer has the decimal's scale.
- **Multiplication, two digits.** Row 1 = top × ones digit; row 2 = top × tens digit × 10; sum = row 1 + row 2 by column addition. `work.partials = [row1, row2]`. Trade = any carry in either row or in the sum.
- **Division.** Long division, left to right over the dividend digits. Running remainder `r = r·10 + digit`; quotient digit `q = r div d`; `r = r − q·d`. Quotient digits before the first non-zero one are not written (their cells stay blank). Each step after the first non-zero quotient digit is stored as `{ col, bring, product, difference }` for the Walkthrough. The last `difference` is the remainder. Trade = a non-zero `r` carried into the next digit after the first non-zero quotient digit (852 ÷ 4: 8 → 2 r0, 5 → 1 r1 carried: trade). Division facts and remainder facts are single steps: trade = no.
- **Signed addition.** Same signs: add the sizes, the answer takes the shared sign. Different signs: subtract the smaller size from the larger, the answer takes the sign of the larger size. `work.sizeOp = add | sub`, `work.sign = + | −`. Trade = the size addition or subtraction traded.
- **Signed subtraction** (added Nov 21 2026). `a − b` is worked as `a + (−b)`, then the signed-addition rule: 15 − (−8) → 15 + 8 = 23 (sizes add); −12 − 30 → −12 + (−30) = −42 (sizes add, sign −); −20 − (−7) → −20 + 7 = −13 (sizes subtract, larger size is negative). `work.sizeOp`, `work.sign` and trade as for signed addition, plus `work.rewritten = a + (−b)` for the Walkthrough.

## 5. Remainders

- `needsRemainder: none`: only exact divisions are drawn; no remainder cell is shown.
- `required` (grade 3 "Divide with a remainder"): remainder 1 … divisor − 1, always shown.
- `mixed` (long division): about `remainderShare` of slots have a remainder. The remainder cell is shown on **every** problem of a mixed skill, so its presence gives nothing away; an exact answer is entered as 0 or left blank (see marking).

## 6. Self-check (every draw, before it is shown)

Recompute from the operands with plain exact arithmetic, separately from the column work, and compare:

1. + − ×: column answer = exact answer (rational, by rescaled integers). For two-digit multiplication also: row 1 = top × ones digit, row 2 = top × tens digit × 10, row 1 + row 2 = product.
2. ÷: quotient × divisor + remainder = dividend, 0 ≤ remainder < divisor; every step's difference < divisor; the last step's difference = remainder.
3. Signed: column answer = a + b (addition) or a − b (subtraction) exactly, including sign; the sign of the answer = the sign of the larger size after rewriting subtraction as adding the opposite.
4. Width ≤ `maxColumns` ≤ 6 for every row including partial products and the remainder row.
5. All constraints in section 2 hold, and `traded` matches the skill's `needsTrade`.

Any mismatch: throw the draw away and draw again. A mismatch means a bug, so it is also counted in a debug log (not shown to the child).

## 7. No duplicates within a set

- Duplicate key = skill id + the problem text as written (`5920 − 2662`). `3 × 7` and `7 × 3` are different problems.
- A set never repeats a key while an unused key is still possible.
- Some skills have fewer than 20 distinct problems (each times table has 19: 2 × 1 … 2 × 10 and 1 × 2 … 10 × 2, with 2 × 2 once). See `tools/distinct_counts.py`. For those, a 20-problem single-skill set repeats at most the number needed, never two copies next to each other, and the repeat is the problem used longest ago in the set.

## 8. Redraw loop and fallback

Per slot:

1. Up to **200** draws that must meet every rule and the slot targets.
2. If none passes: drop the slot targets (trade/remainder mix) and try **200** more.
3. If none passes: allow a duplicate (section 7 rule: not adjacent).
4. If still none (a bug, since the validator proves every skill can draw): use the skill's **deterministic fallback**: scan operand values upward from each operand's minimum, in order, and take the first problem that passes every rule and the self-check. Log it.

Never show a problem that failed the self-check or the width check. The app's test suite runs every skill 10,000 times and must never reach step 4.

**Seeds.** Each set has a random 32-bit seed saved with the session, and the generator uses a seeded RNG, so a set (and its Paper answer key) can be rebuilt exactly. **Proposal.**

## 9. What goes in a set

### 9.0 Retry after Not yet
A retry (Decided by Daylan, Nov 21 2026; `marking.md` §8) shows **the same problem** again: same operands, same layout, same `work`. Nothing is drawn, the slot is not redrawn, and the set's problem list, seed and duplicate checks are unchanged.

### 9.1 Tapping one path row
All problems come from that skill, in draw order. No shuffle is needed. This works even when that skill's operation is turned off; tapping is an explicit choice. **Proposal.**

### 9.2 Start practice: mix the enabled operations, walk their skills in order, then shuffle

Inputs: the learner's grade path (skills of that grade in `order`), the enabled operations `E` (at least one), set size `N` (8, 12 or 20), and which skills are mastered (`SKILL_MASTERY`, `mastery.md` §2).

1. **Mix.** Split the `N` slots across the operations in `E` as evenly as possible: each gets `floor(N / |E|)`. The leftover slots go one each to the operations whose current skill (step 2) comes earliest on the path. Ties go by path order.
2. **Walk.** For each operation, take its skills in path order.
   - Its **current skill** is the first one not yet mastered.
   - The **window** is the current skill plus up to the next two skills of the same operation.
   - If every skill of that operation is mastered, the window is all of them (review).
   - Fill that operation's slots by going through the window in order and starting over: window[0], window[1], window[2], window[0], …
   - So the current skill gets the most problems, and the walk never jumps ahead more than two skills.
3. **Generate.** Put all slots in path order (by skill `order`, then slot number) and draw them in that order, so duplicate checks and slot targets run easy to hard.
4. **First pass, in path order** (Daylan, Nov 21 2026, question 12). The set opens with one problem from each skill that has a slot, in this order: operations in Setup order (+, −, ×, ÷, skipping any that are off), and within each operation its window skills in path order. The problem used is that skill's first drawn slot. An operation with fewer slots than window skills only has its first skills in the pass (step 2 already left the others out).
5. **Then shuffle the rest.** The remaining problems are shuffled with the set's seed (Fisher–Yates) and placed after the first pass. Then one repair pass over the shuffled part: if two neighbours share a skill (including the last first-pass problem and the first shuffled one), and swapping the second with a later problem of a different skill breaks the pair without making a new pair, swap.

The child sees the first pass, then the shuffled rest. Steps 4 and 5 are the only reordering.

Example (grade 3, all four on, `N` = 12, nothing mastered yet). Mix: 3 slots each. Windows: + is Add four-digit (the only + skill); − is Subtract four-digit; × is Table of 6, 7, 8; ÷ is Divide by 6, 7, 8, 9, Divide with a remainder, Long division by one digit.
- First pass (8 problems, in this order): Add four-digit, Subtract four-digit, Table of 6, Table of 7, Table of 8, Divide by 6, 7, 8, 9, Divide with a remainder, Long division by one digit.
- Shuffled rest (4 problems): Add four-digit × 2, Subtract four-digit × 2, in shuffled order with no two of the same skill side by side where avoidable.

Example (grade 3, × off, `N` = 8). Mix: + 3, − 3, ÷ 2. First pass: Add four-digit, Subtract four-digit, Divide by 6, 7, 8, 9, Divide with a remainder (Long division gets no slot). Shuffled rest: Add four-digit × 2, Subtract four-digit × 2.

### 9.3 Practice the misses again (Family view)
The pool is the distinct skills of the misses shown. Slots are split evenly over those skills (leftovers to the earliest on the path), drawn in path order, then all shuffled with the repair pass of 9.2 step 5 (no first pass: these are review, not a walk along the path). Set size = the learner's set size.

### 9.4 Paper set
The same selection as Start practice with `min(N, 12)` problems. It is kept in walked (path) order, not shuffled, so the page reads easy to hard. **Proposal.** **Per Letter page** (Design batch 3, measured Nov 21 2026): a set that is all long division prints 6 problems per page, with or without the key; any other set, including a mixed set that contains long division, prints up to 12 per page. The answer key is the generator's own answers. Turning the key on needs the parent PIN (`pin.md` §1). When it is on, the key prints; when it is off, it does not. The screen controls never print (spec line 55, changed Nov 21 2026). Paper sets are not saved as sessions and do not count toward accuracy, mastery, streaks or marks.
