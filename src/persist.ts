import { BACKUP_KEY, loadRecord, serialize, STORAGE_KEY, type AppRecord, type LoadResult } from './core/storage.ts'

export function readStored(now: string): LoadResult {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    raw = null
  }
  const loaded = loadRecord(raw, now)
  if (loaded.backupRaw) {
    try {
      localStorage.setItem(BACKUP_KEY, loaded.backupRaw)
    } catch {
      /* the migrated record still opens */
    }
  }
  if (loaded.corruptRaw) {
    try {
      localStorage.setItem(`${STORAGE_KEY}.corrupt-${now}`, loaded.corruptRaw)
    } catch {
      /* the fresh record still opens */
    }
  }
  if (loaded.writeBack && !loaded.readOnly) writeStored(loaded.record)
  return loaded
}

export function writeStored(record: AppRecord): void {
  localStorage.setItem(STORAGE_KEY, serialize(record))
}
