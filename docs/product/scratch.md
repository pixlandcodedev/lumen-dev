# Lumen scratch boxes for carries and trades

Status: **agreed by Product and Design** after Daylan said yes to scratch boxes on Nov 21 2026 (open question 8; SPEC.md Practice: "Scratch boxes let the child jot carries and trades"; Design and Product define how they work). Points marked **For Daylan** need his OK only if he wants something different; points marked **Proposal** are small details Design may adjust.

The idea is the pencil marks a child makes above the columns on a paper worksheet, and nothing more. They are notes, not answers.

## 1. Where they appear

- **One row of small boxes, just above the top number**, one box over each digit cell of the problem (whole and decimal cells). No box over the operator gutter or the sign cell.
- **Addition** (whole, decimal, signed): the child writes a carry over the column it goes into.
- **Subtraction** (whole, decimal, across zero, signed): the child writes the new digit after a trade over the top digit it replaces (503 − 268: 4 over the 5, 9 over the 0, 13 over the 3). A subtraction box holds **up to two digits** so 13 or 10 fits; addition and multiplication boxes hold one digit.
- **Multiplication by one digit** (including decimal × digit): carries, one row.
- **Multiplication by two digits** (`mul.2d2d`, `mul.3d2d`): two scratch rows.
  - **Carry row** above the top number, as for one digit. The child uses it for the first partial product, then erases and reuses it for the second, as on paper.
  - **Sum carry row** just above the line under the partial products, for the carries when adding row 1 and row 2. One box over each digit cell, one digit each.
- **Long division** (`div.long1d`, `div.long4d1d`, `div.long2d`): the **working cells under the dividend**, the same cells the Walkthrough uses for its working rows (multiply, subtract, bring down). One cell per dividend column, one digit each, nothing under the divisor or the bracket.
  - The cells come in pairs of rows: a product row and a difference row (the brought-down digit is written at the end of the difference row). A line is drawn between each pair, as on paper.
  - **Rows appear as they are used:** the sheet starts with one pair. When the child types into the last row, the next pair appears, up to one pair per dividend digit. **Agreed with Design (batch 3).** Showing the Walkthrough's exact number of rows from the start would tell the child how many quotient digits there are, which is a hint.
  - The remainder row (`r`) stays under the working and moves down as pairs are added.
- With place labels (grade 2 and below), the order top to bottom is: labels, scratch row, top number.

**Which skills get them:** every skill with operation +, − or ×, `isFact: false` and `needsTrade` not `never`, plus every long-division skill (`budgetClass: longdiv`). Today that is **64 of the 83 skills**:

- + − × (53): `g1.add.within100`, `g1.sub.within100`, `g2.add.3d`, `g2.sub.3d`, `g2.sub.acrosszero`, `g3.add.4d`, `g3.sub.4d`, `g3.mul.long1d`, all grade 4–6 skills except long division, and in grades 7–8 the integer and decimal skills. Of these, `g4.mul.2d2d`, `g4.mul.3d2d`, `g5.mul.3d2d` and `g6.mul.3d2d` get the second (sum carry) row.
- Long division (11): `g3.div.long1d`, and `div.long4d1d` and `div.long2d` in each of grades 4–8.

**No scratch on:** fact skills (`k.add.within10`, `k.sub.within10`, `g1.add.within20`, `g1.sub.within20`, `g1.mul.within40`, every times table, `g2.div.t2_3_4_5_10`, `g3.div.t6_7_8_9`), the remainder facts (`g3.div.remainder`), and the two no-trade skills (`g1.add.2d1d`, `g1.sub.2d1d`). 19 skills.

A skill either always shows the row or never does. Whether this particular problem needs a carry never changes the sheet, so the row gives nothing away.

## 2. Width, marking, time

- **No width.** The boxes sit over or under existing columns, so they do not count toward the 6-cell cap. The sheet gets taller: one row (+ − ×), two rows (two-digit ×), or the working pairs (long division).
- **Never marked.** The checker never reads them. Empty, full, right or wrong, the verdict is the same "Correct." or "Not yet.".
- **Never required.** The child can ignore them completely.
- **No new marks or counts.** They do not touch `neededTrade`, the trade mark, accuracy, mastery or anything else.
- **Time limits:** no change proposed. Writing a carry is optional and adds about a second per carry, and the budgets (`budgets.json`) are unmeasured first guesses anyway. **For Daylan:** if he wants room for them, the smallest change is +2 seconds on the `regroup`, `partial` and `sign` classes, and +5 seconds on `longdiv`. Default: no bump. **Decided:** no bump. Daylan approved the budgets as starting guesses on Nov 21 2026, so they will be tuned from real data.

