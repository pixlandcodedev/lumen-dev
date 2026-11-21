# Lumen skill map, K–8

Source of truth: `/workspace/lumen/SPEC.md`. Machine-readable twin: `skills.json` (built by `tools/build_skills.py`; this page by `tools/build_map.py`; checked by `tools/validate_skills.py`).

The Singapore syllabus decides the order. The problems are original and generated on the device. Lumen is not an official Singapore program.

Only the four operations in columns. Rows marked **Default (Daylan left it open)** use the default proposed for a question Daylan left unanswered on Nov 21 2026 (see Decided below). Other defaults are listed in `open-questions.md`.

## How to read the tables

- **Ranges**: operand ranges, then rules on the answer. Decimals are stored as an integer plus a decimal scale; a decimal never ends in 0 (4.5, not 4.50). Division ranges are dividend, then divisor; the quotient rule is listed separately.
- **Cols**: widest stacked layout in place columns, cap 6. One cell for the operator or the division bracket, one per digit, one for the sign on integer problems. The decimal point sits on a column line and takes no cell. Partial products and the long-division working sit under the dividend and are counted. The remainder is typed on its own row under the working, so it adds no width.
- **Trade**: never / mixed / always — whether the column work carries or trades. In long division a trade is a nonzero remainder carried to the next digit.
- **Fact**: counts toward the "twenty correct multiplication or division facts" mark when the operation is × or ÷.
- **Budget**: time limit in seconds: the median-time budget for a fluent timed set, and the per-attempt limit for skill mastery (see Timing budgets).

## Kindergarten (year before Primary 1) — 2 skills

**Setup sentence:** Adding and taking away with numbers up to 10.

**Operations on by default:** addition, subtraction.

| # | Skill | What it is | Ranges | Cols | Trade | Remainder | Fact | Budget | id |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Add within 10 | Two numbers that make 10 or less, like 4 + 3. | addend 0–10; addend 0–10; answer 1–10 | 3 | mixed | – | yes | 4 s | `k.add.within10` |
| 2 | Subtract within 10 | Take away from 10 or less, like 9 − 4. The answer can be 0. | minuend 1–10; subtrahend 0–10; answer 0–10 | 3 | mixed | – | yes | 4 s | `k.sub.within10` |

## Grade 1 (Primary 1) — 7 skills

**Setup sentence:** Adding and subtracting within 20, then within 100 with carrying, and a first look at multiplying.

**Operations on by default:** addition, subtraction, multiplication.

No division in grade 1 (Daylan, Nov 21 2026). Setup does not offer ÷ for grade 1, the same way kindergarten has no × or ÷. Division starts in grade 2 with the 2, 3, 4, 5 and 10 tables.

| # | Skill | What it is | Ranges | Cols | Trade | Remainder | Fact | Budget | id |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Add within 20 | Two numbers with a total of 20 or less, like 8 + 5. | addend 0–20; addend 0–20; answer 2–20; ~50% need a trade | 3 | mixed | – | yes | 4 s | `g1.add.within20` |
| 2 | Subtract within 20 | Take away from 20 or less, like 13 − 6. | minuend 2–20; subtrahend 0–20; answer 0–20; ~50% need a trade | 3 | mixed | – | yes | 4 s | `g1.sub.within20` |
| 3 | Two-digit plus ones | A two-digit number plus a one-digit number, no carrying, like 42 + 5. | addend 10–99; addend 1–9; answer ≤ 99 | 3 | never | – | no | 8 s | `g1.add.2d1d` |
| 4 | Two-digit minus ones | A two-digit number minus a one-digit number, no trading, like 47 − 3. | minuend 10–99; subtrahend 1–9; answer ≥ 10 | 3 | never | – | no | 8 s | `g1.sub.2d1d` |
| 5 | Add within 100 | Two-digit adding up to 100, often with a carry, like 38 + 47. | addend 10–99; addend 1–99; answer ≤ 100; ~60% need a trade | 4 | mixed | – | no | 16 s | `g1.add.within100` |
| 6 | Subtract within 100 | Two-digit subtracting within 100, often with a trade, like 62 − 27. | minuend 11–100; subtrahend 1–99; answer ≥ 1; ~60% need a trade | 4 | mixed | – | no | 16 s | `g1.sub.within100` |
| 7 | Multiply within 40 | Two small numbers with a product of 40 or less, like 4 × 6. | factor 1–10; factor 1–10; answer 2–40 | 3 | never | – | yes | 4 s | `g1.mul.within40` |

## Grade 2 (Primary 2) — 9 skills

