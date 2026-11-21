import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import { budgetFor, hasScratch, scratchRows, skillById, skills, SKILL_MASTERY } from './catalog.ts'
import { drawMany, drawProblem, selfCheck } from './draw.ts'
import { createEntry, erase, hasAnswerDigit, moveScratch, tapScratch, toggleSign, typeDigit, typePoint, verdict } from './entry.ts'
import { fixedFromDigits, mark, readQuotient } from './mark.ts'
import { masteryOf, median, setFluent, setMastered } from './mastery.ts'
import { easyPin, freshPinState, pinWait, pinsMatch, recordCorrectPin, recordWrongPin, recoveryCode, PIN_WAIT_MS } from './pin.ts'
import { rngFromSeed } from './rng.ts'
import { familyOverTimeLine, recommend } from './recommend.ts'
import { emptyRecord, loadRecord, validateRecord } from './storage.ts'

describe('generator', () => {
  it('loads all 83 skills and 64 scratch skills', () => {
    expect(skills).toHaveLength(83)
    expect(skills.filter(hasScratch)).toHaveLength(64)
    expect(skills.filter((skill) => scratchRows(skill) === 2).map((skill) => skill.id)).toEqual([
      'g4.mul.2d2d',
      'g4.mul.3d2d',
      'g5.mul.3d2d',
      'g6.mul.3d2d',
    ])
    expect(skills.some((skill) => skill.grade === '1' && skill.op === 'div')).toBe(false)
  })

  it('self-checks and fits every skill across 1000 seeds', () => {
    for (const skill of skills) {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 2_147_483_646 }), (seed) => {
          const problem = drawProblem(skill, rngFromSeed(seed))
          expect(selfCheck(problem), problem.text).toBeNull()
          expect(problem.width).toBeLessThanOrEqual(skill.maxColumns)
          expect(problem.width).toBeLessThanOrEqual(6)
          if (skill.needsTrade === 'always') expect(problem.traded).toBe(true)
          if (skill.needsTrade === 'never') expect(problem.traded).toBe(false)
          if (skill.needsRemainder === 'required') expect(problem.remainder).toBeGreaterThan(0)
          if (skill.needsRemainder === 'none' && skill.op === 'div') expect(problem.remainder).toBe(0)
          if (skill.constraints.acrossZero) expect(problem.acrossZero).toBe(true)
          if (skill.isFact && skill.op === 'mul') {
            expect(Math.abs(problem.a.n)).toBeLessThanOrEqual(10)
            expect(Math.abs(problem.b.n)).toBeLessThanOrEqual(10)
          }
        }),
        { numRuns: 1000 },
      )
    }
  })

  it('can draw 999 − (−999) inside 6 cells', () => {
    const skill = skillById('g8.sub.int.neg3d')
    const found = drawMany(skill, 400, 11).some((problem) => problem.text.includes('999') && problem.width === 6)
    expect(found).toBe(true)
  })
})