## 3. Input

- **Tap a box** to focus it. The keypad and the physical keyboard then type into that box. Erase clears that box, then focus returns to the answer cursor. **Agreed with Design (batch 3).**
- **Focus goes back to the answer row** when the box is full (one digit for + and ×, two for −) or when the child taps any answer slot. It returns to the answer slot where the cursor was before, unchanged.
- **Long-division working cells** are typed like an answer row: a digit fills the cell and moves focus one cell left; the child taps where to start. Focus stays in the working until the child taps a quotient or remainder slot, then returns there. **Proposal.**
- Physical keyboard: Up arrow moves focus to the scratch box over the cursor's column; Down arrow goes back to the answer cursor. Enter still means Check. **Agreed with Design (batch 3).**
- Check needs at least one digit in an **answer** slot. Scratch digits do not count.
- **After Check** the sheet locks. The scratch row stays visible exactly as the child left it, in plain ink, with no colour, tick or cross.
- **Next problem** starts with empty scratch rows and, in long division, one empty working pair. A reload during a problem also starts them empty.

## 4. Not stored

Scratch entries live only on the screen for the current problem. They are not in the attempt, the session or any saved record (`data-model.md` and the schema do not change). They are not shown in the Family view.

## 5. Walkthrough

The Walkthrough is unchanged: it still explains every carry and trade on the marked column (`acceptance.md` W-3, W-4). When it opens, the child's own scratch is hidden and the Walkthrough writes the right carry or traded digit into the box over the column it is talking about, at the step where it reveals it. In two-digit ×, the carries for each partial product go in the carry row and the carries of the sum in the sum carry row. In long division it fills the working cells with the real multiply, subtract and bring-down rows, one step at a time (W-8), using as many pairs as the problem needs. Leaving the Walkthrough shows the child's own notes again. The two are never compared. In the guided Walkthrough after "Not yet." (`marking.md` §8) the right carry or traded digit is written only after the child answers that step, or after the second miss. The retry sheet starts with every scratch box empty. **Agreed with Design (batch 3).**

## 6. Paper page

The printed sheet shows the same **blank** scratch boxes, drawn lightly: the carry row (and sum carry row for two-digit ×), and for long division a light grid of working cells under the dividend, one pair of rows per dividend digit (paper has the room, and the grid depends only on the dividend, so it gives nothing away). The answer key, when it is on, prints answers only; it never fills the scratch boxes. **Agreed with Design (batch 3).**

## 7. Acceptance cases

(Ids are `SC-*` because `S-*` is already used for Setup in `acceptance.md`.)

