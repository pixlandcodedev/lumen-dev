# Lumen marking rules

Sources: `../SPEC.md` (Practice, Walkthrough, Memory), `generator.md` (layout and work), Design `../design/wireframes.md`. Items marked **Proposal** are defaults. Decided by Daylan on Nov 21 2026: question 7 (quotient typed left to right), 8 (scratch boxes), 9 (the child places the point in decimal × digit, §4) and 10 (all three rows of two-digit multiplication must be right, §3).

## 1. Entry

- Each answer row is a line of slots, one per cell of the layout (`generator.md` §3).
- **Ones first.** The cursor starts in the rightmost slot of the answer row: the ones slot for whole numbers, and the smallest decimal place for decimals. Each digit fills the slot and moves the cursor one column left. **Proposal:** for decimals the spec's "from the ones place" is read as "from the rightmost place".
- **The one exception: the division quotient is typed left to right** (Daylan, Nov 21 2026). See "Division entry" below. Every other row (answers, product rows, partial-product rows, the sum row, the remainder row, signed answers) is ones-first.
- **Scratch boxes** for carries and trades sit above the columns on some skills, and in long division the working cells under the dividend are scratch too. They are the child's own notes: never read, never marked. See `scratch.md`.
- Erase clears the last filled slot and moves the cursor back right. Tapping a slot moves the cursor there.
- **Leading blanks are empty, not zero.** Slots to the left of the leftmost typed digit stay blank. They never count as an extra 0.
- The decimal point is pre-printed in addition and subtraction answer rows that have decimal places; the child does not type it there. In decimal × digit the child places it (see §4).
- No feedback of any kind while solving: no colour, no per-digit check, no hint.
- **Check** is available once at least one answer slot in the problem holds a digit. Scratch boxes do not count. Check locks the sheet; nothing can be edited after it.
- Time for the attempt = seconds from the problem appearing to Check, to 0.1 s. The clock pauses while the page is hidden. It is capped at 600 s. **Proposal.**

## 2. Reading a row

A row is read into an integer at the row's scale (`D` decimal places):

1. Leading blank slots (left of the first typed digit) are empty and contribute nothing.
2. A typed leading 0 (`0713` for 713) does not change the value and is accepted. **Proposal:** the spec only says that blanks are not a wrong zero; it does not say a typed zero is wrong.
3. A blank ones slot in an answer below 1 is fine (`.45` and `0.45` both read 0.45).
4. **Trailing decimal blanks** (rows with a pre-printed point: + and −): blank decimal slots to the right of the last typed digit read as 0. So in 36.75 + 8.35 the answer `45.1_` (hundredths left blank) reads 45.10, which is correct. **Proposal.** Decimal × digit rows, where the child places the point, use §4 instead.
5. Any other blank between typed digits, or a blank whole-number slot to the right of a typed digit, makes the row **unreadable**. An unreadable row is wrong.
6. A completely blank answer row is wrong.

