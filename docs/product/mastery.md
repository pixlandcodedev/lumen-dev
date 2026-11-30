# Lumen mastery, fluency, summary, marks, streaks

Sources: `../SPEC.md` (Mastery, Home, Family, Memory), `budgets.json`, `marks.json`. **Proposal** marks a default where the spec is unclear.

**First try only** (Decided by Daylan, Nov 21 2026; `marking.md` §8). Everything in this file (set mastery, fluency, median time, set score, skill mastery, best run, streaks, marks) uses the first attempt at each problem only. After "Not yet." the guided Walkthrough and the one retry are untimed, not stored, and change nothing here: a problem that was Not yet stays a miss even if the retry is Correct.

All dates are the device's **local calendar date** at the moment the attempt is checked, stored with the attempt as `YYYY-MM-DD` (`data-model.md`). A day changes at local midnight. A stored date is never recomputed later, so travel or a time-zone change does not rewrite history.

## 1. Set mastery

- A **finished set** is one where every problem was checked. A set the child leaves early is **unfinished**. Its attempts are kept (accuracy, misses, runs, trade and fact counts, practice days), but it cannot be mastered or fluent, does not count as "finished" for marks, and does not change Last score. **Proposal.**
- A finished set of `n` problems with `c` correct is **mastered** when `n ≥ 8` and `c / n ≥ 0.95`.
  - n = 8: needs 8/8. n = 12: needs 12/12 (11/12 = 91.7%). n = 20: needs 19/20 (95%); 18/20 is not mastered.
- **Untimed** sets master on accuracy alone.
- **Fluent** = a **timed**, mastered set whose median time ratio is within budget:
  - For each problem: `budget = baseSeconds + perColumnSeconds × max(0, maxColumns − 3)` from `budgets.json` for that problem's skill; `ratio = seconds / budget`.
  - Median of the ratios over all `n` problems (correct and wrong). For even `n` it is the mean of the two middle values. Fluent if median ≤ 1.0.
  - For a single-skill set this is the same as "median seconds ≤ that skill's budget".
- Budgets were approved by Daylan on Nov 21 2026 as starting guesses (`budgets.json`); they will be tuned from real attempt times.
- Set mastery and fluency are separate from skill mastery (§2).

Examples:
- Timed set of 12 of `g3.add.4d` (budget regroup: 12 + 4 × (5 − 3) = 20 s), 12/12 correct, median 18 s → **fluent**. Median 22 s → **mastered**, not fluent.
- Timed set of 8 of `g2.mul.t5` (fact, 4 s), 8/8, times 2.1, 2.4, 2.8, 3.0, 3.3, 3.9, 5.0, 9.2 → median 3.15 s → fluent.
- Timed set of 20 of `g4.mul.3d2d` (partial: 40 + 10 × 3 = 70 s), 19/20, median 75 s → mastered, not fluent.
- Untimed set of 12, 12/12 → mastered (never fluent: not timed).

## 2. Skill mastery (the Home path row and the Family table)

The spec defines mastery for sets (§1). A path row also shows "Mastered", so a skill needs its own rule. **Decided by Daylan, Nov 21 2026 (open question 11):** a skill is mastered when its last 10 attempts are all right **and each of those 10 is within its time limit**. The whole rule is one named parameter, `SKILL_MASTERY`. Everything else (Home, Family, the Start practice window in `generator.md` §9.2, the word-problem unlock in `word-problems-phase.md`) refers to "mastered (`SKILL_MASTERY`)" and never repeats the numbers.

```json
"SKILL_MASTERY": {
  "window": 10,
  "maxMisses": 0,
  "altWindow": null,
  "altMaxMisses": null,
  "withinTime": "each"
}
```

**How it is read.** Take the skill's own attempts, newest first, from every source (single-skill sets, Start practice, misses sets; Paper never counts).
- Fewer than `window` (10) attempts → **not mastered**.
- Otherwise look at the last `window` attempts. The skill is **mastered** when at most `maxMisses` (0) of them are wrong **and**, because `withinTime` is `"each"`, every one of them has `seconds ≤ limitSeconds`. `limitSeconds` is saved on the attempt when it is made, from that skill's budget at that time. Tuning `budgets.json` later changes new attempts only.
- Other values the parameter allows, so a later change is still one edit: `withinTime: "median"` (median of seconds ÷ budget over the window ≤ 1.0) or `false` (accuracy only); `altWindow`/`altMaxMisses` add a second, alternative window test (null = none).
- It is recomputed after every attempt, so a skill **can stop being mastered** when it stops holding: one wrong answer or one slow answer among the last 10 removes it until there are 10 good ones in a row again. The Family view says so plainly ("not holding").
- Fewer than 4 attempts: the row shows **Early** and no bar (`family.md` §2).

