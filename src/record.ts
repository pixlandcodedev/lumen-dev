import type { Grade, Op } from './core/catalog.ts'
import type { Problem } from './core/draw.ts'
import { median, newMarkIds, setFluent, setMastered } from './core/mastery.ts'
import type { AttemptRecord, LearnerRecord, SessionRecord } from './core/storage.ts'

export interface DraftLearner {
  name: string
  grade: Grade
  ops: { add: boolean; sub: boolean; mul: boolean; div: boolean }
  timed: boolean
  setSize: 8 | 12 | 20
}

export interface AttemptOutcome {
  problem: Problem
  correct: boolean
  seconds: number
}

export function makeLearner(draft: DraftLearner, now: string): LearnerRecord {
  return {
    id: `l_${crypto.randomUUID()}`,
    name: draft.name.trim(),
    grade: draft.grade,
    ops: { ...draft.ops },
    timed: draft.timed,
    setSize: draft.setSize,
    createdAt: now,
    counters: { finishedSets: 0, currentRun: 0, bestRun: 0, tradeCorrect: 0, factCorrect: 0 },
    practiceDays: [],
    lastScore: null,
    marks: [],
    skillRecent: {},
    misses: [],
    sessions: [],
    checks: [],
    skillPick: null,
  }
}

export function commitSession(
  learner: LearnerRecord,
  input: {
    id: string
    kind: SessionRecord['kind']
    skillIds: string[]
    seed: number
    timed: boolean
    startedAt: string
    now: string
    localDate: string
    finished: boolean
    results: AttemptOutcome[]
  },
): LearnerRecord {
  const next: LearnerRecord = {
    ...learner,
    counters: { ...learner.counters },
    practiceDays: [...learner.practiceDays],
    marks: [...learner.marks],
    skillRecent: { ...learner.skillRecent },
    misses: [...learner.misses],
    sessions: learner.sessions.filter((session) => session.id !== input.id),
  }
  const attempts: AttemptRecord[] = input.results.map((result) => ({
    op: result.problem.op,
    skillId: result.problem.skillId,
    problem: result.problem.text,
    correct: result.correct,
    seconds: result.seconds,
    limitSeconds: result.problem.budgetSeconds,
    neededTrade: result.problem.traded,
    isFact: result.problem.isFact,
    at: input.now,
    localDate: input.localDate,
  }))
  let run = next.counters.currentRun
  for (const result of input.results) {
    const recent = next.skillRecent[result.problem.skillId] ? [...(next.skillRecent[result.problem.skillId] ?? [])] : []
    const limitSeconds = result.problem.budgetSeconds
    recent.push({
      correct: result.correct,
      seconds: result.seconds,
      timed: input.timed,
      ratio: result.seconds / limitSeconds,
      limitSeconds,
      at: input.now,
    })
    next.skillRecent[result.problem.skillId] = recent.slice(-20)
    if (result.correct) {
      run += 1
      if (result.problem.traded) next.counters.tradeCorrect += 1
      if (result.problem.isFact && (result.problem.op === 'mul' || result.problem.op === 'div')) next.counters.factCorrect += 1
    } else {
      run = 0
      const already = next.misses.some((miss) => miss.problem === result.problem.text)
      if (!already) {
        next.misses.unshift({
          problem: result.problem.text,
          skillId: result.problem.skillId,
          op: result.problem.op,
          at: input.now,
          localDate: input.localDate,
        })
      }
      next.misses = next.misses.slice(0, 10)
    }
  }
  next.counters.currentRun = run
  next.counters.bestRun = Math.max(next.counters.bestRun, run)
  if (input.localDate && !next.practiceDays.includes(input.localDate)) next.practiceDays.push(input.localDate)
  const correct = attempts.filter((item) => item.correct).length
  const ratios = attempts.map((item) => item.seconds / item.limitSeconds)
  const fluent = setFluent(input.timed, correct, attempts.length, ratios)
  if (input.finished) {
    next.counters.finishedSets += 1
    next.lastScore = { correct, total: attempts.length, sessionId: input.id }
    const earned = newMarkIds({
      already: next.marks.map((mark) => mark.id),
      finished: true,
      correct,
      total: attempts.length,
      fluent,
      practiceDays: next.practiceDays.length,
      tradeCorrect: next.counters.tradeCorrect,
      factCorrect: next.counters.factCorrect,
    })
    for (const id of earned) next.marks.push({ id, earnedAt: input.now, sessionId: input.id })
  }
  const session: SessionRecord = {
    id: input.id,
    kind: input.kind,
    skillIds: input.skillIds,
    seed: input.seed,
    setSize: input.results.length,
    timed: input.timed,
    startedAt: input.startedAt,
    endedAt: input.finished ? input.now : null,
    localDate: input.localDate,
    finished: input.finished,
    score: { correct, total: attempts.length },
    medianSeconds: attempts.length ? median(attempts.map((item) => item.seconds)) : null,
    medianRatio: ratios.length ? median(ratios) : null,
    mastered: setMastered(correct, attempts.length),
    fluent,
    newMarks: input.finished ? next.marks.filter((mark) => mark.sessionId === input.id).map((mark) => mark.id) : [],
    attempts,
  }
  next.sessions = [...next.sessions, session].slice(-60)
  return next
}

export function opLabel(op: Op): string {
  if (op === 'add') return 'Addition'
  if (op === 'sub') return 'Subtraction'
  if (op === 'mul') return 'Multiplication'
  return 'Division'
}

export function opSign(op: Op): string {
  if (op === 'add') return '+'
  if (op === 'sub') return '−'
  if (op === 'mul') return '×'
  return '÷'
}