**Setup sentence:** Adding and subtracting up to 1,000, the 2, 3, 4, 5 and 10 times tables, and dividing by them.

**Operations on by default:** addition, subtraction, multiplication, division.

| # | Skill | What it is | Ranges | Cols | Trade | Remainder | Fact | Budget | id |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Add within 1,000 | Three-digit adding with carries, total up to 1,000, like 368 + 457. | addend 10–999; addend 10–999; answer 100–1000; ~70% need a trade | 5 | mixed | – | no | 20 s | `g2.add.3d` |
| 2 | Subtract within 1,000 | Three-digit subtracting with trades, like 642 − 278. | minuend 100–1000; subtrahend 10–999; answer ≥ 1; ~70% need a trade | 5 | mixed | – | no | 20 s | `g2.sub.3d` |
| 3 | Subtract across a zero | Trading through a zero, like 503 − 268 or 1000 − 365. | minuend 100–1000; subtrahend 1–999; answer ≥ 1; must trade through a 0 | 5 | always | – | no | 20 s | `g2.sub.acrosszero` |
| 4 | Table of 2 | The 2 times table through 2 × 10, either order. | table 2; factor 1–10; either order | 3 | never | – | yes | 4 s | `g2.mul.t2` |
| 5 | Table of 3 | The 3 times table through 3 × 10, either order. | table 3; factor 1–10; either order | 3 | never | – | yes | 4 s | `g2.mul.t3` |
| 6 | Table of 4 | The 4 times table through 4 × 10, either order. | table 4; factor 1–10; either order | 3 | never | – | yes | 4 s | `g2.mul.t4` |
| 7 | Table of 5 | The 5 times table through 5 × 10, either order. | table 5; factor 1–10; either order | 3 | never | – | yes | 4 s | `g2.mul.t5` |
| 8 | Table of 10 | The 10 times table through 10 × 10, either order. | table 10; factor 1–10; either order | 4 | never | – | yes | 4 s | `g2.mul.t10` |
| 9 | Divide by 2, 3, 4, 5, 10 | Division facts for the year's tables, like 32 ÷ 4. No remainder. | dividend 2–100; divisor 2, 3, 4, 5, 10; quotient 1–10 | 6 | never | none | yes | 4 s | `g2.div.t2_3_4_5_10` |

## Grade 3 (Primary 3) — 10 skills

**Setup sentence:** Four-digit adding and subtracting, the 6, 7, 8 and 9 times tables, remainders, and long division by one digit.

**Operations on by default:** addition, subtraction, multiplication, division.

| # | Skill | What it is | Ranges | Cols | Trade | Remainder | Fact | Budget | id |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Add four-digit numbers | Four-digit adding with carries, total under 10,000, like 4,586 + 2,739. | addend 100–9999; addend 100–9999; answer 1000–9999; ~80% need a trade | 5 | mixed | – | no | 20 s | `g3.add.4d` |
| 2 | Subtract four-digit numbers | Four-digit subtracting with trades, some across zeros, like 5,920 − 2,662. | minuend 1000–9999; subtrahend 100–9999; answer ≥ 1; ~80% need a trade | 5 | mixed | – | no | 20 s | `g3.sub.4d` |
| 3 | Table of 6 | The 6 times table through 6 × 10, either order. | table 6; factor 1–10; either order | 3 | never | – | yes | 4 s | `g3.mul.t6` |
| 4 | Table of 7 | The 7 times table through 7 × 10, either order. | table 7; factor 1–10; either order | 3 | never | – | yes | 4 s | `g3.mul.t7` |
| 5 | Table of 8 | The 8 times table through 8 × 10, either order. | table 8; factor 1–10; either order | 3 | never | – | yes | 4 s | `g3.mul.t8` |
| 6 | Table of 9 | The 9 times table through 9 × 10, either order. | table 9; factor 1–10; either order | 3 | never | – | yes | 4 s | `g3.mul.t9` |
| 7 | Divide by 6, 7, 8, 9 | Division facts for the new tables, like 56 ÷ 7. No remainder. | dividend 6–90; divisor 6, 7, 8, 9; quotient 1–10 | 4 | never | none | yes | 4 s | `g3.div.t6_7_8_9` |
| 8 | Multiply by one digit | A two- or three-digit number times one digit, like 347 × 6. | factor 12–999; multiplier 2–9; ~80% need a trade | 5 | mixed | – | no | 20 s | `g3.mul.long1d` |
| 9 | Divide with a remainder | A table fact with something left over, like 47 ÷ 6 = 7 R 5. | dividend 3–89; divisor 2–9; quotient 1–9 | 4 | never | required | no | 8 s | `g3.div.remainder` |
| 10 | Long division by one digit | Two- or three-digit number divided by one digit, quotient of two digits or more, like 852 ÷ 4. | dividend 20–999; divisor 2–9; quotient ≥ 2 digits; ~70% need a trade; ~50% have a remainder | 5 | mixed | mixed | no | 46 s | `g3.div.long1d` |

