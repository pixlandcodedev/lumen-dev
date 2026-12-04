import { useEffect, useState } from 'preact/hooks'
import { hashSecret, verifySecret } from './hash.ts'
import { readStored, writeStored } from './persist.ts'
import { applyImport, backupFileName, exportBackup, readBackup, type BackupPreview } from './core/backup.ts'
import { checkProblems } from './core/check.ts'
import { answerCheck, discardCheck, finishCheck, latestFinished, startCheck, typedAnswer, unfinishedCheck, unfinishedCheckLine } from './core/check-plan.ts'
import { childSkills, chooseSkill, PICK_GRADES, rememberPick, skillsForGrade } from './core/pick.ts'
import { gateNavigation, type GateScreen } from './core/gate.ts'
import type { CheckForm } from './core/storage.ts'
import { commitSession, makeLearner, opLabel, opSign, type AttemptOutcome, type DraftLearner } from './record.ts'
import {
  budgetFor,
  defaultOps,
  GRADE_BLURB,
  scratchRows,
  skillById,
  skills,
  skillsByGrade,
  type Grade,
  type Skill,
} from './core/catalog.ts'
import { buildSet, type Problem } from './core/draw.ts'
import { paperSet } from './core/paper.ts'
import { createEntry, verdict as markVerdict, type Entry } from './core/entry.ts'
import type { Verdict } from './core/mark.ts'
import { dayStreak, isoDate, MARKS, masteryOf, setFluent, setMastered, median } from './core/mastery.ts'
import { easyPin, formatRecovery, normalizeRecovery, pinWait, PIN_ALPHABET, recordCorrectPin, recordWrongPin, recoveryCode } from './core/pin.ts'
import { familyOverTimeLine, recommend } from './core/recommend.ts'
import type { AppRecord, LearnerRecord, ParentLock } from './core/storage.ts'
import { DigitKeypad } from './ui/keypad.tsx'
import { PaperView } from './ui/paper.tsx'
import { PracticeView, type WalkView } from './ui/practice.tsx'
import { CheckResults } from './ui/check-view.tsx'
import { applyWrite, buildSteps, markWalkStep, storedAttempt } from './core/walk.ts'

function gateKind(next: Screen): GateScreen {
  if (next.id === 'setup') return next.mode === 'edit' ? 'setup-edit' : 'setup-create'
  return next.id
}

type Live = {
  id: string
  kind: 'start' | 'skill' | 'misses'
  setTitle: string
  seed: number
  skillIds: string[]
  problems: Problem[]
  index: number
  results: AttemptOutcome[]
  entry: Entry
  verdict: Verdict | null
  problemMs: number
  setMs: number
  startedAt: string
  committed: boolean
  mode: 'solve' | 'guided' | 'retry' | 'reveal'
  walk: WalkView | null
  retryVerdict: Verdict | null
  first: { correct: boolean; seconds: number } | null
}

type Screen =
  | { id: 'pin-create'; phase: 'a' | 'b'; first: string; digits: string; purpose: 'create' | 'change' | 'reset'; message: string }
  | { id: 'recovery-show'; code: string; next: 'setup' | 'family' }
  | { id: 'setup'; step: 1 | 2 | 3 | 4; draft: DraftLearner; mode: 'create' | 'edit' }
  | { id: 'home' }
  | { id: 'pin-enter'; digits: string; message: string; paper?: { problems: Problem[]; seed: number } }
  | { id: 'paper'; problems: Problem[]; seed: number; key: boolean; note: string }
  | { id: 'recover-entry'; code: string; message: string }
  | { id: 'family'; note: number }
  | { id: 'skill-pick'; grade: Grade }
  | { id: 'check'; form: CheckForm; checkId: string; index: number; entry: Entry }
  | { id: 'check-done' }
  | { id: 'check-results' }
  | { id: 'practice'; live: Live }
  | { id: 'summary'; live: Live }

const GRADES: Grade[] = ['K', '1', '2', '3', '4', '5', '6', '7', '8']

function nowIso(): string {
  return new Date().toISOString()
}

function scratchMode(skill: Skill): 'none' | 'one' | 'two' | 'division' {
  if (skill.budgetClass === 'longdiv') return 'division'
  const rows = scratchRows(skill)
  if (rows === 2) return 'two'
  if (rows === 1) return 'one'
  return 'none'
}

function draftFor(grade: Grade): DraftLearner {
  return { name: '', grade, ops: defaultOps(grade), timed: false, setSize: 8 }
}

function opening(record: AppRecord): Screen {
  if (!record.parentLock) return { id: 'pin-create', phase: 'a', first: '', digits: '', purpose: 'create', message: '' }
  if (record.learners.length === 0) return { id: 'setup', step: 1, draft: draftFor('3'), mode: 'create' }
  return { id: 'home' }
}

function activeLearner(record: AppRecord): LearnerRecord | null {
  return record.learners.find((item) => item.id === record.device.activeLearnerId) ?? record.learners[0] ?? null
}

function localHour(now = new Date()): number {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  return Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: zone }).format(now))
}

function greeting(name: string): string {
  const hour = localHour()
  const part = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  return `${part}, ${name}.`
}

function freshWalk(): Pick<Live, 'mode' | 'walk' | 'retryVerdict' | 'first'> {
  return { mode: 'solve', walk: null, retryVerdict: null, first: null }
}

