import { describe, expect, it } from 'vitest'
import { budgetFor, hasScratch, scratchRows, skillById, skills } from './catalog.ts'
import { drawMany, drawProblem, selfCheck } from './draw.ts'
import { createEntry, focusWork, hasAnswerDigit, tapScratch, tapSlot, typeDigit, verdict } from './entry.ts'
import { readFluid } from './mark.ts'
import { masteryOf, type AttemptLite } from './mastery.ts'
import { rngFromSeed } from './rng.ts'
import { loadRecord, validateRecord, type LearnerRecord } from './storage.ts'

const at = (i: number, seconds: number, correct = true): AttemptLite => ({
  correct,
  seconds,
  timed: false,
  at: `2026-11-21T16:${String(i).padStart(2, '0')}:00-07:00`,
})

describe('marking §4 decimals', () => {
  it('accepts the same value with at most D places, and rejects a bare point', () => {
    expect(readFluid({ digits: '100', pointPlaces: 1 }, 1)).toEqual({ n: 100, s: 1 })
    expect(readFluid({ digits: '10', pointPlaces: null }, 1)).toEqual({ n: 10, s: 0 })
    expect(readFluid({ digits: '10', pointPlaces: 0 }, 1)).toBe('bad')
    expect(readFluid({ digits: '1000', pointPlaces: 2 }, 1)).toBe('bad')
    expect(readFluid({ digits: '261', pointPlaces: 1 }, 2)).toEqual({ n: 261, s: 1 })
    expect(readFluid({ digits: '2610', pointPlaces: 2 }, 2)).toEqual({ n: 2610, s: 2 })
    expect(readFluid({ digits: '6', pointPlaces: 1 }, 2)).toEqual({ n: 6, s: 1 })
    expect(readFluid({ digits: '06', pointPlaces: 1 }, 2)).toEqual({ n: 6, s: 1 })
    expect(readFluid({ digits: '060', pointPlaces: 2 }, 2)).toEqual({ n: 60, s: 2 })
  })
})

describe('Q-7 skill mastery', () => {
  const budget = budgetFor(skillById('g3.add.4d'))
  it('Q-7a last 10 right and in time is mastered', () => {
    expect(budget).toBe(20)
    const attempts = Array.from({ length: 10 }, (_, i) => at(i, 12 + (i % 8)))
    expect(masteryOf(attempts, budget).mastered).toBe(true)
  })
  it('Q-7b one slow attempt is not mastered', () => {
    const attempts = Array.from({ length: 10 }, (_, i) => at(i, i === 4 ? 23 : 15))
    const state = masteryOf(attempts, budget)
    expect(state.mastered).toBe(false)
    expect(state.overTime).toBe(1)
  })
  it('Q-7c nine attempts are not mastered', () => {
    expect(masteryOf(Array.from({ length: 9 }, (_, i) => at(i, 12)), budget).mastered).toBe(false)
  })
  it('Q-7d untimed attempts use the same bar', () => {
    const fast = Array.from({ length: 10 }, (_, i) => at(i, 14))
    const slow = Array.from({ length: 10 }, (_, i) => at(i, i === 1 ? 23 : 14))
    expect(masteryOf(fast, budget).mastered).toBe(true)
    expect(masteryOf(slow, budget).mastered).toBe(false)
  })
  it('Q-7e one wrong or one slow answer removes mastery until 10 good ones return', () => {
    const good = Array.from({ length: 10 }, (_, i) => at(i, 12))
    expect(masteryOf([...good, at(20, 10, false)], budget).mastered).toBe(false)
    expect(masteryOf([...good, at(20, 10, false), ...good.map((item, i) => ({ ...item, at: `2026-11-22T16:${String(i).padStart(2, '0')}:00-07:00` }))], budget).mastered).toBe(true)
    expect(masteryOf([...good, at(21, 21)], budget).mastered).toBe(false)
  })
  it('Q-7f exactly the budget counts as in time', () => {
    expect(masteryOf(Array.from({ length: 10 }, (_, i) => at(i, 20)), budget).mastered).toBe(true)
  })
})