- **SC-1 Which skills.** `g3.add.4d`, `g2.sub.acrosszero`, `g4.mul.dec1d`, `g7.sub.int.neg` show one scratch row. `g4.mul.2d2d` and `g4.mul.3d2d` show two (carry row and sum carry row). `g3.div.long1d` and `g4.div.long2d` show working cells. `k.add.within10`, `g1.add.2d1d`, `g2.mul.t5`, `g2.div.t2_3_4_5_10` and `g3.div.remainder` show none. Exactly 64 skills have scratch.
- **SC-2 Placement.** In 4786 + 2357 there are 4 boxes, one over each digit of 4786, none over the `+` gutter. In −34 + (−25) there is no box over the sign cell.
- **SC-3 No width.** A-0.2's widest problems with scratch (38457 + 46968, 70305 − 28467, 358 × 47, 5738 ÷ 6, 684 ÷ 14, 4.275 + 0.68, 99.99 × 9, −999 + (−999), 999 − (−999)) still fit at 360 px with no horizontal overflow and every digit in its column.
- **SC-4 Height.** At 360 × 640, 358 × 47 with both scratch rows, the three answer rows and the keypad; and 5738 ÷ 6 with all four working pairs shown: the Check button is reachable and no row is hidden behind the keypad (scrolling the sheet vertically is allowed).
- **SC-5 Never marked.** 4786 + 2357 answered `7143` gives "Correct." with the scratch row empty, holding `1 1 1`, or holding `5 9 2`. Answered `7133`, it is "Not yet." with any scratch content.
- **SC-6 Input and focus.** In 4786 + 2357, type 3 (ones), tap the tens scratch box, type 1: the box holds 1 and focus returns to the answer row's tens slot. In 503 − 268, tap the ones scratch box, type 1 then 3: the box holds 13, then focus returns.
- **SC-7 Box size.** A + or × box accepts one digit (typing again replaces it). A − box accepts two digits.
- **SC-8 Check.** With digits only in scratch boxes and no answer digit, Check is not available.
- **SC-9 Lock.** After Check, scratch boxes cannot be edited and show no colour, tick or cross.
- **SC-10 Cleared.** Next problem shows an empty scratch row. Reload mid-problem shows it empty.
- **SC-11 Not stored.** After a set where scratch boxes were used, the stored record has no scratch data and validates against `data-model.schema.json` unchanged.
- **SC-12 Timing.** Seconds for an attempt are measured the same way with or without scratch use; budgets are unchanged.
- **SC-13 Walkthrough.** 4786 + 2357 after Check, with the child's scratch holding `5 9 2`: the Walkthrough shows carries 1, 1, 1 over the tens, hundreds and thousands at their steps, and never shows 5, 9 or 2. Closing it shows `5 9 2` again.
- **SC-14 Paper.** A Paper set with 503 − 268 prints a blank scratch row above it, with the key on and off. 5738 ÷ 6 prints a light grid of 4 working pairs under the dividend, blank even with the key on. 47 ÷ 6 prints none.
- **SC-15 No marks.** Using scratch boxes earns nothing and changes no counter.
- **SC-16 Sum carry row.** In 58 × 76 (rows 348 and 4060, sum 4408), the sum carry row sits between row 2 and the sum line, one box per digit cell. Typing anything there changes nothing in the verdict. The Walkthrough shows the real sum carry in that row: 4 + 6 = 10 in the tens, so a 1 over the hundreds.
- **SC-17 Long-division working grows.** 5738 ÷ 6 starts with one working pair under the dividend (cells under 5, 7, 3, 8 only; none under the 6 or the bracket). Typing into the second row of that pair adds a second pair; there are never more than 4 pairs (dividend digits). 56 ÷ 7 and 852 ÷ 4 start looking the same (one pair), so the sheet does not show the number of steps.
- **SC-18 Long-division working is never read.** 857 ÷ 4 with quotient `214`, r `1` is "Correct." whether the working cells are empty, right (8, then 05, then 4, then 17, then 16, then 1) or wrong. Quotient `213`, r `5` is "Not yet." whatever the working says.
- **SC-19 Long-division Walkthrough and clear.** After Check, the Walkthrough hides the child's working and fills the same cells with the real steps for 857 ÷ 4 (W-8). Closing it shows the child's working again. Next problem starts with one empty pair.

## 8. For Design

Draw exactly these:

1. The carry row on the Practice sheet: one small box per digit cell, just above the top number, none over the operator or sign cell. Show it on 4786 + 2357, 503 − 268 (with `4 9 13` written in) and −52 + 18, at 390 px and 1280 px, and check 360 px.
2. Two-digit ×, 358 × 47: the carry row above the top number **and** the sum carry row just above the line over the sum.
3. Long division, 5738 ÷ 6 and 684 ÷ 14: the working cells under the dividend (one per dividend column, none under the divisor or bracket), in pairs with a line between, starting with one pair and growing; the `r` row under them. Show one pair, then three pairs filled.
4. Box sizes: one-digit boxes for + and ×, two-digit boxes for −, one-digit working cells in long division. Smaller, quiet type, but each tap target is the full column width × at least 44 pt tall.
5. States: empty, focused (same focus style as an answer slot), filled, and locked after Check (looks the same as filled, no colour).
6. The grade-2 stack with place labels: labels, then the carry row, then the top number.
7. The Walkthrough with the right carry in the box over the marked column, the sum carries in the sum carry row, and the long-division steps filling the working cells.
8. The Paper page: light, blank scratch boxes, and a light working grid (one pair per dividend digit) under each long division.
9. Fit checks at 360 × 640 with the keypad: 358 × 47 with both rows, and 5738 ÷ 6 with four working pairs.

Also from question 9 (not scratch): the `.` key on decimal × digit and how a placed point looks and moves (`marking.md` §4).
