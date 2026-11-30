import { APP_VERSION, migrate, serialize, validateRecord, type AppRecord, type ParentLock } from './storage.ts'

export interface BackupFile {
  app: 'lumen'
  kind: 'backup'
  recordVersion: number
  exportedAt: string
  record: AppRecord
}

export interface BackupPreview {
  record: AppRecord
  summary: string
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const SECRET_KEYS = ['pinHash', 'pinSalt', 'recoveryHash', 'recoverySalt'] as const

export function exportBackup(record: AppRecord, exportedAt: string): BackupFile {
  const copy = structuredClone(record)
  copy.parentLock = null
  return {
    app: 'lumen',
    kind: 'backup',
    recordVersion: record.version,
    exportedAt,
    record: copy,
  }
}

export function backupFileName(exportedAt: string): string {
  const day = exportedAt.slice(0, 10)
  return `lumen-backup-${day || 'progress'}.json`
}

/** One line, as in "3 learners, last used Nov 29". */
export function backupSummary(record: AppRecord): string {
  const count = record.learners.length
  const noun = count === 1 ? 'learner' : 'learners'
  return `${count} ${noun}, last used ${lastUsed(record.updatedAt)}`
}

export function readBackup(text: string, now: string): { ok: true; preview: BackupPreview } | { ok: false; message: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, message: 'This file could not be read.' }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, message: 'This file is not a Lumen backup.' }
  }
  const file = parsed as Partial<BackupFile>
  if (file.app !== 'lumen' || file.kind !== 'backup' || !file.record || typeof file.record !== 'object' || Array.isArray(file.record)) {
    return { ok: false, message: 'This file is not a Lumen backup.' }
  }
  const recordVersion = typeof file.recordVersion === 'number' ? file.recordVersion : file.record.version
  const storedVersion = typeof file.record.version === 'number' ? file.record.version : recordVersion
  if ((typeof recordVersion === 'number' && recordVersion > APP_VERSION) || (typeof storedVersion === 'number' && storedVersion > APP_VERSION)) {
    return { ok: false, message: 'This file is from a newer Lumen.' }
  }
  const from = typeof storedVersion === 'number' ? storedVersion : 0
  let record = file.record
  if (from !== APP_VERSION) record = migrate(record, from, now)
  record = { ...record, parentLock: null }
  if (validateRecord(record)) return { ok: false, message: 'This backup could not be read.' }
  return { ok: true, preview: { record, summary: backupSummary(record) } }
}

/** Replace the whole record. The device PIN stays. The previous record is returned for `lumen.v<n>.backup`. */
export function applyImport(current: AppRecord, imported: AppRecord): { record: AppRecord; backupKey: string; backupRaw: string } {
  const version = Number.isInteger(current.version) ? current.version : APP_VERSION
  return {
    record: { ...imported, parentLock: current.parentLock },
    backupKey: `lumen.v${version}.backup`,
    backupRaw: serialize(current),
  }
}

export function exportHasSecrets(text: string): boolean {
  return SECRET_KEYS.some((key) => text.includes(`"${key}"`))
}

function lastUsed(updatedAt: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(updatedAt)
  if (!match) return updatedAt
  const month = MONTHS[Number(match[2]) - 1]
  const day = Number(match[3])
  if (!month || !day) return updatedAt
  return `${month} ${day}`
}

export type { ParentLock }
