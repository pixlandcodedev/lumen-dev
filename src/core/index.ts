export {
  MAX_PLACE_COLUMNS,
  SCALES,
  alignMagnitude,
  columnsFor,
  digitCount,
  exact,
  fromDigits,
  isScale,
  msbDigits,
  negateSign,
  signedUnits,
  toDigits,
  type Exact,
  type Scale,
  type Sign,
} from './exact.ts'

export { rngFromSeed, type Rng } from './rng.ts'

export {
  curriculum,
  defineSkill,
  gradeRank,
  skillById,
} from './curriculum.ts'

export {
  columnAdd,
  columnMultiply,
  columnSubtract,
  longDivision,
  partialProducts,
  sumPartialProducts,
} from './columns.ts'

export { solve, signedAdd } from './solve.ts'
export { check, checkWidth } from './check.ts'
export { placeColumnWidth } from './width.ts'
export { SkillCannotFitError, generate, minimumPlaceColumns } from './generate.ts'
export {
  exactToJSON,
  problemToJSON,
  sampleFixtures,
  solutionToJSON,
  type ExactJSON,
  type FixtureFile,
  type ProblemJSON,
  type SolutionJSON,
} from './fixtures.ts'

export type {
  CheckResult,
  ColumnStep,
  DivisionStep,
  GeneratedProblem,
  Grade,
  OperandRange,
  Operation,
  PartialProduct,
  SignRule,
  Skill,
  WorkedSolution,
} from './types.ts'
