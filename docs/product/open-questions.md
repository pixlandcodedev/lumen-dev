# Lumen: open questions for Daylan

All questions are decided (Nov 21 2026). New questions, if any come up, go under Open with a proposed default.

## Decided by Daylan (Nov 21 2026, spec Change log)

- **(a)** The Paper answer key prints when the adult turns it on. Screen controls never print. Done in `generator.md` §9.4 and `acceptance.md` R-2 to R-5.
- **(b)** The Family side is locked behind a parent PIN, replacing press-and-hold. Done in `family.md`, `data-model.md`, `data-model.schema.json` and `acceptance.md` §9 and §9a. The details were questions 13–16, now decided below.
- **(c)** Word problems are a later phase, only after a learner has mostly mastered the facts for their level, and not in the first build. The unlock rule and design are questions 17–18; `word-problems-phase.md` is a proposal only.

### Questions 1–8 (answered Nov 21 2026 in the Lumen Studio chat)

1. **Kindergarten and 0. Decided: yes.** 0 can be a number (6 + 0, 8 − 0) and the difference (7 − 7). Sums 1–10, differences 0–10. `skills.json` already did this; the syllabus notes now say it is decided.
2. **Grade 1 division. Decided: no division in grade 1.** `g1.div.within20` is removed. Setup does not offer ÷ for grade 1, and the schema rejects a grade-1 learner with ÷ on. Division starts in grade 2 (`g2.div.t2_3_4_5_10`).
3. **Grade 4 thousandths. Decided by default** (left unanswered): addition and subtraction only, as their own skills after hundredths, whole parts under 10.
4. **Decimal multiplication. Decided by default** (left unanswered): decimal (up to 2 places) × a one-digit whole number 2–9, grades 4–8. No decimal × decimal, no decimal division.
5. **Grade 4 two-digit divisor. Decided by default** (left unanswered): one separate last skill in grade 4 and in the grade 5–8 reviews, a 3-digit number ÷ 11–19, about half with a remainder.
6. **Grades 7–8 integer subtraction. Decided: yes.** Five new skills after integer addition: `g7.sub.int.neg`, `g7.sub.int.any`, `g7.sub.int.any3d`, `g8.sub.int.neg3d`, `g8.sub.int.any3d`. Same layout and 6-cell cap as integer addition.
7. **Quotient direction. Decided: left to right**, highest place first. The one exception to ones-first entry (`marking.md` §1 and "Division entry"). The remainder row is unchanged.
8. **Scratch boxes. Decided: yes**, for carries and trades. How they work is in `scratch.md` (agreed with Design, including long division working cells); Design draws them. One point is flagged for Daylan only if he wants a change: no time-limit bump.

### Questions 9, 10 and 12–16 (answered Nov 21 2026)

9. **In decimal × digit, does the child place the decimal point? Decided: yes.** Tapping `.` places the point just left of the digits typed so far; tapping a gap between cells moves it. Any answer with the right value and at most as many decimal places as the decimal factor is correct: 2.5 × 4 accepts `10` and `10.0`; 4.35 × 6 accepts `26.1` and `26.10`. A bare trailing point (`10.`) is Not yet. The leading 0 is optional: 0.15 × 4 accepts `0.6`, `.6`, `0.60`. Done in `marking.md` §4 and `acceptance.md` P-14, M-11 to M-15.
10. **Two-digit multiplication rows. Decided (the default): all three rows must be right** for "Correct." (282, 1410 and 1692 for 47 × 36). Done in `marking.md` §3 and `acceptance.md` M-5.
12. **Start practice order. Decided: one pass in path order first, then shuffle.** The set opens with one problem from each skill in the practice window, in path order (operations in Setup order + − × ÷, then skill order). The remaining slots are drawn as before and shuffled. Done in `generator.md` §9.2 and `acceptance.md` H-5, H-9, H-10.
13. **Parent PIN. Decided (the default):** 4 digits, set by the parent on first run before the first learner's setup, entered twice, no skip. Asked every time Family opens; changed from inside Family with the current PIN. `pin.md` §2–§4.
14. **Wrong PIN. Decided (the default):** a wrong PIN goes back to the Student view. The first 5 wrong tries in a row have no wait; after that each try waits 30 seconds, and the wait survives a reload. Family shows the number of wrong tries since it was last opened. Family relocks on switching to Student, on reload, and after 5 minutes hidden or idle. `pin.md` §4.
15. **Forgotten PIN. Decided (the default):** an 8-character recovery code shown once when the PIN is set, stored only as a salted hash, reset keeps progress, then a new code is issued. If both are lost, clearing site data is the only way back and deletes all progress. `pin.md` §5.
16. **Paper answer key. Decided (the default): turning it on needs the PIN**; turning it off does not. `pin.md` §1, `acceptance.md` R-2.

