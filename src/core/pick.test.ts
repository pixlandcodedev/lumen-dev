import { describe, expect, it } from 'vitest'
import { exportBackup, readBackup } from './backup.ts'
import { childSkills, chooseSkill, rememberPick, skillsForGrade } from './pick.ts'
import { APP_VERSION, type AppRecord, type LearnerRecord } from './storage.ts'
import { commitSession, makeLearner } from '../record.ts'
import { drawProblem } from './draw.ts'
import { rngFromSeed } from './rng.ts'

const now = '2026-11-29T16:00:00-07:00'

function baseLearner(): LearnerRecord {
  return makeLearner(
    { name: 'Maya', grade: '3', ops: { add: true, sub: true, mul: true, div: true }, timed: false, setSize: 8 },
    now,
  )
}

describe('parent skill pick', () => {
  it('lets a grade 3 learner choose a grade 6 skill, and keeps the child list on grade 3', () => {
    const child = childSkills('3').map((skill) => skill.id)
    expect(child.every((id) => id.startsWith('g3.'))).toBe(true)
    expect(child).not.toContain('g6.div.long2d')
    const picked = chooseSkill('g6.div.long2d')
    expect(picked?.grade).toBe('6')
    expect(chooseSkill('no.such.skill')).toBeNull()
    expect(skillsForGrade('6').map((skill) => skill.id)).toContain('g6.div.long2d')
    expect(skillsForGrade('K').every((skill) => skill.grade === 'K')).toBe(true)
  })

  it('stores the pick on the learner and keeps it through a backup round trip', () => {
    const learner = rememberPick(baseLearner(), 'g6.div.long2d', now)
    expect(learner?.skillPick).toEqual({ skillId: 'g6.div.long2d', at: now })
    expect(rememberPick(baseLearner(), 'missing', now)).toBeNull()
    const record: AppRecord = {
      version: APP_VERSION,
      createdAt: now,
      updatedAt: now,
      device: { activeLearnerId: learner!.id },
      parentLock: null,
      learners: [learner!],
    }
    const text = JSON.stringify(exportBackup(record, now))
    const back = readBackup(text, now)
    expect(back.ok).toBe(true)
    if (!back.ok) return
    expect(back.preview.record.learners[0]?.skillPick).toEqual({ skillId: 'g6.div.long2d', at: now })
  })

  it('counts the chosen skill like any one-skill set', () => {
    const learner = rememberPick(baseLearner(), 'g6.div.long2d', now)
    expect(learner).not.toBeNull()
    if (!learner) return
    const skill = chooseSkill('g6.div.long2d')
    expect(skill).not.toBeNull()
    if (!skill) return
    const problem = drawProblem(skill, rngFromSeed(4))
    const saved = commitSession(learner, {
      id: 's1',
      kind: 'skill',
      skillIds: [skill.id],
      seed: 4,
      timed: false,
      startedAt: now,
      now,
      localDate: '2026-11-29',
      finished: true,
      results: [{ problem, correct: true, seconds: 12 }],
    })
    expect(saved.skillPick?.skillId).toBe('g6.div.long2d')
    expect(saved.sessions[0]?.kind).toBe('skill')
    expect(saved.sessions[0]?.skillIds).toEqual(['g6.div.long2d'])
    expect(saved.sessions[0]?.setSize).toBe(1)
    expect(saved.skillRecent['g6.div.long2d']?.[0]?.correct).toBe(true)
    expect(saved.skillRecent['g6.div.long2d']?.[0]?.limitSeconds).toBe(problem.budgetSeconds)
  })
})
