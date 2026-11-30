# Lumen data model: the single local record

Sources: `../SPEC.md` (Memory, Who it is for, Setup), `../build/PLAN.md` (localStorage, read before first render). JSON Schema: `data-model.schema.json`. **Proposal** marks a default where the spec is unclear.

## 1. Where it lives

- **One record**: a single JSON string in `localStorage` under the key `lumen.v1`. The key name never changes; the `version` field inside is what changes. The `.v1` matches Build's plan.
- No server, no sync, no account. Clearing site data clears Lumen.
- **No empty flash.** The record is read and parsed **synchronously before the first render**. The first frame is already the right screen: Setup step 1 if there are no learners, otherwise Home for the active learner with the greeting, stats and path filled in. There is no loading state, skeleton, or "empty then filled" frame. localStorage is synchronous, which is why it is used instead of IndexedDB.

## 2. Shape

```
Record
  version: 2
  createdAt, updatedAt            ISO 8601 with offset
  device: { activeLearnerId }    the app always opens in the Student view (Family is behind the PIN)
  parentLock: ParentLock | null  null only before first-run PIN setup (pin.md)
  learners: Learner[]

Learner
  id, name (first name), grade ("K","1".."8")
  ops: { add, sub, mul, div }     booleans; at least one true; K: mul/div always false; grade 1: div always false (no grade-1 division, Nov 21 2026)
  timed: boolean
  setSize: 8 | 12 | 20
  createdAt
  counters: { finishedSets, currentRun, bestRun, tradeCorrect, factCorrect }
  practiceDays: ["2026-11-19", "2026-11-21", ...]     distinct local dates, sorted
  lastScore: { correct, total, sessionId } | null
  marks: [{ id, earnedAt, sessionId }]
  skillRecent: { [skillId]: AttemptLite[] }            last 20 per skill, newest last; must be ≥ the largest window in `SKILL_MASTERY` (`mastery.md` §2; now 10, so 20 is enough). Each entry has `correct` and `seconds`, which the rule needs
  misses: [{ problem, skillId, op, at, localDate }]    last 10 distinct, newest first
  sessions: Session[]                                  newest last, capped (§3)
  checks: Check[]                                      diagnostic results; empty until that feature is built

Session
  id, kind: "start" | "skill" | "misses"
  skillIds: string[]          skills in the set, path order
  seed: integer               generator seed (rebuilds the set)
  setSize, timed
  startedAt, endedAt | null, localDate
  finished: boolean
  score: { correct, total }
  medianSeconds | null, medianRatio | null
  mastered, fluent: boolean
  newMarks: string[]
  attempts: Attempt[]

Attempt (every field the spec names in Memory, plus when)
  op: "add" | "sub" | "mul" | "div"
  skillId
  problem: "5920 − 2662"      the problem as written
  correct: boolean            right or wrong
  seconds: number             0.1 s, capped at 600
  limitSeconds: number        the time limit this attempt was judged against, saved when it was made
  neededTrade: boolean
  isFact: boolean
  at: ISO time, localDate: "YYYY-MM-DD"

ParentLock (pin.md §6; the PIN and recovery code are never stored in plain text)
  kdf: { name: "PBKDF2-SHA-256", iterations: 150000 }
  pinSalt, pinHash            base64; 16-byte salt, 32-byte hash
  recoverySalt, recoveryHash  base64; same scheme, code upper-cased, dashes removed
  pinSetAt, recoverySetAt     ISO time
  failedTries                 wrong PINs or codes in a row (reset on success)
  waitUntil | null            after 5 wrong in a row, next try not before this time
  failedSinceOpen             shown once on the next Family open, then reset

AttemptLite (in skillRecent)
  correct, seconds, limitSeconds, timed, ratio (seconds / limitSeconds), at
```

**Retries are not stored** (Decided by Daylan, Nov 21 2026; `marking.md` §8). An attempt is written once, at the first Check of a problem. The guided Walkthrough's step answers, its nudges, and the retry's answer and verdict are never written. No field or schema change.

Derived values are not stored: the day streak (from `practiceDays` and today), skill mastered state and accuracy (from `skillRecent`), the recommendation, and which rows show Early.

## 3. Retention

- **Sessions:** keep the newest **60 per learner** (about two months of daily practice). When a set ends and there are more than 60, drop the oldest. **Proposal.**
- **Kept outside sessions, so pruning never changes what the child or parent sees:** counters (runs, trade and fact counts, finished sets), practice days, marks, last score, the last 20 attempts per skill, the last 10 distinct misses.
- **Size guard:** at about 150 bytes per attempt, 60 sessions of 20 is about 180 KB per learner. After every write, if the record is over **2 MB**, trim every learner to their newest 30 sessions. If a write still fails (quota), trim to 10 and retry once, then show a plain notice in the Family view. **Proposal.**
- Paper sets are never stored.

