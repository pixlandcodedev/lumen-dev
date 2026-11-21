import { check, checkWidth } from './check.ts'
import {
  MAX_PLACE_COLUMNS,
  alignMagnitude,
  columnsFor,
  exact,
  isScale,
  type Exact,
  type Sign,
} from './exact.ts'
import { rngFromSeed, type Rng } from './rng.ts'
import { solve } from './solve.ts'
import type { GeneratedProblem, OperandRange, Skill } from './types.ts'
import { placeColumnWidth } from './width.ts'

const MAX_ATTEMPTS = 64

export class SkillCannotFitError extends Error {
  readonly skillId: string

  constructor(skillId: string, detail: string) {
    super(`Skill ${skillId} cannot fit within ${MAX_PLACE_COLUMNS} place columns: ${detail}`)
    this.name = 'SkillCannotFitError'
    this.skillId = skillId
  }
}

/** Lower bound on place columns. Above 6, every draw is rejected. */
export function minimumPlaceColumns(skill: Skill): number {
  let minimum = 1
  for (const operand of skill.operands) {
    minimum = Math.max(minimum, columnsFor(BigInt(operand.magnitudeMin), operand.scale))
  }
  if (skill.op === 'mul') {
    const scale = skill.operands[0].scale + skill.operands[1].scale
    if (!isScale(scale)) {
      return MAX_PLACE_COLUMNS + 1
    }
    const product = BigInt(skill.operands[0].magnitudeMin) * BigInt(skill.operands[1].magnitudeMin)
    minimum = Math.max(minimum, columnsFor(product, scale))
  }
  return minimum
}

export function generate(skill: Skill, seed: number): GeneratedProblem {
  const minimum = minimumPlaceColumns(skill)
  if (minimum > MAX_PLACE_COLUMNS) {
    throw new SkillCannotFitError(
      skill.id,
      `the smallest operands already span ${minimum} place columns`,
    )
  }
  const rng = rngFromSeed(seed)
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const operands = drawOperands(skill, rng)
    if (!operands || !operandsInRange(skill, operands)) {
      continue
    }
    if (skill.op === 'sub' && skill.signRule === 'non-negative' && !minuendCovers(operands[0], operands[1])) {
      continue
    }
    let solution
    try {
      solution = solve(skill, operands)
    } catch {
      continue
    }
    const verdict = check(skill.op, solution)
    const width = placeColumnWidth(solution)
    if (!verdict.ok || !checkWidth(solution).ok || width > MAX_PLACE_COLUMNS) {
      continue
    }
    if (skill.requiresRegroup && !solution.regrouped) {
      continue
    }
    if (skill.forbidsRegroup && solution.regrouped) {
      continue
    }
    if (skill.requiresAcrossZero && !solution.tradedAcrossZero) {
      continue
    }
    if (skill.requiresRemainder && (solution.remainder === null || solution.remainder <= 0n)) {
      continue
    }
    if (skill.division === 'exact' && solution.remainder !== 0n) {
      continue
    }
    if (!withinFacts(skill, operands, solution.result.magnitude, solution.remainder)) {
      continue
    }
    return { skillId: skill.id, seed, operands, solution, width }
  }
  throw new SkillCannotFitError(
    skill.id,
    `no draw passed the checker and fit within ${MAX_PLACE_COLUMNS} place columns after ${MAX_ATTEMPTS} attempts`,
  )
}

function withinFacts(
  skill: Skill,
  operands: readonly [Exact, Exact],
  quotient?: bigint,
  remainder?: bigint | null,
): boolean {
  if (!skill.isFact || skill.factLimit === null) {
    return true
  }
  const limit = BigInt(skill.factLimit)
  const [left, right] = operands
  if (left.scale !== 0 || right.scale !== 0 || left.sign !== 1 || right.sign !== 1) {
    return false
  }
  if (skill.op === 'add') {
    return left.magnitude <= limit && right.magnitude <= limit && left.magnitude + right.magnitude <= limit
  }
  if (skill.op === 'sub') {
    return left.magnitude <= limit && right.magnitude <= left.magnitude
  }
  if (skill.op === 'mul') {
    return left.magnitude <= limit && right.magnitude <= limit
  }
  if (right.magnitude < 1n || right.magnitude > limit || remainder !== 0n) {
    return false
  }
  const quot = quotient ?? left.magnitude / right.magnitude
  return quot <= limit && left.magnitude === quot * right.magnitude
}