## Grade 4 (Primary 4) — 12 skills

**Setup sentence:** Five-digit numbers, decimals to hundredths and some thousandths, multiplying by two digits, and long division.

**Operations on by default:** addition, subtraction, multiplication, division.

| # | Skill | What it is | Ranges | Cols | Trade | Remainder | Fact | Budget | id |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Add five-digit numbers | Five-digit adding with carries, total under 100,000, like 38,457 + 46,968. | addend 1000–99,999; addend 1000–99,999; answer 10,000–99,999; ~80% need a trade | 6 | mixed | – | no | 24 s | `g4.add.5d` |
| 2 | Subtract five-digit numbers | Five-digit subtracting with trades, some across zeros, like 70,305 − 28,467. | minuend 10,000–99,999; subtrahend 1000–99,999; answer ≥ 1; ~80% need a trade | 6 | mixed | – | no | 24 s | `g4.sub.5d` |
| 3 | Multiply four digits by one digit | A four-digit number times one digit, like 4,738 × 6. | factor 1002–9999; multiplier 2–9; ~90% need a trade | 6 | mixed | – | no | 24 s | `g4.mul.4d1d` |
| 4 | Add decimals | Tenths and hundredths lined up on the point, like 36.7 + 8.45. | addend 0.1–99.99 (0/1/2 decimal places); addend 0.1–99.99 (0/1/2 decimal places); at least one decimal; ~70% need a trade | 6 | mixed | – | no | 24 s | `g4.add.dec2` |
| 5 | Subtract decimals | Tenths and hundredths, blank places count as zero, like 42.3 − 17.85. | minuend 0.2–99.99 (0/1/2 decimal places); subtrahend 0.1–99.99 (0/1/2 decimal places); answer ≥ 0.01; at least one decimal; ~70% need a trade | 5 | mixed | – | no | 20 s | `g4.sub.dec2` |
| 6 | Add with thousandths | Decimals with up to three places, like 4.275 + 0.68. **Default (Daylan left it open).** | addend 0.001–9.999 (1/2/3 decimal places); addend 0.001–9.999 (1/2/3 decimal places); answer ≤ 19.998; at least one thousandths number; ~70% need a trade | 6 | mixed | – | no | 24 s | `g4.add.dec3` |
| 7 | Subtract with thousandths | Decimals with up to three places, like 6.4 − 2.375. **Default (Daylan left it open).** | minuend 0.002–9.999 (1/2/3 decimal places); subtrahend 0.001–9.999 (1/2/3 decimal places); answer ≥ 0.001; at least one thousandths number; ~70% need a trade | 5 | mixed | – | no | 20 s | `g4.sub.dec3` |
| 8 | Multiply a decimal by one digit | Tenths or hundredths times a whole digit, like 23.46 × 7. **Default (Daylan left it open).** | factor 0.1–99.99 (1/2 decimal places); multiplier 2–9; ~80% need a trade | 6 | mixed | – | no | 24 s | `g4.mul.dec1d` |
| 9 | Multiply two-digit by two-digit | Ones product, tens product shifted, then the sum, like 47 × 36. | factor 12–99; multiplier 11–99; no 0 digit in the two-digit multiplier | 5 | always | – | no | 60 s | `g4.mul.2d2d` |
| 10 | Multiply three-digit by two-digit | Long multiplication with two partial products, like 358 × 47. | factor 102–999; multiplier 11–99; no 0 digit in the two-digit multiplier | 6 | always | – | no | 70 s | `g4.mul.3d2d` |
| 11 | Long division, four digits | Up to four digits divided by one digit, like 5,738 ÷ 6. | dividend 100–9999; divisor 2–9; quotient ≥ 2 digits; ~80% need a trade; ~50% have a remainder | 6 | mixed | mixed | no | 54 s | `g4.div.long4d1d` |
| 12 | Long division by a two-digit number | Three digits divided by 11 to 19, like 684 ÷ 14. **Default (Daylan left it open).** | dividend 110–999; divisor 11–19; ~50% have a remainder | 6 | mixed | mixed | no | 54 s | `g4.div.long2d` |

## Grade 5 (Primary 5) — 11 skills

**Setup sentence:** Holding last year's work steady: five-digit numbers, decimals, long multiplication and long division.

