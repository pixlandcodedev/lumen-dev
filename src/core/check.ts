import type { Grade } from './catalog.ts'
import type { CheckForm } from './storage.ts'
import type { Problem } from './draw.ts'
import raw from './checks.json'

const lists = raw.lists as Record<Grade, Record<CheckForm, Problem[]>>

export function checkProblems(grade: Grade, form: CheckForm): Problem[] {
  return lists[grade][form]
}

export { raw as checkLists }
