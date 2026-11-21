import { describe, expect, it } from 'vitest'
import type { Problem } from './draw.ts'
import { createEntry } from './entry.ts'
import { applyWrite, buildSteps, markWalkStep, storedAttempt } from './walk.ts'

function problem(partial: Partial<Problem> & Pick<Problem, 'op' | 'a' | 'b' | 'result'>): Problem {
  return {
    skillId: 't',
    remainder: 0,
    traded: false,
    acrossZero: false,
    partials: [],
    steps: [],
    width: 4,
    text: '',
    signed: false,
    isFact: false,
    needsRemainder: 'none',
    childPointPlaces: 0,
    answerScale: 0,
    whole: 4,
    decimal: 0,
    budgetSeconds: 20,
    ...partial,
  }
}

const values = (item: Problem) => buildSteps(item).map((step) => (step.kind === 'point' ? 'point' : step.kind === 'sign' ? (step.signMinus ? '−' : '+') : step.expected))

describe('walk steps', () => {
  it('W-24 adds 4786 + 2357 as 13, 14, 11, 7', () => {
    const steps = buildSteps(problem({ op: 'add', a: { n: 4786, s: 0 }, b: { n: 2357, s: 0 }, result: { n: 7143, s: 0 }, whole: 4 }))
    expect(values(problem({ op: 'add', a: { n: 4786, s: 0 }, b: { n: 2357, s: 0 }, result: { n: 7143, s: 0 }, whole: 4 }))).toEqual([13, 14, 11, 7])
    expect(steps[1]?.reveal).toBe("It's 14. Write 4, carry 1.")
    expect(steps[1]?.nudge).toBe('Not yet. Did you add the 1 you carried?')
    expect(`${steps[1]?.prompt} ${steps[1]?.said ?? ''} ${steps[1]?.nudge}`).not.toContain('14')
  })

  it('W-12 writes the ones digit and the tens carry, and allows a leading zero', () => {
    const step = buildSteps(problem({ op: 'add', a: { n: 4786, s: 0 }, b: { n: 2357, s: 0 }, result: { n: 7143, s: 0 }, whole: 4 }))[0]
    expect(step).toBeTruthy()
    if (!step) return
    expect(markWalkStep(step, { type: 'number', digits: '13' }, 0).outcome).toBe('right')
    expect(markWalkStep(step, { type: 'number', digits: '013' }, 0).outcome).toBe('right')
    const entry = applyWrite(createEntry(problem({ op: 'add', a: { n: 4786, s: 0 }, b: { n: 2357, s: 0 }, result: { n: 7143, s: 0 }, whole: 4 }), 'one'), step.write)
    expect(entry.answer?.slots[3]).toBe('3')
    expect(entry.scratch.find((cell) => cell.id === 'c2')?.digits).toBe('1')
  })

  it('W-13 and W-14 nudge once, then reveal, and the nudge writes nothing', () => {
    const step = buildSteps(problem({ op: 'add', a: { n: 4786, s: 0 }, b: { n: 2357, s: 0 }, result: { n: 7143, s: 0 }, whole: 4 }))[1]
    expect(step).toBeTruthy()
    if (!step) return
    const first = markWalkStep(step, { type: 'number', digits: '13' }, 0)
    expect(first).toEqual({ outcome: 'nudge', message: 'Not yet. Did you add the 1 you carried?' })
    expect(first.message).not.toContain('14')
    const second = markWalkStep(step, { type: 'number', digits: '13' }, 1)
    expect(second).toEqual({ outcome: 'reveal', message: "It's 14. Write 4, carry 1." })
    const written = applyWrite(createEntry(problem({ op: 'add', a: { n: 4786, s: 0 }, b: { n: 2357, s: 0 }, result: { n: 7143, s: 0 }, whole: 4 }), 'one'), step.write)
    expect(written.answer?.slots[2]).toBe('4')
    expect(written.scratch.find((cell) => cell.id === 'c1')?.digits).toBe('1')
  })

  it('W-25 subtracts with a trade and across a zero', () => {
    expect(values(problem({ op: 'sub', a: { n: 5920, s: 0 }, b: { n: 2662, s: 0 }, result: { n: 3258, s: 0 }, whole: 4 }))).toEqual([10, 8, 11, 5, 2, 3])
    expect(values(problem({ op: 'sub', a: { n: 503, s: 0 }, b: { n: 268, s: 0 }, result: { n: 235, s: 0 }, whole: 3 }))).toEqual([4, 9, 13, 5, 3, 2])
    const trade = buildSteps(problem({ op: 'sub', a: { n: 5920, s: 0 }, b: { n: 2662, s: 0 }, result: { n: 3258, s: 0 }, whole: 4 }))[0]
    expect(markWalkStep(trade!, { type: 'number', digits: '0' }, 0).message).toBe('Not yet. You traded 1 ten. How many ones do you have now?')
  })

  it('W-26 multiplies 47 × 36 in two rows and a sum', () => {
    const item = problem({
      op: 'mul',
      a: { n: 47, s: 0 },
      b: { n: 36, s: 0 },
      result: { n: 1692, s: 0 },
      partials: [282, 1410],
      whole: 4,
    })
    expect(values(item)).toEqual([42, 28, 21, 14, 2, 9, 6, 1])
    expect(buildSteps(item)[2]?.said).toContain('ones place gets 0')
  })

  it('W-27 and W-22 place the point in 4.35 × 6', () => {
    const item = problem({
      op: 'mul',
      a: { n: 435, s: 2 },
      b: { n: 6, s: 0 },
      result: { n: 2610, s: 2 },
      childPointPlaces: 2,
      whole: 2,
      decimal: 2,
    })
    const steps = buildSteps(item)
    expect(values(item)).toEqual([30, 21, 26, 'point'])
    const point = steps[3]
    expect(point?.reveal).toBe('The point goes here: 26.10.')
    expect(markWalkStep(point!, { type: 'point', placesToRight: 1 }, 0).message).toBe(
      'Not yet. Count the decimal places in the decimal number. The answer has the same number.',
    )
    expect(markWalkStep(point!, { type: 'point', placesToRight: 2 }, 0).outcome).toBe('right')
    expect(markWalkStep(point!, { type: 'point', placesToRight: 1 }, 0).message).not.toContain('26.10')
  })

  it('W-28 divides 618 ÷ 6 and accepts leading zeros', () => {
    const item = problem({ op: 'div', a: { n: 618, s: 0 }, b: { n: 6, s: 0 }, result: { n: 103, s: 0 }, whole: 3, needsRemainder: 'mixed' })
    const steps = buildSteps(item)
    expect(values(item)).toEqual([1, 6, 0, 1, 0, 0, 1, 18, 3, 18, 0])
    const bring = steps.find((step) => step.expected === 1 && step.kind === 'bring')
    const later = steps.find((step) => step.expected === 18)
    expect(markWalkStep(bring!, { type: 'number', digits: '01' }, 0).outcome).toBe('right')
    expect(markWalkStep(later!, { type: 'number', digits: '018' }, 0).outcome).toBe('right')
  })

  it('W-29 rewrites −12 − 30 and asks the sign', () => {
    const item = problem({
      op: 'sub',
      a: { n: -12, s: 0 },
      b: { n: 30, s: 0 },
      result: { n: -42, s: 0 },
      signed: true,
      whole: 2,
    })
    const steps = buildSteps(item)
    expect(steps[0]?.said).toContain('−12 + (−30)')
    expect(steps[0]?.said).toContain('signs are the same')
    expect(values(item)).toEqual([2, 4, '−'])
    const sign = steps[2]
    expect(markWalkStep(sign!, { type: 'sign', minus: false }, 0).message).toBe('Not yet. Both numbers have the same sign, so the answer keeps it.')
    expect(markWalkStep(sign!, { type: 'sign', minus: true }, 0).outcome).toBe('right')
    expect(sign?.reveal).toBe("It's negative: −42.")
  })

  it('W-16 keeps the first try when the retry is right', () => {
    const stored = storedAttempt({ correct: false, seconds: 31.2 }, { correct: true })
    expect(stored).toEqual({ correct: false, seconds: 31.2 })
  })
})