**Learners who practice untimed** (clock hidden). **Product decision**, Nov 21 2026: seconds are recorded on every attempt, timed or not (`marking.md` §1), so the same rule applies. Hiding the clock changes what the child sees, not the bar. An untimed learner's skill shows Mastered under exactly the same condition as a timed learner's.

**Storage.** `skillRecent` keeps the last 20 attempts per skill, each with `correct` and `seconds` (`data-model.md`), which covers the window of 10. If `window` ever goes above 20, `skillRecent` must grow with it.

**Kept separate from set mastery and fluency.** Skill mastery is not the same as §1:
- **Set mastered** (spec Mastery): a finished set of at least 8 at 95% or better (8/8, 12/12, 19/20). Untimed sets master on accuracy alone.
- **Set fluent**: a timed, mastered set whose **median** of seconds ÷ that attempt's own `limitSeconds` is 1.0 or less. The ratio is stored with the set and is not recomputed when budgets change.
- **Skill mastered** (this section): the skill's own last 10 attempts, all right and **each** within budget, timed or not.

A set can be mastered or fluent while a skill in it is not yet mastered (for example, the skill has fewer than 10 attempts), and the reverse. The summary after a set reports only set mastery and fluency; the path row and the Family table report only skill mastery.

## 3. The summary after a set

Shown after the last problem of a set. It contains, in this order:

1. **Score**: `11 of 12`.
2. **Median time**: in seconds to one decimal place, always shown (timed and untimed).
3. **Result**: `Mastered`, `Fluent` (timed sets only), or neither, said plainly ("Not mastered yet: 11 of 12; mastery needs 12 of 12.").
4. **Operations missed**: each operation with at least one miss and how many, in path order of operations (`Missed: subtraction 1, division 2`). "No misses." if none.
5. **New marks**: any marks earned by this set, by name. Nothing if none. No animation, sound or confetti.

## 4. Streak, best run, last score (Home and Family)

- A **practice day** is a local date with at least one checked attempt (any source except Paper).
- **Day streak** = the number of consecutive practice days ending today, or ending yesterday if today has no practice yet. Otherwise 0. Shown as "0 days" when 0, never hidden.
  - Practiced Mon, Tue, Wed; it is Thursday morning, nothing yet → 3. Friday with no Thursday practice → 0.
  - An attempt at 11:58 PM and one at 12:03 AM are on two different days.
- **Best correct run** = the longest run of consecutive correct attempts, in the order they were checked, across all sets of that learner. A wrong attempt ends the run. Kept as a counter (`bestRun`, plus `currentRun`), so it survives session pruning.
- **Last score** = the score of the most recent finished set (`11 / 12`). Shows "—" before the first one.

## 5. Marks

Exactly the seven in the spec, and no others. Each is earned **once per learner** and never taken away. **Proposal:** the spec calls them rare; earning one again would make them common. Marks are checked when a set ends, so new marks appear in that set's summary. Cumulative counts include attempts from unfinished sets.

| id | Name shown | Earned when |
|---|---|---|
| `first-set` | First finished set | The learner finishes a set for the first time. |
| `perfect-set` | A perfect set | A finished set has every problem correct (8/8, 12/12 or 20/20). |
| `fluent-set` | A fluent timed set | A finished set is fluent (§1). |
| `three-days` | Practice on three different days | The learner has 3 distinct practice days. They do not need to be in a row. |
| `five-days` | Practice on five different days | The learner has 5 distinct practice days. They do not need to be in a row. |
| `fifteen-trades` | Fifteen correct problems that needed a trade | 15 correct attempts with `neededTrade = true`, counted over all time. |
| `twenty-facts` | Twenty correct multiplication or division facts | 20 correct attempts with `isFact = true` and operation × or ÷, counted over all time. |

**What counts as a trade** (`neededTrade`), from the generator's column work (`generator.md` §4):
- Addition: any carry, including a carry into a new column (8 + 5, 6 + 4).
- Subtraction: any trade, including trades across a zero and trades caused by a blank decimal place (5 − 2.37).
- Multiplication: any carry in a product row or in the sum of partial products. Single-digit facts never count.
- Division: in long division, a non-zero remainder carried into the next digit after the first quotient digit. Division facts and remainder facts never count.
- Signed addition and subtraction (grades 7–8): the size addition or subtraction needed a trade. Using scratch boxes never changes this (`scratch.md`).

**What counts as a multiplication or division fact:** an attempt from a skill with `isFact: true` and operation `mul` or `div`. These are `g1.mul.within40`, the times-table skills (`g2.mul.t2` … `g3.mul.t9`), `g2.div.t2_3_4_5_10` and `g3.div.t6_7_8_9`. "Divide with a remainder" (`g3.div.remainder`) is not a fact. Addition and subtraction facts (K, grade 1) do not count toward this mark.

Machine-readable: `marks.json`.