The row is correct when its value equals the expected value exactly (integers compared at the row's scale).

## 3. What counts as correct, by operation

The verdict is **"Correct."** only if every required part is correct; otherwise **"Not yet."** The attempt is stored as right or wrong (one bit). Which part was wrong is kept only for the Walkthrough of that problem.

| Problem | Required to be correct |
|---|---|
| + and − (whole, decimal) | The answer row. |
| × by one digit, decimal × digit, times-table facts | The product row. |
| × by two digits | Row 1 (top × ones digit), row 2 (top × tens digit; its pre-printed 0 is not typed), and the sum row, all three (decided Nov 21 2026). |
| ÷ facts (no remainder) | The quotient. |
| ÷ with remainder required | The quotient and the remainder. A blank remainder is wrong. |
| ÷ long division, remainder mixed | The quotient and the remainder. The remainder slot is shown on every problem; for an exact division 0 or blank is correct. |
| Signed addition and subtraction (grades 7–8) | The size of the answer and its sign. |

Working rows in long division are not marked. The child may jot the working in the scratch cells under the dividend (`scratch.md`); those are never read. The Walkthrough shows the real working in the same cells.

### Division entry
- The quotient slots sit over the dividend's digits, one slot per dividend digit.
- **Left to right, highest place first** (Daylan, Nov 21 2026; spec Practice). This is the one exception to ones-first entry, because long division makes the highest quotient digit first.
- **Where the cursor starts:** in the leftmost quotient slot (over the dividend's first digit). It does not jump to the first slot that gets a digit, because that would tell the child how many digits the quotient has, which is a hint. For 56 ÷ 7 the child either taps the slot over the 6 and types 8, or types 0 then 8 (a typed leading 0 is accepted). **Proposal.**
- **Cursor movement:** each digit fills the slot and moves the cursor one slot **right**. After the last slot (over the dividend's ones digit) the cursor stays there. Erase clears the last filled slot and moves the cursor back **left**.
- **Leading blanks:** quotient slots to the left of the first typed digit are blank and count as empty, never as 0. So with the slot over the 5 in 56 ÷ 7 left blank, `8` over the 6 is correct. A typed leading 0 there (`08`) is also accepted, the same as §2 rule 2.
- **Blanks inside or after the quotient:** a blank between typed quotient digits, or a blank slot to the right of the last typed digit, makes the quotient unreadable, so it is wrong. 618 ÷ 6 = 103 must be typed `1 0 3`; `1 _ 3` and `1 0 _` are Not yet. (This is the same rule as §2 rule 5, read from the other side: the quotient ends at the ones slot, so it may not stop short.)
- The remainder row (`r`) is unchanged: a separate slot row under the working (`generator.md` §3), typed ones-first. When the quotient's last slot is filled, the cursor does not jump to the remainder; the child taps the `r` row (Design draws it as one more tappable row). **Proposal.**

### Signed answers
- Applies to signed addition and signed subtraction (grades 7–8; subtraction added Nov 21 2026).
- The answer row has a sign cell left of the digits. It starts blank. A blank sign means positive. The keypad shows a `−` key on signed skills only; it toggles the sign cell. Typing `+` (if offered) also means positive. **Agreed with Design (batch 3):** this is the grade 7–8 sign key.
- −34 + (−25): `−59` is correct; `59` is Not yet.
- −52 + 18: `−34` is correct. 307 + (−548): `−241` is correct.
- 15 − (−8): `23` (sign blank) is correct. −12 − 30: `−42` is correct; `42` is Not yet. −20 − (−7): `−13` is correct.
- The child picks the sign. The app never fills it in.

## 4. Decimal point

- Addition and subtraction: the point is pre-printed in the answer row's point line, where the operand points line up (Design wireframe item 6).
- Decimal × one digit (decided Nov 21 2026, question 9): **the child places the point.** The product row has no pre-printed point. The keypad has a `.` key on decimal × digit skills only.
  - **Placing it:** tapping `.` places the point just left of the digits typed so far (the line where the ones-first cursor is). Example, 4.35 × 6: type 0, 1, tap `.`, type 6, 2 → `26.10`.
  - **Moving it:** tapping a gap between two cells of the product row moves the point there. Tapping `.` again moves it to just left of the digits typed so far. There is only ever one point.
  - **Erasing:** Erase clears the last typed digit as usual; if the point was placed after that digit, the point is cleared first. **Agreed with Design (batch 3):** Erase removes entries in reverse order.
  - The point's position is part of what must be correct. The Walkthrough explains where it goes.
- **Reading a product row with a child-placed point.** The value comes from the typed digits and the placed point, in order. The cell positions are only typing positions. Let `D` be the number of decimal places in the decimal factor.
  - **Correct** when the value equals the exact product and the row has **at most `D` digits after the point**.
  - So trailing zeros are allowed up to `D` places, and fewer places are fine: 2.5 × 4 (D = 1) accepts `10` and `10.0`. 4.35 × 6 (D = 2) accepts `26.1` and `26.10`.
  - **More than `D` places is Not yet**, even with the right value: 2.5 × 4 typed `10.00`.
  - **A bare trailing point is Not yet:** `10.` (a point with no digit after it).
  - **The leading 0 before the point is optional:** 0.15 × 4 (D = 2) accepts `0.6`, `.6` and `0.60`.
  - No point at all reads as a whole number: `10` for 2.5 × 4 is correct; `261` for 4.35 × 6 is Not yet (wrong value).
  - Only one point can be placed; placing it again moves it.
- Rows with a **pre-printed** point (addition and subtraction): trailing zeros follow §2 rule 4 (blank decimal slots right of the last digit read 0), so `45.1_` reads 45.10. The bare-point rule above does not apply to them, because the child did not place that point.

## 5. Carries and trades

Scratch boxes (Daylan, Nov 21 2026): small boxes above the columns where the child can jot carries and trades (a second row above the sum line in two-digit ×), and the working cells under the dividend in long division. They are never read, never marked, never stored, never required, and add no width. Whether they are filled has no effect on "Correct." / "Not yet.", on time, or on anything saved. Full behaviour: `scratch.md`. The Walkthrough still shows every carry and trade on the marked column.

## 6. What is stored per attempt

First tries only (§8.6). Operation, skill id, the problem as written (`5920 − 2662`, `47 ÷ 6`, `−34 + (−25)`, `36.7 + 8.45`), right or wrong, seconds, whether it needed a trade (from the generator's `work`, `generator.md` §4), and whether it was a fact (the skill's `isFact`). See `data-model.md`.

## 7. Worked examples

| Problem | Typed | Verdict | Why |
|---|---|---|---|
| 4786 + 2357 | `7143` (5th slot blank) | Correct. | Leading blank is empty. |
| 4786 + 2357 | `07143` | Correct. | Typed leading 0, same value (proposal). |
| 4786 + 2357 | `71_3` | Not yet. | Blank between digits. |
| 5920 − 2662 | `3258` | Correct. | |
| 5920 − 2662 | `3342` | Not yet. | Stored as a miss: `5920 − 2662`. |
| 503 − 268 | `235` | Correct. | Needed a trade, across zero. |
| 36.7 + 8.45 | `45.15` | Correct. | Point pre-printed; 36.7 has a blank hundredths cell. |
| 0.8 − 0.35 | `.45` / `0.45` | Correct. | Blank ones slot below 1 is fine. |
| 2.5 × 4 | `10` / `10.0` | Correct. | Child places the point; at most 1 place (D = 1). |
| 2.5 × 4 | `10.` | Not yet. | Bare trailing point. |
| 2.5 × 4 | `10.00` | Not yet. | 2 places, more than D = 1. |
| 4.35 × 6 | `26.1` / `26.10` | Correct. | Same value, at most 2 places. |
| 0.15 × 4 | `0.6` / `.6` / `0.60` | Correct. | Leading 0 optional. |
| 23.46 × 7 | `1642.2` | Not yet. | Point in the wrong place (value 1642.2). |
| 47 × 36 | row 1 `282`; row 2 `141` before the printed 0 (reads 1410); sum `1692` | Correct. | All three rows right. |
| 47 × 36 | row 1 `282`; row 2 `131` (reads 1310); sum `1692` | Not yet. | Row 2 wrong, even though the sum is right (all three rows required). |
| 857 ÷ 4 | `214`, r `1` | Correct. | |
| 47 ÷ 6 | `7`, r blank | Not yet. | Remainder required. |
| 852 ÷ 4 | `213`, r blank | Correct. | Mixed skill, exact: blank = 0. |
| 684 ÷ 14 | `48`, r `12` | Correct. | |
| −34 + (−25) | sign blank, `59` | Not yet. | Sign must be −. |
| 15 − (−8) | sign blank, `23` | Correct. | Blank sign = positive. |
| −12 − 30 | sign −, `42` | Correct. | |
| −12 − 30 | sign blank, `42` | Not yet. | Sign must be −. |
| 56 ÷ 7 | quotient `8` over the 6, slot over the 5 blank | Correct. | Leading blank in the quotient. |
| 618 ÷ 6 | quotient `1 0 3` typed left to right | Correct. | |
| 618 ÷ 6 | quotient `1 _ 3` | Not yet. | Blank inside the quotient. |
| 618 ÷ 6 | quotient `1 0`, ones slot blank | Not yet. | Quotient must reach the ones slot. |
| 4786 + 2357 | `7143`, scratch boxes hold `1 1 1` | Correct. | Scratch is never read. |
| 4786 + 2357 | `7143`, scratch boxes hold `5 9 2` | Correct. | Wrong scratch changes nothing. |

## 8. After Not yet: guided Walkthrough and one retry

**Decided by Daylan on Nov 21 2026** ("the child types each step in the Walkthrough, then retries the same problem"; SPEC.md Practice and Walkthrough). The details below are Product decisions, also Nov 21 2026.

### 8.1 Flow

1. **First try is unchanged.** No hints, colour or per-digit feedback while solving. Check locks the sheet and says "Correct." or "Not yet." The attempt is stored at that moment (§6), and its seconds stop there.
2. **After "Not yet."** the main action (green) is **Work through it**. A quiet secondary **Next problem** is always there, so the child is never stuck.
3. **Guided Walkthrough** (§8.2). The child's wrong answer stays visible on the locked sheet above, so they can compare. The Walkthrough works on its own copy of the problem below it. **Next problem** stays available during the Walkthrough. Using it skips the rest of the Walkthrough and the retry.
4. **Retry.** When the Walkthrough ends, the same problem appears on a fresh sheet: empty answer cells, cleared scratch boxes, none of the Walkthrough's digits. There are no hints and no clock. The child solves it and checks it: "Correct." or "Not yet."
5. **Only one retry.** After a retry that is Correct, the child goes to the next problem. After a retry that is Not yet, the old tap-to-reveal Walkthrough (§8.5) is offered as optional, then Next problem.
6. **Skip means no retry.** If the child picks Next problem after "Not yet." or during the guided Walkthrough, there is no retry.
7. **After "Correct."** on the first try, the Walkthrough stays optional and works as before: each step asks, then a tap reveals the answer (§8.5). Nothing is typed.
8. The progress count (`5 of 12`) does not move during the Walkthrough or the retry. It moves on Next problem.

### 8.2 The guided steps

These are the same steps as the reveal Walkthrough, in the same order, with the column being talked about marked. Each step asks a question, and the child types the answer on the same keypad. After a right answer, or after the second miss, the Walkthrough writes the digit into its column and the carry or traded digit into the scratch row (`scratch.md` §5), then moves on.

| Operation | Steps, in order (what the child enters) |
|---|---|
| + (whole, decimal) | Each column, right to left: the column total, including any carry (`7 + 5 = 12`). The app writes 2 and carries 1. Decimal points already line up; that is said, not asked. |
| − (whole, decimal) | Each column, right to left. If the top digit is too small, first a **trade** step: how many the top digit becomes (`13`). Across a zero, one step per digit changed, left to right (503 − 268: the 5 becomes `4`, the 0 becomes `9` after passing 1 on, the 3 becomes `13`). Then the column difference (`13 − 8 = 5`). |
| × by one digit, decimal × digit | Each column, right to left: digit × multiplier + carry (`4 × 6 + 4 = 28`). For decimal × digit, a last **point** step: the child taps the gap where the point goes (same input as P-14). |
| × by two digits | Row 1 columns, as above. Row 2: the placeholder 0 is said, not asked ("We are multiplying by 3 tens, so the ones place gets 0"), then its columns. Then the sum, column by column, with carries into the sum carry row. |
| ÷ long division | For each step, one at a time: the **quotient digit**, the **product**, the **difference**, and the **brought-down number** (the difference with the next digit after it, e.g. `18`). The last difference is written into the `r` row. Division facts and remainder facts have the same steps in one round. |
| Signed + and − | For subtraction, the rewrite is said, not asked ("Taking away 30 is the same as adding −30: −12 + (−30)"). Same or different signs is said. Then the size columns as for + or −. Then a **sign** step: the child taps `−` or leaves the sign blank, then confirms. |

### 8.3 Marking a step answer

- A number step is typed **left to right as one number**, like the quotient. It is right when its value equals the expected number exactly. Leading zeros are allowed (`01` = 1, `05` = 5). An empty answer cannot be checked. Step answers are never negative; signs have their own step.
- A **point** step is right when the tapped gap is the right one.
- A **sign** step is right when the chosen sign matches (blank = positive).
- **First miss on a step:** show the nudge for that step type (§8.4). Never show the answer, and never write the digit, carry or traded digit into the sheet. The child tries again.
- **Second miss:** show the step, for example "It's 12. Write 2, carry 1.", write it in, and move on.
- Step answers and misses are not stored and do not count anywhere (§8.6).

### 8.4 Nudges (first miss on a step)

The wording is original. It never contains the step's answer.

| Step type | Nudge 1 | Nudge 2 (used when it fits better) |
|---|---|---|
| Add a column, with a carry in | Not yet. Did you add the 1 you carried? | Not yet. Add the two digits, then the carry above them. |
| Add a column, no carry | Not yet. Add the two digits in the marked column again. | Not yet. Count on from the bigger digit. |
| Trade (top digit too small) | Not yet. You traded 1 ten. How many ones do you have now? | Not yet. The top digit gets 10 more. What does it become? |
| Trade across a zero | Not yet. The 0 has nothing to give, so it first gets 10 from the next place. What is left after it passes 1 on? | Not yet. Look one place further left for a digit you can trade from. |
| Subtract a column | Not yet. Take the bottom digit away from the top digit, using the top digit after any trade. | Not yet. Check whether this column was traded. |
| Multiply a column | Not yet. Multiply the digit by the multiplier, then add the carry. | Not yet. Check the times fact first, then the carry. |
| Second partial product | Not yet. This row multiplies by the tens digit. Work it like the first row. | Not yet. Did you add the carry from the column before? |
| Add the partial products | Not yet. Add the two rows in this column, and the carry if there is one. | Not yet. Line up the columns: ones under ones. |
| Decimal point | Not yet. Count the decimal places in the decimal number. The answer has the same number. | Not yet. Count places from the right. |
| Sign of the answer | Not yet. Which size is bigger? The answer takes that number's sign. | Not yet. Both numbers have the same sign, so the answer keeps it. |
| Quotient digit | Not yet. How many whole times does the divisor fit without going over? | Not yet. Try one more or one less, and multiply to check. |
| Product (long division) | Not yet. Multiply the quotient digit you just wrote by the divisor. | Not yet. Check the times fact. |
| Difference (long division) | Not yet. Take the product away from the number above it. | Not yet. The difference must be smaller than the divisor. |
| Bring down | Not yet. Bring down the next digit and write it after the difference. | Not yet. Which digit of the dividend comes next? |

Second-miss wording follows one pattern: "It's {answer}." plus what is written. Examples: "It's 12. Write 2, carry 1." "It's 13. The ones are now 13." "It's 3." "The point goes here: 26.10." "It's negative: −42."

### 8.5 Reveal Walkthrough (after "Correct.", or after a retry that is Not yet)

The same steps as §8.2. Each asks, and one tap reveals the answer and writes it in. Nothing is typed and there are no nudges. It is optional.

### 8.6 What counts

- **Only the first try counts.** Mastery, fluency, median time, set score, best run, streaks, marks and the misses list all use the first attempt only. A problem that was Not yet stays a miss even if the retry is Correct.
- The guided Walkthrough and the retry have no clock and are not timed.
- Retry results and step answers are not stored (`data-model.md`), so the Family view is unchanged.

### 8.7 Worked examples (guided)

| Problem | Steps the child enters (right answers) | Written in |
|---|---|---|
| 4786 + 2357 | `13`, `14`, `11`, `7` | 3 carry 1; 4 carry 1; 1 carry 1; 7 → 7143 |
| 5920 − 2662 | ones trade `10` (from the 2 tens, now 1), ones `8`; tens trade `11` (from the 9 hundreds, now 8), tens `5`; hundreds `2`; thousands `3` | 3258. The 0 here is in the ones and is traded into, not through. |
| 503 − 268 (across zero) | hundreds `4`, tens `9`, ones `13`; then `5`, `3`, `2` | 235 |
| 47 × 36 | row 1: `42`, `28`; row 2 (0 said): `21`, `14`; sum: `2`, `9`, `6`, `1` | 282, 1410, 1692 |
| 4.35 × 6 | `30`, `21`, `26`; point: tap the gap between 6 and 1 | 26.10 |
| 618 ÷ 6 | quotient `1`, product `6`, difference `0`, bring down `1`; quotient `0`, product `0`, difference `1`, bring down `18`; quotient `3`, product `18`, difference `0` | 103 r 0 |
| −12 − 30 | (rewrite said: −12 + (−30); same signs said) `2`, `4`; sign: tap `−` | −42 |

Example nudges: in 4786 + 2357, typing `13` at the tens step (forgot the carry) → "Not yet. Did you add the 1 you carried?"; typing `13` again → "It's 14. Write 4, carry 1." In 5920 − 2662, typing `0` at the first ones trade → "Not yet. You traded 1 ten. How many ones do you have now?"
