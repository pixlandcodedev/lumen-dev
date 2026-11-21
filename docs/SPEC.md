# Lumen specification

> The attached `uploads/SPEC.md` was not present on disk (`/agent/uploads/SPEC_a3f6.md` did not exist) when this repository was created. This file records the constraints from the phase 0–1 task and the curriculum implemented in `src/core/curriculum.ts`. It is the working source of truth until the original attachment is restored. The curriculum is data, so a Product catalog can replace the table without changing the generator.

Lumen is a fully local column-arithmetic practice app for one family, kindergarten through eighth grade.

## Runtime

- No network calls and no AI calls while the app is running.
- No analytics.
- No fonts fetched at runtime. Use the system font stack, or a font that is bundled with the app.
- Answers are exact. A number is an integer magnitude plus a decimal scale from 0 through 3. Floating point is not used for an answer.
- A problem that spans more than 6 place columns is rejected. A sign and a decimal point are not place columns. The ones place of a number less than 1 counts.

## Do not build

- Accounts, sync, a backend, or anything that leaves the device.
- Analytics, remote fonts, or a runtime call to an AI or other network service.
- Phases after the arithmetic core until a later task asks for them. This run stops at the placeholder home screen and the pure core.
- Publishing or deploying the app.

## Curriculum

Skills follow the path order in `src/core/curriculum.ts`. Each skill has an id, grade, operation, name, one-line description, operand ranges, whether it is a fact, whether it needs a remainder, and a sign rule. Grades K–6 are non-negative. Grades 7–8 integer addition uses same-sign, different-sign, or either-sign rules:

- Same sign: add the absolute values and keep the sign.
- Different signs: subtract the smaller absolute value from the larger and keep the sign of the larger. A tie is zero, stored as sign +1.
- Integer subtraction is addition of the opposite, then one of those two rules.

Fact tables are closed: addition and subtraction “within N” use operands whose relevant sum or minuend is at most N. Multiplication and division facts use factors from 0 through 10 (divisor from 1 through 10).

Regrouping skills must show a carry or a trade. Across-zero skills must trade through at least one zero. Remainder skills must leave a positive remainder. The generator redraws until the independent checker and the 6-column width check both pass, and fails with `SkillCannotFitError` when a skill cannot.

## Worked solution

Every generated problem records the full column solution: carries and trades per column (including a trade across zero), partial products for a multi-digit multiplier, long-division steps and remainder, decimal placement, and the result sign.

The checker recomputes the answer, every partial product, and the remainder from the operands. It does not trust the generator’s scratch values.
