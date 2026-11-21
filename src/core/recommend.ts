import { budgetFor, skillsByGrade, type Grade, type Skill } from './catalog.ts'
import { masteryOf, type AttemptLite } from './mastery.ts'

export function recommend(input: {
  grade: Grade
  ops: Record<Skill['op'], boolean>
  attempts: Record<string, AttemptLite[]>
  timedSets: boolean
}): { skill: Skill; sentence: string } {
  const path = skillsByGrade(input.grade).filter((skill) => input.ops[skill.op])
  const first = path[0]
  if (!first) throw new Error('no skills')
  const any = path.some((skill) => (input.attempts[skill.id]?.length ?? 0) > 0)
  if (!any) return { skill: first, sentence: `Start with ${first.name}.` }
  const gradeName = input.grade === 'K' ? 'kindergarten' : input.grade
  for (const skill of path) {
    const attempts = input.attempts[skill.id] ?? []
    if (attempts.length < 4) continue
    const state = masteryOf(attempts, budgetFor(skill))
    const recent = attempts.slice(-20)
    const correct = recent.filter((item) => item.correct).length
    if (!state.mastered && correct / recent.length < 0.8) {
      return {
        skill,
        sentence: `Practice ${skill.name} next: it is not holding yet (${correct} of ${recent.length} right lately).`,
      }
    }
  }
  for (const skill of path) {
    const attempts = input.attempts[skill.id] ?? []
    const state = masteryOf(attempts, budgetFor(skill))
    if (state.mastered) continue
    if (attempts.length < 4) {
      return { skill, sentence: `Practice ${skill.name} next: it is the next skill on the grade ${gradeName} path.` }
    }
    if (state.overTime !== null) {
      return {
        skill,
        sentence: `Keep practicing ${skill.name}: all right lately; ${state.overTime} of the last 10 over time.`,
      }
    }
    const recent = attempts.slice(-20)
    const correct = recent.filter((item) => item.correct).length
    return { skill, sentence: `Keep practicing ${skill.name}: it is close (${correct} of ${recent.length} right lately).` }
  }
  const oldest = [...path].sort((a, b) => lastAt(input.attempts[a.id]) - lastAt(input.attempts[b.id]))[0] ?? first
  if (!input.timedSets) {
    return { skill: oldest, sentence: `Everything on the grade ${gradeName} path is mastered; try ${oldest.name} as a timed set.` }
  }
  return { skill: oldest, sentence: `Everything on the grade ${gradeName} path is mastered; keep ${oldest.name} fresh.` }
}

function lastAt(attempts: AttemptLite[] | undefined): number {
  const last = attempts?.[attempts.length - 1]
  return last ? Date.parse(last.at) : 0
}

export function familyOverTimeLine(count: number): string {
  return `All right; ${count} of the last 10 over time.`
}
