import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { exportBackup, readBackup } from './backup.ts'
import { checkProblems } from './check.ts'
import { checkSkills, compareChecks, discardCheck, earliestFlagged, finishCheck, answerCheck, scoreCheck, startCheck, typedAnswer, unfinishedCheckLine } from './check-plan.ts'
import { skillById, skillsByGrade, type Grade } from './catalog.ts'
import { selfCheck } from './draw.ts'
import { createEntry, typeDigit, verdict } from './entry.ts'
import { APP_VERSION, type AppRecord } from './storage.ts'
import { makeLearner } from '../record.ts'

const now = '2026-11-29T16:00:00-07:00'
const LIST_HASH = '14a807fd06b7458b8472fcfa581d9de4ee8abb969b66c65ce76ace4d21b5ea25'

describe('diagnostic check lists', () => {
  it('keeps the committed lists stable', () => {
    const data = JSON.parse(readFileSync(new URL('./checks.json', import.meta.url), 'utf8')) as {
      lists: Record<string, { beginning: { skillId: string; text: string }[]; ending: { skillId: string; text: string }[] }>
    }
    const lines: string[] = []
    for (const grade of ['K', '1', '2', '3', '4', '5', '6', '7', '8']) {
      for (const form of ['beginning', 'ending'] as const) {
        for (const problem of data.lists[grade]?.[form] ?? []) lines.push(`${grade} ${form} ${problem.skillId} ${problem.text}`)
      }
    }
    expect(createHash('sha256').update(lines.join('\n')).digest('hex')).toBe(LIST_HASH)
  })

  it('matches the grade rules, stays inside the column cap, and does not share problems', () => {
    expect(skillsByGrade('3')).toHaveLength(10)
    expect(skillsByGrade('4')).toHaveLength(12)
    expect(skillsByGrade('K')).toHaveLength(2)
    expect(checkProblems('4', 'beginning')).toHaveLength(22)
    expect(checkProblems('4', 'ending')).toHaveLength(20)
    expect(checkProblems('K', 'beginning')).toHaveLength(20)
    expect(checkProblems('K', 'ending')).toHaveLength(20)
    for (const grade of ['K', '1', '2', '3', '4', '5', '6', '7', '8'] as Grade[]) {
      for (const form of ['beginning', 'ending'] as const) {
        const problems = checkProblems(grade, form)
        const skills = checkSkills(grade, form)
        expect(problems.map((problem) => problem.skillId)).toEqual(skills.map((skill) => skill.id))
        const texts = new Set<string>()
        for (const problem of problems) {
          expect(selfCheck(problem), problem.text).toBeNull()
          expect(problem.width).toBeLessThanOrEqual(skillById(problem.skillId).maxColumns)
          expect(problem.width).toBeLessThanOrEqual(6)
          expect(texts.has(problem.text)).toBe(false)
          texts.add(problem.text)
        }
      }
      const beginning = new Set(checkProblems(grade, 'beginning').map((problem) => problem.text))
      for (const problem of checkProblems(grade, 'ending')) expect(beginning.has(problem.text)).toBe(false)
    }
    const ending = checkProblems('4', 'ending').map((problem) => problem.skillId)
    expect(ending.filter((id) => id === ending[0]).length).toBe(2)
    const kindergarten = checkProblems('K', 'beginning').map((problem) => problem.skillId)
    expect(kindergarten.every((id) => id.startsWith('k.'))).toBe(true)
    expect(kindergarten.filter((id) => id === kindergarten[0]).length).toBe(10)
  })
})

describe('diagnostic scoring', () => {
  it('marks a repeated skill solid only when every problem is right', () => {
    const items = [
      { skillId: 'g3.add.4d', problem: '1 + 1', answer: '2', correct: true },
      { skillId: 'g3.add.4d', problem: '2 + 2', answer: '5', correct: false },
      { skillId: 'g3.sub.4d', problem: '9 − 4', answer: '5', correct: true },
    ]
    const scored = scoreCheck(items)
    expect(scored[0]).toMatchObject({ skillId: 'g3.add.4d', label: 'Check this one' })
    expect(scored[0]?.wrong).toHaveLength(1)
    expect(scored[1]?.label).toBe('Looks solid')
    expect(earliestFlagged(scored)).toBe('g3.add.4d')
    expect(unfinishedCheckLine('ending')).toBe('An ending check is not finished.')
    expect(unfinishedCheckLine('beginning')).toBe('A beginning check is not finished.')
    const compared = compareChecks(
      { id: 'c1', form: 'beginning', grade: '4', startedAt: now, endedAt: now, localDate: '2026-11-29', items },
      null,
    )
    expect(compared[0]?.ending.label).toBe('Not done yet.')
    expect(compared[0]?.beginning.label).toBe('Check this one')
    expect(compared[1]?.ending.label).toBe('Not done yet.')
  })

  it('leaves Mastered untouched, can resume or discard, and survives a backup', () => {
    const learner = makeLearner(
      { name: 'Maya', grade: '4', ops: { add: true, sub: true, mul: true, div: true }, timed: true, setSize: 8 },
      now,
    )
    learner.skillRecent = { 'g4.add.5d': [{ correct: true, seconds: 10, timed: true, ratio: 0.5, limitSeconds: 20, at: now }] }
    learner.counters.bestRun = 4
    const before = structuredClone(learner)
    let next = startCheck(learner, 'beginning', 'c1', now, '2026-11-29')
    next = answerCheck(next, 'c1', { skillId: 'g3.add.4d', problem: '1 + 1', answer: '2', correct: true })
    expect(next.checks[0]?.endedAt).toBeNull()
    expect(next.checks[0]?.items).toHaveLength(1)
    const resumed = next.checks[0]?.items.length
    expect(resumed).toBe(1)
    next = finishCheck(next, 'c1', now)
    expect({ ...next, checks: [] }).toEqual({ ...before, checks: [] })
    expect(next.skillRecent).toEqual(before.skillRecent)
    const dropped = discardCheck(answerCheck(startCheck(learner, 'ending', 'c2', now, '2026-11-29'), 'c2', { skillId: 'g4.add.5d', problem: '3 + 3', answer: '6', correct: true }), 'c2')
    expect(dropped.checks).toEqual([])
    const record: AppRecord = {
      version: APP_VERSION,
      createdAt: now,
      updatedAt: now,
      device: { activeLearnerId: next.id },
      parentLock: null,
      learners: [next],
    }
    const loaded = readBackup(JSON.stringify(exportBackup(record, now)), now)
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return
    expect(loaded.preview.record.learners[0]?.checks[0]?.items[0]?.answer).toBe('2')
    expect(loaded.preview.record.learners[0]?.skillRecent).toEqual(before.skillRecent)
  })

  it('reads a typed answer from the sheet', () => {
    const problem = checkProblems('K', 'ending')[0]
    expect(problem).toBeTruthy()
    if (!problem) return
    let entry = createEntry(problem, 'none')
    const digits = String(Math.abs(problem.result.n))
    for (const ch of [...digits].reverse()) entry = typeDigit(entry, ch)
    expect(verdict(problem, entry)).toBe('Correct.')
    expect(typedAnswer(problem, entry).replace('−', '')).toContain(digits)
  })
})
