# Lumen wireframes, batch 1: Home and Practice

Source of truth: `../SPEC.md`. Tokens: `tokens.css`. Hi-fi: `mockups/`. Renders: `renders/`.
All names and numbers are **example data**. Skill names and lines are read from `../product/skills.json` by `build.py` at build time (fallback snapshot inside `build.py`), so they follow the skill map when it changes.

Hierarchy rule for every screen: one serif title, one green main action, everything else is ink on paper.
Green (`--green`) is used for the main action button and a mastered bar fill, and nowhere else.

---

## 1. Home (Student view)

### Phone (390)
```
┌──────────────────────────────────────┐
│ Lumen                [Student|Family]│  top bar, hairline under. Switch = 44px segmented
├──────────────────────────────────────┤
│                                      │
│ Good morning, Maya.                  │  H1 serif 36. Greeting by name
│ Grade 3 · Switch learner             │  ink-2, small. Several learners per device
│ ──────────────────────────────────── │
│  6 days    │  14          │ 11 / 12  │  stats: tabular sans 32, label caption ink-3
│ Day streak │ Best correct │ Last     │
│            │ run          │ score    │
│ ──────────────────────────────────── │
│ [████████ Start practice ██████████] │  GREEN, 52px, full width. Mixes ops that are on,
│ [          Paper set              ]  │  walks skills in order, then shuffles
│ All four operations · 12 · untimed · Change   ← current set settings, link to setup step 3–4
│                                      │
│ Grade 3 path                         │  H2 serif
│ The Singapore primary syllabus       │  required provenance line (not "official")
│ decides the order. Problems original.│
│ Mastered: last 10 right, each in time│  skill mastery (SKILL_MASTERY). Same rule when untimed.
│ ──────────────────────────────────── │
│ 1  Add four-digit numbers  Mastered ›│  row = one tap target (≥76px) → practice only this skill
│    Add numbers up to 9,999…          │  short line, ink-2
│    ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬ (green)         │  mastered bar: green fill
│ ──────────────────────────────────── │
│ 2  Subtract four-digit numbers 78% › │
│    ▬▬▬▬▬▬▬▬▬▬▬▬▬░░░ (ink-3)          │  in-progress bar: ink-3 on track
│ 3  Tables of 6, 7, 8 and 9     64% › │
│ 4  Multiply by one digit     Early › │  < 4 attempts → "Early", NO bar (not a judgment)
│ 5  Division with a remainder Early › │
│ 6  Long division by one digit Early ›│
└──────────────────────────────────────┘
```

### Laptop (≥1024)
Two columns inside a 1120px page: left 320–400px (greeting, stats, actions, set line), right flexible (path).
Path rows keep the same anatomy; bars cap at 320px so they read as thin marks, not progress meters.

### States
| Element | States |
|---|---|
| Path row | no evidence or <4 attempts → "Early", no bar · 4–9 attempts → % + ink-3 bar (not mastered) · last 10 all right and each at or under its time limit → "Mastered" + green bar (same rule when practice is untimed, because time is still recorded) · operation turned off → ink-3 caption "Not in Start practice", row still tappable |
| Stats | 0 streak shows "0 days"; never hidden, never celebrated |
| Switch | Student (default) / Family. Selected segment = ink fill, paper text |

---

## 2. Practice

### Phone (390), solving
```
┌──────────────────────────────────────┐
│ ← Home        5 of 12          ◷ 1:24│  progress count + 1 tick per problem (2px).
│            ▬▬▬▬▬▬░░░░░░              │  Clock: timed sets only, top-right, small, ink-2.
├──────────────────────────────────────┤  It lives in the top bar, never over the sheet.
│         FOUR-DIGIT ADDITION          │  eyebrow, caps caption ink-3
│                                      │
│              4   7   8   6           │  fixed-width cells: [sign][d][d][d][d][d]
│        +     2   3   5   7           │  sign in its own column, left
│        ─────────────────────         │  2px ink line under the stack
│         __  __  __  [▁]  3           │  answer slots. 3 typed in ones; cursor moved LEFT
│                                      │  to tens (paper-2 fill + 3px ink caret).
│   ┌────┐ ┌────┐ ┌────┐               │  leftmost slot = leading blank; left empty it
│   │ 1  │ │ 2  │ │ 3  │               │  counts as empty, not a wrong zero.
│   │ 4  │ │ 5  │ │ 6  │  on-screen keypad (56px keys, paper-2, NOT green)
│   │ 7  │ │ 8  │ │ 9  │
│   │    │ │ 0  │ │Erase│
│ [██████████ Check ██████████████]    │  GREEN main action
└──────────────────────────────────────┘
```

