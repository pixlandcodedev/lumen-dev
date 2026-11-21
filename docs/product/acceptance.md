# Lumen acceptance criteria and test cases

Sources: `../SPEC.md` and the product files: `skills.json`, `budgets.json`, `generator.md`, `marking.md`, `mastery.md`, `marks.json`, `family.md`, `data-model.md`. Each case has an id for test names. "Proposal" cases follow the proposed defaults in `open-questions.md`; if Daylan changes a default, the case changes with it.

Viewports for every screen test: **360 × 640**, **390 × 844**, **1280 × 800**.

## 0. Everywhere

- **A-0.1 No overflow.** At each viewport, on every screen and state: `document.documentElement.scrollWidth ≤ window.innerWidth`, no element's right edge is past the viewport, and no digit row wraps.
- **A-0.2 Widest problems fit.** At 360 px, each of these renders inside the sheet with every digit in its column:

  | Problem | Answer | Cells |
  |---|---|---|
  | 38457 + 46968 | 85425 | 6 |
  | 70305 − 28467 | 41838 | 6 |
  | 358 × 47 | 2506 / 14320 / 16826 | 6 |
  | 5738 ÷ 6 | 956 r 2 | 6 |
  | 684 ÷ 14 | 48 r 12 | 6 |
  | 4.275 + 0.68 | 4.955 | 6 |
  | 99.99 × 9 | 899.91 | 6 |
  | −999 + (−999) | −1998 | 6 |
  | 999 − (−999) | 1998 | 6 |
- **A-0.3 Look.** Background #f3f1ec, ink #1c1a16, green #0f6b5c only on the main action and mastered bars. Serif titles, sans digits with tabular figures. No points, levels, sounds, mascots, confetti or cartoons anywhere (inspect DOM and assets: no audio elements or files).
- **A-0.4 Targets.** Every interactive element is at least 44 × 44 px.
- **A-0.5 Provenance.** Any place that mentions the syllabus says the Singapore syllabus decides the order and the problems are original. The words "official" or "endorsed" never appear next to Singapore or MOE.
- **A-0.6 Offline.** With the network off after first load, every screen works. No request goes to any outside host during practice (check the network log).
- **A-0.7 Excluded scope.** No fractions, bar models, ratio, percentage, geometry, measurement, login, sync, roster, handwriting, hints during the solve, or adaptive difficulty inside a skill. No word problems in the first build (a later phase only after Daylan approves `word-problems-phase.md` and the spec is updated). The parent PIN is a local gate, not a login. Grep the UI strings and skills.json; check that no skill's ranges change from its own attempts.

## 1. Setup

- **S-0** First run: before Setup step 1, the parent sets the PIN and sees the recovery code (cases L-1 to L-4). Adding a learner later starts from Family, behind the PIN.
- **S-1** Exactly four steps: first name → grade → operations → set size and timed. Back works on steps 2–4.
- **S-2** The name is required (1–40 characters, trimmed). An empty name cannot continue.
- **S-3** Grade offers K, 1–8. Picking one shows its sentence from `skill-map.md` (e.g. grade 3: "Four-digit adding and subtracting, the 6, 7, 8 and 9 times tables, remainders, and long division by one digit.").
- **S-4** K pre-selects + and − only; × and ÷ are not offered. Grade 1 pre-selects +, − and ×; ÷ is not offered (no grade-1 division, Nov 21 2026). Grades 2–8 pre-select all four. A grade-1 learner record with `ops.div: true` fails the schema.
- **S-5** The parent can turn any operation off. The last one left cannot be turned off (proposal).
- **S-6** Set size is 8, 12 or 20; timed or untimed. The defaults are 12 and untimed (proposal).
- **S-7** Edit learner (behind the PIN, from Family or the Home "Change" link) opens the same four steps filled in. Save offers "Save and go home" and "Save and start a set".
- **S-8** Changing the grade in Edit re-applies that grade's default operations (proposal) and keeps all past attempts.

## 2. Home

