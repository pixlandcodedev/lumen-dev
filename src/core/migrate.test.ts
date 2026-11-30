import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import Ajv from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'
import fc from 'fast-check'
import { budgetFor, skillById } from './catalog.ts'
import { drawProblem } from './draw.ts'
import { masteryOf } from './mastery.ts'
import { rngFromSeed } from './rng.ts'
import { limitFromRatio, loadRecord, migrate, validateRecord, type AppRecord } from './storage.ts'
import { commitSession, makeLearner } from '../record.ts'

const now = '2026-11-21T12:00:00-07:00'
const ajv = new Ajv({ allErrors: true, strict: false })
addFormats(ajv)
const validateV2 = ajv.compile(JSON.parse(readFileSync(new URL('../../docs/product/data-model.schema.v2.json', import.meta.url), 'utf8')))

function v1Record(): AppRecord {
  return {
    version: 1,
    createdAt: now,
    updatedAt: now,
    device: { activeLearnerId: 'l_maya' },
    parentLock: null,
    learners: [
      {
        id: 'l_maya',
        name: 'Maya',
        grade: '3',
        ops: { add: true, sub: true, mul: true, div: true },
        timed: true,
        setSize: 8,
        createdAt: now,
        counters: { finishedSets: 1, currentRun: 4, bestRun: 7, tradeCorrect: 2, factCorrect: 1 },
        practiceDays: ['2026-11-21'],
        lastScore: { correct: 8, total: 8, sessionId: 's_1' },
        marks: [{ id: 'first-set', earnedAt: now, sessionId: 's_1' }],
        skillRecent: {
          'g3.add.4d': [
            { correct: true, seconds: 24, timed: true, ratio: 0, limitSeconds: 0, at: '2026-11-21T16:00:00-07:00' },
            ...Array.from({ length: 10 }, (_, i) => ({
              correct: true,
              seconds: 12,
              timed: true,
              ratio: 0.8,
              limitSeconds: 0,
              at: `2026-11-21T16:${String(i + 1).padStart(2, '0')}:00-07:00`,
            })),
          ],
        },
        misses: [],
        sessions: [
          {
            id: 's_1',
            kind: 'skill',
            skillIds: ['g3.add.4d'],
            seed: 1,
            setSize: 8,
            timed: true,
            startedAt: now,
            endedAt: now,
            localDate: '2026-11-21',
            finished: true,
            score: { correct: 1, total: 1 },
            medianSeconds: 12,
            medianRatio: 0.8,
            mastered: true,
            fluent: true,
            newMarks: ['first-set'],
            attempts: [
              {
                op: 'add',
                skillId: 'g3.add.4d',
                problem: '1234 + 1000',
                correct: true,
                seconds: 12,
                limitSeconds: 0,
                neededTrade: false,
                isFact: false,
                at: now,
                localDate: '2026-11-21',
              },
            ],
          },
        ],
        checks: [],
      },
    ],
  }
}

