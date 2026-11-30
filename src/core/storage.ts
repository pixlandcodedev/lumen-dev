import { budgetFor, skillById, type Grade } from './catalog.ts'

export type CheckForm = 'beginning' | 'ending'

export interface CheckItemRecord {
  skillId: string
  problem: string
  answer: string
  correct: boolean
}

export interface CheckRecord {
  id: string
  form: CheckForm
  grade: Grade
  startedAt: string
  endedAt: string | null
  localDate: string
  items: CheckItemRecord[]
}

export interface ParentLock {
  kdf: { name: 'PBKDF2-SHA-256'; iterations: number }
  pinSalt: string
  pinHash: string
  recoverySalt: string
  recoveryHash: string
  pinSetAt: string
  recoverySetAt: string
  failedTries: number
  waitUntil: string | null
  failedSinceOpen: number
}

export interface AttemptRecord {
  op: 'add' | 'sub' | 'mul' | 'div'
  skillId: string
  problem: string
  correct: boolean
  seconds: number
  /** The budget this attempt was judged against, saved when it was made. */
  limitSeconds: number
  neededTrade: boolean
  isFact: boolean
  at: string
  localDate: string
}

export interface SkillRecentAttempt {
  correct: boolean
  seconds: number
  timed: boolean
  ratio: number
  limitSeconds: number
  at: string
}

export interface SessionRecord {
  id: string
  kind: 'start' | 'skill' | 'misses'
  skillIds: string[]
  seed: number
  setSize: number
  timed: boolean
  startedAt: string
  endedAt: string | null
  localDate: string
  finished: boolean
  score: { correct: number; total: number }
  medianSeconds: number | null
  medianRatio: number | null
  mastered: boolean
  fluent: boolean
  newMarks: string[]
  attempts: AttemptRecord[]
}

export interface LearnerRecord {
  id: string
  name: string
  grade: 'K' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8'
  ops: { add: boolean; sub: boolean; mul: boolean; div: boolean }
  timed: boolean
  setSize: 8 | 12 | 20
  createdAt: string
  counters: { finishedSets: number; currentRun: number; bestRun: number; tradeCorrect: number; factCorrect: number }
  practiceDays: string[]
  lastScore: { correct: number; total: number; sessionId: string } | null
  marks: { id: string; earnedAt: string; sessionId: string }[]
  skillRecent: Record<string, SkillRecentAttempt[]>
  misses: { problem: string; skillId: string; op: AttemptRecord['op']; at: string; localDate: string }[]
  sessions: SessionRecord[]
  /** Diagnostic results. Kept apart from practice and Mastered. */
  checks: CheckRecord[]
  /** Last skill a parent chose for this learner, any grade. Absent on older records. */
  skillPick?: { skillId: string; at: string } | null
}

export interface AppRecord {
  version: number
  createdAt: string
  updatedAt: string
  device: { activeLearnerId: string | null }
  parentLock: ParentLock | null
  learners: LearnerRecord[]
}

export interface LoadResult {
  record: AppRecord
  writeBack: boolean
  readOnly: boolean
  notice: string | null
  corruptRaw: string | null
  /** The raw pre-migration string. The caller copies it to `lumen.v1.backup` before writing. */
  backupRaw: string | null
}

export const APP_VERSION = 2
export const STORAGE_KEY = 'lumen.v1'
export const BACKUP_KEY = 'lumen.v1.backup'

export function emptyRecord(now: string): AppRecord {
  return {
    version: APP_VERSION,
    createdAt: now,
    updatedAt: now,
    device: { activeLearnerId: null },
    parentLock: null,
    learners: [],
  }
}

const fresh = (now: string, raw: string | null, backup: boolean): LoadResult => ({
  record: emptyRecord(now),
  writeBack: true,
  readOnly: false,
  notice: 'The saved record could not be read. A fresh one was started.',
  corruptRaw: raw,
  backupRaw: backup ? raw : null,
})

export function loadRecord(raw: string | null, now: string): LoadResult {
  if (raw === null || raw.trim() === '') {
    return { record: emptyRecord(now), writeBack: false, readOnly: false, notice: null, corruptRaw: null, backupRaw: null }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return fresh(now, raw, false)
  }
  if (!parsed || typeof parsed !== 'object') return fresh(now, raw, false)
  const version = (parsed as { version?: unknown }).version
  if (typeof version === 'number' && version > APP_VERSION) {
    return {
      record: parsed as AppRecord,
      writeBack: false,
      readOnly: true,
      notice: 'This record was saved by a newer Lumen. It is open read-only.',
      corruptRaw: null,
      backupRaw: null,
    }
  }
  const from = typeof version === 'number' ? version : 0
  const migrating = from !== APP_VERSION
  let current = parsed as AppRecord
  if (migrating) current = migrate(current, from, now)
  const problem = validateRecord(current)
  if (problem) return fresh(now, raw, migrating)
  return { record: current, writeBack: migrating, readOnly: false, notice: null, corruptRaw: null, backupRaw: migrating ? raw : null }
}