**Operations on by default:** addition, subtraction, multiplication, division.

Held grade (spec: "the same operations, held"). Ranges are G4's top ranges on purpose, not bigger numbers. Only 3-digit × 2-digit long multiplication is kept; 2-digit × 2-digit is a G4 step.

| # | Skill | What it is | Ranges | Cols | Trade | Remainder | Fact | Budget | id |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Add five-digit numbers | Five-digit adding with carries, total under 100,000, like 38,457 + 46,968. | addend 1000–99,999; addend 1000–99,999; answer 10,000–99,999; ~80% need a trade | 6 | mixed | – | no | 24 s | `g5.add.5d` |
| 2 | Subtract five-digit numbers | Five-digit subtracting with trades, some across zeros, like 70,305 − 28,467. | minuend 10,000–99,999; subtrahend 1000–99,999; answer ≥ 1; ~80% need a trade | 6 | mixed | – | no | 24 s | `g5.sub.5d` |
| 3 | Multiply four digits by one digit | A four-digit number times one digit, like 4,738 × 6. | factor 1002–9999; multiplier 2–9; ~90% need a trade | 6 | mixed | – | no | 24 s | `g5.mul.4d1d` |
| 4 | Add decimals | Tenths and hundredths lined up on the point, like 36.7 + 8.45. | addend 0.1–99.99 (0/1/2 decimal places); addend 0.1–99.99 (0/1/2 decimal places); at least one decimal; ~70% need a trade | 6 | mixed | – | no | 24 s | `g5.add.dec2` |
| 5 | Subtract decimals | Tenths and hundredths, blank places count as zero, like 42.3 − 17.85. | minuend 0.2–99.99 (0/1/2 decimal places); subtrahend 0.1–99.99 (0/1/2 decimal places); answer ≥ 0.01; at least one decimal; ~70% need a trade | 5 | mixed | – | no | 20 s | `g5.sub.dec2` |
| 6 | Add with thousandths | Decimals with up to three places, like 4.275 + 0.68. **Default (Daylan left it open).** | addend 0.001–9.999 (1/2/3 decimal places); addend 0.001–9.999 (1/2/3 decimal places); answer ≤ 19.998; at least one thousandths number; ~70% need a trade | 6 | mixed | – | no | 24 s | `g5.add.dec3` |
| 7 | Subtract with thousandths | Decimals with up to three places, like 6.4 − 2.375. **Default (Daylan left it open).** | minuend 0.002–9.999 (1/2/3 decimal places); subtrahend 0.001–9.999 (1/2/3 decimal places); answer ≥ 0.001; at least one thousandths number; ~70% need a trade | 5 | mixed | – | no | 20 s | `g5.sub.dec3` |
| 8 | Multiply a decimal by one digit | Tenths or hundredths times a whole digit, like 23.46 × 7. **Default (Daylan left it open).** | factor 0.1–99.99 (1/2 decimal places); multiplier 2–9; ~80% need a trade | 6 | mixed | – | no | 24 s | `g5.mul.dec1d` |
| 9 | Multiply three-digit by two-digit | Long multiplication with two partial products, like 358 × 47. | factor 102–999; multiplier 11–99; no 0 digit in the two-digit multiplier | 6 | always | – | no | 70 s | `g5.mul.3d2d` |
| 10 | Long division, four digits | Up to four digits divided by one digit, like 5,738 ÷ 6. | dividend 100–9999; divisor 2–9; quotient ≥ 2 digits; ~80% need a trade; ~50% have a remainder | 6 | mixed | mixed | no | 54 s | `g5.div.long4d1d` |
| 11 | Long division by a two-digit number | Three digits divided by 11 to 19, like 684 ÷ 14. **Default (Daylan left it open).** | dividend 110–999; divisor 11–19; ~50% have a remainder | 6 | mixed | mixed | no | 54 s | `g5.div.long2d` |

## Grade 6 (Primary 6) — 8 skills

**Setup sentence:** Decimals, long multiplication and long division, kept sure for the work that comes later.

**Operations on by default:** addition, subtraction, multiplication, division.

Held grade (spec: decimals, long multiplication, long division). Same ranges as G4/G5; whole-number adding and subtracting are not on this path because the spec does not list them. All four operations still start on: + and − through the decimal skills, × and ÷ through long multiplication and long division.