function operandsInRange(skill: Skill, operands: readonly [Exact, Exact]): boolean {
  return operands.every((operand, index) => {
    const spec = skill.operands[index]
    return spec ? inRange(operand, spec) : false
  })
}

function inRange(value: Exact, spec: OperandRange): boolean {
  if (value.scale !== spec.scale) {
    return false
  }
  const magnitude = Number(value.magnitude)
  if (!Number.isSafeInteger(magnitude) || magnitude < spec.magnitudeMin || magnitude > spec.magnitudeMax) {
    return false
  }
  if (value.magnitude === 0n) {
    return spec.magnitudeMin === 0 && spec.sign !== 'negative'
  }
  if (spec.sign === 'non-negative') {
    return value.sign === 1
  }
  if (spec.sign === 'negative') {
    return value.sign === -1
  }
  return true
}

function minuendCovers(left: Exact, right: Exact): boolean {
  const scale = Math.max(left.scale, right.scale)
  if (!isScale(scale)) {
    return false
  }
  return alignMagnitude(left, scale) >= alignMagnitude(right, scale)
}

function drawOperands(skill: Skill, rng: Rng): readonly [Exact, Exact] | null {
  if (skill.isFact) {
    return drawFacts(skill, rng)
  }
  if (skill.op === 'div') {
    const drawn = skill.division === 'exact' ? drawExact(skill, rng) : drawRemainder(skill, rng)
    return drawn ? materialize(skill, drawn, [1, 1]) : null
  }
  if (skill.op === 'mul') {
    const drawn = drawProduct(skill, rng, skill.requiresRegroup)
    return drawn ? materialize(skill, drawn, signsFor(skill, rng)) : null
  }
  if (skill.requiresAcrossZero) {
    const drawn = drawAcross(skill, rng)
    return drawn ? materialize(skill, drawn, [1, 1]) : null
  }
  if (skill.op === 'add' && skill.signRule === 'different-signs') {
    const drawn = drawTrade(skill, rng)
    if (!drawn) {
      return null
    }
    const sign: Sign = rng.bit() === 0 ? 1 : -1
    return materialize(skill, drawn, [sign, sign === 1 ? -1 : 1])
  }
  if (skill.op === 'add' && skill.signRule === 'either-sign' && skill.requiresRegroup) {
    if (rng.bit() === 0) {
      const drawn = drawCarry(skill, rng)
      if (!drawn) {
        return null
      }
      const sign: Sign = rng.bit() === 0 ? 1 : -1
      return materialize(skill, drawn, [sign, sign])
    }
    const drawn = drawTrade(skill, rng)
    if (!drawn) {
      return null
    }
    const sign: Sign = rng.bit() === 0 ? 1 : -1
    return materialize(skill, drawn, [sign, sign === 1 ? -1 : 1])
  }
  if (skill.op === 'add' && skill.requiresRegroup) {
    const drawn = drawCarry(skill, rng)
    return drawn ? materialize(skill, drawn, signsFor(skill, rng)) : null
  }
  if (skill.op === 'add' && skill.forbidsRegroup) {
    const drawn = drawNoCarry(skill, rng)
    return drawn ? materialize(skill, drawn, [1, 1]) : null
  }
  if (skill.op === 'add') {
    const drawn = drawAny(skill, rng)
    return drawn ? materialize(skill, drawn, signsFor(skill, rng)) : null
  }
  if (skill.requiresRegroup) {
    const drawn = drawTrade(skill, rng)
    return drawn ? materialize(skill, drawn, signsFor(skill, rng)) : null
  }
  if (skill.forbidsRegroup) {
    const drawn = drawNoTrade(skill, rng)
    return drawn ? materialize(skill, drawn, [1, 1]) : null
  }
  if (skill.signRule === 'non-negative') {
    const drawn = drawCoveringSubtraction(skill, rng)
    return drawn ? materialize(skill, drawn, [1, 1]) : null
  }
  const drawn = drawAny(skill, rng)
  return drawn ? materialize(skill, drawn, signsFor(skill, rng)) : null
}