### Laptop (≥1024)
Sheet column (left, centered) + 340px side column (keypad, Check, keyboard hint:
"Type digits on your keyboard · Backspace erases · Enter checks"). Digits grow to 56px in 72×88 cells.

### Interaction
1. Cursor starts in the **ones** slot of the answer row.
2. Each digit fills the active slot and moves the cursor **one column left**.
3. **Erase** clears the slot to the right of the cursor and moves the cursor back right (undo of the last digit).
4. Tapping any slot moves the cursor there (each slot is a full ≥44px cell, its underline is inset).
5. Leading slots may stay blank. Blank = empty, never a zero.
6. Decimal add/subtract: the answer row's point is pre-printed in the point column; slots on either side.
7. Long multiplication: child fills ones product row, then tens product row (ones place pre-printed as a muted `0`), then the sum, each right-to-left.
8. Long division: quotient slots sit over the dividend columns and are typed **left to right**, highest place first (Daylan, Nov 21). The remainder is on its own row under the working, right-aligned to the dividend.
9. No hints, no per-digit feedback, no colour change while solving.
10. **Check** locks the sheet: slot underlines disappear, keypad and Check are removed, the verdict appears.

### Problem layouts (all on one column grid: `[sign] repeat(int, cell) [point] repeat(dec, cell)`, ≤ 6 digit columns)
```
(b) Grade 2, labels      (c) whole + decimal         (d) × two digits        (e) long division
 hundreds tens ones             4 8                       3 4 7                 2 1 _   R _
     5    0    3         +    6 . 7 5                 ×     2 8              4 ) 8 5 7
 −   2    6    8         ───────────────             ───────────               (bracket: curve +
 ──────────────              _ _ _ . _ 5               2 7 7 6                  vinculum over dividend)
     _   [_]   5         48 leaves tenths and         6 9 4 0   ← 0 printed, muted
 labels: grade ≤ 2,      hundredths blank; points    ───────────
 whole numbers only      share one column              _ _ [_] 1 6
```

### Locked states
```
 (f)  4 7 8 6                    (g)  5 9 2 0
    + 2 3 5 7                       − 2 6 6 2
    ─────────                       ─────────
      7 1 4 3                         3 3 4 2      ← answer kept exactly as typed
                                                     no wrong-column marking yet
      Correct.   (serif, ink)          Not yet.   (serif italic, ink-2; no red)
      🔒 Sheet locked                  Your answer stays on the sheet. Walk the
  [██ Next problem ██] (green)          columns to go through it one step at a time.
      Walk the columns (text link)     [██ Walk the columns ██] (green)
                                       [   Next problem      ] (outlined)
```
On laptop the verdict takes the keypad's place in the side column, so the sheet never moves.

### Accessibility notes
- All interactive targets ≥ 44×44 (checked programmatically on every render).
- Answer row has `aria-label="answer, typed from the ones place"`; verdict is `role="status"`.
- Digits use `tabular-nums lining-nums`; columns are enforced by grid cells, not by the font.
- Nothing depends on colour alone: mastered also reads "Mastered", Not yet is words.


---
---

# Batch 2

Pipeline: `python3 build.py && python3 render.py && python3 overview.py`.
`render.py` checks every page at **360, 390 and 1280**: no horizontal overflow, digit columns aligned to 0.5px,
every link/button/slot ≥ 44×44, AA contrast for every text node against its real background, at most one green
button per page and green otherwise only on mastered-bar fills. It also prints the paper set to Letter PDF/PNG.

## 3. Setup (4 steps) and Edit learner

