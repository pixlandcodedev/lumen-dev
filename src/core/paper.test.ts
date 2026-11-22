import { describe, expect, it } from 'vitest'
import { skillById, skillsByGrade } from './catalog.ts'
import { selfCheck, type Problem } from './draw.ts'
import { paperAnswer, paperSet, paperSize } from './paper.ts'

const mastered = new Set<string>()

function base(grade: '3' | '4' | '2', ops: { add: boolean; sub: boolean; mul: boolean; div: boolean }, setSize: number, seed: number) {
  return paperSet(skillsByGrade(grade), {
    grade,
    ops,
    setSize,
    mastered,
    seed,
    kind: 'start',
  })
}

describe('paper set', () => {
  it('caps a mixed set at 12 and keeps a smaller set size', () => {
    expect(paperSize(20, false)).toBe(12)
    expect(paperSize(8, false)).toBe(8)
    expect(paperSize(20, true)).toBe(6)
    expect(paperSize(4, true)).toBe(4)
    const dozen = base('3', { add: true, sub: true, mul: true, div: true }, 20, 7)
    expect(dozen).toHaveLength(12)
    const eight = base('3', { add: true, sub: true, mul: true, div: true }, 8, 7)
    expect(eight).toHaveLength(8)
  })

  it('prints 6 when the whole set is long division', () => {
    const problems = base('4', { add: false, sub: false, mul: false, div: true }, 20, 3)
    expect(problems).toHaveLength(6)
    expect(problems.every((problem) => skillById(problem.skillId).budgetClass === 'longdiv')).toBe(true)
  })

  it('stays in path order, passes the self-check, and does not repeat a text', () => {
    const problems = base('3', { add: true, sub: true, mul: true, div: true }, 12, 11)
    const orders = problems.map((problem) => skillById(problem.skillId).order)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
    expect(problems[0]?.skillId).toBe('g3.add.4d')
    expect(new Set(problems.map((problem) => problem.text)).size).toBe(problems.length)
    for (const problem of problems) expect(selfCheck(problem), problem.text).toBeNull()
  })

  it('matches the answer key to the generator, including remainders and partial products', () => {
    const division = { op: 'div', result: { n: 214, s: 0 }, remainder: 1, partials: [] } as unknown as Problem
    expect(paperAnswer(division)).toBe('214 r 1')
    const exact = { op: 'div', result: { n: 8, s: 0 }, remainder: 0, partials: [] } as unknown as Problem
    expect(paperAnswer(exact)).toBe('8')
    const product = { op: 'mul', result: { n: 1692, s: 0 }, remainder: 0, partials: [282, 1410] } as unknown as Problem
    expect(paperAnswer(product)).toBe('282, 1410, 1692')
    const decimal = { op: 'add', result: { n: 4515, s: 2 }, remainder: 0, partials: [] } as unknown as Problem
    expect(paperAnswer(decimal)).toBe('45.15')
    for (const problem of base('3', { add: true, sub: true, mul: true, div: true }, 12, 5)) {
      expect(paperAnswer(problem).length).toBeGreaterThan(0)
      if (problem.remainder > 0) expect(paperAnswer(problem)).toContain(`r ${problem.remainder}`)
    }
  })
})