- **H-1** Shows "Good morning/afternoon/evening, {name}." in local time, plus day streak, best correct run and last score ("—" before the first set; "0 days" for streak 0).
- **H-2** The path lists every skill of the learner's grade in `order`, including skills whose operation is off (marked as off). Grade 3 shows 10 rows, grade 4 shows 12.
- **H-3** Each row shows name and line from `skills.json`. Fewer than 4 attempts: "Early", no bar. 4 or more: percent over the last 20 and an ink bar. Mastered: "Mastered" and a green bar.
- **H-4** Tapping a row starts a set of only that skill, at the learner's set size and timed setting, even when its operation is off (proposal).
- **H-5** Start practice builds the set by `generator.md` §9.2. Test: grade 3, all on, N = 12, no history → counts are add.4d 3, sub.4d 3, mul.t6 1, mul.t7 1, mul.t8 1, div.t6_7_8_9 1, div.remainder 1, div.long1d 1. Grade 3, × off, N = 8 → 3 ops, 2 each plus leftovers to add and sub: add 3, sub 3, div 2. K, N = 8 → add 4, sub 4.
- **H-6** With the same seed, the set is identical (same problems, same shuffled order).
- **H-7** Paper set opens the Paper page (§7).
- **H-8 No empty flash.** Load Home with a stored record under 6× CPU throttling and capture every frame: the first painted frame already has the greeting and path. No frame shows an empty Home or a loader.
- **H-9 First pass in path order.** Grade 3, all on, N = 12, no history: problems 1–8 are, in order, add.4d, sub.4d, mul.t6, mul.t7, mul.t8, div.t6_7_8_9, div.remainder, div.long1d. Problems 9–12 are two add.4d and two sub.4d in seeded shuffled order, with same-skill neighbours broken up by the repair pass where one swap can do it (`generator.md` §9.2 step 5). Grade 3, × off, N = 8: problems 1–4 are add.4d, sub.4d, div.t6_7_8_9, div.remainder; 5–8 are two add.4d and two sub.4d, shuffled. K, N = 8: problems 1–2 are k.add.within10, k.sub.within10; 3–8 shuffled.
- **H-10 Order of operations in the pass.** With + off and − × ÷ on (grade 3, N = 12, 4 slots each): the pass is sub.4d, mul.t6, mul.t7, mul.t8, div.t6_7_8_9, div.remainder, div.long1d; the other 5 (sub.4d × 3, mul.t6, div.t6_7_8_9) are shuffled after it. The order follows Setup order (+ − × ÷), never the order the parent turned operations on. With the same seed the whole order is identical (H-6). Misses sets (`generator.md` §9.3) have no first pass and are fully shuffled.

## 3. Practice

- **P-1** One problem at a time, stacked. For + and −, the second number is under the first, with a line under it.
- **P-2** Place labels (ones, tens, hundreds) appear only for grade 2 and below and only for whole numbers. 503 − 268 in grade 2: labels shown. 36.7 + 8.45 in grade 4: no labels.
- **P-3** The cursor starts at the rightmost answer slot. Typing 3 then 4 into 4786 + 2357's answer row fills ones = 3, tens = 4.
- **P-4** Decimal points line up down one column. 236 + 14.75: 236 has blank tenths and hundredths cells and no point; the answer row has a pre-printed point; the answer is 250.75.
- **P-5** Two-digit multiplication shows row 1, then row 2 shifted one place with a muted pre-printed 0, then the sum (47 × 36: 282, 1410, 1692).
- **P-6** Division shows the bracket, divisor outside, quotient slots above the dividend. A remainder slot appears only on skills with `needsRemainder` required or mixed, and on every problem of a mixed skill.
- **P-7** No hint, colour change or per-digit feedback before Check (DOM snapshot before and after typing is unchanged except the typed digits).
- **P-8** Check locks the sheet: no slot can be edited; keypad and Check are gone; the verdict reads exactly "Correct." or "Not yet."
- **P-9** After the verdict: "Walk the columns" and "Next problem".
- **P-10** A thin progress count is at the top ("5 of 12"). Timed sets show a small clock in the top bar. The clock never covers the sheet, never stops input, and nothing happens when it passes the budget.
- **P-11** Physical keyboard: digits type, Backspace erases, Enter checks. The on-screen keypad does the same.
- **P-12** Signed skills (integer addition and subtraction) show a `−` key; the sign cell starts blank (positive).
- **P-13 Quotient left to right.** The cursor starts in the leftmost quotient slot. 856 ÷ 4: typing 2, 1, 4 fills the slots over 8, 5, 6 in that order. 56 ÷ 7: typing 0, 8 fills the slots over 5 and 6; or tapping the slot over the 6 and typing 8 leaves the slot over the 5 blank. Erase clears the last filled quotient slot and moves the cursor left. The remainder row is still typed ones-first and is reached by tapping it.
- **P-14 Child places the point in decimal × digit.** On every `mul.dec1d` skill (grades 4–8) the product row has no pre-printed point and the keypad shows a `.` key; no other skill shows a `.` key. Addition and subtraction decimals keep their pre-printed point. 4.35 × 6: typing 0, 1, then `.` puts the point just left of `10`; typing 6, 2 gives `26.10`. Tapping the gap between the 2 and the 6 then moves the point there (`2.610`, which is Not yet). Pressing `.` a second time moves the point, never adds a second one.
- **P-15 Scratch boxes.** Cases SC-1 to SC-19 in `scratch.md` §7.

