import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import { applyImport, backupSummary, exportBackup, exportHasSecrets, readBackup } from './backup.ts'
import { APP_VERSION, type AppRecord, type AttemptRecord, type LearnerRecord } from './storage.ts'

const now = '2026-11-29T16:00:00-07:00'
const pin = {
  kdf: { name: 'PBKDF2-SHA-256' as const, iterations: 150000 },
  pinSalt: 'salt-value',
  pinHash: 'hash-value',
  recoverySalt: 'recovery-salt',
  recoveryHash: 'recovery-hash',
  pinSetAt: now,
  recoverySetAt: now,
  failedTries: 0,
  waitUntil: null,
  failedSinceOpen: 0,
}

function learner(name: string, extra: Partial<LearnerRecord> = {}): LearnerRecord {
  return {
    id: `l_${name}`,
    name,
    grade: '4',
    ops: { add: true, sub: true, mul: true, div: true },
    timed: false,
    setSize: 8,
    createdAt: now,
    counters: { finishedSets: 1, currentRun: 2, bestRun: 4, tradeCorrect: 3, factCorrect: 0 },
    practiceDays: ['2026-11-29'],
    lastScore: { correct: 8, total: 8, sessionId: 's1' },
    marks: [{ id: 'first-set', earnedAt: now, sessionId: 's1' }],
    skillRecent: {
      'g4.add.5d': [{ correct: true, seconds: 12, timed: false, ratio: 0.8, limitSeconds: 15, at: now }],
    },
    misses: [],
    sessions: [
      {
        id: 's1',
        kind: 'skill',
        skillIds: ['g4.add.5d'],
        seed: 1,
        setSize: 3,
        timed: false,
        startedAt: now,
        endedAt: now,
        localDate: '2026-11-29',
        finished: false,
        score: { correct: 1, total: 1 },
        medianSeconds: 12,
        medianRatio: 0.8,
        mastered: false,
        fluent: false,
        newMarks: [],
        attempts: [
          {
            op: 'add',
            skillId: 'g4.add.5d',
            problem: '10000 + 1',
            correct: true,
            seconds: 12,
            limitSeconds: 15,
            neededTrade: false,
            isFact: false,
            at: now,
            localDate: '2026-11-29',
          },
        ],
      },
    ],
    checks: [],
    ...extra,
  }
}

function record(learners: LearnerRecord[], withPin = true): AppRecord {
  return {
    version: APP_VERSION,
    createdAt: now,
    updatedAt: now,
    device: { activeLearnerId: learners[0]?.id ?? null },
    parentLock: withPin ? pin : null,
    learners,
  }
}