### Questions 11, 17, 18 and the time limits (answered Nov 21 2026)

11. **Skill mastery. Decided:** a skill shows Mastered when its last 10 attempts are all right **and each** of them is within its time limit (seconds ≤ budget). Fewer than 10 attempts is not mastered. Recomputed every time, so it can be lost. `SKILL_MASTERY` in `mastery.md` §2. **Product decision** on top: untimed learners use the same rule, because seconds are always recorded; hiding the clock changes what the child sees, not the bar.
17. **Word-problem unlock. Decided (the default):** per learner and operation, at least 80% (rounded up) of that grade's fact skills for that operation are mastered (all that grade's skills for the operation where it has no fact skills). Once unlocked it stays unlocked for that grade. `word-problems-phase.md` §1.
18. **Word-problem grades. Decided (the default):** grades 2–8 only.
- **Time limits. Approved** as starting guesses (`budgets.json` unchanged), still to be tuned from real attempt times.

### Guided Walkthrough and retry (Nov 21 2026, 3:44 PM MT, Lumen Studio room)

- **Decided by Daylan:** after a wrong answer, "the child types each step in the Walkthrough, then retries the same problem." Product decisions on the details, also Nov 21 2026: "Work through it" is the main action after Not yet, and a quiet "Next problem" is always there. Nudge on the first miss at a step, show the step on the second miss. One retry only, with no clock and no hints, and no retry after a skip. Only the first try counts for everything. Retries are not stored. After "Correct." the Walkthrough stays tap-to-reveal. Paper is unchanged. Rules: `marking.md` §8; tests: `acceptance.md` W-10 to W-29.

## Open

None. Every question so far is decided. The word-problem design itself (`word-problems-phase.md` §2–§3) is still a proposal for the later phase, not a question for the first build.

## Spec inconsistencies (all resolved)

- **Grade 1 operations.** Resolved Nov 21 2026: Jarvis updated SPEC.md Setup step 3 to match (grade 1 starts with +, − and ×; all four from grade 2).
- **Word problems** (resolved): Curriculum line 13 now says word problems come only in a later phase, which matches Do not build and the Change log.

## Conflicts to settle inside the team (not for Daylan)

- **Remainder position.** Design puts `r _` after the quotient. For 684 ÷ 14 that is 2 + bracket + 3 + `r` + 2 = 9 cells, past the 6-column cap. Product puts the remainder on its own row under the working (`generator.md` §3). Design to update the long-division wireframe.
- **Sign column.** Design's grid has one `[sign]` cell, used for the operator. Integer problems (addition and, since Nov 21 2026, subtraction) need both the operator (`+` or `−`) and each number's sign: −999 + (−999) = −1998 is gutter + sign + 4 digits = 6 cells. Design to add a sign cell for grades 7–8 only.
- **Path row for an operation that is off.** Design left the label open. Product says the row is still listed, labelled "off", and can still be tapped to practice.
- **Decimal entry start.** The spec says "types from the ones place". For decimals, product starts the cursor at the rightmost place (hundredths in 45.15), which is the same rule read for decimals.
- **Skill data change.** Kindergarten add/subtract are now `needsTrade: mixed`, not `never`: 6 + 4 = 10 and 10 − 3 carry or trade in columns, and leaving them out had removed every make-ten problem. `skills.json` and `skill-map.md` are regenerated and validated.