describe('marking and input', () => {
  it('types addition ones-first and treats a leading blank as empty', () => {
    const skill = skillById('g3.add.4d')
    const problem = drawProblem(skill, rngFromSeed(3))
    let entry = createEntry(problem, 'one')
    expect(entry.active).toMatchObject({ area: 'answer', index: problem.whole - 1 })
    const digits = String(Math.abs(problem.result.n))
    for (const ch of [...digits].reverse()) entry = typeDigit(entry, ch)
    expect(verdict(problem, entry)).toBe('Correct.')
    const blankLead = fixedFromDigits(digits, problem.whole, 0)
    expect(blankLead.slots[0]).toBe(digits.length < problem.whole ? null : digits[0])
  })

  it('rejects a hole between digits', () => {
    const row = fixedFromDigits('7143', 5, 0)
    row.slots[2] = null
    const base = drawProblem(skillById('g3.add.4d'), rngFromSeed(1))
    expect(mark({ ...base, result: { n: 7143, s: 0 } }, { answer: row })).toBe('Not yet.')
  })

  it('places the decimal point and erases in reverse', () => {
    const skill = skillById('g4.mul.dec1d')
    const problem = drawProblem(skill, rngFromSeed(21))
    let entry = createEntry(problem, 'one')
    expect(entry.active.area).toBe('product')
    entry = typeDigit(entry, '0')
    entry = typeDigit(entry, '1')
    entry = typePoint(entry)
    entry = typeDigit(entry, '6')
    entry = typeDigit(entry, '2')
    expect(entry.product).toMatchObject({ digits: '2610', pointPlaces: 2 })
    entry = erase(entry)
    entry = erase(entry)
    expect(entry.product?.digits).toBe('10')
    expect(entry.product?.pointPlaces).toBe(2)
    entry = erase(entry)
    expect(entry.product?.pointPlaces).toBeNull()
    expect(entry.product?.digits).toBe('10')
  })

  it('types a quotient left to right from the leftmost slot', () => {
    const slots: (string | null)[] = [null, null, null]
    slots[0] = '1'
    slots[1] = '0'
    slots[2] = '3'
    expect(readQuotient(slots).kind === 'value' && readQuotient(slots).kind === 'value').toBe(true)
    expect(readQuotient(['1', null, '3'])).toMatchObject({ kind: 'bad' })
    expect(readQuotient(['1', '0', null])).toMatchObject({ kind: 'bad' })
    expect(readQuotient([null, '8'])).toMatchObject({ kind: 'value', value: { n: 8, s: 0 } })
  })

  it('returns focus from a scratch box and never marks it', () => {
    const skill = skillById('g3.add.4d')
    const problem = drawProblem(skill, rngFromSeed(9))
    let entry = createEntry(problem, 'one')
    const before = entry.active
    entry = moveScratch(entry, 'up')
    expect(entry.active.area).toBe('scratch')
    entry = typeDigit(entry, '9')
    expect(entry.active).toEqual(before)
    expect(entry.scratch.some((cell) => cell.digits === '9')).toBe(true)
    const digits = String(Math.abs(problem.result.n))
    for (const ch of [...digits].reverse()) entry = typeDigit(entry, ch)
    expect(verdict(problem, entry)).toBe('Correct.')
    entry = tapScratch(entry, 'c0')
    expect(hasAnswerDigit(entry)).toBe(true)
  })

  it('clears a scratch box on Erase and returns focus, with no extra time budget', () => {
    const skill = skillById('g2.sub.acrosszero')
    const problem = drawProblem(skill, rngFromSeed(6))
    let entry = createEntry(problem, 'one')
    const home = entry.active
    const box = entry.scratch[0]
    expect(box).toBeTruthy()
    if (!box) return
    entry = tapScratch(entry, box.id)
    entry = typeDigit(entry, '1')
    expect(entry.active.area).toBe('scratch')
    entry = erase(entry)
    expect(entry.scratch.find((cell) => cell.id === box.id)?.digits).toBe('')
    expect(entry.active).toEqual(home)
    const plain = budgetFor(skill)
    expect(problem.budgetSeconds).toBe(plain)
    expect(plain).toBe(12 + 4 * Math.max(0, skill.maxColumns - 3))
  })

  it('toggles the sign cell for integer subtraction', () => {
    const skill = skillById('g7.sub.int.neg')
    const problem = drawMany(skill, 30, 4).find((item) => item.b.n < 0 && item.result.n > 0)
    expect(problem).toBeTruthy()
    if (!problem) return
    let entry = createEntry(problem, 'one')
    const digits = String(Math.abs(problem.result.n))
    for (const ch of [...digits].reverse()) entry = typeDigit(entry, ch)
    if (problem.result.n < 0) entry = toggleSign(entry)
    expect(verdict(problem, entry)).toBe('Correct.')
    entry = toggleSign(entry)
    expect(verdict(problem, entry)).toBe('Not yet.')
  })
})