| # | Skill | What it is | Ranges | Cols | Trade | Remainder | Fact | Budget | id |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Add decimals | Tenths and hundredths lined up on the point, like 36.7 + 8.45. | addend 0.1–99.99 (0/1/2 decimal places); addend 0.1–99.99 (0/1/2 decimal places); at least one decimal; ~70% need a trade | 6 | mixed | – | no | 24 s | `g6.add.dec2` |
| 2 | Subtract decimals | Tenths and hundredths, blank places count as zero, like 42.3 − 17.85. | minuend 0.2–99.99 (0/1/2 decimal places); subtrahend 0.1–99.99 (0/1/2 decimal places); answer ≥ 0.01; at least one decimal; ~70% need a trade | 5 | mixed | – | no | 20 s | `g6.sub.dec2` |
| 3 | Add with thousandths | Decimals with up to three places, like 4.275 + 0.68. **Default (Daylan left it open).** | addend 0.001–9.999 (1/2/3 decimal places); addend 0.001–9.999 (1/2/3 decimal places); answer ≤ 19.998; at least one thousandths number; ~70% need a trade | 6 | mixed | – | no | 24 s | `g6.add.dec3` |
| 4 | Subtract with thousandths | Decimals with up to three places, like 6.4 − 2.375. **Default (Daylan left it open).** | minuend 0.002–9.999 (1/2/3 decimal places); subtrahend 0.001–9.999 (1/2/3 decimal places); answer ≥ 0.001; at least one thousandths number; ~70% need a trade | 5 | mixed | – | no | 20 s | `g6.sub.dec3` |
| 5 | Multiply a decimal by one digit | Tenths or hundredths times a whole digit, like 23.46 × 7. **Default (Daylan left it open).** | factor 0.1–99.99 (1/2 decimal places); multiplier 2–9; ~80% need a trade | 6 | mixed | – | no | 24 s | `g6.mul.dec1d` |
| 6 | Multiply three-digit by two-digit | Long multiplication with two partial products, like 358 × 47. | factor 102–999; multiplier 11–99; no 0 digit in the two-digit multiplier | 6 | always | – | no | 70 s | `g6.mul.3d2d` |
| 7 | Long division, four digits | Up to four digits divided by one digit, like 5,738 ÷ 6. | dividend 100–9999; divisor 2–9; quotient ≥ 2 digits; ~80% need a trade; ~50% have a remainder | 6 | mixed | mixed | no | 54 s | `g6.div.long4d1d` |
| 8 | Long division by a two-digit number | Three digits divided by 11 to 19, like 684 ÷ 14. **Default (Daylan left it open).** | dividend 110–999; divisor 11–19; ~50% have a remainder | 6 | mixed | mixed | no | 54 s | `g6.div.long2d` |

## Grade 7 (Secondary 1) — 13 skills

**Setup sentence:** Adding and then subtracting positive and negative numbers, then decimals and long division again.

**Operations on by default:** addition, subtraction, multiplication, division.

Integer addition comes first, as the spec says. The child sees the problem, picks add or subtract from the signs, works the sizes in columns, then picks the sign of the answer. Answers of 0 and equal sizes (−25 + 25) are left out so there is always a sign to choose (our default, easy to change). Then integer subtraction (added by Daylan, Nov 21 2026): the child rewrites a − b as a + (−b) in their head, then uses the same add-integers rule and the same layout (operator cell, one sign cell, digits). Then the decimal and long-division review.

