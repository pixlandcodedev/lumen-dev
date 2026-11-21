import rawBudgets from '../../docs/product/budgets.json' with { type: 'json' }
import rawSkills from '../../docs/product/skills.json' with { type: 'json' }

export type Op = 'add' | 'sub' | 'mul' | 'div'
export type Grade = 'K' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8'
export type NeedsTrade = 'always' | 'never' | 'mixed'
export type NeedsRemainder = 'none' | 'required' | 'mixed'
export type SignRule = 'same-negative' | 'different' | 'any' | 'second-negative'

export interface OperandSpec {
  role: string
  min: number
  max: number
  scales: number[]
  sign: string
  values?: number[]
}

export interface SkillConstraints {
  result?: { min?: number; max?: number; nonZero?: boolean }
  tradeShare?: number
  remainderShare?: number
  acrossZero?: boolean
  anyDecimal?: boolean
  someScale?: number
  swapOrder?: boolean
  quotientMinDigits?: number
  multiplierNoZeroDigit?: boolean
  signs?: SignRule
}

export interface Skill {
  id: string
  grade: Grade
  order: number
  op: Op
  name: string
  line: string
  operands: [OperandSpec, OperandSpec]
  constraints: SkillConstraints
  maxColumns: number
  isFact: boolean
  needsTrade: NeedsTrade
  needsRemainder: NeedsRemainder
  signed: boolean
  budgetClass: string
  syllabusNote: string
}

export interface BudgetClass {
  baseSeconds: number
  perColumnSeconds: number
}

/**
 * Daylan, Nov 21 2026, and the product update: last 10 all right, and each
 * one at or under the skill's current budget. The same bar for untimed learners.
 * `withinTime: "each"` means every attempt, not the median. Exactly the budget counts.
 */
export const SKILL_MASTERY = {
  window: 10,
  maxMisses: 0,
  altWindow: null as number | null,
  altMaxMisses: null as number | null,
  withinTime: 'each' as 'each' | 'median' | false,
}

export const skills = rawSkills as Skill[]

const budgetClasses = rawBudgets.classes as Record<string, BudgetClass>

export function budgetFor(skill: Skill): number {
  const cls = budgetClasses[skill.budgetClass]
  if (!cls) throw new Error(`missing budget class ${skill.budgetClass}`)
  return cls.baseSeconds + cls.perColumnSeconds * Math.max(0, skill.maxColumns - 3)
}

export function skillsByGrade(grade: Grade): Skill[] {
  return skills.filter((skill) => skill.grade === grade).sort((a, b) => a.order - b.order)
}

export function skillById(id: string): Skill {
  const skill = skills.find((item) => item.id === id)
  if (!skill) throw new Error(`unknown skill ${id}`)
  return skill
}

export const GRADE_BLURB: Record<Grade, string> = {
  K: 'Add and subtract within 10.',
  '1': 'Add and subtract within 100, and multiply with the product inside 40.',
  '2': 'Add and subtract within 1,000, and the tables of 2, 3, 4, 5 and 10.',
  '3': 'Four-digit addition and subtraction, the remaining tables, and division.',
  '4': 'Decimals, two-digit multiplication, and long division.',
  '5': 'The same operations, held: five-digit numbers, decimals, and long division.',
  '6': 'Decimals, long multiplication, and long division.',
  '7': 'Add and subtract integers, then review decimals and long division.',
  '8': 'Add and subtract integers, then review decimals and long division.',
}

export function defaultOps(grade: Grade): { add: boolean; sub: boolean; mul: boolean; div: boolean } {
  if (grade === 'K') return { add: true, sub: true, mul: false, div: false }
  if (grade === '1') return { add: true, sub: true, mul: true, div: false }
  return { add: true, sub: true, mul: true, div: true }
}

export function hasScratch(skill: Skill): boolean {
  if (skill.budgetClass === 'longdiv') return true
  return (skill.op === 'add' || skill.op === 'sub' || skill.op === 'mul') && !skill.isFact && skill.needsTrade !== 'never'
}

export function scratchRows(skill: Skill): 0 | 1 | 2 {
  if (!hasScratch(skill) || skill.budgetClass === 'longdiv') return 0
  return skill.budgetClass === 'partial' ? 2 : 1
}