describe('backup file', () => {
  it('exports no PIN, salt, hash, or recovery code', () => {
    const text = JSON.stringify(exportBackup(record([learner('Maya')]), now))
    expect(text).not.toContain('pinHash')
    expect(text).not.toContain('pinSalt')
    expect(text).not.toContain('recoveryHash')
    expect(text).not.toContain('recoverySalt')
    expect(text).not.toContain('hash-value')
    expect(text).not.toContain('salt-value')
    expect(exportHasSecrets(text)).toBe(false)
    const file = JSON.parse(text) as { app: string; kind: string; recordVersion: number; record: AppRecord }
    expect(file).toMatchObject({ app: 'lumen', kind: 'backup', recordVersion: 2 })
    expect(file.record.parentLock).toBeNull()
    expect(file.record.learners[0]?.name).toBe('Maya')
  })

  it('rejects a bad file in one sentence and keeps the current record untouched', () => {
    const current = record([learner('Maya')])
    for (const text of ['{', 'null', '[]', JSON.stringify({ app: 'other', kind: 'backup', record: {} }), JSON.stringify({ app: 'lumen', kind: 'note', record: {} })]) {
      const result = readBackup(text, now)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.message.endsWith('.')).toBe(true)
    }
    const newer = exportBackup(record([learner('Maya')]), now)
    newer.recordVersion = 9
    const rejected = readBackup(JSON.stringify(newer), now)
    expect(rejected).toEqual({ ok: false, message: 'This file is from a newer Lumen.' })
    const broken = exportBackup(record([learner('Maya')]), now)
    broken.record.learners[0]!.name = ''
    expect(readBackup(JSON.stringify(broken), now).ok).toBe(false)
    expect(current.learners[0]?.name).toBe('Maya')
  })

  it('imports a version 1 file through the load migration and keeps the device PIN', () => {
    const old = record([learner('Maya')])
    old.version = 1
    const recent = old.learners[0]!.skillRecent['g4.add.5d']![0]!
    recent.seconds = 12
    recent.ratio = 0.8
    recent.limitSeconds = 0
    const attempt = { ...old.learners[0]!.sessions[0]!.attempts[0]! }
    delete (attempt as { limitSeconds?: number }).limitSeconds
    old.learners[0]!.sessions[0]!.attempts[0] = attempt as AttemptRecord
    const file = { app: 'lumen', kind: 'backup', recordVersion: 1, exportedAt: now, record: { ...old, parentLock: null } }
    const result = readBackup(JSON.stringify(file), now)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.preview.summary).toBe('1 learner, last used Nov 29')
    expect(result.preview.record.learners[0]?.skillRecent['g4.add.5d']?.[0]?.limitSeconds).toBe(15)
    expect(result.preview.record.learners[0]?.counters.tradeCorrect).toBe(3)
    expect(result.preview.record.learners[0]?.marks[0]?.id).toBe('first-set')
    expect(result.preview.record.learners[0]?.sessions[0]?.attempts[0]?.problem).toBe('10000 + 1')
    expect(result.preview.record.learners[0]?.sessions[0]?.setSize).toBe(3)
    const applied = applyImport(record([learner('Noah')]), result.preview.record)
    expect(applied.backupKey).toBe('lumen.v2.backup')
    expect(applied.backupRaw).toContain('Noah')
    expect(applied.backupRaw).toContain('hash-value')
    expect(applied.record.learners[0]?.name).toBe('Maya')
    expect(applied.record.parentLock).toEqual(pin)
  })

  it('round-trips any record the app can store, including a short session', () => {
    const grades = ['K', '1', '2', '3', '4', '5', '6', '7', '8'] as const
    const gradeArb = fc.constantFrom(...grades)
    const learnerArb = gradeArb.chain((grade) =>
      fc.record({
        name: fc.string({ minLength: 1, maxLength: 12, unit: 'grapheme' }).filter((name) => name.trim().length > 0),
        setSize: fc.constantFrom(8 as const, 12 as const, 20 as const),
        timed: fc.boolean(),
        add: fc.boolean(),
        sub: fc.boolean(),
        mul: fc.boolean(),
        div: fc.boolean(),
        sessionSize: fc.integer({ min: 1, max: 20 }),
        seconds: fc.double({ min: 0.1, max: 40, noNaN: true, noDefaultInfinity: true }),
        limit: fc.double({ min: 0.1, max: 80, noNaN: true, noDefaultInfinity: true }),
      }).map((row) => {
        const ops = {
          add: row.add,
          sub: row.sub,
          mul: grade === 'K' ? false : row.mul,
          div: grade === 'K' || grade === '1' ? false : row.div,
        }
        if (!ops.add && !ops.sub && !ops.mul && !ops.div) ops.add = true
        const made = learner(row.name.trim(), { grade, ops, setSize: row.setSize, timed: row.timed })
        const attempt = made.sessions[0]!.attempts[0]!
        attempt.seconds = row.seconds
        attempt.limitSeconds = row.limit
        made.sessions[0]!.setSize = row.sessionSize
        made.skillRecent['g4.add.5d'] = [
          { correct: true, seconds: row.seconds, timed: row.timed, ratio: row.seconds / row.limit, limitSeconds: row.limit, at: now },
        ]
        return made
      }),
    )
    fc.assert(
      fc.property(fc.array(learnerArb, { minLength: 1, maxLength: 3 }), (learners) => {
        const unique = learners.map((item, index) => ({ ...item, id: `l_${index}` }))
        const current = record(unique)
        const text = JSON.stringify(exportBackup(current, now))
        expect(exportHasSecrets(text)).toBe(false)
        const result = readBackup(text, now)
        expect(result.ok).toBe(true)
        if (!result.ok) return
        expect(result.preview.record.learners.map((item) => item.name)).toEqual(unique.map((item) => item.name))
        expect(result.preview.record.learners.map((item) => item.sessions[0]?.setSize)).toEqual(unique.map((item) => item.sessions[0]?.setSize))
        expect(result.preview.record.learners.map((item) => item.skillRecent['g4.add.5d']?.[0]?.limitSeconds)).toEqual(
          unique.map((item) => item.skillRecent['g4.add.5d']?.[0]?.limitSeconds),
        )
        expect(result.preview.summary).toBe(backupSummary(current))
        const applied = applyImport(current, result.preview.record)
        expect(applied.record.parentLock).toEqual(pin)
        expect(applied.record.learners).toEqual(result.preview.record.learners)
      }),
    )
  })
})
