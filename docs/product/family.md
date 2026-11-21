# Lumen Family view

Sources: `../SPEC.md` (Family, Home, Who it is for), `mastery.md`, `data-model.md`. **Proposal** marks a default where the spec is unclear.

The Family view is for the parent on the same device. It is locked behind a parent PIN (spec line 6, changed Nov 21 2026; it replaces press-and-hold). The PIN is asked every time Family opens. A wrong PIN goes back to the Student view. Add, edit and remove learner, the learner settings and the Paper answer key are all behind the same PIN. The details (4 digits, set at first run, salted hash, wrong-try delay, recovery code) are in `pin.md`; Daylan approved them on Nov 21 2026.

## 1. Recommendation: one sentence that names a skill

Inputs: the learner's grade path (`skills.json`, in `order`), the enabled operations, every skill's attempts (newest first) and mastered state (`SKILL_MASTERY`, `mastery.md` §2).

Definitions:
- **Candidates** = skills on the learner's grade path whose operation is turned on.
- **Recent accuracy** of a skill = correct ÷ attempts over its last 20 attempts.
- **Evidence** = at least 4 attempts.

Run the rules in order and stop at the first one that applies. Ties always go to the earlier skill on the path.

1. **No attempts yet** on any candidate → `Start with {skill}.` using the first candidate.
2. **Not holding**: the earliest candidate with evidence, not mastered, and recent accuracy below 80% → `Practice {skill} next: it is not holding yet ({c} of {n} right lately).`
3. **Next on the path**: the earliest candidate that is not mastered.
   - With fewer than 4 attempts → `Practice {skill} next: it is the next skill on the grade {g} path.`
   - With evidence (accuracy is then 80% or more) → `Keep practicing {skill}: it is close ({c} of {n} right lately).`
   - Exception: if its last 10 attempts are all right but not all within the time limit (so it is not mastered only because of time, `mastery.md` §2) → `Keep practicing {skill}: all right lately; {k} of the last 10 over time.`
4. **Everything mastered**: pick the candidate whose last attempt is oldest.
   - If the learner's sets are untimed → `Everything on the grade {g} path is mastered; try {skill} as a timed set.`
   - If timed → `Everything on the grade {g} path is mastered; keep {skill} fresh.`

`{skill}` is the skill's `name` exactly as in `skills.json`. `{g}` is `K` shown as "kindergarten", otherwise the number. The sentence is also a button that starts a set of that skill. The 80% line is a **Proposal**.

Examples (grade 3, all operations on):
- Nothing practiced → "Start with Add four-digit numbers."
- Add four-digit mastered; Subtract four-digit 9 of 15 (60%) → "Practice Subtract four-digit numbers next: it is not holding yet (9 of 15 right lately)."
- Add and Subtract mastered, Table of 6 has 2 attempts → "Practice Table of 6 next: it is the next skill on the grade 3 path."

Same input, same sentence: the rule uses no randomness and no clock other than the stored attempt times.

## 2. Accuracy by skill

- One row for every skill on the learner's grade path, in path order, including skills whose operation is off (labelled "off").
- Each row shows the skill name and then:
  - **Early** if the skill has fewer than 4 attempts. Not a judgment, and no bar.
  - Otherwise `{c} of {n} · {p}%` over the last 20 attempts (`p` rounded to the nearest whole number, halves up), and a thin bar.
  - Rows that are mastered (`SKILL_MASTERY`) also show **Mastered**, with a green bar.
  - A row whose last 10 attempts are all right but not all within the time limit shows a quiet second line, in plain ink: `All right; 3 of the last 10 over time.` It is a fact, like the accuracy count, not a warning: no colour and no icon. It is not shown on Home (the Home row stays name, line and bar).
- **Home path bar**: shown once a skill has at least 4 attempts, the same threshold as Early. It uses the same accuracy and the same green-when-mastered rule. **Proposal** (≥ 4, to match Early).

## 3. Last distinct misses

- The 10 most recent wrong attempts with distinct problem text, newest first. Each is written out the way the child saw it, with the skill name and the date: `5920 − 2662 · Subtract four-digit numbers · Sat 21 Nov`.
- Distinct means the same problem text appears once (its newest miss).
- A later correct answer does not remove a miss from this list; the list is a record, not a to-do. **Proposal.**
- **Practice these skills again** starts a set over the distinct skills in the list (`generator.md` §9.3), at the learner's set size and timed setting.
- Kept as its own list in the record, so it survives session pruning (`data-model.md`).

## 4. Recent sets

- The last 10 sets, newest first: local date and time (`Sat 21 Nov, 4:12 PM`), what was practiced (the skill name, `Start practice`, or `Misses`), score, and **Mastered**, **Fluent**, or nothing.
- Unfinished sets are listed as `Stopped at 5 of 12`, never as mastered. **Proposal.**

## 5. Streak, best run, marks

- Day streak, best correct run (`mastery.md` §4).
- The marks earned so far, by name, with the date each was earned. Marks not yet earned are not listed as goals. **Proposal:** a list of missing marks would turn them into a game.

## 6. Learners

Everything in this section is behind the PIN.


- **Add a learner**: runs the four Setup steps. Several learners live on one device. On first run, the parent sets the PIN (`pin.md` §3) before the first learner's Setup.
- **Edit a learner**: the same four steps, filled in. Saving can return to Home or start a set (spec).
- **Remove a learner**: (already behind the PIN) asks once, "Remove Maya and all of Maya's practice from this device?", with Remove and Cancel. It deletes that learner's data from the record and cannot be undone. Removing the last learner returns to Setup step 1.
- Changing a learner's grade keeps all past attempts. The path, accuracy table and recommendation then follow the new grade's skills; skills from other grades keep their history but are not shown.

## 7. PIN items inside Family

- **Change PIN**: asks for the current PIN, then the new one twice (`pin.md` §3).
- **Make a new recovery code**: shows a new code once; the old one stops working (`pin.md` §5).
- A calm line after wrong tries: "3 wrong PIN tries since you last opened Family." (`pin.md` §4).