```
┌──────────────────────────────────────┐
│ × Cancel        New learner          │  Edit: "× Close" + "Edit Maya"
├──────────────────────────────────────┤
│ STEP 2 OF 4                          │
│ ▬▬▬▬▬  ━━━━━  ─────  ─────           │  4-part stepper: done ink-3, current 3px ink, next rule-soft
│ Name   Grade  Operations  Set        │  Edit mode: every step is a 44px link (jump straight to any step)
│                                      │
│ Which grade is Maya in?              │  H1 serif, one question per step
│ K is the year before Primary 1…      │
│ [K][1][2][■3][4]                     │  9 grade chips (5 + 4 on phone, 9 in a row ≥640). Selected = ink fill
│ [5][6][7][8]                         │
│ ──────────────────────────────────── │
│ Grade 3 · Primary 3                  │  the one plain sentence for the chosen year,
│ Four-digit adding and subtracting…   │  read from skill-map.md "Setup sentence"
│ ──────────────────────────────────── │
│ [ Back ]  [████████ Next ████████]   │  Back secondary 1/3, Next green 2/3
└──────────────────────────────────────┘
```
- **Step 1, name**: one large serif text field, "Stays on this device. No account, no email." Back reads "Cancel".
- **Step 3, operations**: one row per operation the year teaches (sign, name, “n skills in this year”, switch). Kindergarten starts with + and − only. Grade 1 starts with +, − and ×; division is not offered (it does not appear, even as an off switch) and starts from grade 2. From grade 2, all four start on. Switch on = ink track; off = outlined. Caption reminds that every skill still shows on the path. Screens: `setup-3-operations.html` (grade 3, all four), `setup-3-g1.html` / `setup-4-edit-g1.html` / `home-g1.html` (Leo, grade 1, no ÷).
- **Step 4, set**: segmented 8 / 12 / 20; Untimed / Timed radio rows with one line each ("Mastered inside the time budget is called fluent").
- **Finish, new learner**: green **Save and start a set** (the spec's "then the child can start"), quiet "Save and go home".
- **Finish, edit**: green **Save and go home** (editing happens from the Family view), outlined "Save and start a set", quiet Back. The example shows the parent switching Maya to Timed.

## 4. Walkthrough (after a locked "Not yet.")

```
 SUBTRACT FOUR-DIGIT NUMBERS · WALKING THE COLUMNS
 Your answer: 3342 · Not yet.          ← child's answer stays visible, unmarked
                        ▬              ← 3px ink tick tops the active column
                   1   10              ← trade marks, ink-2, written only once revealed
             5  9  2̸  0̸               ← traded digits crossed through, ink-3
          −  2  6  6  2
          ─────────────░─              ░ = band: ink tint #e9e5dc behind the whole column
             _  _  _  8                ← worked answer fills one column per step
 Step 1 of 4 ▬───────
 ONES COLUMN
 Can you take 2 from 0?                ← ASK (serif). Primary = [Show]
 ──────────────────
 No. Trade 1 ten for 10 ones. The 2 tens become 1 ten, and the 0 ones become 10. Now 10 − 2 = 8.   ← REVEAL
 [ Back ] [████ Next step ████]        last step: primary becomes "Next problem"
          Next problem (quiet exit, any time)
```
- Order per problem: one step per column, right to left (subtraction 5920 − 2662: ones, tens, hundreds, thousands = 4 steps).
- Each step has two states: **asks** (question + Show) then **revealed** (answer text, marks drawn, worked digit written, Next step).
- Earlier marks stay as the band moves left (step 2: 9 → 8, 1 → 11, 11 − 6 = 5).
- **Partial product** (grade 4, 347 × 28): the band becomes a **row band** with a 3px ink left edge on the partial product being built; the multiplier digit in use (the 2 tens) gets a 3px underline. Reveal explains the placeholder 0 and the shift.
- **Sign** (grade 7, −52 + 18): band on the sign column; reveal states "different signs subtract the sizes; the larger size gives the sign" and writes "−" into the worked answer.
- Laptop: sheet left, step panel in the side column where the keypad was, so the sheet never moves between Practice, verdict and walkthrough.
- The clock is not shown during a walkthrough (the problem's time stopped at Check).
- No colour signals anywhere: the band is a tint and the tick is ink. Never green, never red.

## 5. Summary

```
 ADD FOUR-DIGIT NUMBERS · 12 PROBLEMS · TIMED
 Fluent.                                  ← status is the headline: Fluent. / Mastered. / Not yet mastered.
 Every problem right, and the median time was inside the 20-second budget.
 ┌─────────┬────────────┬──────────┐
 │ Score   │ Median time│ Status   │
 │ 12 / 12 │ 14 s       │ Fluent   │
 └─────────┴────────────┴──────────┘
 Missed      No operations missed.        ← or a row per operation: "− Subtraction · 2 missed", unmissed in ink-3
 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
              NEW MARK
         A fluent timed set               ← serif italic between two ink hairlines + date. No badge, icon, animation.
 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 [██████ Done ██████] [ Another set ]
```
- The budget shown comes from `product/budgets.json` (proposed defaults) + the skill's maxColumns.
- No new marks → the block is left out (not "0 marks").
- Not-mastered copy explains the **set** rule in plain words ("A set of 12 is mastered when every problem is right. This time, 10 of 12."). Set mastery is unchanged (n ≥ 8 and ≥ 95%).
- Skill Mastered on the Home path and in Family is a different rule (`SKILL_MASTERY`): last 10 attempts all right, and each at or under its time limit. Fewer than 10 is not mastered. The same rule holds for untimed learners, because time is still recorded.

## 6. Paper set

```
 screen only ─────────────────────────────────────────────
 ← Home                 (●) Answer key   [New page] [█Print█]
 The answer key is on. It prints at the bottom of the page.   (only when key on)
 ──────────────────────────────────────────────────────────
 ┌ page (#fbfaf7, hairline border on screen) ─────────────┐
 │ Lumen · Paper set                                       │
 │ Grade 3 · addition, subtraction, multiplication · 12    │
 │ Name ________   Date ________                           │
 │ ┌1────────┬2────────┬3────────┐   3 columns (laptop, print), 2 on phone
 │ │  4 5 8 6│  5 9 2 0│        7│   same column grid as Practice, smaller cells
 │ │+ 2 7 3 9│− 2 6 6 2│×       8│   room above for carries, 64px answer row
 │ │─────────│─────────│─────────│   + space below for working
 │ │
 │ └─────────┴─────────┴─────────┘ × 4 rows = 12 problems
 │ The Singapore primary syllabus decides the order. The problems are original.
 │ Answer key   1 7325   2 3258   3 56   4 1458   5 2082   6 54    ← only when the key is on; prints
 │              7 6443   8 3787   9 3703  10 63    11 7923  12 2278
 └─────────────────────────────────────────────────────────┘
```
- Problems use only the operations turned on (Maya: no division).
- `@media print`: white page, controls hidden, 3 × 4 grid on one Letter page. `render.py` checks: controls never print; key off prints no key; key on prints it; every element outside the key block has the same position in both prints; the pixel difference starts at the key block; each print is 1 page.
- **Decision (Daylan, Nov 21): the answer key prints when the adult turns it on.** Screen controls never print. With the key on, a small 6-column "Answer key" block prints at the bottom of the page under the provenance line, so the problems stay clean and the page stays one Letter sheet. The on-screen preview matches the print (the key block shows on screen too; no answers inside the problems).

## 7. Family view

```
 Lumen                              [Student|■Family]
 Maya                                                  ← H1 serif
 Grade 3 · 12 problems · untimed · division off · Edit learner · Switch learner
 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 NEXT
 Keep practicing *Subtract four-digit numbers*: all right lately; 3 of the last 10 over time.
 [████ Practice this skill ████]                       ← the one green button
 ───────────────────────────────────────────────────
 Accuracy by skill            │ Streak and best run   6 days · 14
  Mastered: last 10 right,    │ Last sets   date · set · score · Fluent / Mastered / Not yet mastered
  each in time. Early (<4),   │ Marks       serif italic name · date (earned only)
  % bar, "Not in Start…"      │ Learners on this device
 Last misses                  │  Maya · Grade 3 · this view    Edit  Remove
  5920 − 2662  (skill · date) │  Theo · Grade 2                Edit  Remove
  8003 − 4216 …               │  [ Add a learner ]
  [ Practice these skills again ]
```
- **Skill mastery** (caption under Accuracy by skill): “Mastered: last 10 right, each in time.” Fewer than 10 attempts is not mastered. The same rule applies when practice is untimed, because time is still recorded. Fewer than four tries still reads “Early”, not a judgment.
- **All right, over time** (family.md F-1): a skill whose last 10 are all right but not all in time is not mastered. In Family only, that row gets a quiet second line in ink-2, no colour and no icon: “All right; 3 of the last 10 over time.” The matching recommendation is “Keep practicing {skill}: all right lately; {k} of the last 10 over time.” This line is never shown on Home.
- Phone: one column in the order rec → accuracy → misses → streak → sets → marks → learners.
- **Remove**: inline confirm under that learner's row, 1.5px ink border: "Remove Theo from this device? This deletes Theo's sets, streak and marks here. It cannot be undone." [Keep Theo] (outlined) [Remove Theo] (**solid ink**, the only use of the danger style). No red, no warning icon, no modal scrim.

## 8. Student / Family switch and learner switcher

- Switch: 44px segmented control in the top bar on Home and Family. Selected segment = ink fill + paper text; focus = 2px ink ring. Opens on Student. **Family goes through the family PIN screen** (Batch 2c); Family → Student is instant and locks Family again.
- Learner switcher: "Switch learner ▾" under the greeting opens an inline panel (no overlay): "Who is practicing?", one 52px row per learner with grade, current learner ticked, caption "Add or remove learners in the Family view." (Adding/removing lives in Family, per the spec.)
- `states.html` shows every control state side by side (switch, learner menu, toggles, segmented, chips, buttons including danger).

## Batch 2 open questions

1. ~~Long-division layout vs the skill map.~~ **Answered.** The remainder sits on its own row under the bracket (batch 2b) and moves down as working pairs are added. Working starts as one empty multiply/subtract pair under the dividend, in the same cells the Walkthrough uses, adding no width. A new pair appears as the child fills the last row, up to one pair per dividend digit, so the row count does not reveal the quotient length. The quotient cursor starts in the leftmost slot (`practice-e`, `practice-h`, `practice-v`, `practice-w`, `walk-div-work.html`).
2. ~~Paper answer key printing~~ **Answered (Daylan, Nov 21): prints when turned on.**
3. ~~Family view and children~~ **Answered (Daylan, Nov 21): Family sits behind a 4-digit family PIN.** See Batch 2c.
4. ~~Signed answers in grade 7–8 practice.~~ **Answered (Product).** A “−” key in the keypad’s empty bottom-left cell, shown only on signed skills, toggles the answer’s sign cell.

---

# Batch 2b (agreed with Product & Curriculum)

Width rule (skill-map.md, acceptance A-0.2): **≤ 6 cells, counting the operator or division bracket and any sign cells; the decimal point is a narrow column that is not a cell.**

## Long division: remainder row
```
            _  4 [_]          ← quotient slots over the dividend (left to right, as before)
   1  4 ) 6  8  4
   Remainder  __ __           ← own row under the bracket, label in ink-2, boxes right-aligned to the dividend
```
- One box when the divisor is 1 digit, two when it is 11–19. Shown on every problem of a skill whose `needsRemainder` is required or mixed (P-6).
- The remainder never adds width: 684 ÷ 14 = 2 + 1 + 3 = 6 cells (`practice-h-long-division-2d.html`).
- Supersedes batch 1's "R" box beside the quotient. Working rows appear in the Walkthrough only (`product/scratch.md`).

## Integers (grades 7–8): sign cells
```
   [op][sign][d][d][d][d]
          −      9  9  9
     +    −      9  9  9
   ───────────────────────
        ┄┄┄  [_] 9  9  8      ← answer sign cell (dashed underline) starts blank = positive (P-12)
   keypad bottom-left:  [ − ]  1 2 3 … 0 Erase      ← signed skills only; the key toggles the answer’s sign cell
```
- Every number has its own sign cell in addition to the operator cell; the sign stays in that column even when the number is shorter.
- Widest case −999 + (−999) = −1998: 1 + 1 + 4 = 6 cells (`practice-i-integers.html`).
- `walk-int-sign.html` uses the same grid: the band marks the sign column, and the reveal writes "−" into the answer's sign cell.


---

# Batch 2c (Daylan's answers, Nov 21)

## Paper answer key prints when on
See §6. Key block at the page bottom; controls never print; one Letter page either way.

## Parent PIN (follows `product/pin.md`; Q13–16 approved by Daylan, Nov 21 2026)
The PIN is a local gate on one shared device, not a login: no account, no server, nothing leaves the browser.

**Behind the PIN:** the whole Family view; add, edit and remove a learner, and any learner setting (Home's "Change" link asks for the PIN); turning the Paper answer key **on**; Change PIN and Make a new recovery code.
**Not behind it:** Home, Start practice, path rows, Paper without the key, switching learners on Home.

```
 × Back to Student        Family
 Enter the parent PIN                     ← serif H1
 The Family view is for grown-ups.
     [●]  [ ]  [ ]  [ ]                    ← 4 boxes: filled = ink dot, next = ink caret
   [1][2][3] / [4][5][6] / [7][8][9] / [ ][0][Erase]   ← same keypad as Practice; no green on PIN entry
          Forgot PIN?
```
- **First run** (no Skip): Set a parent PIN (1 of 3) → Enter the PIN again (2 of 3) → Recovery code (3 of 3) → Setup step 1. The fourth digit moves on by itself. 1234, 0000 and all-same digits get one line, "Easy to guess.", and are still allowed. A record without a PIN shows "Set a parent PIN" the first time Family is opened.
- **Asked every time** Family opens: from the switch, Home's "Change" link and the Paper key toggle.
- **Right PIN:** Family opens. If there were wrong tries since the last open, Family shows one calm line at the top, once: "3 wrong PIN tries since you last opened Family."
- **Wrong PIN:** back to the **Student view** with a quiet notice line under the top bar: "That PIN is not right." (`home-pin-wrong.html`). Nothing from Family is shown. This replaces the earlier in-place "Not yet." state.
- **Wait:** the first 5 wrong tries in a row have no wait. After that, each try waits 30 seconds: the PIN screen reads "Try again in 30 seconds." and the keypad is disabled (keys in ink-3). A reload does not skip the wait. A right PIN or recovery code resets the count.
- **Relock:** Family locks again on switching to Student, **on reload or reopening the app, and after 5 minutes with the page hidden or idle**. There is no visible timer; the next tap on Family simply asks for the PIN again.
- **Paper answer key:** tapping the off toggle opens "Enter the parent PIN / to turn the answer key on" (`pin-key.html`). Right PIN → back to Paper with the key on (`paper-key.html`). Wrong PIN → "That PIN is not right." and the key stays off. Turning the key off needs no PIN. The toggle shows "· parent PIN" while off.
- **Change PIN** (Family → Parent PIN): current PIN → new PIN twice. The recovery code stays the same.
- **Remove a learner** confirm text follows family.md: "Remove Theo and all of Theo's practice from this device?" with [Cancel] and [Remove] (solid ink).

## Recovery code (pin.md §5, approved)
```
 Your recovery code
 Write this down and keep it away from the child. It is the only way to reset the PIN without losing progress.
     K 7 Q F – 3 M X R                     ← 8 characters, two groups of four, one fixed cell each
 This code is shown only now.
 [████ I have written it down ████]       ← green; required to continue → Setup step 1
 [        Print this code        ]        ← prints only the code and the sentence above
```
- Alphabet `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (no 0, O, 1, I, L). Shown once: at PIN setup, after a reset, and from "Make a new recovery code" in Family (the old code stops working).
- **Forgot PIN?** → Enter the recovery code (device keyboard; lower case and a missing dash are accepted) → Set a new parent PIN (twice) → a new code is shown once. Learners, progress and marks are kept.
- Wrong code: "That code is not right." Nothing changes. Wrong codes count toward the same 30-second wait.
- **Last resort**, stated plainly on the recovery screen and in Family: clearing this site's data in the browser settings removes Lumen's whole record, so all progress for every learner is lost.
- Fits at 360px: 8 cells of 36px plus the dash = 312px.

Screens: `pin-set.html`, `pin-set-confirm.html`, `pin-recovery-code.html`, `pin-enter.html`, `home-pin-wrong.html`, `pin-enter-wait.html`, `pin-key.html`, `pin-recover.html`, `pin-recover-new.html`, `pin-change.html`, plus the tries line and Parent PIN section in `family.html`.
The press-and-hold gate was dropped in favour of the PIN.

### Notes for Product
- `acceptance.md` C-3/C-4/C-5 still use 12-character example codes (`K7QF-3MXR-9TWD`), while pin.md §5 and C-1 say 8 characters. The mockups follow pin.md.
- pin.md §4's rationale ("guessing 10,000 PINs at one a minute would take about a week") assumes one try a minute, but the rule is 30 seconds (that is about 3.5 days). The behaviour is unaffected; only the sentence is off.


---

# Batch 3 (scratch boxes, integer subtraction, child-placed decimal point)

Source: `../SPEC.md` (Daylan’s Nov 21 answers), `../product/scratch.md` (agreed by Product and Design), `../product/marking.md` §4, `../product/generator.md` §9.2. Product has also agreed the grade 7–8 “−” key, keyboard Up/Down into scratch, Erase clearing a focused box and returning to the answer cursor, Walkthrough hiding and restoring the child’s notes, Paper boxes staying blank, the `--rule` outline, and no time-budget bump for the scratch row (budgets are approved starting guesses, to be tuned from data).

## Scratch boxes (`product/scratch.md`)

The idea is the pencil marks a child makes above the columns on paper, and nothing more. They are notes, not answers.

```
        [ ]  [1]  [ ]  [ ]     ← one small box over each digit cell (ink-2, rule outline)
           4   7   8   6       ← 4786 + 2357, mid-entry
        +  2   3   5   7
        ─────────────────
           _   _   _  [3]
```

- **One row**, just above the top number (after place labels, when those are shown). One box over each digit cell, including a leading empty answer column (where a carry out would be written). No box over the operator or the sign cell.
- **Which skills:** 64 of 83 skills get a carry/trade row: every +, − or × skill that is not a fact and is not `needsTrade: never`. No carry boxes on single-digit facts or on `g1.add.2d1d` / `g1.sub.2d1d`. Long division uses a **working grid under the bracket**, not a carry row above the top number.
- **+ and × boxes** hold one digit. **− boxes** hold up to two digits (so 10 or 13 fits). Carries are always a single digit.
- **2-digit × 2-digit:** two rows. One carry row above the top number is reused (erase and rewrite) for each partial product. A **sum carry row** sits just above the sum line for adding the partials (`practice-d-long-multiplication.html`, `walk-mul-partial.html`).
- **Long division:** working starts as **one** empty multiply/subtract pair under the dividend, in the same cells the Walkthrough uses, adding no width (684 ÷ 14 stays 2 + 1 + 3 = 6; 5738 ÷ 6 stays 1 + 1 + 4 = 6). A new pair appears as the child fills the last row, up to one pair per dividend digit, so the row count does not reveal the quotient length (SC-17). The problem stays anchored at the top; new rows and the remainder grow downward. The quotient cursor starts in the leftmost slot. Working is never marked. Walkthrough fills the real steps as plain digits (`walk-div-work.html`).
- **Never marked, never required, not stored.** Only the answer row gets “Correct.” or “Not yet.” Next problem (and a mid-problem reload) starts with an empty row.
- **Input.** The cursor never enters a box on its own. Tap a box to focus it (same paper-2 fill, ink outline and caret as an answer slot). The keypad types into that box. Focus returns to the answer slot where the cursor was — shown as a held underline while the box is focused — when the box is full (one digit for +/×, two for −) or when the child taps any answer slot. On a keyboard, Up moves into the scratch box over the current column and Down returns. Erase clears that box, then focus returns to the answer cursor.
- **Walkthrough:** the child’s own notes are hidden while it runs. At each reveal the Walkthrough writes the right carry or traded digit into the box over that column. Leaving the Walkthrough shows the child’s notes again. The two are never compared.
- **Paper:** blank, light boxes above each +/−/× problem that gets them. Facts (7 × 8) print none. Long-division problems print a light working grid of one pair per dividend digit (5738 ÷ 6 has four blank pairs even with the key on; a remainder fact such as 47 ÷ 6 prints none). The boxes and the working stay blank; the answer key never fills them. Because the grid is tall, a long-division paper set uses fewer than 12 problems so it still fits one Letter page with and without the key (`paper-div.html`, `paper-div-key.html`).
- **Contrast.** The visible box outline is `--rule` (3.20:1 vs paper), not `--rule-soft` (1.45:1), so the boxes meet WCAG 1.4.11 as UI components. Product agreed the `--rule` outline is fine. Scratch digits are `--ink-2` (8.32:1).
- **Time limits:** no extra bump for the scratch row. Daylan approved the budgets as starting guesses (Nov 21 2026); they will be tuned from real data (`scratch.md` SC-12).

Screens: `practice-a-addition.html` (empty), `practice-j-carry.html` (one carry written), `practice-k-scratch-focus.html` (box focused, answer slot held), `practice-b-subtraction-g2.html` (503 − 268 with 4, 9, 13), `practice-n-trade-zero.html` (4003 − 1768 through zeros), `practice-d-long-multiplication.html` (358 × 47, carry row + sum carry row), `practice-f-correct.html` (locked, carries kept, not marked), `practice-r-int-add.html` (−52 + 18), `practice-e-long-division.html` / `practice-h-long-division-2d.html` / `practice-v-div-1pair.html` (start, one pair, leftmost cursor), `practice-w-div-3pairs.html` (three pairs filled, fourth empty), `walk-sub-1-ask.html` / `walk-sub-1-reveal.html` / `walk-sub-2-reveal.html`, `walk-div-work.html`, `paper.html`, `paper-div.html`.

## Integer subtraction (grades 7–8)

Uses the existing sign-cell grid. Daylan added 15 − (−8). Product’s skill is `g7.sub.int.neg`.

```
   [op][sign][d][d]
            1  5
     −    −    8
   ──────────────
          [_]  3
```

- 15 − (−8) = 23: operator + sign + 2 digits = **4 cells**.
- −23 − (−47) = 24: also **4 cells** (`practice-m-int-sub-neg.html`).
- Widest is 999 − (−999) = 1998: operator 1 + sign 1 + digits 4 = **6 cells** (`practice-u-int-sub-wide.html`). The cap does not need adjusting.
- The “−” key in the keypad’s bottom-left cell, shown only on signed skills, toggles the answer’s sign cell.

## Decimal × digit: the child places the point (Daylan, Q9)

For **decimal × one digit only** (e.g. 4.35 × 6 = 26.10). Decimal add/subtract still have a pre-printed point in the point column.

```
   [sign][d][d][d][d]     point slots live in the 0-width gaps; they add no width
              4 . 3  5
           ×         6
           ─────────────
           _  6  .  1  0     ← typed ones-first: 0, 1, “.”, 6, 2
   keypad:  [ . ] 0  Erase
```

- A “.” key sits in the keypad’s empty bottom-left cell (the same slot the signed “−” key uses on integer skills).
- The answer row has a narrow point slot **after every digit cell**, including a trailing slot after the ones, so a bare “26.” can be shown. Each slot is a 0-width grid track, 44×44 tap target overlapping the neighbouring cells. No extra column, no added width.
- Typing is still ones-first. Pressing “.” puts the point just left of the digits typed so far. Tapping a gap moves it. Erase works in reverse of entry: it removes the point before the digit next to it (after 0, 1, “.”, 6, 2 the erases are 2, then 6, then the point, then 1, then 0). The point is always shown as entered.
- Accepted answers are the exact product with no more decimal places than the factor (D). 26.1 and 26.10 are both “Correct.” A bare trailing point (26.) is “Not yet.” More than D places (26.100) is “Not yet.” 261 (the digits without a point, a different value) is “Not yet.”
- **6-cell cap:** 4.35 × 6 uses operator + 4 digits = 5 cells. The widest skill case, 99.99 × 9 = 899.91, is operator + 5 digits = 6. The point in the gap does not add a cell.
- Walkthrough (`walk-dec-places.html`): “4.35 has two digits after the point. How many should the product have?” Reveal: at most two — 26.1 and 26.10 are accepted; 2.610 and 26. are not.

Screens: `practice-o-dec-mul.html` (before the point), `practice-p-dec-mul-point.html` (point placed), `practice-q-dec-mul-correct.html` (26.10, Correct.), `practice-s-dec-26-1.html` (26.1, Correct.), `practice-t-dec-bare.html` (26., Not yet.), `walk-dec-places.html`.

## Partial products must all be right (Daylan, Q10)

On two-digit multiplication, **both partial-product rows and the sum** must be right. A correct sum with a wrong partial is “Not yet.”

## Grade 1 has no division

SPEC Setup step 3 and generator.md §9.2: grade 1 starts with +, − and ×. Division is not offered and does not appear on the operations step, even as an off switch. The grade 1 Home path has the seven grade 1 skills and no division (`setup-3-g1.html`, `setup-4-edit-g1.html`, `home-g1.html`). Kindergarten remains + and − only. From grade 2, all four start on.

## Open questions still pending

- Q17–18, if Daylan has not yet answered them.
- Design note, not a Product question: SC-2 describes “4 boxes over 4786”; the mockups also keep a fifth box over the leading empty answer column (the carry out). scratch.md SC-2 is unchanged and does not settle the leading box.