function signsFor(skill: Skill, rng: Rng): readonly [Sign, Sign] {
  if (skill.signRule === 'non-negative') {
    return [1, 1]
  }
  if (skill.signRule === 'same-sign') {
    const sign: Sign = rng.bit() === 0 ? 1 : -1
    return [sign, sign]
  }
  if (skill.signRule === 'different-signs') {
    const sign: Sign = rng.bit() === 0 ? 1 : -1
    return [sign, sign === 1 ? -1 : 1]
  }
  return [rng.bit() === 0 ? 1 : -1, rng.bit() === 0 ? 1 : -1]
}

function materialize(
  skill: Skill,
  magnitudes: readonly [number, number],
  signs: readonly [Sign, Sign],
): readonly [Exact, Exact] | null {
  const left = asExact(magnitudes[0], skill.operands[0], signs[0])
  const right = asExact(magnitudes[1], skill.operands[1], signs[1])
  if (!left || !right) {
    return null
  }
  return [left, right]
}

function asExact(magnitude: number, spec: OperandRange, sign: Sign): Exact | null {
  if (!Number.isInteger(magnitude) || magnitude < spec.magnitudeMin || magnitude > spec.magnitudeMax) {
    return null
  }
  if (magnitude === 0) {
    return spec.magnitudeMin === 0 && spec.sign !== 'negative' ? exact(1, 0n, spec.scale) : null
  }
  if (spec.sign === 'non-negative' && sign !== 1) {
    return null
  }
  if (spec.sign === 'negative' && sign !== -1) {
    return null
  }
  return exact(sign, BigInt(magnitude), spec.scale)
}

function drawFacts(skill: Skill, rng: Rng): readonly [Exact, Exact] | null {
  const limit = skill.factLimit
  if (limit === null) {
    return null
  }
  if (skill.op === 'add') {
    const left = rng.int(0, limit)
    return materialize(skill, [left, rng.int(0, limit - left)], [1, 1])
  }
  if (skill.op === 'sub') {
    const left = rng.int(0, limit)
    return materialize(skill, [left, rng.int(0, left)], [1, 1])
  }
  if (skill.op === 'mul') {
    return materialize(skill, [rng.int(0, limit), rng.int(0, limit)], [1, 1])
  }
  const quotient = rng.int(0, limit)
  const divisor = rng.int(1, limit)
  return materialize(skill, [quotient * divisor, divisor], [1, 1])
}

function drawAny(skill: Skill, rng: Rng): readonly [number, number] | null {
  const [left, right] = skill.operands
  return [rng.int(left.magnitudeMin, left.magnitudeMax), rng.int(right.magnitudeMin, right.magnitudeMax)]
}

function drawCoveringSubtraction(skill: Skill, rng: Rng): readonly [number, number] | null {
  const [left, right] = skill.operands
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const minuend = rng.int(left.magnitudeMin, left.magnitudeMax)
    const subtrahend = rng.int(right.magnitudeMin, right.magnitudeMax)
    const scale = Math.max(left.scale, right.scale)
    if (!isScale(scale)) {
      return null
    }
    const minuendUnits = BigInt(minuend) * 10n ** BigInt(scale - left.scale)
    const subtrahendUnits = BigInt(subtrahend) * 10n ** BigInt(scale - right.scale)
    if (minuendUnits >= subtrahendUnits) {
      return [minuend, subtrahend]
    }
  }
  return null
}