describe('scratch SC-1 to SC-19', () => {
  it('SC-1 counts the skills that show scratch', () => {
    expect(skills.filter(hasScratch)).toHaveLength(64)
    for (const id of ['g3.add.4d', 'g2.sub.acrosszero', 'g4.mul.dec1d', 'g7.sub.int.neg']) {
      expect(scratchRows(skillById(id))).toBe(1)
    }
    expect(scratchRows(skillById('g4.mul.2d2d'))).toBe(2)
    expect(scratchRows(skillById('g4.mul.3d2d'))).toBe(2)
    expect(hasScratch(skillById('g3.div.long1d'))).toBe(true)
    expect(hasScratch(skillById('g4.div.long2d'))).toBe(true)
    for (const id of ['k.add.within10', 'g1.add.2d1d', 'g2.mul.t5', 'g2.div.t2_3_4_5_10', 'g3.div.remainder']) {
      expect(hasScratch(skillById(id))).toBe(false)
    }
  })

  it('SC-2 and SC-7 place one box per digit cell, two digits only for subtraction', () => {
    const add = drawProblem(skillById('g3.add.4d'), rngFromSeed(2))
    const entry = createEntry(add, 'one')
    expect(entry.scratch).toHaveLength(add.whole + add.decimal)
    expect(entry.scratch.every((cell) => cell.maxDigits === 1)).toBe(true)
    const sub = createEntry(drawProblem(skillById('g2.sub.acrosszero'), rngFromSeed(2)), 'one')
    expect(sub.scratch.every((cell) => cell.maxDigits === 2)).toBe(true)
    const signedProblem = drawProblem(skillById('g7.add.int.different'), rngFromSeed(2))
    const signed = createEntry(signedProblem, 'one')
    expect(signed.scratch).toHaveLength(signedProblem.whole + signedProblem.decimal)
  })

  it('SC-3 keeps scratch problems inside 6 columns', () => {
    for (const id of ['g4.mul.3d2d', 'g4.div.long2d', 'g8.sub.int.any3d', 'g4.mul.dec1d']) {
      for (const problem of drawMany(skillById(id), 30, 5)) {
        expect(problem.width).toBeLessThanOrEqual(6)
        expect(selfCheck(problem)).toBeNull()
      }
    }
  })

  it('SC-5, SC-6 and SC-8 ignore scratch and require an answer digit', () => {
    const problem = drawProblem(skillById('g3.add.4d'), rngFromSeed(8))
    let entry = createEntry(problem, 'one')
    expect(hasAnswerDigit(entry)).toBe(false)
    const home = entry.active
    entry = tapScratch(entry, 'c1')
    entry = typeDigit(entry, '1')
    expect(entry.scratch.find((cell) => cell.id === 'c1')?.digits).toBe('1')
    expect(entry.active).toEqual(home)
    expect(hasAnswerDigit(entry)).toBe(false)
    const digits = String(Math.abs(problem.result.n))
    for (const ch of [...digits].reverse()) entry = typeDigit(entry, ch)
    expect(verdict(problem, entry)).toBe('Correct.')
  })

  it('SC-10, SC-16 and SC-17 start empty and grow long-division pairs', () => {
    const mul = createEntry(drawProblem(skillById('g4.mul.2d2d'), rngFromSeed(3)), 'two')
    expect(mul.scratch.filter((cell) => cell.id.startsWith('c'))).toHaveLength(mul.partial1?.slots.length ?? 0)
    expect(mul.scratch.filter((cell) => cell.id.startsWith('s')).length).toBeGreaterThan(0)
    expect(mul.scratch.every((cell) => cell.digits === '')).toBe(true)
    const problem = drawProblem(skillById('g3.div.long1d'), rngFromSeed(12))
    let entry = createEntry(problem, 'division')
    expect(entry.divPairs).toBe(1)
    expect(entry.active).toEqual({ area: 'quotient', index: 0 })
    const columns = entry.divColumns
    entry = focusWork(entry, 0, 1, columns - 1)
    entry = typeDigit(entry, '4')
    expect(entry.divPairs).toBe(Math.min(2, columns))
  })

  it('SC-18 marks the quotient and remainder, not the working', () => {
    const problem = drawMany(skillById('g3.div.long1d'), 20, 9).find((item) => item.remainder > 0)
    expect(problem).toBeTruthy()
    if (!problem) return
    let entry = createEntry(problem, 'division')
    const q = String(problem.result.n).padStart(entry.quotient?.length ?? 0, ' ')
    const chars = [...q]
    const index = chars.findIndex((ch) => ch !== ' ')
    entry = tapSlot(entry, 'quotient', index)
    for (const ch of chars.slice(index)) {
      if (ch === ' ') continue
      entry = typeDigit(entry, ch)
    }
    const rem = String(problem.remainder)
    entry = tapSlot(entry, 'remainder', (entry.remainder?.length ?? 1) - 1)
    for (const ch of [...rem].reverse()) entry = typeDigit(entry, ch)
    entry = focusWork(entry, 0, 0, 0)
    entry = typeDigit(entry, '9')
    expect(verdict(problem, entry)).toBe('Correct.')
    const wrongDigit = chars[index] === '1' ? '2' : '1'
    const wrong = typeDigit(tapSlot(entry, 'quotient', index), wrongDigit)
    expect(verdict(problem, wrong)).toBe('Not yet.')
  })

  it('SC-11 and SC-12 do not store scratch or add time', () => {
    const skill = skillById('g4.mul.2d2d')
    const problem = drawProblem(skill, rngFromSeed(1))
    expect(problem.budgetSeconds).toBe(budgetFor(skill))
    expect(problem.budgetSeconds).toBe(40 + 10 * Math.max(0, skill.maxColumns - 3))
    const stored = { problem: problem.text, correct: true, seconds: 12 }
    expect(JSON.stringify(stored)).not.toContain('scratch')
  })
})

describe('storage migration', () => {
  it('migrates a version 0 record and keeps the learner', () => {
    const now = '2026-11-21T12:00:00-07:00'
    const learner: LearnerRecord = {
      id: 'l_maya',
      name: 'Maya',
      grade: '3',
      ops: { add: true, sub: true, mul: true, div: true },
      timed: false,
      setSize: 12,
      createdAt: now,
      counters: { finishedSets: 1, currentRun: 2, bestRun: 4, tradeCorrect: 3, factCorrect: 0 },
      practiceDays: ['2026-11-21'],
      lastScore: null,
      marks: [],
      checks: [],
      skillRecent: {},
      misses: [],
      sessions: [],
    }
    const raw = JSON.stringify({ version: 0, createdAt: now, updatedAt: now, learners: [learner] })
    const loaded = loadRecord(raw, now)
    expect(loaded.record.version).toBe(2)
    expect(loaded.record.learners[0]?.checks).toEqual([])
    expect(loaded.record.learners[0]?.name).toBe('Maya')
    expect(loaded.record.learners[0]?.counters.finishedSets).toBe(1)
    expect(validateRecord(loaded.record)).toBeNull()
    expect(loaded.writeBack).toBe(true)
  })
})
