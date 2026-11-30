# Lumen — product spec (from Daylan, Nov 21 2026). Source of truth; do not drift from it.

Build a local web app called Lumen. It is a quiet column-arithmetic practice tool for one family, kindergarten through grade 8. No accounts, no server, no game. Progress stays in the browser. (A native iOS app may follow later.)

## Who it is for
A child practices. A parent looks at the same device and sees what is holding and what is not. Several learners can live on one device. A Student / Family switch separates the two views. The Family side is locked behind a parent PIN so the child cannot get into it. (Changed Nov 21 2026 by Daylan; replaces the press-and-hold gate.)

## Look
A paper worksheet, not an app store game. Warm paper background #f3f1ec, near-black ink #1c1a16, one deep green #0f6b5c for the main action and for a mastered bar. Serif for titles, a plain sans for the digits. Large type. Lots of quiet space. No points, levels, sounds, mascots, confetti, or cartoons. Streaks and a few rare marks are allowed. It must work on a phone and on a laptop. Digits in a problem must line up in columns. Nothing may overflow the screen.

## Curriculum
Follow the Singapore primary mathematics syllabus, number strand, 2021, mapped onto US grades. Kindergarten is the year before Primary 1. Grades 7 and 8 are the start of secondary.
This app does the four operations in columns. Do not build bar models, fractions, ratio, percentage, geometry, or measurement. Word problems come only in a later phase, after the facts are mostly mastered (see the change log). Do not claim the app is an official Singapore program. Say that the syllabus decides the order and the problems are original.
Problems are generated on the device when a set starts. No item bank, no external math site, no AI call. Store numbers as integers plus a decimal scale so tenths and hundredths line up exactly. After building a problem, check that the stacked answer matches the real result, including partial products and remainders. If a draw is too wide for the screen or does not check out, throw it away and draw again. Cap a problem at about six place columns so it still fits on a phone.

The path, in this order:
- Kindergarten: add and subtract within 10.
- Grade 1, Primary 1: add and subtract within 20, a two-digit number plus or minus a one, add and subtract within 100 with regrouping, multiply with the product inside 40. No division in grade 1 (changed Nov 21 2026 by Daylan).
- Grade 2, Primary 2: add and subtract within 1,000, including across a zero. Multiplication tables of 2, 3, 4, 5, and 10 only, through 10. Division by those same numbers.
- Grade 3, Primary 3: four-digit addition and subtraction. Tables of 6, 7, 8, and 9. Multiply a longer number by one digit. Division with a remainder. Long division by a one-digit divisor.
- Grade 4, Primary 4: five-digit whole numbers. Add, subtract, and multiply decimals, including tenths, hundredths, and some thousandths. Long multiplication by two digits, shown as partial products. Long division, sometimes by a two-digit divisor.
- Grade 5, Primary 5: the same operations, held. Five-digit whole numbers, decimals, long multiplication, long division.
- Grade 6, Primary 6: decimals, long multiplication, long division. This is the number work later topics assume.
- Grades 7 and 8, Secondary 1–2: add integers first. Same signs add, different signs subtract, and the child chooses the sign of the result. Then subtract integers, such as 15 − (−8) (added Nov 21 2026 by Daylan). Then review decimals and long division.

## Setup
Four short steps, then the child can start.
1. First name.
2. Grade, K through 8. Show one plain sentence for what that year works on.
3. Which operations to include. Choosing a grade pre-selects the operations that year teaches. Kindergarten is addition and subtraction only. Grade 1 starts with addition, subtraction and multiplication (no division, per the Nov 21 change). From grade 2 on, all four start on. The parent can turn any of them off.
4. Set size: 8, 12, or 20. Timed or untimed.
Editing a learner later uses the same steps. Saving can return home or start a set.

## Home
Greeting by name. Day streak, best correct run, last score. A path of every skill for that grade, whether or not its operation is turned on, so the parent can see the year's sequence. Each row shows the skill name, a short line about it, and a thin accuracy bar once there is enough evidence.
- Start practice mixes the operations that are turned on, walks their skills in order, then shuffles.
- Tapping one row practices only that skill.
- Paper set builds a printable page.

## Practice
One problem at a time. Numbers are stacked, not written side by side. Addition and subtraction have the second number under the first and a line under it. Grade 2 and below, and only for whole numbers, show place labels: ones, tens, hundreds.
The child types from the ones place. Each digit moves the cursor left. Leading blanks are allowed and count as empty, not as a wrong extra zero. The one exception: a long-division quotient is typed left to right, highest place first (Nov 21 2026, Daylan). Scratch boxes let the child jot carries and trades (Nov 21 2026, Daylan; Design and Product define how they work). Decimal points line up down the column. A whole number next to a decimal leaves the extra places blank.
Multiplication by two digits shows the ones product, the tens product shifted one place, and then the sum. Division uses a bracket: quotient above, divisor outside, remainder when the skill asks for one.
There are no hints while the problem is unsolved. Check locks the sheet. Then say "Correct." or "Not yet." The child can walk the columns or go to the next problem. After "Not yet." the main action is "Work through it" (the guided Walkthrough), and a quiet "Next problem" stays available so the child is never stuck (Nov 21 2026, Daylan). A thin count of progress sits at the top. Timed sets show a small clock. The clock never blocks answering.

