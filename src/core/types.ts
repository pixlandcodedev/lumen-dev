import type { Exact, Scale, Sign } from './exact.ts'

export type Grade = 'K' | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
export type Operation = 'add' | 'sub' | 'mul' | 'div'

/**
 * Sign policy for the skill.
 * Grades K–6 are `non-negative`. Grades 7–8 integer addition uses the other three.
 */
export type SignRule = 'non-negative' | 'same-sign' | 'different-signs' | 'either-sign'

export interface OperandRange {
  /** Inclusive bounds on the non-negative magnitude, in units of 10^-scale. */
  magnitudeMin: number
  magnitudeMax: number
  scale: Scale
  sign: 'non-negative' | 'negative' | 'either'
}

export interface Skill {
  id: string
  grade: Grade
  op: Operation
  name: string
  /** Single line, no embedded newline. */
  description: string
  /** `[left, right]`. For division, dividend then divisor. For multiplication, multiplicand then multiplier. */
  operands: readonly [OperandRange, OperandRange]
  isFact: boolean
  /** Inclusive table limit. Null when the skill is not a fact. */
  factLimit: number | null
  requiresRemainder: boolean
  requiresRegroup: boolean
  /** No-regroup skills. The generator rejects a draw that carries or trades. */
  forbidsRegroup: boolean
  requiresAcrossZero: boolean
  signRule: SignRule
  /**
   * `remainder` is whole-number division with a remainder.
   * `exact` divides a decimal by a whole number and lands evenly at the dividend's scale.
   */
  division: 'none' | 'remainder' | 'exact'
}

export interface ColumnStep {
  /** 0 is the least significant digit of this row. */
  place: number
  leftDigit: number
  rightDigit: number
  /** Carry or other value entering the column. Subtraction stores 0 here; the borrow is `outgoing`. */
  incoming: number
  written: number
  /** Carry out of an addition or multiplication column, or 1 when a subtraction column trades. */
  outgoing: number
  regrouped: boolean
  /** This column's trade walked through at least one zero to reach a lender. */
  tradedAcrossZero: boolean
}

export interface PartialProduct {
  /** Multiplier digit, 0–9. */
  digit: number
  /** Place of that digit. 0 is the ones place of the multiplier. */
  shift: number
  /** multiplicand × digit, before the place shift. */
  unshifted: bigint
  /** unshifted × 10^shift. */
  shifted: bigint
  columns: ColumnStep[]
}

export interface DivisionStep {
  index: number
  broughtDown: number
  /** Remainder brought into this digit, after appending `broughtDown`. */
  working: bigint
  quotientDigit: number
  /** quotientDigit × divisor. */
  product: bigint
  remainder: bigint
}

export interface WorkedSolution {
  op: Operation
  operands: readonly [Exact, Exact]
  /**
   * Subtraction of signed integers is rewritten as addition of the opposite.
   * Null for every other skill, including non-negative column subtraction.
   */
  rewrittenAddition: readonly [Exact, Exact] | null
  result: Exact
  /** Null when the operation is not division. */
  remainder: bigint | null
  /**
   * `non-negative` for K–6.
   * Otherwise the rule actually applied to the pair that was added (after a subtraction rewrite).
   */
  signRule: 'non-negative' | 'same-sign' | 'different-signs'
  /** Operation performed on the absolute values. */
  magnitudeOp: 'add' | 'sub' | 'mul' | 'div'
  /** How many digits of `result` sit to the right of the decimal point. */
  decimalPlaces: number
  resultSign: Sign
  /** Column record for the final addition, school subtraction, or sum of partial products. */
  columns: ColumnStep[]
  partialProducts: PartialProduct[]
  divisionSteps: DivisionStep[]
  regrouped: boolean
  tradedAcrossZero: boolean
}

export interface GeneratedProblem {
  skillId: string
  seed: number
  operands: readonly [Exact, Exact]
  solution: WorkedSolution
  width: number
}

export interface CheckResult {
  ok: boolean
  reasons: string[]
}
