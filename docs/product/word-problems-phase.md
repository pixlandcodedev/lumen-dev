# Word problems: a later phase (not first-build scope)

Status: **the unlock rule (§1) is decided** by Daylan on Nov 21 2026 (open questions 17 and 18; SPEC.md Change log): per learner and operation, 80% of that grade's fact skills mastered, grades 2–8 only. **§2 and §3 are still Product proposals.** Nothing here is designed or built, and it is not part of the first build; the word-problem design needs Daylan's approval before any design or build work.

Spec Change log, Nov 21 2026: word problems are added only after a learner has mostly mastered the math facts for their level. Math facts come first and stay the core.

## 1. Unlock rule (decided Nov 21 2026; deterministic, uses existing definitions)

Per learner, per operation, from the learner's current grade in `skills.json`:

1. **The level's facts for operation `o`**: `F` = that grade's skills with `op = o` and `isFact: true`. If the grade has none for `o` (grade 2 and 3 + and −, all of grades 4–8), `F` = all of that grade's skills with `op = o`.
2. **Unlocked for `o`** when at least `ceil(0.8 × |F|)` skills in `F` are mastered, using the skill-mastery rule `SKILL_MASTERY` in `mastery.md` §2 (last 10 attempts all right, each within its time limit). "Mostly" = 80%.
   - Grade 2 × (5 tables): 4 of 5. Grade 3 × (4 tables): 4 of 4. Grade 2 ÷ (one fact skill): 1 of 1. Grade 4 + (3 skills): 3 of 3.
3. **Grades 2–8 only; not offered in kindergarten or grade 1** (decided, open question 18): reading load, and the spec allows no sound for reading aloud.
4. **Once unlocked, it stays unlocked** for that grade and operation, so a bad day does not take the feature away. A grade change re-runs the rule for the new grade.
5. **Facts stay the core:**
   - Word problems take at most 2 slots of a Start practice set, and only for unlocked operations.
   - They never appear when the recommendation's rule 2 ("not holding") applies.
   - The Family recommendation never names a word-problem skill while any fact skill of that grade is not mastered.

Example: a grade 3 learner with Table of 6, 7, 8 and 9 mastered and Divide by 6, 7, 8, 9 not yet mastered gets × word problems, but no ÷ word problems.

## 2. What a word problem would be

- **One step, one operation**, using the numbers of an unlocked skill drawn by the same generator with the same constraints, self-check and width rule. The child's column answer is marked by `marking.md` unchanged.
- **Flow:** read a short problem (at most 2 sentences, about 25 words) → choose the operation (+ − × ÷) → the app stacks the numbers in columns → solve as usual. Choosing the operation is the new skill. A wrong choice is "Not yet." and the Walkthrough explains why that operation fits.
- **Text is generated on the device from original templates** with slots for names, objects and the drawn numbers, e.g. "{name} packs {a} boxes with {b} pencils in each. How many pencils are there?" Plain objects and counts only, from a fixed name list and object list. No item bank of finished problems, no AI call, no external site. No template is copied from a textbook or exam.
- **Each template states its operation and the skills it fits.** "{a} in each of {b} boxes" fits × skills only. A template is used only with a skill of its operation.
- Stored like any attempt, with skill ids of a new form (`g3.mul.word`), so accuracy, Early, marks and streaks work unchanged. `isFact` is false. Whether a word problem counts toward the trade mark follows the column work.

## 3. What stays out

- Multi-step problems, bar models, fractions, ratio, percentage, geometry, and units of measurement (length, mass, volume, time). Money stays out too. **Proposal:** money brings in decimals-as-cents and units.
- Read-aloud audio (the spec allows no sounds).
- Adaptive wording or difficulty inside a skill.
- Anything in the first build: no templates, no UI, no data fields until Daylan approves and the spec is updated.