function drawNoCarry(skill: Skill, rng: Rng): readonly [number, number] | null {
  const [left, right] = skill.operands
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const lenA = chooseLength(left.magnitudeMin, left.magnitudeMax, rng)
    const lenB = chooseLength(right.magnitudeMin, right.magnitudeMax, rng)
    if (lenA === null || lenB === null) {
      return null
    }
    const drawn = noCarryMagnitudes(lenA, lenB, rng)
    if (inside(drawn, left, right)) {
      return drawn
    }
  }
  return null
}

function drawCarry(skill: Skill, rng: Rng): readonly [number, number] | null {
  const [left, right] = skill.operands
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const baseA = rng.int(left.magnitudeMin, left.magnitudeMax)
    const baseB = rng.int(right.magnitudeMin, right.magnitudeMax)
    const forced = forceOnesSum(baseA, baseB, left, right, rng)
    if (forced) {
      return forced
    }
  }
  return null
}

function drawNoTrade(skill: Skill, rng: Rng): readonly [number, number] | null {
  const [left, right] = skill.operands
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const lenA = chooseLength(left.magnitudeMin, left.magnitudeMax, rng)
    if (lenA === null) {
      return null
    }
    const lenB = chooseLength(right.magnitudeMin, Math.min(right.magnitudeMax, 10 ** lenA - 1), rng)
    if (lenB === null || lenB > lenA) {
      continue
    }
    const drawn = noTradeMagnitudes(lenA, lenB, rng)
    if (inside(drawn, left, right)) {
      return drawn
    }
  }
  return null
}

function drawTrade(skill: Skill, rng: Rng): readonly [number, number] | null {
  const [left, right] = skill.operands
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const len = chooseLengthAtLeast(left.magnitudeMin, left.magnitudeMax, 2, rng)
    if (len === null) {
      return null
    }
    const drawn = regroupSubMagnitudes(len, rng)
    if (inside(drawn, left, right)) {
      return drawn
    }
  }
  return null
}

function drawAcross(skill: Skill, rng: Rng): readonly [number, number] | null {
  const [left, right] = skill.operands
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const len = chooseLengthAtLeast(left.magnitudeMin, left.magnitudeMax, 3, rng)
    if (len === null) {
      return null
    }
    const drawn = acrossZeroMagnitudes(len, rng)
    if (inside(drawn, left, right)) {
      return drawn
    }
  }
  return null
}

function drawProduct(skill: Skill, rng: Rng, forceCarry: boolean): readonly [number, number] | null {
  const [left, right] = skill.operands
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const baseA = rng.int(left.magnitudeMin, left.magnitudeMax)
    const baseB = rng.int(right.magnitudeMin, right.magnitudeMax)
    if (!forceCarry) {
      return [baseA, baseB]
    }
    const forced = forceOnesProduct(baseA, baseB, left, right, rng)
    if (forced) {
      return forced
    }
  }
  return null
}

function drawRemainder(skill: Skill, rng: Rng): readonly [number, number] | null {
  const [dividend, divisorSpec] = skill.operands
  const divisorMin = Math.max(2, divisorSpec.magnitudeMin)
  if (divisorMin > divisorSpec.magnitudeMax) {
    return null
  }
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const divisor = rng.int(divisorMin, divisorSpec.magnitudeMax)
    const remainder = rng.int(1, divisor - 1)
    const minQuotient = ceilDiv(dividend.magnitudeMin - remainder, divisor)
    const maxQuotient = Math.floor((dividend.magnitudeMax - remainder) / divisor)
    if (minQuotient > maxQuotient) {
      continue
    }
    const quotient = rng.int(minQuotient, maxQuotient)
    const value = quotient * divisor + remainder
    if (value >= dividend.magnitudeMin && value <= dividend.magnitudeMax) {
      return [value, divisor]
    }
  }
  return null
}