## 4. Marking (unit tests on the checker)

All rows of the table in `marking.md` §7 pass, including:
- **M-1** 4786 + 2357, typed `7143` with the 5th slot blank → correct.
- **M-2** 5920 − 2662, typed `3342` → wrong; the stored attempt has `problem: "5920 − 2662"`, `correct: false`, `neededTrade: true`.
- **M-3** `71_3` (interior blank) → wrong.
- **M-4** 0.8 − 0.35, typed `.45` → correct. 2.5 × 4, typed `10` → correct (child places the point; see M-11 to M-15).
- **M-5** 47 × 36 with row 2 typed `131` and the sum `1692` → wrong (decided Nov 21 2026: all three rows must be right).
- **M-6** 47 ÷ 6 with remainder blank → wrong; 852 ÷ 4 (mixed skill) with remainder blank → correct.
- **M-7** −34 + (−25), sign blank, `59` → wrong; sign −, `59` → correct.
- **M-8** Seconds stop at Check, pause while the tab is hidden, and are capped at 600.
- **M-9** 15 − (−8), sign blank, `23` → correct. −12 − 30, sign −, `42` → correct; sign blank, `42` → wrong. −20 − (−7), sign −, `13` → correct.
- **M-10** Quotient (typed left to right): 56 ÷ 7, `8` with the slot over the 5 blank → correct; `08` → correct. 618 ÷ 6, `103` → correct; `1_3` → wrong; `10` with the ones slot blank → wrong.
- **M-11** Decimal × digit, child places the point (D = places in the decimal factor). 2.5 × 4: `10` → correct; `10.0` → correct.
- **M-12** 4.35 × 6: `26.1` → correct; `26.10` → correct.
- **M-13** 2.5 × 4: `10.` (bare trailing point) → wrong. `10.00` (2 places, more than D = 1) → wrong.
- **M-14** 0.15 × 4: `0.6` → correct; `.6` → correct; `0.60` → correct.
- **M-15** 23.46 × 7: `164.22` → correct; `1642.2` → wrong (point misplaced); `16422` (no point) → wrong.
- **M-16** Scratch boxes never change the verdict (SC-5).

## 5. Walkthrough

- **W-1** Not reachable before Check (no button, no route).
- **W-2** One step at a time. Each step asks a question, and the answer is shown only after the child taps to reveal. The column being talked about is marked.
- **W-3** Carry: 4786 + 2357 has steps for ones (6 + 7 = 13, write 3, carry 1), tens (8 + 5 + 1 = 14), hundreds (7 + 3 + 1 = 11), thousands (4 + 2 + 1 = 7).
- **W-4** Trade across zero: 503 − 268. Ones 3 < 8; tens is 0, so trade from the hundreds: 5 → 4, the tens 0 → 10 → 9, the ones become 13. Then 13 − 8 = 5, 9 − 6 = 3, 4 − 2 = 2 → 235.
- **W-5** Partial product: 47 × 36 explains 47 × 6 = 282, 47 × 3 tens = 1410 (the 0 holds the ones place), and 282 + 1410 = 1692.
- **W-6** Decimal point: 23.46 × 7 → 2346 × 7 = 16422; two decimal places in 23.46, so two in the answer → 164.22.
- **W-7** Sign: −52 + 18. Signs are different, so subtract the sizes: 52 − 18 = 34. The larger size, 52, is negative, so the answer is −34.
- **W-7b** Integer subtraction: 15 − (−8). First step: taking away −8 is the same as adding 8, so 15 + 8. Signs are the same, add the sizes: 23, positive. −20 − (−7) → −20 + 7 → different signs, 20 − 7 = 13, larger size negative → −13.
- **W-6b** Decimal × digit point: the Walkthrough for 4.35 × 6 explains 435 × 6 = 2610, two places in 4.35, so 26.10, which is the same as 26.1.
- **W-8** Long division: 857 ÷ 4 shows each divide, multiply, subtract and bring-down step, ending with remainder 1.
- **W-9** It works the same after "Correct." and after "Not yet.".