| # | Skill | What it is | Ranges | Cols | Trade | Remainder | Fact | Budget | id |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Add integers, same signs | Both negative: add the sizes, keep the minus sign, like −34 + (−25). | addend ±1–99; addend ±1–99; answer ≠ 0, sizes differ; both negative; ~50% need a trade | 5 | mixed | – | no | 20 s | `g7.add.int.same` |
| 2 | Add integers, different signs | One negative, one positive: subtract the sizes, the larger size gives the sign, like −52 + 18. | addend ±1–99; addend ±1–99; answer ≠ 0, sizes differ; one negative, one positive; ~50% need a trade | 4 | mixed | – | no | 16 s | `g7.add.int.different` |
| 3 | Add integers, any signs, three digits | A mix of same and different signs, like 307 + (−548). | addend ±1–999; addend ±1–999; answer ≠ 0, sizes differ; any signs; ~50% need a trade | 6 | mixed | – | no | 24 s | `g7.add.int.any3d` |
| 4 | Subtract a negative | Taking away a negative adds its size, like 15 − (−8) or −20 − (−7). | minuend ±1–99; subtrahend ±1–99; answer ≠ 0, sizes differ; second number negative, first either sign; ~50% need a trade | 5 | mixed | – | no | 20 s | `g7.sub.int.neg` |
| 5 | Subtract integers, any signs | A mix of signs, like −12 − 30 or 45 − (−17). | minuend ±1–99; subtrahend ±1–99; answer ≠ 0, sizes differ; any signs; ~50% need a trade | 5 | mixed | – | no | 20 s | `g7.sub.int.any` |
| 6 | Subtract integers, any signs, three digits | A mix of signs, like −312 − 450 or 607 − (−95). | minuend ±1–999; subtrahend ±1–999; answer ≠ 0, sizes differ; any signs; ~50% need a trade | 6 | mixed | – | no | 24 s | `g7.sub.int.any3d` |
| 7 | Add decimals | Tenths and hundredths lined up on the point, like 36.7 + 8.45. | addend 0.1–99.99 (0/1/2 decimal places); addend 0.1–99.99 (0/1/2 decimal places); at least one decimal; ~70% need a trade | 6 | mixed | – | no | 24 s | `g7.add.dec2` |
| 8 | Subtract decimals | Tenths and hundredths, blank places count as zero, like 42.3 − 17.85. | minuend 0.2–99.99 (0/1/2 decimal places); subtrahend 0.1–99.99 (0/1/2 decimal places); answer ≥ 0.01; at least one decimal; ~70% need a trade | 5 | mixed | – | no | 20 s | `g7.sub.dec2` |
| 9 | Add with thousandths | Decimals with up to three places, like 4.275 + 0.68. **Default (Daylan left it open).** | addend 0.001–9.999 (1/2/3 decimal places); addend 0.001–9.999 (1/2/3 decimal places); answer ≤ 19.998; at least one thousandths number; ~70% need a trade | 6 | mixed | – | no | 24 s | `g7.add.dec3` |
| 10 | Subtract with thousandths | Decimals with up to three places, like 6.4 − 2.375. **Default (Daylan left it open).** | minuend 0.002–9.999 (1/2/3 decimal places); subtrahend 0.001–9.999 (1/2/3 decimal places); answer ≥ 0.001; at least one thousandths number; ~70% need a trade | 5 | mixed | – | no | 20 s | `g7.sub.dec3` |
| 11 | Multiply a decimal by one digit | Tenths or hundredths times a whole digit, like 23.46 × 7. **Default (Daylan left it open).** | factor 0.1–99.99 (1/2 decimal places); multiplier 2–9; ~80% need a trade | 6 | mixed | – | no | 24 s | `g7.mul.dec1d` |
| 12 | Long division, four digits | Up to four digits divided by one digit, like 5,738 ÷ 6. | dividend 100–9999; divisor 2–9; quotient ≥ 2 digits; ~80% need a trade; ~50% have a remainder | 6 | mixed | mixed | no | 54 s | `g7.div.long4d1d` |
| 13 | Long division by a two-digit number | Three digits divided by 11 to 19, like 684 ÷ 14. **Default (Daylan left it open).** | dividend 110–999; divisor 11–19; ~50% have a remainder | 6 | mixed | mixed | no | 54 s | `g7.div.long2d` |

## Grade 8 (Secondary 2) — 11 skills

**Setup sentence:** Adding and subtracting positive and negative numbers up to three digits, then decimals and long division again.

**Operations on by default:** addition, subtraction, multiplication, division.

Same shape as grade 7 with three-digit integers: integer addition, then integer subtraction, then the review. Review skills keep G4 ranges.