## 4. When it is written

- After every checked problem (the attempt goes into the open session, counters, skill window, misses), so a reload mid-set loses nothing.
- When a set ends (summary values, marks, pruning), on Setup save, on learner removal, on every PIN check (wrong-try count), on PIN or recovery-code change.
- The Student / Family view is not stored: after a reload the app opens in the Student view and Family is locked.
- A set interrupted by a reload or closed tab stays `finished: false` with `endedAt` = its last attempt time. It is not resumed. **Proposal.**
- Writes are whole-record and synchronous: `JSON.stringify` then `setItem`.

## 5. Versioning and migration

- `version` is an integer. This document is version 2. Version 1 records gain `limitSeconds` on every attempt (`seconds / ratio`, rounded to 0.1 s; the current budget when the ratio is missing or 0) and `checks: []`. Schema: `data-model.schema.v2.json`. On load the raw version 1 string is copied to `lumen.v1.backup` before it is rewritten.
- The app holds an ordered list of pure functions `migrate[n]: record vN → record vN+1`. On load: parse, then apply each step from the stored version up to the app's version, validate against the schema, write back.
- Before the first migration step, the raw old string is copied to `lumen.v1.backup`, replacing any older backup.
- **Stored version newer than the app** (an old copy of the app opened after an update elsewhere): load read-only, show a notice in Family, never write. **Proposal.**
- **Unreadable record** (bad JSON or schema failure after migration): copy the raw string to `lumen.v1.corrupt-<ISO time>`, start a fresh record, and tell the parent in Family. Never silently overwrite. **Proposal.**
- Every migration ships with a fixture of the old version and a test that the migrated record validates and keeps every learner, counter, mark and attempt.

## 6. Example

```json
{
  "version": 2,
  "createdAt": "2026-11-21T11:00:00-07:00",
  "updatedAt": "2026-11-21T16:12:40-07:00",
  "device": {"activeLearnerId": "l_maya"},
  "parentLock": {"kdf": {"name": "PBKDF2-SHA-256", "iterations": 150000},
    "pinSalt": "q8mX2r9JkVb3T0w1Zp6YcA==", "pinHash": "3kq0Jw8pA1vN6yR2tB5sL9cE7uH4mQxZ0aG1dF8iK2o=",
    "recoverySalt": "Vb3T0w1Zp6YcAq8mX2r9Jk==", "recoveryHash": "yR2tB5sL9cE7uH4mQxZ0aG1dF8iK2o3kq0Jw8pA1vN=",
    "pinSetAt": "2026-11-21T11:00:00-07:00", "recoverySetAt": "2026-11-21T11:00:00-07:00",
    "failedTries": 0, "waitUntil": null, "failedSinceOpen": 0},
  "learners": [{
    "id": "l_maya", "name": "Maya", "grade": "3",
    "ops": {"add": true, "sub": true, "mul": true, "div": true},
    "timed": false, "setSize": 12, "createdAt": "2026-11-21T11:00:00-07:00",
    "counters": {"finishedSets": 1, "currentRun": 4, "bestRun": 7, "tradeCorrect": 6, "factCorrect": 3},
    "practiceDays": ["2026-11-21"],
    "lastScore": {"correct": 11, "total": 12, "sessionId": "s_1"},
    "marks": [{"id": "first-set", "earnedAt": "2026-11-21T16:12:40-07:00", "sessionId": "s_1"}],
    "skillRecent": {"g3.sub.4d": [{"correct": false, "seconds": 31.2, "timed": false, "ratio": 1.56, "limitSeconds": 20, "at": "2026-11-21T16:05:10-07:00"}]},
    "misses": [{"problem": "5920 − 2662", "skillId": "g3.sub.4d", "op": "sub", "at": "2026-11-21T16:05:10-07:00", "localDate": "2026-11-21"}],
    "checks": [],
    "sessions": [{
      "id": "s_1", "kind": "start", "skillIds": ["g3.add.4d", "g3.sub.4d"], "seed": 912345,
      "setSize": 12, "timed": false, "startedAt": "2026-11-21T16:00:00-07:00", "endedAt": "2026-11-21T16:12:40-07:00",
      "localDate": "2026-11-21", "finished": true, "score": {"correct": 11, "total": 12},
      "medianSeconds": 19.4, "medianRatio": 0.97, "mastered": false, "fluent": false, "newMarks": ["first-set"],
      "attempts": [{"op": "sub", "skillId": "g3.sub.4d", "problem": "5920 − 2662", "correct": false, "seconds": 31.2,
                    "limitSeconds": 20, "neededTrade": true, "isFact": false, "at": "2026-11-21T16:05:10-07:00", "localDate": "2026-11-21"}]
    }]
  }]
}
```
(The example session is cut down to one attempt. The hashes are made-up placeholders.)