## Walkthrough
After the answer is locked, one step at a time. Mark the column being talked about. Explain a carry, a trade (including across zero), a partial product, where the decimal point goes, and the sign of a negative result. Do not show this until the child has already answered. After "Not yet.": each step asks a question and the child types the step's whole answer (such as 12 for 7 + 5); the app then writes the digit and the carry. The first miss on a step gets a nudge about the marked column, never the answer; the second miss shows the answer and moves on. When the steps are done, the child gets one retry of the same problem on a blank sheet, with no clock and no hints. Choosing Next problem instead means no retry. Only the first try counts toward mastery. After "Correct.": the Walkthrough stays optional and each step is revealed by a tap. (Changed Nov 21 2026 by Daylan; details in product/marking.md §8.)

## Mastery
A set of at least 8 problems is mastered at 95 percent or better. On a set of 8 or 12 that means every problem. On a set of 20, one miss still masters. Untimed sets master on accuracy alone. A timed set must also finish with a median time inside a budget: short for a fact, longer when there is regrouping, a partial product, or a sign. Timed and mastered is called fluent. The budget exists so skip-counting does not pass as knowing the fact.
The summary shows the score, the median time, mastered or fluent, which operations were missed, and any new marks.
Marks, and only these: first finished set, a perfect set, a fluent timed set, practice on three different days, practice on five different days, fifteen correct problems that needed a trade, twenty correct multiplication or division facts.

## Paper
A print layout of up to 12 problems from the same generator. Room to write. An answer key the adult can turn on. When it is on, the key prints; the screen controls never print. (Changed Nov 21 2026 by Daylan.)

## Family
Recommendation in one sentence: what to practice next, named as a skill. Accuracy by skill. Fewer than four attempts is "Early," not a judgment. The last distinct misses, written out, such as 5920 − 2662, and a way to practice those skills again. The last several sets, with the date and whether they were mastered or fluent. Streak, best run, and marks. Add or remove a learner here.

## Memory
One local record. For each learner: name, grade, operations, timed or not, set size. Keep recent sessions. For each attempt remember the operation, the skill, the problem as written, right or wrong, seconds, whether it needed a trade, and whether it was a fact. The page must not flash empty and then fill in after load.

## Do not build
Login (a local parent PIN for the Family view is not a login), sync, a class roster, handwriting recognition, hints during the solve (the guided Walkthrough comes after Check, so it is not a hint during the solve), adaptive difficulty inside a skill, fractions, bar models, ratio, percentage, or geometry. Word problems are a later phase only (see below).

## Change log
- Nov 21 2026, Daylan: the answer key prints when the adult turns it on.
- Nov 21 2026, Daylan: the Family view sits behind a parent PIN (replaces press-and-hold).
- Nov 21 2026, Daylan: word problems get added only after a learner has mostly mastered the math facts for their level. Math facts come first and stay the core. The unlock threshold and the word-problem design are not defined yet; Product & Curriculum proposes them and Daylan approves. They are not part of the first build.
- Nov 21 2026, Daylan: kindergarten may use 0 (7 − 7, 6 + 0).
- Nov 21 2026, Daylan: no division in grade 1.
- Nov 21 2026, Daylan: grades 7–8 also subtract integers, such as 15 − (−8).
- Nov 21 2026, Daylan: the long-division quotient is typed left to right.
- Nov 21 2026, Daylan: add scratch boxes for carries and trades.
- Nov 21 2026, Daylan: questions 3, 4 and 5 were left unanswered, so the proposed defaults stand.
- Nov 21 2026, Daylan: in decimal × digit, the child places the decimal point.
- Nov 21 2026, Daylan: in two-digit multiplication, both partial-product rows and the sum must be right.
- Nov 21 2026, Daylan: a skill shows Mastered when its last 10 attempts are all right and each is within its time limit.
- Nov 21 2026, Daylan: Start practice does one pass in path order first, then shuffles.
- Nov 21 2026, Daylan: approved the PIN defaults: 4 digits set on first run, 30-second wait after 5 misses, one-time recovery code, and the answer key needs the PIN.
- Nov 21 2026, Daylan: word problems (later phase) unlock per learner and operation once 80% of that grade's fact skills are mastered, grades 2–8 only.
- Nov 21 2026, Daylan: the proposed time limits are OK as starting guesses.
- Nov 21 2026, Daylan: go to build the first demo (private preview; Hostinger only with his OK).
- Nov 21 2026, Daylan: after a wrong answer, the Walkthrough has the child type each step (nudges, no answer shown until two misses on a step), then the child retries the same problem; only the first try counts toward mastery.
- Nov 29 2026, Daylan: each attempt keeps its own time limit, so retuning limits does not change past Mastered marks.
