import { skillsByGrade, type Grade, type Skill } from './catalog.ts'
import type { Entry } from './entry.ts'
import type { Problem } from './draw.ts'
import type { CheckForm, CheckItemRecord, CheckRecord, LearnerRecord } from './storage.ts'

const ORDER: Grade[] = ['K', '1', '2', '3', '4', '5', '6', '7', '8']

export function previousGrade(grade: Grade): Grade | null {
  const index = ORDER.indexOf(grade)
  if (index <= 0) return null
  return ORDER[index - 1] ?? null
}

/** Repeat skills from the start until there are at least 20. A longer path stays as it is. */
export function repeatEvenly(skills: readonly Skill[], minimum = 20): Skill[] {
  if (skills.length === 0) return []
  if (skills.length >= minimum) return [...skills]
  const out: Skill[] = []
  for (let i = 0; out.length < minimum; i += 1) out.push(skills[i % skills.length] as Skill)
  return out
}

export function checkSkills(grade: Grade, form: CheckForm): Skill[] {
  if (form === 'ending') return repeatEvenly(skillsByGrade(grade))
  const previous = previousGrade(grade)
  const prior = previous ? skillsByGrade(previous) : []
  return repeatEvenly([...prior, ...skillsByGrade(grade)])
}

export interface SkillResult {
  skillId: string
  label: 'Looks solid' | 'Check this one'
  wrong: CheckItemRecord[]
}

/** A repeated skill is solid only when every problem for it is right. */
export function scoreCheck(items: readonly CheckItemRecord[]): SkillResult[] {
  const order: string[] = []
  const groups = new Map<string, CheckItemRecord[]>()
  for (const item of items) {
    const list = groups.get(item.skillId)
    if (list) list.push(item)
    else {
      groups.set(item.skillId, [item])
      order.push(item.skillId)
    }
  }
  return order.map((skillId) => {
    const rows = groups.get(skillId) ?? []
    const wrong = rows.filter((item) => !item.correct)
    return { skillId, label: wrong.length === 0 ? 'Looks solid' : 'Check this one', wrong }
  })
}

export function earliestFlagged(results: readonly SkillResult[]): string | null {
  return results.find((item) => item.label === 'Check this one')?.skillId ?? null
}

export interface CompareCell {
  label: 'Looks solid' | 'Check this one' | 'Not done yet.' | '—'
  wrong: CheckItemRecord[]
}

export interface CompareRow {
  skillId: string
  beginning: CompareCell
  ending: CompareCell
}

const notDone: CompareCell = { label: 'Not done yet.', wrong: [] }

/** Side by side. A missing finished check is "Not done yet." for every skill. */
export function compareChecks(beginning: CheckRecord | null, ending: CheckRecord | null): CompareRow[] {
  const ids: string[] = []
  const push = (items: CheckItemRecord[]) => {
    for (const item of items) if (!ids.includes(item.skillId)) ids.push(item.skillId)
  }
  if (beginning) push(beginning.items)
  if (ending) push(ending.items)
  const beginScore = beginning ? new Map(scoreCheck(beginning.items).map((item) => [item.skillId, item])) : null
  const endScore = ending ? new Map(scoreCheck(ending.items).map((item) => [item.skillId, item])) : null
  return ids.map((skillId) => ({
    skillId,
    beginning: cellFor(beginScore?.get(skillId), beginning !== null),
    ending: cellFor(endScore?.get(skillId), ending !== null),
  }))
}

function cellFor(result: SkillResult | undefined, finished: boolean): CompareCell {
  if (!finished) return notDone
  if (!result) return { label: '—', wrong: [] }
  return { label: result.label, wrong: result.wrong }
}

export function unfinishedCheckLine(form: 'beginning' | 'ending'): string {
  const article = form === 'ending' ? 'An' : 'A'
  return `${article} ${form} check is not finished.`
}

export function unfinishedCheck(learner: LearnerRecord): CheckRecord | null {
  return [...learner.checks].reverse().find((item) => item.endedAt === null) ?? null
}

export function latestFinished(learner: LearnerRecord, form: CheckForm, grade: Grade): CheckRecord | null {
  return [...learner.checks].reverse().find((item) => item.form === form && item.grade === grade && item.endedAt !== null) ?? null
}

export function startCheck(learner: LearnerRecord, form: CheckForm, id: string, now: string, localDate: string): LearnerRecord {
  const check: CheckRecord = { id, form, grade: learner.grade, startedAt: now, endedAt: null, localDate, items: [] }
  return { ...learner, checks: [...learner.checks, check] }
}

export function answerCheck(learner: LearnerRecord, checkId: string, item: CheckItemRecord): LearnerRecord {
  return {
    ...learner,
    checks: learner.checks.map((check) => (check.id === checkId ? { ...check, items: [...check.items, item] } : check)),
  }
}

export function finishCheck(learner: LearnerRecord, checkId: string, endedAt: string): LearnerRecord {
  return {
    ...learner,
    checks: learner.checks.map((check) => (check.id === checkId ? { ...check, endedAt } : check)),
  }
}

export function discardCheck(learner: LearnerRecord, checkId: string): LearnerRecord {
  return { ...learner, checks: learner.checks.filter((check) => check.id !== checkId) }
}

export function typedAnswer(problem: Problem, entry: Entry): string {
  const sign = entry.signMinus ? '−' : ''
  if (problem.op === 'div') {
    const quotient = (entry.quotient ?? []).filter((slot) => slot !== null).join('')
    const remainder = (entry.remainder ?? []).filter((slot) => slot !== null).join('')
    if (!quotient && !remainder) return ''
    return remainder ? `${quotient || '0'} R ${remainder}` : `${sign}${quotient}`
  }
  if (entry.product) {
    const digits = entry.product.digits
    const places = entry.product.pointPlaces
    if (!digits) return ''
    if (places === null || places === undefined) return `${sign}${digits}`
    const whole = digits.slice(0, Math.max(0, digits.length - places)) || '0'
    return `${sign}${whole}.${digits.slice(digits.length - places)}`
  }
  const row = entry.sum ?? entry.answer
  if (!row) return ''
  return `${sign}${fixedText(row.slots, row.decimal)}`
}

function fixedText(slots: readonly (string | null)[], decimal: number): string {
  const chars = slots.map((slot) => slot ?? ' ')
  if (decimal <= 0) return chars.join('').trim().replace(/ /g, '')
  const cut = Math.max(0, chars.length - decimal)
  const whole = chars.slice(0, cut).join('').trim().replace(/ /g, '')
  const frac = chars.slice(cut).join('').replace(/ /g, '')
  if (!whole && !frac) return ''
  return `${whole || '0'}.${frac}`
}
