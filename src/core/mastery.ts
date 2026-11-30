import { SKILL_MASTERY, budgetFor, type Skill } from './catalog.ts'

export interface AttemptLite {
  correct: boolean
  seconds: number
  timed: boolean
  at: string
  /** Saved with the attempt. Missing only for an in-memory value that still names a fallback budget. */
  limitSeconds?: number
}

export interface SkillMastery {
  mastered: boolean
  /** Attempts considered, newest last. */
  recent: AttemptLite[]
  /** When the last 10 are all right but some are over time. Null otherwise. Family only. */
  overTime: number | null
  early: boolean
  correct: number
  total: number
}

export function skillBudget(skill: Skill): number {
  return budgetFor(skill)
}

/** The limit saved on the attempt. `fallback` is only for a value that has none yet. */
export function attemptLimit(item: AttemptLite, fallback: number): number {
  return typeof item.limitSeconds === 'number' && item.limitSeconds > 0 ? item.limitSeconds : fallback
}

/**
 * Last `window` attempts, all right, and (when withinTime is "each") each
 * seconds <= that attempt's own limitSeconds. Exactly the limit counts.
 * Fewer than `window` is not mastered. A later change to budgets.json does not
 * move a stored limit. Untimed attempts use the same test.
 */
export function masteryOf(attempts: readonly AttemptLite[], budget: number, rule = SKILL_MASTERY): SkillMastery {
  const recent = attempts.slice(-20)
  const window = recent.slice(-rule.window)
  const correct = window.filter((item) => item.correct).length
  const early = recent.length < 4
  const limit = (item: AttemptLite) => attemptLimit(item, budget)
  const over = window.filter((item) => item.seconds > limit(item)).length
  const allRight = window.length === rule.window && window.every((item) => item.correct)
  const overTime = allRight && over > 0 ? over : null
  let mastered = false
  if (window.length >= rule.window) {
    const misses = window.length - correct
    const timeOk =
      rule.withinTime === false
        ? true
        : rule.withinTime === 'median'
          ? median(window.map((item) => item.seconds / limit(item))) <= 1
          : window.every((item) => item.seconds <= limit(item))
    mastered = misses <= rule.maxMisses && timeOk
  }
  return { mastered, recent, overTime, early, correct: recent.filter((item) => item.correct).length, total: recent.length }
}

export function setMastered(correct: number, total: number): boolean {
  return total >= 8 && correct / total >= 0.95
}

export function setFluent(timed: boolean, correct: number, total: number, ratios: number[]): boolean {
  if (!timed || !setMastered(correct, total)) return false
  return median(ratios) <= 1
}

export function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
}

export function dayStreak(practiceDays: readonly string[], today: string): number {
  const days = new Set(practiceDays)
  const cursor = new Date(`${today}T12:00:00`)
  if (!days.has(today)) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(isoDate(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function isoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const MARKS = [
  { id: 'first-set', name: 'First finished set' },
  { id: 'perfect-set', name: 'A perfect set' },
  { id: 'fluent-set', name: 'A fluent timed set' },
  { id: 'three-days', name: 'Practice on three different days' },
  { id: 'five-days', name: 'Practice on five different days' },
  { id: 'fifteen-trades', name: 'Fifteen correct problems that needed a trade' },
  { id: 'twenty-facts', name: 'Twenty correct multiplication or division facts' },
] as const

export interface MarkCounters {
  finishedSets: number
  tradeCorrect: number
  factCorrect: number
  practiceDays: number
}

export function newMarkIds(input: {
  already: readonly string[]
  finished: boolean
  correct: number
  total: number
  fluent: boolean
  practiceDays: number
  tradeCorrect: number
  factCorrect: number
}): string[] {
  if (!input.finished) return []
  const earned = new Set(input.already)
  const fresh: string[] = []
  const grant = (id: string, ok: boolean) => {
    if (ok && !earned.has(id)) fresh.push(id)
  }
  grant('first-set', input.finished)
  grant('perfect-set', input.correct === input.total)
  grant('fluent-set', input.fluent)
  grant('three-days', input.practiceDays >= 3)
  grant('five-days', input.practiceDays >= 5)
  grant('fifteen-trades', input.tradeCorrect >= 15)
  grant('twenty-facts', input.factCorrect >= 20)
  return fresh
}