## 6. Summary, mastery, fluency

- **Q-1** Shows score, median time, Mastered / Fluent / neither, operations missed with counts, and new marks, in that order.
- **Q-2** Mastery: 8/8 yes, 7/8 no; 12/12 yes, 11/12 no; 20/20 and 19/20 yes, 18/20 no.
- **Q-3** Fluency, `g3.add.4d` (budget 20 s), timed 12/12: median 18 s → fluent; median 22 s → mastered only. The same set untimed → mastered, never fluent.
- **Q-4** `g2.mul.t5` timed 8/8, times 2.1, 2.4, 2.8, 3.0, 3.3, 3.9, 5.0, 9.2 → median 3.15 s ≤ 4 s → fluent.
- **Q-5** Mixed set: the median is over seconds ÷ each problem's own budget; fluent when it is ≤ 1.0.
- **Q-6** Unfinished set: no summary verdict of mastered; the attempts still count toward accuracy and counters.
- **Q-7** Skill mastery follows `SKILL_MASTERY` (`mastery.md` §2; decided Nov 21 2026: last 10 all right, each within budget). Tests read the parameter, so changing only `SKILL_MASTERY` changes Home, Family and the Start practice window together. Cases use `g3.add.4d` (budget 20 s):
  - **Q-7a** 10 attempts, all right, each ≤ 20 s (e.g. 12–19 s) → Mastered, green bar on Home and in Family.
  - **Q-7b** 10 attempts, all right, one of them 23 s → not mastered. Family row shows `All right; 1 of the last 10 over time.`; Home shows the ink bar, no extra line.
  - **Q-7c** 9 attempts, all right and in time → not mastered (fewer than 10).
  - **Q-7d** Untimed learner (clock hidden), same attempts as Q-7a → Mastered; same as Q-7b → not mastered. The clock setting never changes the result.
  - **Q-7e** Mastered, then one wrong answer → not mastered; it comes back only after 10 right-and-in-time attempts in a row. The same with one slow right answer (21 s).
  - **Q-7f** Exactly 20 s counts as within time (≤ budget).
- **Q-8 Kept separate.** A timed set of 12 of `g3.add.4d`, 12/12, median 18 s but two problems at 24 s: the summary says Fluent (median rule), while the skill is not mastered (two over time). A first-ever set of 8 at 8/8 in time: the set is Mastered, the skill is not (8 < 10 attempts).

## 7. Paper

- **R-1** Up to 12 problems from the same generator (`generator.md` §9.4), with room to write under each.
- **R-2** Turning the answer key on asks for the parent PIN (`pin.md` §1). Wrong PIN: the key stays off. Turning it off needs no PIN.
- **R-3 Key prints when on.** With the key on, print preview (A4 and Letter) shows every problem's answer: 857 ÷ 4 shows `214 r 1`; 47 × 36 shows the rows 282, 1410 and 1692; 36.7 + 8.45 shows 45.15. The printed answers match the screen key exactly.
- **R-4 Key does not print when off.** With the key off, print preview has no answers anywhere, including hidden text: the print DOM has no answer strings and nothing is merely coloured out.
- **R-5 Controls never print.** In both key states, print preview has no buttons, the key toggle, the top bar, the Student / Family switch, navigation or the keypad. Problems keep their columns, and no problem is split across pages.
- **R-6** Paper sets do not change attempts, streak, marks or accuracy.

## 8. Family

