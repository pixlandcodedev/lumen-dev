import { curriculum } from './curriculum.ts'
import type { Exact, Scale, Sign } from './exact.ts'
import { generate } from './generate.ts'
import type { ColumnStep, DivisionStep, GeneratedProblem, PartialProduct, WorkedSolution } from './types.ts'

/**
 * JSON shape shared with a future Swift port.
 * Magnitudes and other big integers are decimal strings. Scales are 0..3.
 * `sign` is 1 or -1, and zero is always sign 1.
 */

export interface ExactJSON {
  sign: Sign
  magnitude: string
  scale: Scale
}

export interface ColumnStepJSON {
  place: number
  leftDigit: number
  rightDigit: number
  incoming: number
  written: number
  outgoing: number
  regrouped: boolean
  tradedAcrossZero: boolean
}

export interface PartialProductJSON {
  digit: number
  shift: number
  unshifted: string
  shifted: string
  columns: ColumnStepJSON[]
}

export interface DivisionStepJSON {
  index: number
  broughtDown: number
  working: string
  quotientDigit: number
  product: string
  remainder: string
}

export interface SolutionJSON {
  op: WorkedSolution['op']
  operands: [ExactJSON, ExactJSON]
  rewrittenAddition: [ExactJSON, ExactJSON] | null
  result: ExactJSON
  remainder: string | null
  signRule: WorkedSolution['signRule']
  magnitudeOp: WorkedSolution['magnitudeOp']
  decimalPlaces: number
  resultSign: Sign
  columns: ColumnStepJSON[]
  partialProducts: PartialProductJSON[]
  divisionSteps: DivisionStepJSON[]
  regrouped: boolean
  tradedAcrossZero: boolean
}

export interface ProblemJSON {
  skillId: string
  seed: number
  width: number
  operands: [ExactJSON, ExactJSON]
  solution: SolutionJSON
}

export interface FixtureFile {
  version: 1
  problems: ProblemJSON[]
}

export function exactToJSON(value: Exact): ExactJSON {
  return { sign: value.sign, magnitude: value.magnitude.toString(), scale: value.scale }
}

function columnToJSON(column: ColumnStep): ColumnStepJSON {
  return { ...column }
}

function partialToJSON(partial: PartialProduct): PartialProductJSON {
  return {
    digit: partial.digit,
    shift: partial.shift,
    unshifted: partial.unshifted.toString(),
    shifted: partial.shifted.toString(),
    columns: partial.columns.map(columnToJSON),
  }
}

function divisionToJSON(step: DivisionStep): DivisionStepJSON {
  return {
    index: step.index,
    broughtDown: step.broughtDown,
    working: step.working.toString(),
    quotientDigit: step.quotientDigit,
    product: step.product.toString(),
    remainder: step.remainder.toString(),
  }
}

export function solutionToJSON(solution: WorkedSolution): SolutionJSON {
  return {
    op: solution.op,
    operands: [exactToJSON(solution.operands[0]), exactToJSON(solution.operands[1])],
    rewrittenAddition: solution.rewrittenAddition
      ? [exactToJSON(solution.rewrittenAddition[0]), exactToJSON(solution.rewrittenAddition[1])]
      : null,
    result: exactToJSON(solution.result),
    remainder: solution.remainder === null ? null : solution.remainder.toString(),
    signRule: solution.signRule,
    magnitudeOp: solution.magnitudeOp,
    decimalPlaces: solution.decimalPlaces,
    resultSign: solution.resultSign,
    columns: solution.columns.map(columnToJSON),
    partialProducts: solution.partialProducts.map(partialToJSON),
    divisionSteps: solution.divisionSteps.map(divisionToJSON),
    regrouped: solution.regrouped,
    tradedAcrossZero: solution.tradedAcrossZero,
  }
}

export function problemToJSON(problem: GeneratedProblem): ProblemJSON {
  return {
    skillId: problem.skillId,
    seed: problem.seed,
    width: problem.width,
    operands: [exactToJSON(problem.operands[0]), exactToJSON(problem.operands[1])],
    solution: solutionToJSON(problem.solution),
  }
}

/** Two stable samples of every skill, in path order. */
export function sampleFixtures(seeds: readonly number[] = [1, 2]): FixtureFile {
  const problems: ProblemJSON[] = []
  for (const skill of curriculum) {
    for (const seed of seeds) {
      problems.push(problemToJSON(generate(skill, seed)))
    }
  }
  return { version: 1, problems }
}
