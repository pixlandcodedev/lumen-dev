import { skillById, skillsByGrade, type Grade, type Skill } from './catalog.ts'
import type { LearnerRecord } from './storage.ts'

export const PICK_GRADES: Grade[] = ['K', '1', '2', '3', '4', '5', '6', '7', '8']

/** Skills a child sees on Home: their own grade, in path order. */
export function childSkills(grade: Grade): Skill[] {
  return skillsByGrade(grade)
}

/** Skills shown under one grade chip. Same order as the path. */
export function skillsForGrade(grade: Grade): Skill[] {
  return skillsByGrade(grade)
}

/** A parent may choose any skill in the catalog. An unknown id is refused. */
export function chooseSkill(skillId: string): Skill | null {
  try {
    return skillById(skillId)
  } catch {
    return null
  }
}

/** Remember the pick on the learner. The set itself is stored like any one-skill set. */
export function rememberPick(learner: LearnerRecord, skillId: string, at: string): LearnerRecord | null {
  if (!chooseSkill(skillId)) return null
  return { ...learner, skillPick: { skillId, at } }
}