| # | Skill | What it is | Ranges | Cols | Trade | Remainder | Fact | Budget | id |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Add integers, same signs, three digits | Both negative: add the sizes, keep the minus sign, like −34 + (−25). | addend ±1–999; addend ±1–999; answer ≠ 0, sizes differ; both negative; ~50% need a trade | 6 | mixed | – | no | 24 s | `g8.add.int.same3d` |
| 2 | Add integers, different signs, three digits | One negative, one positive: subtract the sizes, the larger size gives the sign, like −52 + 18. | addend ±1–999; addend ±1–999; answer ≠ 0, sizes differ; one negative, one positive; ~50% need a trade | 5 | mixed | – | no | 20 s | `g8.add.int.different3d` |
| 3 | Subtract a negative, three digits | Taking away a negative adds its size, like 415 − (−286) or −730 − (−58). | minuend ±1–999; subtrahend ±1–999; answer ≠ 0, sizes differ; second number negative, first either sign; ~50% need a trade | 6 | mixed | – | no | 24 s | `g8.sub.int.neg3d` |
| 4 | Subtract integers, any signs, three digits | A mix of signs, like −312 − 450 or 607 − (−95). | minuend ±1–999; subtrahend ±1–999; answer ≠ 0, sizes differ; any signs; ~50% need a trade | 6 | mixed | – | no | 24 s | `g8.sub.int.any3d` |
| 5 | Add decimals | Tenths and hundredths lined up on the point, like 36.7 + 8.45. | addend 0.1–99.99 (0/1/2 decimal places); addend 0.1–99.99 (0/1/2 decimal places); at least one decimal; ~70% need a trade | 6 | mixed | – | no | 24 s | `g8.add.dec2` |
| 6 | Subtract decimals | Tenths and hundredths, blank places count as zero, like 42.3 − 17.85. | minuend 0.2–99.99 (0/1/2 decimal places); subtrahend 0.1–99.99 (0/1/2 decimal places); answer ≥ 0.01; at least one decimal; ~70% need a trade | 5 | mixed | – | no | 20 s | `g8.sub.dec2` |
| 7 | Add with thousandths | Decimals with up to three places, like 4.275 + 0.68. **Default (Daylan left it open).** | addend 0.001–9.999 (1/2/3 decimal places); addend 0.001–9.999 (1/2/3 decimal places); answer ≤ 19.998; at least one thousandths number; ~70% need a trade | 6 | mixed | – | no | 24 s | `g8.add.dec3` |
| 8 | Subtract with thousandths | Decimals with up to three places, like 6.4 − 2.375. **Default (Daylan left it open).** | minuend 0.002–9.999 (1/2/3 decimal places); subtrahend 0.001–9.999 (1/2/3 decimal places); answer ≥ 0.001; at least one thousandths number; ~70% need a trade | 5 | mixed | – | no | 20 s | `g8.sub.dec3` |
| 9 | Multiply a decimal by one digit | Tenths or hundredths times a whole digit, like 23.46 × 7. **Default (Daylan left it open).** | factor 0.1–99.99 (1/2 decimal places); multiplier 2–9; ~80% need a trade | 6 | mixed | – | no | 24 s | `g8.mul.dec1d` |
| 10 | Long division, four digits | Up to four digits divided by one digit, like 5,738 ÷ 6. | dividend 100–9999; divisor 2–9; quotient ≥ 2 digits; ~80% need a trade; ~50% have a remainder | 6 | mixed | mixed | no | 54 s | `g8.div.long4d1d` |
| 11 | Long division by a two-digit number | Three digits divided by 11 to 19, like 684 ÷ 14. **Default (Daylan left it open).** | dividend 110–999; divisor 11–19; ~50% have a remainder | 6 | mixed | mixed | no | 54 s | `g8.div.long2d` |

## Timing budgets (approved by Daylan, Nov 21 2026, as starting guesses)

File: `budgets.json`. A timed set is fluent when it is mastered and the median of (seconds / budget) over its problems is 1.0 or less. budget = baseSeconds + perColumnSeconds × max(0, maxColumns − 3), using the skill's maxColumns. The same budget is used for skill mastery (mastery.md §2: each of the last 10 attempts must have seconds ≤ budget).

| Class | Base s | + s per column over 3 | Used for |
|---|---|---|---|
| fact | 4 | 0 | One-step fact: add/subtract within 20, table facts, division facts. |
| column | 8 | 3 | Several columns, never a trade. |
| regroup | 12 | 4 | Column add, subtract or multiply-by-one-digit where carries or trades happen, including decimals. |
| remainder | 8 | 0 | A table fact with a remainder: two answers, quotient and remainder. |
| partial | 40 | 10 | Multiply by two digits: two partial products and their sum. |
| longdiv | 30 | 8 | Long division with a bracket: several divide-multiply-subtract-bring-down steps. |
| sign | 12 | 4 | Integer addition: choose add or subtract by the signs, work the columns, choose the sign. |

Why these numbers:
- **fact, 4 s**: a known fact is recalled and typed in two or three seconds. Skip-counting to 7 × 8 or counting on from 8 for 8 + 5 usually takes longer than 4 s, which is the point of the budget in the spec.
- **remainder, 8 s**: a fact plus one subtraction, and two answers to type.
- **column / regroup**: about one column every 2–4 s, more when a carry or trade has to be written. Wider problems get more time per column.
- **partial, 40 s +**: two partial products and an addition; 3-digit × 2-digit at 6 columns gets 70 s.
- **longdiv, 30 s +**: three or four divide-multiply-subtract-bring-down steps; 6 columns gets 54 s.
- **sign, 12 s +**: a regroup-sized column job plus two decisions (add or subtract, then the sign).
- Mixed sets (Start practice) compare each problem's time to its own skill's budget, so one median works across skills.
These are starting guesses, not measured; Daylan approved them as such. After a few weeks of real use the stored seconds per attempt can be used to tune them. The same budgets decide whether an attempt counts as within time for skill mastery (`mastery.md` §2).