function drawExact(skill: Skill, rng: Rng): readonly [number, number] | null {
  const [dividend, divisorSpec] = skill.operands
  if (divisorSpec.magnitudeMin <= 0) {
    return null
  }
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const divisor = rng.int(divisorSpec.magnitudeMin, divisorSpec.magnitudeMax)
    const minQuotient = ceilDiv(dividend.magnitudeMin, divisor)
    const maxQuotient = Math.floor(dividend.magnitudeMax / divisor)
    if (minQuotient > maxQuotient) {
      continue
    }
    const quotient = rng.int(minQuotient, maxQuotient)
    const value = quotient * divisor
    if (value >= dividend.magnitudeMin && value <= dividend.magnitudeMax) {
      return [value, divisor]
    }
  }
  return null
}

function ceilDiv(numerator: number, denominator: number): number {
  if (numerator <= 0) {
    return 0
  }
  return Math.floor((numerator + denominator - 1) / denominator)
}

function inside(
  drawn: readonly [number, number],
  left: OperandRange,
  right: OperandRange,
): boolean {
  return (
    drawn[0] >= left.magnitudeMin &&
    drawn[0] <= left.magnitudeMax &&
    drawn[1] >= right.magnitudeMin &&
    drawn[1] <= right.magnitudeMax
  )
}

function chooseLength(min: number, max: number, rng: Rng): number | null {
  return chooseLengthAtLeast(min, max, 1, rng)
}

function chooseLengthAtLeast(min: number, max: number, least: number, rng: Rng): number | null {
  const minLen = Math.max(least, min <= 0 ? 1 : String(min).length)
  const maxLen = String(Math.max(0, max)).length
  const choices: number[] = []
  for (let length = minLen; length <= maxLen; length += 1) {
    const lo = length === 1 ? 0 : 10 ** (length - 1)
    const hi = 10 ** length - 1
    if (Math.max(min, lo) <= Math.min(max, hi)) {
      choices.push(length)
    }
  }
  if (choices.length === 0) {
    return null
  }
  return choices[rng.int(0, choices.length - 1)] ?? null
}

function digitsToMagnitude(lsb: readonly number[]): number {
  let value = 0
  for (let index = lsb.length - 1; index >= 0; index -= 1) {
    value = value * 10 + (lsb[index] ?? 0)
  }
  return value
}

function noCarryMagnitudes(lenA: number, lenB: number, rng: Rng): readonly [number, number] {
  const places = Math.max(lenA, lenB, 1)
  const left: number[] = []
  const right: number[] = []
  for (let place = 0; place < places; place += 1) {
    const leftOn = place < lenA
    const rightOn = place < lenB
    const leftLo = leftOn && place === lenA - 1 && lenA > 1 ? 1 : 0
    const rightLo = rightOn && place === lenB - 1 && lenB > 1 ? 1 : 0
    const leftHi = leftOn ? 9 : 0
    const rightHi = rightOn ? 9 : 0
    let leftDigit = leftOn ? rng.int(leftLo, leftHi) : 0
    let rightMax = rightOn ? Math.min(rightHi, 9 - leftDigit) : 0
    let rightMin = rightOn ? rightLo : 0
    if (rightMin > rightMax) {
      const capped = Math.min(leftHi, 9 - rightLo)
      leftDigit = rng.int(leftLo, Math.max(leftLo, capped))
      rightMax = rightOn ? Math.min(rightHi, 9 - leftDigit) : 0
      rightMin = rightOn ? rightLo : 0
    }
    const rightDigit = rightOn ? rng.int(rightMin, Math.max(rightMin, rightMax)) : 0
    left.push(leftOn ? leftDigit : 0)
    right.push(rightOn ? rightDigit : 0)
  }
  return [digitsToMagnitude(left), digitsToMagnitude(right)]
}