function joinOps(ops: DraftLearner['ops']): string {
  const names = (['add', 'sub', 'mul', 'div'] as const).filter((op) => ops[op]).map(opLabel)
  if (names.length <= 1) return names[0] ?? 'No operations'
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

function gradeDetail(grade: Grade): string {
  if (grade === 'K') return 'Kindergarten'
  const n = Number(grade)
  if (n <= 6) return `Primary ${n}`
  return `Secondary ${n - 6}`
}

function secondsOf(ms: number): number {
  return Math.min(600, Math.round(ms / 100) / 10)
}

function freshEntry(problem: Problem): Entry {
  return createEntry(problem, scratchMode(skillById(problem.skillId)))
}

export function App() {
  const [boot] = useState(() => readStored(nowIso()))
  const [record, setRecord] = useState<AppRecord>(boot.record)
  const [readOnly] = useState(boot.readOnly)
  const [notice, setNotice] = useState(boot.notice)
  const [screen, setScreen] = useState<Screen>(opening(boot.record))
  const [unlocked, setUnlocked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [homeNote, setHomeNote] = useState('')
  const [switchOpen, setSwitchOpen] = useState(false)
  const [removeId, setRemoveId] = useState<string | null>(null)
  const [backupNote, setBackupNote] = useState('')
  const [backupPending, setBackupPending] = useState<BackupPreview | null>(null)

  const learner = activeLearner(record)

  function save(next: AppRecord) {
    if (readOnly) return
    const stamped = { ...next, updatedAt: nowIso() }
    writeStored(stamped)
    setRecord(stamped)
  }

  function downloadBackup() {
    const exportedAt = nowIso()
    const file = exportBackup(record, exportedAt)
    const blob = new Blob([JSON.stringify(file)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = backupFileName(exportedAt)
    link.click()
    URL.revokeObjectURL(url)
  }

  function considerImport(text: string) {
    if (readOnly) {
      setBackupNote('This record is open read-only.')
      setBackupPending(null)
      return
    }
    const result = readBackup(text, nowIso())
    if (!result.ok) {
      setBackupNote(result.message)
      setBackupPending(null)
      return
    }
    setBackupNote('')
    setBackupPending(result.preview)
  }

  function replaceWithImport() {
    if (!backupPending || readOnly) return
    const applied = applyImport(record, backupPending.record)
    try {
      localStorage.setItem(applied.backupKey, applied.backupRaw)
    } catch {
      /* the new record still replaces the old one */
    }
    writeStored(applied.record)
    setRecord(applied.record)
    setBackupPending(null)
    setBackupNote('')
    if (!applied.record.parentLock) {
      setScreen({ id: 'pin-create', phase: 'a', first: '', digits: '', purpose: 'create', message: '' })
    } else if (applied.record.learners.length === 0) {
      setScreen({ id: 'setup', step: 1, draft: draftFor('3'), mode: 'create' })
    }
  }

  useEffect(() => {
    if (screen.id !== 'practice') return
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      const delta = now - last
      last = now
      if (document.visibilityState === 'hidden') return
      setScreen((current) => {
        if (current.id !== 'practice') return current
        const live = current.live
        return {
          ...current,
          live: {
            ...live,
            setMs: live.setMs + delta,
            problemMs: live.verdict ? live.problemMs : live.problemMs + delta,
          },
        }
      })
    }, 200)
    return () => window.clearInterval(id)
  }, [screen.id])

  useEffect(() => {
    if (!unlocked) return
    let timer = window.setTimeout(lockAndLeave, 5 * 60 * 1000)
    const bump = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(lockAndLeave, 5 * 60 * 1000)
    }
    const onHide = () => {
      if (document.visibilityState === 'hidden') bump()
    }
    function lockAndLeave() {
      setUnlocked(false)
      setScreen({ id: 'home' })
    }
    window.addEventListener('pointerdown', bump)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', bump)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [unlocked])

  useEffect(() => {
    const decision = gateNavigation(unlocked, gateKind(screen))
    if (decision.redirect) {
      setUnlocked(false)
      setScreen({ id: 'pin-enter', digits: '', message: '' })
      return
    }
    if (decision.unlocked !== unlocked) setUnlocked(decision.unlocked)
  }, [screen, unlocked])

  function outcomes(live: Live): AttemptOutcome[] {
    const problem = live.problems[live.index]
    if (live.verdict && problem && live.results.length === live.index) {
      return [...live.results, { problem, correct: live.verdict === 'Correct.', seconds: secondsOf(live.problemMs) }]
    }
    return live.results
  }

  function commit(live: Live, finished: boolean): Live {
    if (!learner || live.committed) return live
    const results = outcomes(live)
    const updated = commitSession(learner, {
      id: live.id,
      kind: live.kind,
      skillIds: live.skillIds,
      seed: live.seed,
      timed: learner.timed,
      startedAt: live.startedAt,
      now: nowIso(),
      localDate: isoDate(new Date()),
      finished,
      results,
    })
    save({ ...record, learners: record.learners.map((item) => (item.id === learner.id ? updated : item)) })
    return { ...live, results, committed: true }
  }

  function startSet(kind: Live['kind'], skillId?: string) {
    if (!learner) return
    const picked = kind === 'skill' && skillId ? chooseSkill(skillId) : null
    const path = picked ? [picked] : childSkills(learner.grade)
    const mastered = new Set(
      path.filter((skill) => masteryOf(learner.skillRecent[skill.id] ?? [], budgetFor(skill)).mastered).map((skill) => skill.id),
    )
    const seed = Math.floor(Math.random() * 0x7fffffff)
    const problems = buildSet(path, {
      grade: learner.grade,
      ops: learner.ops,
      setSize: learner.setSize,
      mastered,
      seed,
      kind,
      skillId,
      missSkillIds: [...new Set(learner.misses.map((miss) => miss.skillId))],
    })
    const first = problems[0]
    if (!first) return
    const skill = skillById(first.skillId)
    const setTitle = kind === 'start' ? 'Start practice' : kind === 'misses' ? 'Missed skills' : skill.name
    setScreen({
      id: 'practice',
      live: {
        id: `s_${crypto.randomUUID()}`,
        kind,
        setTitle,
        seed,
        skillIds: [...new Set(problems.map((problem) => problem.skillId))],
        problems,
        index: 0,
        results: [],
        entry: freshEntry(first),
        verdict: null,
        problemMs: 0,
        setMs: 0,
        startedAt: nowIso(),
        committed: false,
        ...freshWalk(),
      },
    })
  }

  function storeLearner(updated: LearnerRecord) {
    save({ ...record, learners: record.learners.map((item) => (item.id === updated.id ? updated : item)) })
  }

  function openCheck(form: CheckForm) {
    if (!learner) return
    const open = unfinishedCheck(learner)
    if (open && open.form === form && open.grade === learner.grade) {
      resumeCheck(open.id)
      return
    }
    const id = `c_${crypto.randomUUID()}`
    const updated = startCheck(learner, form, id, nowIso(), isoDate(new Date()))
    storeLearner(updated)
    const problem = checkProblems(learner.grade, form)[0]
    if (!problem) return
    setScreen({ id: 'check', form, checkId: id, index: 0, entry: freshEntry(problem) })
  }

  function resumeCheck(checkId: string) {
    if (!learner) return
    const check = learner.checks.find((item) => item.id === checkId)
    if (!check) return
    const problems = checkProblems(check.grade, check.form)
    const index = check.items.length
    if (index >= problems.length) {
      storeLearner(finishCheck(learner, checkId, nowIso()))
      setScreen({ id: 'check-done' })
      return
    }
    const problem = problems[index]
    if (!problem) return
    setScreen({ id: 'check', form: check.form, checkId, index, entry: freshEntry(problem) })
  }

  function submitCheck(screenCheck: Extract<Screen, { id: 'check' }>) {
    if (!learner) return
    const problems = checkProblems(learner.grade, screenCheck.form)
    const problem = problems[screenCheck.index]
    if (!problem) return
    const item = {
      skillId: problem.skillId,
      problem: problem.text,
      answer: typedAnswer(problem, screenCheck.entry),
      correct: markVerdict(problem, screenCheck.entry) === 'Correct.',
    }
    let updated = answerCheck(learner, screenCheck.checkId, item)
    const next = screenCheck.index + 1
    if (next >= problems.length) {
      updated = finishCheck(updated, screenCheck.checkId, nowIso())
      storeLearner(updated)
      setScreen({ id: 'check-done' })
      return
    }
    storeLearner(updated)
    const following = problems[next]
    if (!following) return
    setScreen({ id: 'check', form: screenCheck.form, checkId: screenCheck.checkId, index: next, entry: freshEntry(following) })
  }

  function openPaper(seed = Math.floor(Math.random() * 0x7fffffff), key = false) {
    if (!learner) return
    const path = skillsByGrade(learner.grade)
    const mastered = new Set(
      path.filter((skill) => masteryOf(learner.skillRecent[skill.id] ?? [], budgetFor(skill)).mastered).map((skill) => skill.id),
    )
    const problems = paperSet(path, {
      grade: learner.grade,
      ops: learner.ops,
      setSize: learner.setSize,
      mastered,
      seed,
      kind: 'start',
    })
    if (problems.length === 0) return
    setScreen({ id: 'paper', problems, seed, key, note: '' })
  }

  async function acceptPin(pin: string, purpose: 'create' | 'change' | 'reset') {
    setBusy(true)
    try {
      const pinHash = await hashSecret(pin)
      if (purpose === 'change' && record.parentLock) {
        const parentLock: ParentLock = { ...record.parentLock, pinSalt: pinHash.salt, pinHash: pinHash.hash, pinSetAt: nowIso(), failedTries: 0, waitUntil: null, failedSinceOpen: 0 }
        save({ ...record, parentLock })
        setScreen({ id: 'family', note: 0 })
        return
      }
      const bytes = crypto.getRandomValues(new Uint8Array(8))
      const code = recoveryCode(bytes)
      const recovery = await hashSecret(normalizeRecovery(code))
      const parentLock: ParentLock = {
        kdf: { name: 'PBKDF2-SHA-256', iterations: 150000 },
        pinSalt: pinHash.salt,
        pinHash: pinHash.hash,
        recoverySalt: recovery.salt,
        recoveryHash: recovery.hash,
        pinSetAt: nowIso(),
        recoverySetAt: nowIso(),
        failedTries: 0,
        waitUntil: null,
        failedSinceOpen: 0,
      }
      save({ ...record, parentLock })
      setScreen({ id: 'recovery-show', code, next: purpose === 'create' && record.learners.length === 0 ? 'setup' : 'family' })
    } finally {
      setBusy(false)
    }
  }

  async function rotateRecovery() {
    if (!record.parentLock) return
    setBusy(true)
    try {
      const bytes = crypto.getRandomValues(new Uint8Array(8))
      const code = recoveryCode(bytes)
      const recovery = await hashSecret(normalizeRecovery(code))
      const parentLock: ParentLock = {
        ...record.parentLock,
        recoverySalt: recovery.salt,
        recoveryHash: recovery.hash,
        recoverySetAt: nowIso(),
      }
      save({ ...record, parentLock })
      setScreen({ id: 'recovery-show', code, next: 'family' })
    } finally {
      setBusy(false)
    }
  }

  async function submitEnteredPin(digits: string) {
    const lock = record.parentLock
    if (!lock) return
    const wait = pinWait({ failedTries: lock.failedTries, waitUntil: lock.waitUntil ? Date.parse(lock.waitUntil) : null, failedSinceOpen: lock.failedSinceOpen }, Date.now())
    if (wait > 0) return
    setBusy(true)
    try {
      const ok = await verifySecret(digits, lock.pinSalt, lock.pinHash)
      if (ok) {
        const note = lock.failedSinceOpen
        const cleared = recordCorrectPin({ failedTries: lock.failedTries, waitUntil: null, failedSinceOpen: lock.failedSinceOpen })
        save({ ...record, parentLock: { ...lock, failedTries: cleared.failedTries, waitUntil: null, failedSinceOpen: cleared.failedSinceOpen } })
        const paper = screen.id === 'pin-enter' ? screen.paper : undefined
        if (paper) {
          setUnlocked(false)
          setScreen({ id: 'paper', problems: paper.problems, seed: paper.seed, key: true, note: '' })
          return
        }
        setUnlocked(true)
        setScreen({ id: 'family', note })
      } else {
        const wrong = recordWrongPin(
          { failedTries: lock.failedTries, waitUntil: lock.waitUntil ? Date.parse(lock.waitUntil) : null, failedSinceOpen: lock.failedSinceOpen },
          Date.now(),
        )
        save({
          ...record,
          parentLock: { ...lock, failedTries: wrong.failedTries, failedSinceOpen: wrong.failedSinceOpen, waitUntil: wrong.waitUntil ? new Date(wrong.waitUntil).toISOString() : null },
        })
        const paper = screen.id === 'pin-enter' ? screen.paper : undefined
        if (paper) {
          setScreen({ id: 'paper', problems: paper.problems, seed: paper.seed, key: false, note: 'That PIN is not right.' })
          return
        }
        setHomeNote('That PIN is not right.')
        setScreen({ id: 'home' })
      }
    } finally {
      setBusy(false)
    }
  }

  function saveLearner(draft: DraftLearner, andStart: boolean) {
    if (!learner && screen.id === 'setup' && screen.mode === 'edit') return
    const editing = screen.id === 'setup' && screen.mode === 'edit' ? learner : null
    let nextLearners = record.learners
    let id = editing?.id ?? ''
    if (editing) {
      nextLearners = record.learners.map((item) =>
        item.id === editing.id ? { ...item, name: draft.name.trim(), grade: draft.grade, ops: { ...draft.ops }, timed: draft.timed, setSize: draft.setSize } : item,
      )
      id = editing.id
    } else {
      const created = makeLearner(draft, nowIso())
      nextLearners = [...record.learners, created]
      id = created.id
    }
    const next = { ...record, learners: nextLearners, device: { activeLearnerId: id } }
    save(next)
    if (andStart) {
      const person = next.learners.find((item) => item.id === id)
      if (!person) return
      const path = skillsByGrade(person.grade)
      const seed = Math.floor(Math.random() * 0x7fffffff)
      const problems = buildSet(path, {
        grade: person.grade,
        ops: person.ops,
        setSize: person.setSize,
        mastered: new Set(),
        seed,
        kind: 'start',
      })
      const first = problems[0]
      if (!first) {
        setScreen({ id: 'home' })
        return
      }
      setScreen({
        id: 'practice',
        live: {
          id: `s_${crypto.randomUUID()}`,
          kind: 'start',
          setTitle: 'Start practice',
          seed,
          skillIds: [...new Set(problems.map((problem) => problem.skillId))],
          problems,
          index: 0,
          results: [],
          entry: freshEntry(first),
          verdict: null,
          problemMs: 0,
          setMs: 0,
          startedAt: nowIso(),
          committed: false,
          ...freshWalk(),
        },
      })
      return
    }
    setScreen(screen.id === 'setup' && screen.mode === 'edit' ? { id: 'family', note: 0 } : { id: 'home' })
  }

  function moveWalk(live: Live, message: string) {
    const walk = live.walk
    const problem = live.problems[live.index]
    const step = walk?.steps[walk.index]
    if (!walk || !step || !problem) return
    const entry = applyWrite(walk.entry, step.write)
    const index = walk.index + 1
    if (index >= walk.steps.length) {
      if (live.mode === 'reveal') {
        setScreen({ id: 'practice', live: { ...live, walk: { ...walk, entry, index, message, digits: '', misses: 0 } } })
        return
      }
      setScreen({ id: 'practice', live: { ...live, mode: 'retry', walk: null, entry: freshEntry(problem), retryVerdict: null } })
      return
    }
    setScreen({
      id: 'practice',
      live: { ...live, walk: { ...walk, entry, index, message, digits: '', misses: 0, signMinus: false } },
    })
  }

  return (
    <>
      {notice ? (
        <p class="notice page" role="status">
          {notice}
          <button type="button" class="btn btn-quiet" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </p>
      ) : null}
      {screen.id === 'pin-create' ? (
        <PinCreate
          screen={screen}
          busy={busy}
          onDigits={(digits) => setScreen({ ...screen, digits, message: easyPin(digits) ? 'Easy to guess.' : screen.phase === 'a' ? '' : screen.message })}
          onErase={() => setScreen({ ...screen, digits: screen.digits.slice(0, -1) })}
          onComplete={(digits) => {
            if (screen.phase === 'a') setScreen({ ...screen, phase: 'b', first: digits, digits: '', message: easyPin(digits) ? 'Easy to guess.' : '' })
            else if (digits !== screen.first) setScreen({ ...screen, phase: 'a', first: '', digits: '', message: 'Those digits do not match. Start again.' })
            else void acceptPin(digits, screen.purpose)
          }}
          onClose={() => setScreen(record.learners.length ? { id: 'home' } : screen)}
        />
      ) : null}
      {screen.id === 'recovery-show' ? (
        <RecoveryShow
          code={screen.code}
          onDone={() => {
            if (screen.next === 'setup') setScreen({ id: 'setup', step: 1, draft: draftFor('3'), mode: 'create' })
            else {
              setUnlocked(true)
              setScreen({ id: 'family', note: 0 })
            }
          }}
        />
      ) : null}
      {screen.id === 'setup' ? (
        <Setup
          screen={screen}
          canCancel={record.learners.length > 0}
          onCancel={() => setScreen(screen.mode === 'edit' ? { id: 'family', note: 0 } : { id: 'home' })}
          onDraft={(draft) => setScreen({ ...screen, draft })}
          onStep={(step) => setScreen({ ...screen, step })}
          onSave={saveLearner}
        />
      ) : null}
      {screen.id === 'home' && learner ? (
        <Home
          learner={learner}
          learners={record.learners}
          note={homeNote}
          switchOpen={switchOpen}
          onToggleSwitch={() => setSwitchOpen((open) => !open)}
          onChoose={(id) => {
            save({ ...record, device: { activeLearnerId: id } })
            setSwitchOpen(false)
          }}
          onFamily={() => setScreen({ id: 'pin-enter', digits: '', message: '' })}
          onStart={() => startSet('start')}
          onPaper={() => openPaper()}
          onSkill={(id) => startSet('skill', id)}
          onEdit={() => setScreen({ id: 'pin-enter', digits: '', message: '' })}
        />
      ) : null}
      {screen.id === 'pin-enter' && record.parentLock ? (
        <PinEnter
          lock={record.parentLock}
          digits={screen.digits}
          message={screen.message}
          busy={busy}
          onDigits={(digits) => {
            setScreen({ ...screen, digits })
            if (digits.length === 4) void submitEnteredPin(digits)
          }}
          onErase={() => setScreen({ ...screen, digits: screen.digits.slice(0, -1) })}
          onBack={() => {
            if (screen.paper) setScreen({ id: 'paper', problems: screen.paper.problems, seed: screen.paper.seed, key: false, note: '' })
            else setScreen({ id: 'home' })
          }}
          forKey={Boolean(screen.paper)}
          onForgot={() => setScreen({ id: 'recover-entry', code: '', message: '' })}
        />
      ) : null}
      {screen.id === 'recover-entry' && record.parentLock ? (
        <RecoverEntry
          code={screen.code}
          message={screen.message}
          busy={busy}
          onCode={(code) => setScreen({ ...screen, code })}
          onSubmit={async () => {
            const lock = record.parentLock
            if (!lock) return
            setBusy(true)
            try {
              const ok = await verifySecret(normalizeRecovery(screen.code), lock.recoverySalt, lock.recoveryHash)
              if (!ok) setScreen({ ...screen, message: 'That code is not right.', code: '' })
              else setScreen({ id: 'pin-create', phase: 'a', first: '', digits: '', purpose: 'reset', message: '' })
            } finally {
              setBusy(false)
            }
          }}
          onBack={() => setScreen({ id: 'pin-enter', digits: '', message: '' })}
        />
      ) : null}
      {screen.id === 'family' && learner && record.parentLock ? (
        <Family
          learner={learner}
          learners={record.learners}
          note={screen.note}
          removeId={removeId}
          busy={busy}
          onStudent={() => setScreen({ id: 'home' })}
          onEdit={() =>
            setScreen({
              id: 'setup',
              step: 1,
              mode: 'edit',
              draft: { name: learner.name, grade: learner.grade, ops: { ...learner.ops }, timed: learner.timed, setSize: learner.setSize },
            })
          }
          onSkill={(id) => startSet('skill', id)}
          onMisses={() => startSet('misses')}
          onAdd={() => setScreen({ id: 'setup', step: 1, draft: draftFor('3'), mode: 'create' })}
          onChoose={(id) => save({ ...record, device: { activeLearnerId: id } })}
          onAskRemove={setRemoveId}
          onRemove={(id) => {
            const learners = record.learners.filter((item) => item.id !== id)
            const active = record.device.activeLearnerId === id ? (learners[0]?.id ?? null) : record.device.activeLearnerId
            save({ ...record, learners, device: { activeLearnerId: active } })
            setRemoveId(null)
            if (learners.length === 0) setScreen({ id: 'setup', step: 1, draft: draftFor('3'), mode: 'create' })
          }}
          onChangePin={() => setScreen({ id: 'pin-create', phase: 'a', first: '', digits: '', purpose: 'change', message: '' })}
          onNewCode={() => void rotateRecovery()}
          backupNote={backupNote}
          backupSummary={backupPending?.summary ?? ''}
          onExport={downloadBackup}
          onImportText={considerImport}
          onReplace={replaceWithImport}
          onKeep={() => {
            setBackupPending(null)
            setBackupNote('')
          }}
          onOpenPick={() => setScreen({ id: 'skill-pick', grade: learner.grade })}
          onBeginCheck={(form) => openCheck(form)}
          onResumeCheck={(checkId) => resumeCheck(checkId)}
          onDiscardCheck={(checkId) => {
            storeLearner(discardCheck(learner, checkId))
          }}
          onResults={() => setScreen({ id: 'check-results' })}
        />
      ) : null}
      {screen.id === 'skill-pick' && learner && record.parentLock ? (
        <SkillPick
          grade={screen.grade}
          onGrade={(grade) => setScreen({ id: 'skill-pick', grade })}
          onBack={() => setScreen({ id: 'family', note: 0 })}
          onPick={(skillId) => {
            const updated = rememberPick(learner, skillId, nowIso())
            if (!updated) return
            save({ ...record, learners: record.learners.map((item) => (item.id === learner.id ? updated : item)) })
            startSet('skill', skillId)
          }}
        />
      ) : null}
      {screen.id === 'check' && learner ? (
        <PracticeView
          grade={learner.grade}
          timed={false}
          title="Check"
          index={screen.index}
          total={checkProblems(learner.grade, screen.form).length}
          done={checkProblems(learner.grade, screen.form).map((_, index) => index < screen.index)}
          problem={checkProblems(learner.grade, screen.form)[screen.index] as Problem}
          entry={screen.entry}
          verdict={null}
          setMs={0}
          mode="solve"
          walk={null}
          retryVerdict={null}
          onEntry={(entry) => setScreen({ ...screen, entry })}
          onCheck={() => submitCheck(screen)}
          onNext={() => undefined}
          onHome={() => setScreen({ id: 'home' })}
          onWork={() => undefined}
          onReveal={() => undefined}
          onStepDigit={() => undefined}
          onStepErase={() => undefined}
          onStepCheck={() => undefined}
          onStepSign={() => undefined}
          onGap={() => undefined}
          onShow={() => undefined}
        />
      ) : null}
      {screen.id === 'check-done' ? (
        <>
          <header class="page">
            <div class="topbar">
              <button type="button" class="back" onClick={() => setScreen({ id: 'home' })}>
                <span aria-hidden="true">←</span> Home
              </button>
              <span class="clock-spacer" />
              <span class="clock-spacer" />
            </div>
          </header>
          <main class="page">
            <h1 class="setup-title">Done.</h1>
          </main>
        </>
      ) : null}
      {screen.id === 'check-results' && learner ? (
        <CheckResults
          beginning={latestFinished(learner, 'beginning', learner.grade)}
          ending={latestFinished(learner, 'ending', learner.grade)}
          onPractice={(skillId) => startSet('skill', skillId)}
          onBack={() => setScreen({ id: 'family', note: 0 })}
        />
      ) : null}
      {screen.id === 'paper' && learner ? (
        <PaperView
          grade={learner.grade}
          ops={learner.ops}
          problems={screen.problems}
          keyOn={screen.key}
          note={screen.note}
          onHome={() => setScreen({ id: 'home' })}
          onKeyOn={() => setScreen({ id: 'pin-enter', digits: '', message: '', paper: { problems: screen.problems, seed: screen.seed } })}
          onKeyOff={() => setScreen({ ...screen, key: false, note: '' })}
          onNew={() => openPaper(Math.floor(Math.random() * 0x7fffffff), screen.key)}
          onPrint={() => window.print()}
        />
      ) : null}
      {screen.id === 'practice' && learner && screen.live.problems[screen.live.index] ? (
        <PracticeView
          grade={learner.grade}
          timed={learner.timed}
          title={skillById((screen.live.problems[screen.live.index] as Problem).skillId).name}
          index={screen.live.index}
          total={screen.live.problems.length}
          done={screen.live.problems.map((_, index) => index < screen.live.index || (index === screen.live.index && screen.live.verdict !== null))}
          problem={screen.live.problems[screen.live.index] as Problem}
          entry={screen.live.entry}
          verdict={screen.live.verdict}
          setMs={screen.live.setMs}
          mode={screen.live.mode}
          walk={screen.live.walk}
          retryVerdict={screen.live.retryVerdict}
          onEntry={(entry) => setScreen({ ...screen, live: { ...screen.live, entry } })}
          onCheck={() => {
            const problem = screen.live.problems[screen.live.index]
            if (!problem) return
            if (screen.live.mode === 'retry') {
              setScreen({ ...screen, live: { ...screen.live, retryVerdict: markVerdict(problem, screen.live.entry) } })
              return
            }
            const verdict = markVerdict(problem, screen.live.entry)
            setScreen({
              ...screen,
              live: {
                ...screen.live,
                verdict,
                first: screen.live.first ?? { correct: verdict === 'Correct.', seconds: secondsOf(screen.live.problemMs) },
              },
            })
          }}
          onWork={() => {
            const problem = screen.live.problems[screen.live.index]
            if (!problem) return
            setScreen({
              ...screen,
              live: {
                ...screen.live,
                mode: 'guided',
                retryVerdict: null,
                walk: { steps: buildSteps(problem), index: 0, digits: '', message: '', entry: freshEntry(problem), signMinus: false, misses: 0 },
              },
            })
          }}
          onReveal={() => {
            const problem = screen.live.problems[screen.live.index]
            if (!problem) return
            setScreen({
              ...screen,
              live: {
                ...screen.live,
                mode: 'reveal',
                walk: { steps: buildSteps(problem), index: 0, digits: '', message: '', entry: freshEntry(problem), signMinus: false, misses: 0 },
              },
            })
          }}
          onStepDigit={(digit) => {
            const walk = screen.live.walk
            if (!walk) return
            setScreen({ ...screen, live: { ...screen.live, walk: { ...walk, digits: `${walk.digits}${digit}` } } })
          }}
          onStepErase={() => {
            const walk = screen.live.walk
            if (!walk) return
            const step = walk.steps[walk.index]
            const next = step?.kind === 'sign' ? { ...walk, signMinus: false } : { ...walk, digits: walk.digits.slice(0, -1) }
            setScreen({ ...screen, live: { ...screen.live, walk: next } })
          }}
          onStepSign={() => {
            const walk = screen.live.walk
            if (!walk) return
            setScreen({ ...screen, live: { ...screen.live, walk: { ...walk, signMinus: !walk.signMinus } } })
          }}
          onGap={(placesToRight) => {
            const walk = screen.live.walk
            const step = walk?.steps[walk.index]
            if (!walk || !step) return
            const marked = markWalkStep(step, { type: 'point', placesToRight }, walk.misses)
            if (marked.outcome === 'nudge') {
              setScreen({ ...screen, live: { ...screen.live, walk: { ...walk, misses: walk.misses + 1, message: marked.message } } })
              return
            }
            if (marked.outcome === 'right' || marked.outcome === 'reveal') moveWalk(screen.live, marked.message)
          }}
          onStepCheck={() => {
            const walk = screen.live.walk
            const step = walk?.steps[walk.index]
            if (!walk || !step) return
            const input = step.kind === 'sign' ? { type: 'sign' as const, minus: walk.signMinus } : { type: 'number' as const, digits: walk.digits }
            const marked = markWalkStep(step, input, walk.misses)
            if (marked.outcome === 'empty') return
            if (marked.outcome === 'nudge') {
              setScreen({ ...screen, live: { ...screen.live, walk: { ...walk, misses: walk.misses + 1, message: marked.message } } })
              return
            }
            moveWalk(screen.live, marked.message)
          }}
          onShow={() => {
            const walk = screen.live.walk
            const step = walk?.steps[walk.index]
            if (!walk || !step) return
            moveWalk(screen.live, step.reveal)
          }}
          onNext={() => {
            const problem = screen.live.problems[screen.live.index]
            if (!problem || !screen.live.verdict) return
            const counted = storedAttempt(
              screen.live.first ?? { correct: screen.live.verdict === 'Correct.', seconds: secondsOf(screen.live.problemMs) },
              screen.live.retryVerdict ? { correct: screen.live.retryVerdict === 'Correct.' } : null,
            )
            const results = [...screen.live.results, { problem, correct: counted.correct, seconds: counted.seconds }]
            if (screen.live.index + 1 >= screen.live.problems.length) {
              const live = { ...screen.live, results, verdict: null }
              const committed = commit(live, true)
              setScreen({ id: 'summary', live: committed })
              return
            }
            const next = screen.live.problems[screen.live.index + 1] as Problem
            setScreen({
              ...screen,
              live: {
                ...screen.live,
                results,
                index: screen.live.index + 1,
                entry: freshEntry(next),
                verdict: null,
                problemMs: 0,
                ...freshWalk(),
              },
            })
          }}
          onHome={() => {
            commit(screen.live, false)
            setScreen({ id: 'home' })
          }}
        />
      ) : null}
      {screen.id === 'summary' && learner ? (
        <Summary
          learner={learner}
          live={screen.live}
          onHome={() => setScreen({ id: 'home' })}
          onAgain={() => startSet(screen.live.kind, screen.live.kind === 'skill' ? screen.live.skillIds[0] : undefined)}
        />
      ) : null}
    </>
  )
}

function PinKeys(props: { onDigit: (digit: string) => void; onErase: () => void; disabled: boolean }) {
  return <DigitKeypad label="PIN digits" disabled={props.disabled} onDigit={props.onDigit} onErase={props.onErase} />
}

function PinDots(props: { count: number }) {
  return (
    <div class="pin-dots" role="img" aria-label={`${props.count} of 4 digits entered`}>
      {[0, 1, 2, 3].map((index) => (
        <span key={index} class={`pin-box${index < props.count ? ' filled' : ''}${index === props.count ? ' next' : ''}`} />
      ))}
    </div>
  )
}

function PinCreate(props: {
  screen: Extract<Screen, { id: 'pin-create' }>
  busy: boolean
  onDigits: (digits: string) => void
  onErase: () => void
  onComplete: (digits: string) => void
  onClose: () => void
}) {
  const title = props.screen.phase === 'a' ? (props.screen.purpose === 'change' ? 'Choose a new PIN' : 'Set a parent PIN') : 'Enter the same PIN again'
  return (
    <>
      <header class="page">
        <div class="topbar">
          <button type="button" class="back" onClick={props.onClose}>
            <span aria-hidden="true">×</span> Close
          </button>
          <span class="topbar-title">Parent PIN</span>
          <span class="clock-spacer" />
        </div>
      </header>
      <main class="page pin">
        <h1 class="setup-title">{title}</h1>
        <p class="setup-sub">Four digits. The PIN keeps the Family view and learner settings for grown-ups. It stays on this device.</p>
        <PinDots count={props.screen.digits.length} />
        <div class="pin-msg" role="status">
          {props.busy ? 'Saving the PIN…' : props.screen.message}
        </div>
        <PinKeys
          disabled={props.busy}
          onErase={props.onErase}
          onDigit={(digit) => {
            const next = `${props.screen.digits}${digit}`.slice(0, 4)
            props.onDigits(next)
            if (next.length === 4) props.onComplete(next)
          }}
        />
        <p class="caption pin-step">{props.screen.purpose === 'create' ? 'Before the first learner' : 'Family'} · {props.screen.phase === 'a' ? '1' : '2'} of 3</p>
      </main>
    </>
  )
}

function RecoveryShow(props: { code: string; onDone: () => void }) {
  const cells = formatRecovery(props.code).replace('-', '')
  return (
    <>
      <header class="page">
        <div class="topbar">
          <span class="topbar-title">Parent PIN</span>
          <span class="clock-spacer" />
        </div>
      </header>
      <main class="page pin">
        <h1 class="setup-title">Your recovery code</h1>
        <p class="setup-sub">Write this down and keep it away from the child. It is the only way to reset the PIN without losing progress.</p>
        <div class="code" aria-label={`Recovery code ${formatRecovery(props.code)}`}>
          {[...cells].map((ch, index) => (
            <span key={`${ch}-${index}`}>
              {index === 4 ? <span class="code-gap">–</span> : null}
              <span class="code-cell">{ch}</span>
            </span>
          ))}
        </div>
        <p class="caption">This code is shown only now. Lumen keeps a scrambled copy, so it cannot show it again.</p>
        <div class="actions pin-actions">
          <button type="button" class="btn btn-primary btn-block" onClick={props.onDone}>
            I have written it down
          </button>
          <button type="button" class="btn btn-secondary btn-block" onClick={() => window.print()}>
            Print this code
          </button>
        </div>
      </main>
    </>
  )
}

function Setup(props: {
  screen: Extract<Screen, { id: 'setup' }>
  canCancel: boolean
  onCancel: () => void
  onDraft: (draft: DraftLearner) => void
  onStep: (step: 1 | 2 | 3 | 4) => void
  onSave: (draft: DraftLearner, andStart: boolean) => void
}) {
  const { draft, step } = props.screen
  const offered = (['add', 'sub', 'mul', 'div'] as const).filter((op) => defaultOps(draft.grade)[op])
  return (
    <>
      <header class="page">
        <div class="topbar">
          {props.canCancel ? (
            <button type="button" class="back" onClick={props.onCancel}>
              <span aria-hidden="true">×</span> Cancel
            </button>
          ) : (
            <span class="clock-spacer" />
          )}
          <span class="topbar-title">{props.screen.mode === 'edit' ? 'Edit learner' : 'New learner'}</span>
          <span class="clock-spacer" />
        </div>
      </header>
      <main class="page setup">
        <p class="eyebrow step-count">Step {step} of 4</p>
        <ol class="stepper" aria-label="Setup steps">
          {(['Name', 'Grade', 'Operations', 'Set'] as const).map((label, index) => (
            <li key={label} class={index + 1 === step ? 'now' : index + 1 < step ? 'done' : ''} aria-current={index + 1 === step ? 'step' : undefined}>
              <span class="st">
                <i />
                <span>{label}</span>
              </span>
            </li>
          ))}
        </ol>
        {step === 1 ? (
          <>
            <h1 class="setup-title">What is the learner’s first name?</h1>
            <div class="setup-body">
              <label class="field">
                <span class="field-label">First name</span>
                <input class="name-input" value={draft.name} autoComplete="off" autoCapitalize="words" aria-describedby="name-help" onInput={(event) => props.onDraft({ ...draft, name: event.currentTarget.value })} />
              </label>
              <p class="caption" id="name-help">
                Stays on this device. No account, no email.
              </p>
            </div>
          </>
        ) : null}
        {step === 2 ? (
          <>
            <h1 class="setup-title">Which grade is {draft.name.trim() || 'the learner'} in?</h1>
            <p class="setup-sub">K is the year before Primary 1. Grades 7 and 8 are the start of secondary.</p>
            <div class="setup-body">
              <div class="chips" role="radiogroup" aria-label="Grade">
                {GRADES.map((grade) => (
                  <button
                    key={grade}
                    type="button"
                    class="chip"
                    role="radio"
                    aria-checked={draft.grade === grade}
                    onClick={() => props.onDraft({ ...draft, grade, ops: defaultOps(grade) })}
                  >
                    {grade}
                  </button>
                ))}
              </div>
              <div class="grade-detail">
                <p class="gd-name">
                  Grade {draft.grade} <span>· {gradeDetail(draft.grade)}</span>
                </p>
                <p class="gd-line">{GRADE_BLURB[draft.grade]}</p>
              </div>
              <p class="caption">The Singapore primary syllabus decides the order. The problems are original.</p>
            </div>
          </>
        ) : null}
        {step === 3 ? (
          <>
            <h1 class="setup-title">Which operations should practice include?</h1>
            <div class="setup-body">
              <div class="toggles">
                {offered.map((op) => {
                  const count = skills.filter((skill) => skill.grade === draft.grade && skill.op === op).length
                  const on = draft.ops[op]
                  return (
                    <label class="toggle-row" key={op}>
                      <span class="op-sign">{opSign(op)}</span>
                      <span class="tr-text">
                        <span class="tr-name">{opLabel(op)}</span>
                        <span class="tr-sub">
                          {count} skill{count === 1 ? '' : 's'} in grade {draft.grade}
                        </span>
                      </span>
                      <button
                        type="button"
                        class="toggle"
                        role="switch"
                        aria-checked={on}
                        onClick={() => {
                          const next = { ...draft.ops, [op]: !on }
                          if (!Object.values(next).some(Boolean)) return
                          props.onDraft({ ...draft, ops: next })
                        }}
                      >
                        <i />
                      </button>
                      <span class="tr-state">{on ? 'On' : 'Off'}</span>
                    </label>
                  )
                })}
              </div>
              <p class="caption">
                Kindergarten starts with addition and subtraction only. Grade 1 starts with addition, subtraction and multiplication; division is not offered until grade 2. Every skill still shows on the path, even when its operation is off.
              </p>
            </div>
          </>
        ) : null}
        {step === 4 ? (
          <>
            <h1 class="setup-title">How should a set run?</h1>
            <div class="setup-body">
              <fieldset class="group">
                <legend>Problems in a set</legend>
                <div class="segmented" role="radiogroup">
                  {([8, 12, 20] as const).map((size) => (
                    <button key={size} type="button" class="seg-btn" role="radio" aria-checked={draft.setSize === size} onClick={() => props.onDraft({ ...draft, setSize: size })}>
                      {size}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset class="group">
                <legend>Clock</legend>
                <label class="opt">
                  <button type="button" class="radio" role="radio" aria-checked={!draft.timed} onClick={() => props.onDraft({ ...draft, timed: false })} />
                  <span>
                    <span class="opt-name">Untimed</span>
                    <span class="opt-sub">The clock stays hidden. Time is still recorded.</span>
                  </span>
                </label>
                <label class="opt">
                  <button type="button" class="radio" role="radio" aria-checked={draft.timed} onClick={() => props.onDraft({ ...draft, timed: true })} />
                  <span>
                    <span class="opt-name">Timed</span>
                    <span class="opt-sub">A small clock shows. A mastered set inside the time budget is called fluent.</span>
                  </span>
                </label>
              </fieldset>
            </div>
          </>
        ) : null}
        <div class="setup-nav">
          {step > 1 ? (
            <button type="button" class="btn btn-secondary" onClick={() => props.onStep((step - 1) as 1 | 2 | 3)}>
              Back
            </button>
          ) : null}
          {step < 4 ? (
            <button type="button" class="btn btn-primary" disabled={step === 1 && draft.name.trim() === ''} onClick={() => props.onStep((step + 1) as 2 | 3 | 4)}>
              Next
            </button>
          ) : (
            <>
              <button type="button" class="btn btn-primary" onClick={() => props.onSave(draft, true)}>
                Save and start a set
              </button>
              <button type="button" class="btn btn-quiet nav-full" onClick={() => props.onSave(draft, false)}>
                Save and go home
              </button>
            </>
          )}
        </div>
      </main>
    </>
  )
}

function Home(props: {
  learner: LearnerRecord
  learners: LearnerRecord[]
  note: string
  switchOpen: boolean
  onToggleSwitch: () => void
  onChoose: (id: string) => void
  onFamily: () => void
  onStart: () => void
  onPaper: () => void
  onSkill: (id: string) => void
  onEdit: () => void
}) {
  const path = childSkills(props.learner.grade)
  const today = isoDate(new Date())
  return (
    <>
      <header class="page">
        <div class="topbar">
          <span class="wordmark">Lumen</span>
          <div class="switch" role="group" aria-label="View">
            <button type="button" class="seg" aria-pressed="true">
              Student
            </button>
            <button type="button" class="seg" aria-pressed="false" onClick={props.onFamily}>
              Family
            </button>
          </div>
        </div>
      </header>
      <main class="page">
        <div class="home">
          <section aria-label="Today">
            <h1 class="greeting">{greeting(props.learner.name)}</h1>
            <p class="learner-line">
              Grade {props.learner.grade}
              {props.learners.length > 1 ? (
                <>
                  {' '}
                  ·{' '}
                  <button type="button" aria-expanded={props.switchOpen} onClick={props.onToggleSwitch}>
                    Switch learner <span aria-hidden="true">▾</span>
                  </button>
                </>
              ) : null}
            </p>
            {props.switchOpen ? (
              <ul class="learners">
                {props.learners.map((item) => (
                  <li key={item.id}>
                    <button type="button" class="btn btn-quiet" onClick={() => props.onChoose(item.id)}>
                      {item.name} · Grade {item.grade}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {props.note ? (
              <p class="pin-notyet" role="status">
                {props.note}
              </p>
            ) : null}
            <div class="stats">
              <div class="stat">
                <span class="stat-num">
                  {dayStreak(props.learner.practiceDays, today)}
                  <small>days</small>
                </span>
                <span class="stat-label">Day streak</span>
              </div>
              <div class="stat">
                <span class="stat-num">{props.learner.counters.bestRun}</span>
                <span class="stat-label">Best correct run</span>
              </div>
              <div class="stat">
                <span class="stat-num">
                  {props.learner.lastScore ? props.learner.lastScore.correct : '—'}
                  {props.learner.lastScore ? <small>/ {props.learner.lastScore.total}</small> : null}
                </span>
                <span class="stat-label">Last score</span>
              </div>
            </div>
            <div class="actions">
              <button type="button" class="btn btn-primary btn-block" onClick={props.onStart}>
                Start practice
              </button>
              <button type="button" class="btn btn-secondary btn-block" onClick={props.onPaper}>
                Paper set
              </button>
            </div>
            <p class="set-line">
              {joinOps(props.learner.ops)} · {props.learner.setSize} problems · {props.learner.timed ? 'timed' : 'untimed'} ·{' '}
              <button type="button" onClick={props.onEdit}>
                Change
              </button>
            </p>
          </section>
          <section aria-labelledby="path-h">
            <div class="path-head">
              <h2 id="path-h">Grade {props.learner.grade} path</h2>
              <p>The Singapore primary syllabus decides the order. The problems are original. Tap a row to practice only that skill.</p>
              <p class="caption">Mastered: last 10 right, each in time.</p>
            </div>
            <ol class="path">
              {path.map((skill, index) => {
                const state = masteryOf(props.learner.skillRecent[skill.id] ?? [], budgetFor(skill))
                const pct = state.total === 0 ? 0 : Math.round((state.correct / state.total) * 100)
                return (
                  <li key={skill.id}>
                    <button type="button" class="path-row" onClick={() => props.onSkill(skill.id)}>
                      <span class="step num">{index + 1}</span>
                      <span>
                        <span class="skill-name">{skill.name}</span>
                        <span class="skill-line">{skill.line}</span>
                        {!props.learner.ops[skill.op] ? <span class="off-note">Not in Start practice</span> : null}
                        {!state.early && state.total > 0 ? (
                          <span class={`bar${state.mastered ? ' mastered' : ''}`} role="img" aria-label={state.mastered ? 'mastered' : `${pct} percent correct`}>
                            <i style={`width:${state.mastered ? 100 : pct}%`} />
                          </span>
                        ) : null}
                      </span>
                      <span class="meta">
                        <span class={state.early || state.total === 0 ? 'early' : 'pct'}>{state.mastered ? 'Mastered' : state.early || state.total === 0 ? 'Early' : `${pct}%`}</span>
                        <span class="chev" aria-hidden="true">
                          ›
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </section>
        </div>
      </main>
    </>
  )
}

function PinEnter(props: {
  lock: ParentLock
  digits: string
  message: string
  busy: boolean
  onDigits: (digits: string) => void
  onErase: () => void
  onBack: () => void
  onForgot: () => void
  forKey?: boolean
}) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setTick((value) => value + 1), 1000)
    return () => window.clearInterval(id)
  }, [])
  const wait = pinWait(
    { failedTries: props.lock.failedTries, waitUntil: props.lock.waitUntil ? Date.parse(props.lock.waitUntil) : null, failedSinceOpen: props.lock.failedSinceOpen },
    Date.now(),
  )
  void tick
  const seconds = Math.ceil(wait / 1000)
  return (
    <>
      <header class="page">
        <div class="topbar">
          <button type="button" class="back" onClick={props.onBack}>
            <span aria-hidden="true">×</span> Back to Student
          </button>
          <span class="topbar-title">Family</span>
          <span class="clock-spacer" />
        </div>
      </header>
      <main class="page pin">
        <h1 class="setup-title">Enter the parent PIN</h1>
        <p class="setup-sub">{props.forKey ? 'To turn the answer key on.' : 'The Family view is for grown-ups.'}</p>
        <PinDots count={props.digits.length} />
        <div class="pin-msg" role="status">
          {props.busy ? 'Checking…' : seconds > 0 ? `Wait ${seconds} seconds, then try again.` : props.message}
        </div>
        <PinKeys
          disabled={props.busy || seconds > 0}
          onErase={props.onErase}
          onDigit={(digit) => props.onDigits(`${props.digits}${digit}`.slice(0, 4))}
        />
        <button type="button" class="btn btn-quiet pin-forgot-link" onClick={props.onForgot}>
          Forgot PIN?
        </button>
      </main>
    </>
  )
}

function RecoverEntry(props: {
  code: string
  message: string
  busy: boolean
  onCode: (code: string) => void
  onSubmit: () => void
  onBack: () => void
}) {
  return (
    <>
      <header class="page">
        <div class="topbar">
          <button type="button" class="back" onClick={props.onBack}>
            <span aria-hidden="true">×</span> Back
          </button>
          <span class="topbar-title">Recovery code</span>
          <span class="clock-spacer" />
        </div>
      </header>
      <main class="page pin">
        <h1 class="setup-title">Enter the recovery code</h1>
        <p class="setup-sub">Eight characters from the code you wrote down. This resets the PIN and keeps every learner’s progress.</p>
        <label class="field">
          <span class="field-label">Recovery code</span>
          <input
            class="name-input"
            value={props.code}
            autoCapitalize="characters"
            autoComplete="off"
            onInput={(event) => props.onCode(event.currentTarget.value.toUpperCase())}
          />
        </label>
        <p class="pin-msg" role="status">
          {props.busy ? 'Checking…' : props.message}
        </p>
        <button type="button" class="btn btn-primary btn-block" disabled={normalizeRecovery(props.code).length !== 8 || props.busy} onClick={props.onSubmit}>
          Reset the PIN
        </button>
        <p class="caption">Letters and digits from {PIN_ALPHABET}. The hyphen is optional.</p>
      </main>
    </>
  )
}

function Family(props: {
  learner: LearnerRecord
  learners: LearnerRecord[]
  note: number
  removeId: string | null
  busy: boolean
  onStudent: () => void
  onEdit: () => void
  onSkill: (id: string) => void
  onMisses: () => void
  onAdd: () => void
  onChoose: (id: string) => void
  onAskRemove: (id: string | null) => void
  onRemove: (id: string) => void
  onChangePin: () => void
  onNewCode: () => void
  backupNote: string
  backupSummary: string
  onExport: () => void
  onImportText: (text: string) => void
  onReplace: () => void
  onKeep: () => void
  onOpenPick: () => void
  onBeginCheck: (form: CheckForm) => void
  onResumeCheck: (checkId: string) => void
  onDiscardCheck: (checkId: string) => void
  onResults: () => void
}) {
  const path = skillsByGrade(props.learner.grade)
  const rec = recommend({
    grade: props.learner.grade,
    ops: props.learner.ops,
    attempts: props.learner.skillRecent,
    timedSets: props.learner.timed,
  })
  const today = isoDate(new Date())
  return (
    <>
      <header class="page">
        <div class="topbar">
          <button type="button" class="wordmark" onClick={props.onStudent}>
            Lumen
          </button>
          <div class="switch" role="group" aria-label="View">
            <button type="button" class="seg" aria-pressed="false" onClick={props.onStudent}>
              Student
            </button>
            <button type="button" class="seg" aria-pressed="true">
              Family
            </button>
          </div>
        </div>
      </header>
      <main class="page family">
        {props.note > 0 ? (
          <p class="notice" role="status">
            {props.note} wrong PIN {props.note === 1 ? 'try' : 'tries'} since you last opened Family.
          </p>
        ) : null}
        <div class="fam-head">
          <h1 class="greeting">{props.learner.name}</h1>
          <p class="learner-line">
            Grade {props.learner.grade} · {props.learner.setSize} problems · {props.learner.timed ? 'timed' : 'untimed'} ·{' '}
            <button type="button" onClick={props.onEdit}>
              Edit learner
            </button>
          </p>
        </div>
        <section aria-label="Backup">
          <h2 class="sec-h">Backup</h2>
          <p class="caption">Save all progress to a file, or bring a file back. The file does not include the PIN. The PIN on this device stays.</p>
          <div class="actions">
            <button type="button" class="btn btn-secondary btn-block" onClick={props.onExport}>
              Export progress
            </button>
            <button type="button" class="btn btn-secondary btn-block" onClick={() => document.getElementById('backup-file')?.click()}>
              Import progress
            </button>
          </div>
          <input
            id="backup-file"
            class="file-input"
            type="file"
            accept="application/json,.json"
            aria-hidden="true"
            tabindex={-1}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              if (!file) return
              void file.text().then(props.onImportText)
            }}
          />
          {props.backupNote ? (
            <p class="notice" role="status">
              {props.backupNote}
            </p>
          ) : null}
          {props.backupSummary ? (
            <div class="backup-confirm" role="group" aria-label="Confirm import">
              <p>{props.backupSummary}</p>
              <p>Replace the progress on this device with this file?</p>
              <button type="button" class="btn btn-primary btn-block" onClick={props.onReplace}>
                Replace progress
              </button>
              <button type="button" class="btn btn-secondary btn-block" onClick={props.onKeep}>
                Keep current progress
              </button>
            </div>
          ) : null}
        </section>
        <section aria-label="Check-up">
          <h2 class="sec-h">Check-up</h2>
          <p class="caption">A fixed check. It does not change Mastered.</p>
          {unfinishedCheck(props.learner) ? (
            <div class="actions">
              <p class="caption">
                {unfinishedCheckLine(unfinishedCheck(props.learner)?.form ?? 'beginning')}
              </p>
              <button type="button" class="btn btn-secondary btn-block" onClick={() => props.onResumeCheck(unfinishedCheck(props.learner)?.id ?? '')}>
                Resume
              </button>
              <button type="button" class="btn btn-quiet btn-block" onClick={() => props.onDiscardCheck(unfinishedCheck(props.learner)?.id ?? '')}>
                Discard
              </button>
            </div>
          ) : null}
          <div class="actions">
            <button type="button" class="btn btn-secondary btn-block" onClick={() => props.onBeginCheck('beginning')}>
              Beginning check
            </button>
            <button type="button" class="btn btn-secondary btn-block" onClick={() => props.onBeginCheck('ending')}>
              Ending check
            </button>
            <button type="button" class="btn btn-quiet btn-block" onClick={props.onResults}>
              See the check
            </button>
          </div>
        </section>
        <section class="rec" aria-label="Recommendation">
          <p class="eyebrow">Next</p>
          <p class="rec-line">
            {rec.sentence.includes(rec.skill.name) ? (
              <>
                {rec.sentence.split(rec.skill.name)[0]}
                <em>{rec.skill.name}</em>
                {rec.sentence.split(rec.skill.name).slice(1).join(rec.skill.name)}
              </>
            ) : (
              rec.sentence
            )}
          </p>
          <button type="button" class="btn btn-primary rec-btn" onClick={() => props.onSkill(rec.skill.id)}>
            Practice this skill
          </button>
          <button type="button" class="btn btn-secondary btn-block" onClick={props.onOpenPick}>
            Choose a skill
          </button>
          {props.learner.skillPick ? (
            <p class="caption">
              Last chosen: {chooseSkill(props.learner.skillPick.skillId)?.name ?? props.learner.skillPick.skillId}
            </p>
          ) : null}
        </section>
        <div class="fam-grid">
          <div class="fam-col">
            <section>
              <h2 class="sec-h">Accuracy by skill</h2>
              <p class="caption">Mastered: last 10 right, each in time. The same rule when practice is untimed, because time is still recorded. Fewer than four tries reads “Early”.</p>
              <ol class="fam-skills">
                {path.map((skill) => {
                  const state = masteryOf(props.learner.skillRecent[skill.id] ?? [], budgetFor(skill))
                  const pct = state.total === 0 ? 0 : Math.round((state.correct / state.total) * 100)
                  return (
                    <li key={skill.id}>
                      <span class="skill-name sm">{skill.name}</span>
                      <span class="fam-meta">
                        <span class={state.mastered ? 'pct' : state.early || state.total === 0 ? 'early' : 'pct'}>
                          {state.mastered ? 'Mastered' : state.early || state.total === 0 ? 'Early' : `${state.correct} of ${state.total} · ${pct}%`}
                        </span>
                        <span class="caption num">{state.total} tries</span>
                      </span>
                      {state.overTime !== null ? <span class="fam-overtime">{familyOverTimeLine(state.overTime)}</span> : null}
                      {!props.learner.ops[skill.op] ? <span class="off-note">Not in Start practice</span> : null}
                      {!state.early && state.total > 0 ? (
                        <span class={`bar${state.mastered ? ' mastered' : ''}`}>
                          <i style={`width:${state.mastered ? 100 : pct}%`} />
                        </span>
                      ) : null}
                    </li>
                  )
                })}
              </ol>
            </section>
            <section>
              <h2 class="sec-h">Last misses</h2>
              {props.learner.misses.length === 0 ? <p class="sum-none">No misses yet.</p> : null}
              <ul class="misses">
                {props.learner.misses.map((miss) => (
                  <li key={`${miss.problem}-${miss.at}`}>
                    <span class="miss-prob num">{miss.problem}</span>
                    <span class="caption">
                      {skillById(miss.skillId).name} · {miss.localDate}
                    </span>
                  </li>
                ))}
              </ul>
              {props.learner.misses.length > 0 ? (
                <button type="button" class="btn btn-secondary btn-block" onClick={props.onMisses}>
                  Practice these skills again
                </button>
              ) : null}
            </section>
          </div>
          <div class="fam-col">
            <section>
              <h2 class="sec-h">Streak and best run</h2>
              <div class="stats fam-stats">
                <div class="stat">
                  <span class="stat-num">
                    {dayStreak(props.learner.practiceDays, today)}
                    <small>days</small>
                  </span>
                  <span class="stat-label">Day streak</span>
                </div>
                <div class="stat">
                  <span class="stat-num">{props.learner.counters.bestRun}</span>
                  <span class="stat-label">Best correct run</span>
                </div>
              </div>
            </section>
            <section>
              <h2 class="sec-h">Last sets</h2>
              <ul class="sets">
                {[...props.learner.sessions].reverse().slice(0, 8).map((session) => (
                  <li key={session.id}>
                    <span class="set-date num">{session.localDate}</span>
                    <span class="set-name">{session.kind === 'start' ? 'Start practice' : session.kind === 'misses' ? 'Missed skills' : skillById(session.skillIds[0] ?? path[0]?.id ?? 'k.add.within10').name}</span>
                    <span class="num set-score">
                      {session.score.correct}/{session.score.total}
                    </span>
                    <span class={`set-status${session.fluent || session.mastered ? '' : ' quiet'}`}>
                      {session.fluent ? 'Fluent' : session.mastered ? 'Mastered' : 'Not yet mastered'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2 class="sec-h">Marks</h2>
              {props.learner.marks.length === 0 ? <p class="sum-none">No marks yet.</p> : null}
              <ul class="marks">
                {props.learner.marks.map((mark) => (
                  <li key={mark.id}>
                    <span class="mark-name sm">{MARKS.find((item) => item.id === mark.id)?.name ?? mark.id}</span>
                    <span class="caption num">{mark.earnedAt.slice(0, 10)}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2 class="sec-h">Learners on this device</h2>
              <ul class="learners">
                {props.learners.map((item) => (
                  <li key={item.id}>
                    <span class="ln-name">
                      {item.name}
                      <span class="caption"> · Grade {item.grade}{item.id === props.learner.id ? ' · this view' : ''}</span>
                    </span>
                    <span class="ln-actions">
                      {item.id !== props.learner.id ? (
                        <button type="button" class="btn btn-quiet" onClick={() => props.onChoose(item.id)}>
                          Switch
                        </button>
                      ) : null}
                      <button type="button" class="btn btn-quiet" onClick={() => props.onAskRemove(item.id)}>
                        Remove
                      </button>
                    </span>
                    {props.removeId === item.id ? (
                      <p class="caption">
                        Remove {item.name} and all of their progress on this device?{' '}
                        <button type="button" class="btn btn-quiet" onClick={() => props.onRemove(item.id)}>
                          Remove {item.name}
                        </button>
                        <button type="button" class="btn btn-quiet" onClick={() => props.onAskRemove(null)}>
                          Keep
                        </button>
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
              <button type="button" class="btn btn-secondary btn-block" onClick={props.onAdd}>
                Add a learner
              </button>
            </section>
            <section>
              <h2 class="sec-h">Parent PIN</h2>
              <p class="caption">Family and learner settings stay behind this PIN.</p>
              <div class="actions">
                <button type="button" class="btn btn-secondary btn-block" onClick={props.onChangePin}>
                  Change PIN
                </button>
                <button type="button" class="btn btn-secondary btn-block" disabled={props.busy} onClick={props.onNewCode}>
                  Make a new recovery code
                </button>
              </div>
              <p class="caption">If both the PIN and the recovery code are lost, clearing this site’s data in the browser settings resets Lumen, and all progress for every learner is lost.</p>
            </section>
          </div>
        </div>
      </main>
    </>
  )
}

function SkillPick(props: {
  grade: Grade
  onGrade: (grade: Grade) => void
  onBack: () => void
  onPick: (skillId: string) => void
}) {
  const list = skillsForGrade(props.grade)
  return (
    <>
      <header class="page">
        <div class="topbar">
          <button type="button" class="back" onClick={props.onBack}>
            <span aria-hidden="true">←</span> Family
          </button>
          <span class="topbar-title">Choose a skill</span>
          <span class="clock-spacer" />
        </div>
      </header>
      <main class="page skill-pick">
        <h1 class="setup-title">Choose a skill</h1>
        <p class="setup-sub">Any grade. The set counts the same as a skill the child chooses on Home.</p>
        <div class="chips" role="radiogroup" aria-label="Grade">
          {PICK_GRADES.map((grade) => (
            <button
              key={grade}
              type="button"
              class="chip"
              role="radio"
              aria-checked={grade === props.grade}
              onClick={() => props.onGrade(grade)}
            >
              {grade}
            </button>
          ))}
        </div>
        <ol class="path pick-list">
          {list.map((skill) => (
            <li key={skill.id}>
              <button type="button" class="path-row" onClick={() => props.onPick(skill.id)}>
                <span class="step num">{skill.order}</span>
                <span>
                  <span class="skill-name">{skill.name}</span>
                  <span class="skill-line">{skill.line}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </main>
    </>
  )
}

function Summary(props: { learner: LearnerRecord; live: Live; onHome: () => void; onAgain: () => void }) {
  const results = props.live.results
  const correct = results.filter((item) => item.correct).length
  const total = results.length
  const ratios = results.map((item) => item.seconds / item.problem.budgetSeconds)
  const mastered = setMastered(correct, total)
  const fluent = setFluent(props.learner.timed, correct, total, ratios)
  const status = fluent ? 'Fluent.' : mastered ? 'Mastered.' : 'Not yet mastered.'
  const line = fluent
    ? `Every problem right, and the median time was inside the budget.`
    : mastered
      ? `A set of ${total} is mastered. This time, ${correct} of ${total}.`
      : total >= 20
        ? `A set of 20 is mastered at 19 right. This time, ${correct} of ${total}.`
        : `A set of ${total} is mastered when every problem is right. This time, ${correct} of ${total}.`
  const missed = (['add', 'sub', 'mul', 'div'] as const)
    .map((op) => ({ op, count: results.filter((item) => item.problem.op === op && !item.correct).length, seen: results.some((item) => item.problem.op === op) }))
    .filter((item) => item.seen)
  const fresh = props.learner.marks.filter((mark) => mark.sessionId === props.live.id)
  return (
    <>
      <header class="page">
        <div class="topbar">
          <button type="button" class="wordmark" onClick={props.onHome}>
            Lumen
          </button>
          <span class="caption">Set finished</span>
        </div>
      </header>
      <main class="page summary">
        <p class="eyebrow">
          {props.live.setTitle} · {total} problems · {props.learner.timed ? 'timed' : 'untimed'}
        </p>
        <h1 class="sum-status">{status}</h1>
        <p class="sum-line">{line}</p>
        <dl class="stats sum-stats">
          <div class="stat">
            <dt class="stat-label">Score</dt>
            <dd class="stat-num">
              {correct}
              <small>/ {total}</small>
            </dd>
          </div>
          <div class="stat">
            <dt class="stat-label">Median time</dt>
            <dd class="stat-num">
              {Math.round(median(results.map((item) => item.seconds)))}
              <small>s</small>
            </dd>
          </div>
          <div class="stat">
            <dt class="stat-label">Status</dt>
            <dd class="stat-word">{status.replace('.', '')}</dd>
          </div>
        </dl>
        <section class="sum-sec">
          <h2 class="sec-h">Missed</h2>
          {missed.every((item) => item.count === 0) ? <p class="sum-none">No operations missed.</p> : null}
          <ul class="missed">
            {missed.map((item) => (
              <li key={item.op} class={item.count === 0 ? 'quiet' : ''}>
                <span class="op-sign">{opSign(item.op)}</span>
                <span>{opLabel(item.op)}</span>
                <span class="num">{item.count === 0 ? 'none' : `${item.count} missed`}</span>
              </li>
            ))}
          </ul>
        </section>
        {fresh.map((mark) => (
          <section key={mark.id} class="new-mark" aria-label="New mark">
            <p class="eyebrow">New mark</p>
            <p class="mark-name">{MARKS.find((item) => item.id === mark.id)?.name ?? mark.id}</p>
          </section>
        ))}
        <div class="actions sum-actions">
          <button type="button" class="btn btn-primary btn-block" onClick={props.onHome}>
            Done
          </button>
          <button type="button" class="btn btn-secondary btn-block" onClick={props.onAgain}>
            Another set
          </button>
        </div>
      </main>
    </>
  )
}
