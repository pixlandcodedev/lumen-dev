import {
  columnAdd,
  columnSubtract,
  longDivision,
  partialProducts,
  sumPartialProducts,
} from './columns.ts'
import {
  alignMagnitude,
  exact,
  isScale,
  negateSign,
  type Exact,
  type Scale,
  type Sign,
} from './exact.ts'
import type { Skill, WorkedSolution } from './types.ts'

interface SignedSum {
  result: Exact
  magnitudeOp: 'add' | 'sub'
  signRule: 'same-sign' | 'different-signs'
  /** Aligned magnitudes actually combined, larger first when subtracting. */
  left: bigint
  right: bigint
}

function workingScale(a: Exact, b: Exact): Scale {
  const scale = Math.max(a.scale, b.scale)
  if (!isScale(scale)) {
    throw new Error('working scale is outside 0..3')
  }
  return scale
}

export function signedAdd(a: Exact, b: Exact): SignedSum {
  const scale = workingScale(a, b)
  const am = alignMagnitude(a, scale)
  const bm = alignMagnitude(b, scale)
  if (a.sign === b.sign) {
    const magnitude = am + bm
    const sign: Sign = magnitude === 0n ? 1 : a.sign
    return {
      result: exact(sign, magnitude, scale),
      magnitudeOp: 'add',
      signRule: 'same-sign',
      left: am,
      right: bm,
    }
  }
  if (am === bm) {
    return {
      result: exact(1, 0n, scale),
      magnitudeOp: 'sub',
      signRule: 'different-signs',
      left: am,
      right: bm,
    }
  }
  if (am > bm) {
    return {
      result: exact(a.sign, am - bm, scale),
      magnitudeOp: 'sub',
      signRule: 'different-signs',
      left: am,
      right: bm,
    }
  }
  return {
    result: exact(b.sign, bm - am, scale),
    magnitudeOp: 'sub',
    signRule: 'different-signs',
    left: bm,
    right: am,
  }
}

function blank(op: WorkedSolution['op'], operands: readonly [Exact, Exact]): Pick<
  WorkedSolution,
  | 'op'
  | 'operands'
  | 'rewrittenAddition'
  | 'remainder'
  | 'partialProducts'
  | 'divisionSteps'
  | 'tradedAcrossZero'
> {
  return {
    op,
    operands,
    rewrittenAddition: null,
    remainder: null,
    partialProducts: [],
    divisionSteps: [],
    tradedAcrossZero: false,
  }
}

function finishAddLike(
  skill: Skill,
  operands: readonly [Exact, Exact],
  rewritten: readonly [Exact, Exact] | null,
  combined: SignedSum,
  schoolSubtraction: { minuend: bigint; subtrahend: bigint } | null,
): WorkedSolution {
  const base = blank(skill.op, operands)
  if (schoolSubtraction) {
    const worked = columnSubtract(schoolSubtraction.minuend, schoolSubtraction.subtrahend)
    return {
      ...base,
      result: exact(1, worked.magnitude, workingScale(operands[0], operands[1])),
      signRule: 'non-negative',
      magnitudeOp: 'sub',
      decimalPlaces: workingScale(operands[0], operands[1]),
      resultSign: 1,
      columns: worked.columns,
      regrouped: worked.regrouped,
      tradedAcrossZero: worked.tradedAcrossZero,
    }
  }
  const worked =
    combined.magnitudeOp === 'add'
      ? { ...columnAdd(combined.left, combined.right), tradedAcrossZero: false }
      : columnSubtract(combined.left, combined.right)
  const signRule = skill.signRule === 'non-negative' ? 'non-negative' : combined.signRule
  return {
    ...base,
    rewrittenAddition: rewritten,
    result: combined.result,
    signRule,
    magnitudeOp: combined.magnitudeOp,
    decimalPlaces: combined.result.scale,
    resultSign: combined.result.sign,
    columns: worked.columns,
    regrouped: worked.regrouped,
    tradedAcrossZero: worked.tradedAcrossZero,
  }
}

export function solve(skill: Skill, operands: readonly [Exact, Exact]): WorkedSolution {
  const [left, right] = operands
  if (skill.op === 'add') {
    return finishAddLike(skill, operands, null, signedAdd(left, right), null)
  }
  if (skill.op === 'sub') {
    if (skill.signRule === 'non-negative') {
      const scale = workingScale(left, right)
      return finishAddLike(skill, operands, null, signedAdd(left, right), {
        minuend: alignMagnitude(left, scale),
        subtrahend: alignMagnitude(right, scale),
      })
    }
    const flipped = exact(
      right.magnitude === 0n ? 1 : negateSign(right.sign),
      right.magnitude,
      right.scale,
    )
    const rewritten: readonly [Exact, Exact] = [left, flipped]
    return finishAddLike(skill, operands, rewritten, signedAdd(left, flipped), null)
  }
  if (skill.op === 'mul') {
    const scaleSum = left.scale + right.scale
    if (!isScale(scaleSum)) {
      throw new Error(`product scale ${scaleSum} is outside 0..3`)
    }
    const partials = partialProducts(left.magnitude, right.magnitude)
    const summed = sumPartialProducts(partials)
    const negative = left.sign !== right.sign && left.magnitude !== 0n && right.magnitude !== 0n
    const result = exact(negative ? -1 : 1, summed.magnitude, scaleSum)
    const regrouped =
      partials.some((partial) => partial.columns.some((column) => column.outgoing > 0)) ||
      summed.columns.some((column) => column.outgoing > 0)
    const signsDiffer =
      left.sign !== right.sign && left.magnitude !== 0n && right.magnitude !== 0n
    const signRule =
      skill.signRule === 'non-negative' ? 'non-negative' : signsDiffer ? 'different-signs' : 'same-sign'
    return {
      ...blank('mul', operands),
      result,
      signRule,
      magnitudeOp: 'mul',
      decimalPlaces: scaleSum,
      resultSign: result.sign,
      columns: summed.columns,
      partialProducts: partials,
      regrouped,
    }
  }
  if (right.magnitude === 0n) {
    throw new Error('division by zero')
  }
  if (right.scale !== 0) {
    throw new Error('division by a decimal divisor is not in this core')
  }
  const divided = longDivision(left.magnitude, right.magnitude)
  const result = exact(1, divided.quotient, left.scale)
  return {
    ...blank('div', operands),
    result,
    remainder: divided.remainder,
    signRule: 'non-negative',
    magnitudeOp: 'div',
    decimalPlaces: left.scale,
    resultSign: 1,
    columns: [],
    divisionSteps: divided.steps,
    regrouped: false,
  }
}
