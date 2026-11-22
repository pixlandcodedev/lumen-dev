import { skillById, type Skill } from './catalog.ts'
import { buildSet, type Problem, type SetRequest } from './draw.ts'
import { formatNum } from './num.ts'

/** Long division is the bracket skill, not a division fact or a remainder fact. */
export function isLongDivision(problem: Problem): boolean {
  return skillById(problem.skillId).budgetClass === 'longdiv'
}

/** One Letter page: 12 problems, or 6 when every problem is long division. */
export function paperSize(setSize: number, allLongDivision: boolean): number {
  return Math.min(Math.max(0, setSize), allLongDivision ? 6 : 12)
}

/**
 * Same skill mix as Start practice, in walked path order, not shuffled.
 * Not stored and not counted toward mastery.
 */
export function paperSet(path: Skill[], request: SetRequest): Problem[] {
  const full = paperSize(request.setSize, false)
  const probe = buildSet(path, { ...request, kind: 'start', setSize: full, order: 'walked' })
  const allLong = probe.length > 0 && probe.every(isLongDivision)
  const size = paperSize(request.setSize, allLong)
  if (size === probe.length) return probe
  return buildSet(path, { ...request, kind: 'start', setSize: size, order: 'walked' })
}

/** The printed key. Scratch stays blank; this string is the only answer text. */
export function paperAnswer(problem: Problem): string {
  if (problem.op === 'div') {
    const quotient = formatNum(problem.result)
    return problem.remainder > 0 ? `${quotient} r ${problem.remainder}` : quotient
  }
  if (problem.op === 'mul' && problem.partials.length >= 2) {
    const ones = problem.partials[0] ?? 0
    const tens = problem.partials[1] ?? 0
    return `${ones}, ${tens}, ${formatNum(problem.result)}`
  }
  return formatNum(problem.result)
}