- **F-1** The recommendation follows `family.md` §1. A skill with its last 10 all right but 3 over time, earliest not mastered → "Keep practicing Add four-digit numbers: all right lately; 3 of the last 10 over time." Grade 3 with no attempts → "Start with Add four-digit numbers." Add four-digit mastered, Subtract four-digit at 9 of 15 → "Practice Subtract four-digit numbers next: it is not holding yet (9 of 15 right lately)." The same input always gives the same sentence. Tapping it starts that skill.
- **F-2** Accuracy by skill: a skill with 3 attempts → "Early". With 4 attempts, 3 right → "3 of 4 · 75%".
- **F-3** Last distinct misses: after missing 5920 − 2662 twice and 47 ÷ 6 once, the list shows two rows, newest first, written exactly like that. "Practice these skills again" starts a set over `g3.sub.4d` and `g3.div.remainder`.
- **F-4** Recent sets: the last 10 with date, what was practiced, score, and Mastered / Fluent; an unfinished set reads "Stopped at 5 of 12".
- **F-5** Streak, best run, earned marks with dates.
- **F-6** Add learner runs Setup. Remove asks once and then deletes that learner only; the other learners are unchanged.

## 9. Student / Family switch

- **X-1** Always visible in the top bar except on Practice. Tapping Family asks for the PIN. Tapping Student returns at once and locks Family. There is no press-and-hold gate anywhere (it was replaced).
- **X-2** The Student view never shows the Family items (recommendation, accuracy table, misses, recent sets, add/edit/remove learner, PIN settings).
- **X-3** Switching during a set is not offered: the switch is hidden on the Practice screen (proposal).
- **X-4** Switch learner (Home) changes the active learner, and Home shows that learner's data on the first frame.
- **X-5** After a reload, the app opens in the Student view with Family locked, even if Family was open before.

## 9a. Parent PIN (`pin.md`)

- **L-1 First-run PIN setup.** On a fresh record, the first screen is "Set a parent PIN" (4 digits, twice). Mismatched entries ask again. There is no Skip. Then the recovery code, then Setup step 1. The child cannot reach Home until both are done.
- **L-2 Correct PIN opens Family.** With PIN `4071`, typing `4071` from the switch opens Family.
- **L-3 Wrong PIN returns to Student.** Typing `4072` shows "That PIN is not right." and the Student view; no Family content is rendered (DOM check).
- **L-4 Never stored in plain text.** After setting PIN `4071` and code `K7QF-3MXR`: no `localStorage`, `sessionStorage` or IndexedDB value, cookie, URL or console log holds `4071` or the code (with or without dashes) as a value, apart from chance matches inside the base64 hash and salt fields. `parentLock` has only `pinSalt`/`pinHash`/`recoverySalt`/`recoveryHash`, and the record validates against the schema, which forbids extra fields.
- **L-5 Hash check.** Two devices with the same PIN have different salts and different hashes. Changing the PIN changes `pinSalt` and `pinHash`.
- **L-6 Wrong-try delay.** Five wrong PINs in a row are allowed with no wait. The 6th try shows "Try again in 30 seconds." and the keypad is disabled until `waitUntil`. A reload does not clear the wait. The correct PIN after the wait opens Family and resets `failedTries` to 0. The next Family open shows "6 wrong PIN tries since you last opened Family." once.
- **L-7 Relock.** Family locks on switching to Student, on reload, and after 5 minutes hidden or idle.
- **L-8 Change PIN.** Inside Family, change PIN needs the current PIN, then the new PIN twice. The old PIN then fails, the new one works, and the recovery code is unchanged.
- **L-9 Learner management behind the PIN.** Add, edit and remove learner, and the Home "Change" link, all ask for the PIN first.
- **L-10 Record without a PIN.** A record with `parentLock: null` opens Home normally; tapping Family shows "Set a parent PIN" before any Family content.