## Decided by Daylan (Nov 21 2026)

These were the open questions on this page. Daylan answered 1, 2, 6, 7 and 8 in the Lumen Studio chat and left 3, 4 and 5 unanswered, so their defaults stand. The remaining open questions are in `open-questions.md`.

1. **Kindergarten and 0.** Yes. 0 can be a number (6 + 0, 8 − 0) and a difference (7 − 7). Sums run 1–10, differences 0–10.
2. **Grade 1 division.** No division in grade 1. The old `g1.div.within20` skill is removed and Setup does not offer ÷ for grade 1. Division starts in grade 2.
3. **Grade 4 thousandths (default kept).** Addition and subtraction only, as their own skills after hundredths, whole parts under 10. Slightly past the 2021 syllabus, which adds and subtracts to 2 places.
4. **Decimal multiplication (default kept).** Decimal (up to 2 places) × one digit 2–9, grades 4–8. No decimal × decimal, no decimal division.
5. **Grade 4 two-digit divisor (default kept).** One separate last skill in grade 4 and in the grade 5–8 reviews: a 3-digit number ÷ 11–19, about half with a remainder.
6. **Grades 7–8 integer subtraction.** Yes. New skills after integer addition: Subtract a negative, then any signs (grade 7 with two and three digits, grade 8 with three digits). Same layout and 6-cell cap as integer addition.
7. **Quotient direction.** Left to right, highest place first. The one exception to ones-first entry (`marking.md` §1).
8. **Scratch boxes.** Yes, for carries and trades. Behaviour in `scratch.md`. Never marked and add no width.

## Syllabus source

- Ministry of Education, Singapore. *Mathematics Syllabus, Primary One to Six*, implementation starting with the 2021 Primary One cohort (updated Oct 2025). Number and Algebra strand, Whole Numbers and Decimals sub-strands, by level: https://www.moe.gov.sg/media/files/primary/2021-primary-mathematics-syllabus-p1-to-p6.pdf
- Ministry of Education, Singapore. *G2 and G3 Mathematics Syllabuses, Secondary One to Four*, implementation starting with the 2020 Secondary One cohort. Secondary One, N1 1.3: "negative numbers, integers, rational numbers, real numbers and their four operations." https://www.moe.gov.sg/api/media/d415c25d-cf29-4b05-83da-9713f38edd14/2020-G2-and-G3-Mathematics-Syllabuses.pdf
- MOE syllabus index page: https://www.moe.gov.sg/primary/curriculum/syllabus

What the syllabus says at each level, for the parts Lumen uses (checked against the PDF):

- **P1**: adding and subtracting within 100, using algorithms; mental calculation within 20, and a 2-digit number and ones without renaming; multiplying within 40; dividing within 20. Lumen leaves grade-1 division out by Daylan's choice (Nov 21 2026); dividing starts in grade 2.
- **P2**: addition and subtraction algorithms up to 3 digits; multiplication tables of 2, 3, 4, 5 and 10; multiplying and dividing within those tables.
- **P3**: addition and subtraction algorithms up to 4 digits; tables of 6, 7, 8 and 9; division with remainder; multiplication and division algorithms up to 3 digits by 1 digit.
- **P4**: numbers up to 100 000; multiplication algorithm up to 4 digits by 1 digit and up to 3 digits by 2 digits; division algorithm up to 4 digits by 1 digit; decimals to 3 places (place value); adding and subtracting decimals up to 2 places; multiplying and dividing decimals up to 2 places by a 1-digit whole number.
- **P5**: whole numbers up to 10 million; multiplying and dividing whole numbers and decimals by 10, 100, 1000 and their multiples; order of operations. The spec holds P5 at the P4 operations, so the ×10/100/1000 work is not on Lumen's path.
- **P6** (standard): no new whole-number or decimal operations; the number work is fractions, percentage, ratio and algebra, which Lumen leaves out. So grade 6 holds the P4–P5 column work, as the spec says ("the number work later topics assume"). The P6 Foundation level does list multiplying and dividing decimals.
- **Sec 1**: integers and their four operations (above). The spec's "same signs add, different signs subtract, child picks the sign" is the spec's own method, not a syllabus line.

Where Lumen goes slightly past the 2021 syllabus because the spec asks for it: thousandths in column add/subtract (G4), two-digit divisors (G4). Both are flagged above. Integer subtraction in grades 7–8 goes past the spec's original list (which named adding integers only) by Daylan's choice on Nov 21 2026; the Sec 1 syllabus line covers the four operations on integers without giving an order.