/** `seconds / ratio`, rounded to 0.1 s. Null when the ratio is missing, not finite, or not positive. */
export function limitFromRatio(seconds: number, ratio: number): number | null {
  if (!Number.isFinite(seconds) || !Number.isFinite(ratio) || !(ratio > 0)) return null
  const rounded = Math.round((seconds / ratio) * 10) / 10
  if (!(rounded > 0)) return null
  return Math.min(3600, rounded)
}

function budgetOrKept(skillId: string, seconds: number): number {
  try {
    const budget = budgetFor(skillById(skillId))
    if (budget > 0) return Math.min(3600, budget)
  } catch {
    /* an unknown skill keeps the attempt; the limit falls back below */
  }
  const kept = Math.round(Math.abs(seconds) * 10) / 10
  return Math.min(3600, kept > 0 ? kept : 0.1)
}

function limitForOld(skillId: string, seconds: number, ratio: unknown, existing: unknown): number {
  if (typeof existing === 'number' && Number.isFinite(existing) && existing > 0 && existing <= 3600) {
    return Math.round(existing * 10) / 10
  }
  const fromRatio = typeof ratio === 'number' ? limitFromRatio(seconds, ratio) : null
  return fromRatio ?? budgetOrKept(skillId, seconds)
}

function migrateLearner(learner: LearnerRecord): LearnerRecord {
  const skillRecent: LearnerRecord['skillRecent'] = {}
  const recentIn = learner.skillRecent && typeof learner.skillRecent === 'object' ? learner.skillRecent : {}
  for (const [skillId, rows] of Object.entries(recentIn)) {
    skillRecent[skillId] = (Array.isArray(rows) ? rows : []).map((row) => {
      const seconds = typeof row?.seconds === 'number' ? row.seconds : 0
      const limitSeconds = limitForOld(skillId, seconds, row?.ratio, row?.limitSeconds)
      const ratio = typeof row?.ratio === 'number' && Number.isFinite(row.ratio) && row.ratio >= 0 ? row.ratio : seconds / limitSeconds
      return { correct: row?.correct === true, seconds, timed: row?.timed === true, ratio, limitSeconds, at: row?.at }
    })
  }
  const sessions = Array.isArray(learner.sessions) ? learner.sessions : []
  return {
    ...learner,
    checks: Array.isArray(learner.checks) ? learner.checks : [],
    skillRecent,
    sessions: sessions.map((session) => ({
      ...session,
      attempts: (Array.isArray(session?.attempts) ? session.attempts : []).map((attempt) => ({
        ...attempt,
        limitSeconds: limitForOld(attempt?.skillId ?? '', typeof attempt?.seconds === 'number' ? attempt.seconds : 0, (attempt as { ratio?: unknown } | undefined)?.ratio, attempt?.limitSeconds),
      })),
    })),
  }
}

export function migrate(record: AppRecord, from: number, now: string): AppRecord {
  let current = record
  let version = from
  while (version < APP_VERSION) {
    if (version <= 0) {
      current = { ...emptyRecord(current.createdAt || now), ...current, version: 1, learners: current.learners ?? [] }
    } else if (version === 1) {
      const learners = Array.isArray(current.learners) ? current.learners.map(migrateLearner) : []
      current = { ...current, version: 2, learners }
    }
    version += 1
  }
  current.version = APP_VERSION
  return current
}

export function validateRecord(record: AppRecord): string | null {
  if (record.version !== APP_VERSION) return 'version'
  if (!Array.isArray(record.learners)) return 'learners'
  if (!record.device || !('activeLearnerId' in record.device)) return 'device'
  for (const learner of record.learners) {
    if (!learner.id || !learner.name) return 'learner'
    if (![8, 12, 20].includes(learner.setSize)) return 'setSize'
    if (!learner.ops) return 'ops'
    if (!Array.isArray(learner.checks)) return 'checks'
    if (learner.grade === 'K' && (learner.ops.mul || learner.ops.div)) return 'kindergarten ops'
    if (learner.grade === '1' && learner.ops.div) return 'grade 1 division'
    for (const rows of Object.values(learner.skillRecent ?? {})) {
      for (const row of rows) {
        if (!(row.limitSeconds > 0)) return 'limitSeconds'
      }
    }
    for (const session of learner.sessions ?? []) {
      for (const attempt of session.attempts ?? []) {
        if (!(attempt.limitSeconds > 0)) return 'limitSeconds'
      }
    }
  }
  if (record.parentLock) {
    if (record.parentLock.kdf?.name !== 'PBKDF2-SHA-256') return 'kdf'
    if (!record.parentLock.pinHash || !record.parentLock.pinSalt) return 'pin'
  }
  return null
}

export function serialize(record: AppRecord): string {
  return JSON.stringify(record)
}