### Recovery code
- **C-1 Shown once.** The code appears only at PIN setup (and after a reset or "Make a new recovery code"). It is 8 characters from `ABCDEFGHJKMNPQRSTUVWXYZ23456789` in two groups of four. Continuing needs "I have written it down". Leaving the screen and coming back never shows it again; no screen, print or export can show it later.
- **C-2 Stored hashed.** Only `recoverySalt` and `recoveryHash` are stored (same check as L-4).
- **C-3 Right code resets the PIN, keeps progress.** "Forgot PIN?" → `K7QF-3MXR` (also accepted as `k7qf3mxr`) → set new PIN `5528` twice. Afterwards `5528` opens Family; every learner, session, attempt, counter and mark is byte-identical to before (compare the record minus `parentLock` and `updatedAt`).
- **C-4 Works once, then a new one is issued.** Right after C-3, a new code is shown once. Trying the old code `K7QF-3MXR` again → "That code is not right."; the new code works.
- **C-5 Wrong code changes nothing.** `K7QF-3MXW` → "That code is not right." The record is unchanged except `failedTries`, `waitUntil` and `failedSinceOpen`. The PIN, the code hashes and all learner data are unchanged. Wrong codes count toward the L-6 delay.
- **C-6 Make a new recovery code** (inside Family): a new code is shown once and the old one stops working.
- **C-7 Fallback.** The Family view and the "Forgot PIN?" screen state that without the code the only way back is clearing site data, which deletes all progress. After clearing site data, the app starts at L-1.

## 10. Generator

- **G-1** For every skill, 10,000 draws: all pass the self-check (`generator.md` §6), width ≤ `maxColumns` ≤ 6, every constraint holds. `tools/validate_skills.py 10000` passes.
- **G-2** All arithmetic is integer plus scale. Property test: for random decimals, the column answer equals the exact rational answer.
- **G-3** No duplicate problem text in a set while unused ones exist. `g2.mul.t2` with N = 20: 19 distinct plus one repeat, and the repeat is not next to its copy.
- **G-4** Mixed skills follow their shares: over 2,000 problems of `g3.div.long1d`, the share with a remainder is 50% ± 5 points and the share with a trade is 70% ± 5 points.
- **G-5** `needsTrade: never` skills never trade (`g1.add.2d1d`: no 45 + 7). `always` skills always do (`g2.sub.acrosszero`: every problem trades through a 0).
- **G-6** Fallback: with an injected generator that always fails, the deterministic fallback problem is used, passes the self-check, and a debug entry is logged; the child sees a valid problem.
- **G-7** No network calls during generation.
- **G-8 Integer subtraction.** Over 10,000 draws each of `g7.sub.int.neg`, `g7.sub.int.any`, `g7.sub.int.any3d`, `g8.sub.int.neg3d`, `g8.sub.int.any3d`: the column answer equals a − b exactly, including sign; width ≤ 5 (two-digit) or 6 (three-digit), counting the gutter and one sign cell; the `neg` skills always have a negative second number; no answer is 0; trade share is 50% ± 5 points.
- **G-9 No grade-1 division.** `skills.json` has no grade-1 skill with `op: div`; grade 1 has 7 skills; the first division skill on any path is `g2.div.t2_3_4_5_10`.

## 11. Marks, streak, runs

- **K-1** First finished set → "First finished set" in that summary. Leaving a set early does not earn it.
- **K-2** 12/12 → "A perfect set". A second perfect set earns nothing new.
- **K-3** A fluent timed set → "A fluent timed set".
- **K-4** Practice on 19, 21 and 24 Nov (local) → "Practice on three different days" at the end of the set on the 24th; five distinct days → the five-day mark.
- **K-5** Attempts at 11:58 PM and 12:03 AM local count as two days.
- **K-6** The 15th correct attempt with `neededTrade` (e.g. 503 − 268 correct) earns the trade mark at that set's end. 6 + 4 = 10 counts as a trade; 4 + 5 does not.
- **K-7** The 20th correct × or ÷ fact earns the fact mark. 47 ÷ 6 (remainder skill) and 8 + 5 do not count.
- **K-8** Streak: practice Mon–Wed; on Thursday morning before practice → 3; on Friday with no Thursday practice → 0.
- **K-9** Best run: correct ×7, wrong, correct ×4 → best run 7, current 4; it carries across sets and survives session pruning.
- **K-10** Only the seven marks exist (`marks.json`); none can be earned twice.

## 12. Storage

- **D-1** One `localStorage` key `lumen.v1`; the record validates against `data-model.schema.json` after every write.
- **D-2** Reload mid-set: the checked attempts are kept, and the set is shown as unfinished.
- **D-3** 61st session: the oldest session is dropped. Counters, marks, skill windows and misses are unchanged.
- **D-4** Migration fixture v1 → v(next) keeps every learner, counter, mark and attempt; the backup key holds the old raw string.
- **D-5** A corrupt record is kept under `lumen.v1.corrupt-<time>`, the app starts fresh, and Family shows a notice.