describe('original time limit T-1 to T-3', () => {
  it('T-1 stores the budget from that moment on timed and untimed attempts', () => {
    const skill = skillById('g3.add.4d')
    for (const timed of [true, false]) {
      const problem = { ...drawProblem(skill, rngFromSeed(3)), budgetSeconds: 30 }
      const learner = makeLearner(
        { name: 'Maya', grade: '3', ops: { add: true, sub: true, mul: true, div: true }, timed, setSize: 8 },
        now,
      )
      const saved = commitSession(learner, {
        id: 's1',
        kind: 'skill',
        skillIds: [skill.id],
        seed: 3,
        timed,
        startedAt: now,
        now,
        localDate: '2026-11-21',
        finished: true,
        results: [{ problem, correct: true, seconds: 12 }],
      })
      expect(saved.sessions[0]?.attempts[0]?.limitSeconds).toBe(30)
      expect(saved.skillRecent[skill.id]?.[0]?.limitSeconds).toBe(30)
      expect(saved.skillRecent[skill.id]?.[0]?.ratio).toBeCloseTo(0.4)
      expect(problem.budgetSeconds).not.toBe(budgetFor(skill))
    }
  })

  it('T-2 keeps Mastered when the live budget changes, and new attempts use the new limit', () => {
    const oldLimit = 30
    const liveBudget = budgetFor(skillById('g3.add.4d'))
    expect(liveBudget).toBe(20)
    const held = Array.from({ length: 10 }, (_, i) => ({
      correct: true,
      seconds: 24,
      timed: true,
      limitSeconds: oldLimit,
      at: `2026-11-21T16:${String(i).padStart(2, '0')}:00-07:00`,
    }))
    expect(masteryOf(held, liveBudget).mastered).toBe(true)
    const slipped = [...held, { correct: true, seconds: 24, timed: true, limitSeconds: liveBudget, at: '2026-11-21T17:00:00-07:00' }]
    expect(masteryOf(slipped, liveBudget).mastered).toBe(false)
  })

  it('T-3 migrates seconds 12 and ratio 0.8 to limitSeconds 15, and keeps a zero ratio on the current budget', () => {
    const raw = JSON.stringify(v1Record())
    const loaded = loadRecord(raw, now)
    expect(loaded.backupRaw).toBe(raw)
    expect(loaded.writeBack).toBe(true)
    expect(loaded.record.version).toBe(2)
    const learner = loaded.record.learners[0]
    expect(learner?.name).toBe('Maya')
    expect(learner?.counters.finishedSets).toBe(1)
    expect(learner?.marks).toEqual([{ id: 'first-set', earnedAt: now, sessionId: 's_1' }])
    expect(learner?.checks).toEqual([])
    const recent = learner?.skillRecent['g3.add.4d'] ?? []
    expect(recent[0]?.limitSeconds).toBe(budgetFor(skillById('g3.add.4d')))
    expect(recent[1]?.limitSeconds).toBe(15)
    expect(recent[1]?.seconds).toBe(12)
    expect(learner?.sessions[0]?.attempts[0]?.limitSeconds).toBe(budgetFor(skillById('g3.add.4d')))
    expect(validateRecord(loaded.record)).toBeNull()
    expect(validateV2(loaded.record)).toBe(true)
    const again = loadRecord(JSON.stringify(loaded.record), now)
    expect(again.writeBack).toBe(false)
    expect(again.backupRaw).toBeNull()
    expect(again.record).toEqual(loaded.record)
    expect(migrate(loaded.record, 1, now)).toEqual(loaded.record)
  })

  it('keeps a corrupt or odd record from being thrown away without a copy', () => {
    const broken = loadRecord('{', now)
    expect(broken.corruptRaw).toBe('{')
    expect(broken.record.learners).toEqual([])
    expect(broken.backupRaw).toBeNull()
    const odd = loadRecord(JSON.stringify({ version: 1, learners: 'Maya' }), now)
    expect(odd.corruptRaw).toContain('Maya')
    expect(odd.backupRaw).toBe(odd.corruptRaw)
    expect(odd.record.version).toBe(2)
    expect(odd.record.learners).toEqual([])
  })
})

describe('limitFromRatio', () => {
  it('rounds to a tenth and ignores a missing or zero ratio', () => {
    expect(limitFromRatio(12, 0.8)).toBe(15)
    expect(limitFromRatio(12, 0)).toBeNull()
    expect(limitFromRatio(1, 3)).toBe(0.3)
  })

  it('stays positive, at most 3600, and on a tenth for any finite pair', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.1, max: 600, noNaN: true, noDefaultInfinity: true }),
        fc.double({ min: 0.01, max: 40, noNaN: true, noDefaultInfinity: true }),
        (seconds, ratio) => {
          const exact = Math.round((seconds / ratio) * 10) / 10
          const limit = limitFromRatio(seconds, ratio)
          if (!(exact > 0)) {
            expect(limit).toBeNull()
            return
          }
          expect(limit).toBe(Math.min(3600, exact))
        },
      ),
    )
  })
})