function noTradeMagnitudes(lenA: number, lenB: number, rng: Rng): readonly [number, number] {
  const left: number[] = []
  const right: number[] = []
  const places = Math.max(lenA, lenB, 1)
  for (let place = 0; place < places; place += 1) {
    const leftOn = place < lenA
    const rightOn = place < lenB
    const leftLo = leftOn && place === lenA - 1 && lenA > 1 ? 1 : 0
    const rightLo = rightOn && place === lenB - 1 && lenB > 1 ? 1 : 0
    const leftDigit = leftOn ? rng.int(Math.max(leftLo, rightOn ? rightLo : 0), 9) : 0
    const rightDigit = rightOn ? rng.int(rightLo, Math.max(rightLo, leftDigit)) : 0
    left.push(leftDigit)
    right.push(rightOn ? Math.min(rightDigit, leftDigit) : 0)
  }
  return [digitsToMagnitude(left), digitsToMagnitude(right)]
}

function regroupSubMagnitudes(length: number, rng: Rng): readonly [number, number] {
  const left: number[] = Array.from({ length }, () => 0)
  const right: number[] = Array.from({ length }, () => 0)
  const ones = rng.int(0, 8)
  left[0] = ones
  right[0] = rng.int(ones + 1, 9)
  const tens = rng.int(1, 9)
  left[1] = tens
  right[1] = rng.int(0, tens - 1)
  for (let place = 2; place < length; place += 1) {
    const digit = rng.int(place === length - 1 ? 1 : 0, 9)
    left[place] = digit
    right[place] = rng.int(0, digit)
  }
  return [digitsToMagnitude(left), digitsToMagnitude(right)]
}

function acrossZeroMagnitudes(length: number, rng: Rng): readonly [number, number] {
  const left: number[] = Array.from({ length }, () => 0)
  const right: number[] = Array.from({ length }, () => 0)
  const ones = rng.int(0, 8)
  left[0] = ones
  right[0] = rng.int(ones + 1, 9)
  left[1] = 0
  right[1] = rng.int(0, 9)
  const lender = rng.int(1, 9)
  left[2] = lender
  right[2] = rng.int(0, lender - 1)
  for (let place = 3; place < length; place += 1) {
    const digit = rng.int(place === length - 1 ? 1 : 0, 9)
    left[place] = digit
    right[place] = rng.int(0, digit)
  }
  return [digitsToMagnitude(left), digitsToMagnitude(right)]
}

function forceOnesSum(
  left: number,
  right: number,
  leftSpec: OperandRange,
  rightSpec: OperandRange,
  rng: Rng,
): readonly [number, number] | null {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const leftDigit = rng.int(0, 9)
    const rightMin = 10 - leftDigit
    if (rightMin > 9) {
      continue
    }
    const rightDigit = rng.int(rightMin, 9)
    const nextLeft = left - (left % 10) + leftDigit
    const nextRight = right - (right % 10) + rightDigit
    if (
      nextLeft >= leftSpec.magnitudeMin &&
      nextLeft <= leftSpec.magnitudeMax &&
      nextRight >= rightSpec.magnitudeMin &&
      nextRight <= rightSpec.magnitudeMax
    ) {
      return [nextLeft, nextRight]
    }
  }
  return null
}

function forceOnesProduct(
  left: number,
  right: number,
  leftSpec: OperandRange,
  rightSpec: OperandRange,
  rng: Rng,
): readonly [number, number] | null {
  const pairs: Array<[number, number]> = []
  for (let leftDigit = 0; leftDigit <= 9; leftDigit += 1) {
    for (let rightDigit = 0; rightDigit <= 9; rightDigit += 1) {
      if (leftDigit * rightDigit >= 10) {
        pairs.push([leftDigit, rightDigit])
      }
    }
  }
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const pair = pairs[rng.int(0, pairs.length - 1)]
    if (!pair) {
      continue
    }
    const nextLeft = left - (left % 10) + pair[0]
    const nextRight = right - (right % 10) + pair[1]
    if (
      nextLeft >= leftSpec.magnitudeMin &&
      nextLeft <= leftSpec.magnitudeMax &&
      nextRight >= rightSpec.magnitudeMin &&
      nextRight <= rightSpec.magnitudeMax
    ) {
      return [nextLeft, nextRight]
    }
  }
  return null
}