describe('mastery', () => {
  it('uses the agreed last-10 each-in-time rule, including untimed learners', () => {
    expect(SKILL_MASTERY).toEqual({ window: 10, maxMisses: 0, altWindow: null, altMaxMisses: null, withinTime: 'each' })
    const budget = 20
    const good = (seconds: number, at: string) => ({ correct: true, seconds, timed: false, at })
    const ten = Array.from({ length: 10 }, (_, i) => good(12 + (i % 7), `2026-11-21T16:0${i}:00-07:00`))
    expect(masteryOf(ten, budget).mastered).toBe(true)
    const slow = ten.map((item, i) => (i === 3 ? { ...item, seconds: 23 } : item))
    const slowState = masteryOf(slow, budget)
    expect(slowState.mastered).toBe(false)
    expect(slowState.overTime).toBe(1)
    expect(familyOverTimeLine(1)).toBe('All right; 1 of the last 10 over time.')
    expect(masteryOf(ten.slice(0, 9), budget).mastered).toBe(false)
    expect(masteryOf(ten.map((item) => ({ ...item, seconds: 20 })), budget).mastered).toBe(true)
    const lost = [...ten, { correct: false, seconds: 10, timed: true, at: '2026-11-21T17:00:00-07:00' }]
    expect(masteryOf(lost, budget).mastered).toBe(false)
    expect(masteryOf([...lost, ...ten], budget).mastered).toBe(true)
    const slowOne = [...ten, { correct: true, seconds: 21, timed: false, at: '2026-11-21T18:00:00-07:00' }]
    expect(masteryOf(slowOne, budget).mastered).toBe(false)
  })

  it('masters a set on accuracy and calls a timed set fluent only inside the median budget', () => {
    expect(setMastered(8, 8)).toBe(true)
    expect(setMastered(11, 12)).toBe(false)
    expect(setMastered(19, 20)).toBe(true)
    expect(setMastered(18, 20)).toBe(false)
    expect(setFluent(false, 12, 12, [0.5])).toBe(false)
    expect(setFluent(true, 12, 12, [0.9, 1.1])).toBe(true)
    expect(median([1, 3, 5, 7])).toBe(4)
  })

  it('recommends the over-time line and the first skill', () => {
    const skill = skillById('g3.add.4d')
    const none = recommend({ grade: '3', ops: { add: true, sub: true, mul: true, div: true }, attempts: {}, timedSets: false })
    expect(none.sentence).toBe('Start with Add four-digit numbers.')
    const attempts = Array.from({ length: 10 }, (_, i) => ({ correct: true, seconds: i === 0 ? 40 : 10, timed: false, at: `2026-11-21T16:0${i}:00-07:00` }))
    const rec = recommend({
      grade: '3',
      ops: { add: true, sub: false, mul: false, div: false },
      attempts: { [skill.id]: attempts },
      timedSets: false,
    })
    expect(rec.sentence).toContain('all right lately; 1 of the last 10 over time')
  })
})

describe('PIN and storage', () => {
  it('sends a wrong PIN back and waits 30 seconds after five misses', () => {
    let state = freshPinState()
    for (let i = 0; i < 4; i += 1) {
      state = recordWrongPin(state, 1_000)
      expect(pinWait(state, 1_000)).toBe(0)
    }
    state = recordWrongPin(state, 1_000)
    expect(state.failedTries).toBe(5)
    expect(pinWait(state, 1_000)).toBe(PIN_WAIT_MS)
    expect(pinWait(state, 1_000 + PIN_WAIT_MS)).toBe(0)
    state = recordCorrectPin(state)
    expect(state.failedTries).toBe(0)
    expect(pinsMatch('2468', '2468')).toBe(true)
    expect(pinsMatch('2468', '2469')).toBe(false)
    expect(easyPin('0000')).toBe(true)
    const code = recoveryCode(Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8]))
    expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/)
    expect(code).not.toMatch(/[01OIL]/)
  })

  it('loads version 1 synchronously and rejects a corrupt record', () => {
    const now = '2026-11-21T12:00:00-07:00'
    const fresh = loadRecord(null, now)
    expect(fresh.record.version).toBe(1)
    expect(fresh.record.parentLock).toBeNull()
    expect(validateRecord(fresh.record)).toBeNull()
    const bad = loadRecord('{', now)
    expect(bad.corruptRaw).toBe('{')
    expect(bad.record.learners).toEqual([])
    const newer = loadRecord(JSON.stringify({ version: 9, learners: [] }), now)
    expect(newer.readOnly).toBe(true)
    expect(newer.writeBack).toBe(false)
    const round = loadRecord(JSON.stringify(emptyRecord(now)), now)
    expect(round.writeBack).toBe(false)
    expect(validateRecord(round.record)).toBeNull()
  })
})
