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
  neededTrade: boolean
  isFact: boolean
  at: string
  localDate: string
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
  skillRecent: Record<string, { correct: boolean; seconds: number; timed: boolean; ratio: number; at: string }[]>
  misses: { problem: string; skillId: string; op: AttemptRecord['op']; at: string; localDate: string }[]
  sessions: SessionRecord[]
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
}

export const APP_VERSION = 1
export const STORAGE_KEY = 'lumen.v1'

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

export function loadRecord(raw: string | null, now: string): LoadResult {
  if (raw === null || raw.trim() === '') {
    return { record: emptyRecord(now), writeBack: false, readOnly: false, notice: null, corruptRaw: null }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { record: emptyRecord(now), writeBack: true, readOnly: false, notice: 'The saved record could not be read. A fresh one was started.', corruptRaw: raw }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { record: emptyRecord(now), writeBack: true, readOnly: false, notice: 'The saved record could not be read. A fresh one was started.', corruptRaw: raw }
  }
  const version = (parsed as { version?: unknown }).version
  if (typeof version === 'number' && version > APP_VERSION) {
    return {
      record: parsed as AppRecord,
      writeBack: false,
      readOnly: true,
      notice: 'This record was saved by a newer Lumen. It is open read-only.',
      corruptRaw: null,
    }
  }
  let current = parsed as AppRecord
  if (version !== APP_VERSION) {
    current = migrate(current, typeof version === 'number' ? version : 0)
  }
  const problem = validateRecord(current)
  if (problem) {
    return { record: emptyRecord(now), writeBack: true, readOnly: false, notice: 'The saved record could not be read. A fresh one was started.', corruptRaw: raw }
  }
  return { record: current, writeBack: version !== APP_VERSION, readOnly: false, notice: null, corruptRaw: null }
}

export function migrate(record: AppRecord, from: number): AppRecord {
  let current = record
  let version = from
  while (version < APP_VERSION) {
    if (version === 0) current = { ...emptyRecord(current.createdAt ?? new Date().toISOString()), ...current, version: 1 }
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
    if (learner.grade === 'K' && (learner.ops.mul || learner.ops.div)) return 'kindergarten ops'
    if (learner.grade === '1' && learner.ops.div) return 'grade 1 division'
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
