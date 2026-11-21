import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { curriculum, defineSkill, gradeRank, skillById } from './curriculum.ts'
import { columnsFor, exact } from './exact.ts'
import { SkillCannotFitError, generate } from './generate.ts'
import { sampleFixtures } from './fixtures.ts'
import { check } from './check.ts'
import { solve } from './solve.ts'

const here = dirname(fileURLToPath(import.meta.url))

describe('exact decimals', () => {
  it('adds 0.1 and 0.2 as tenths, not as a binary float', () => {
    const skill = skillById('g4.add.dec.tenths')
    const solution = solve(skill, [exact(1, 1n, 1), exact(1, 2n, 1)])
    expect(solution.result).toEqual({ sign: 1, magnitude: 3n, scale: 1 })
    expect(check(skill.op, solution).ok).toBe(true)
  })

  it('counts place columns without the sign or the decimal point', () => {
    expect(columnsFor(5n, 3)).toBe(4)
    expect(columnsFor(100001n, 3)).toBe(6)
    expect(columnsFor(199998n, 0)).toBe(6)
  })
})

describe('worked solutions', () => {
  it('carries 47 + 65 into 112', () => {
    const solution = solve(skillById('g1.add.2d2d.regroup'), [exact(1, 47n, 0), exact(1, 65n, 0)])
    expect(solution.result.magnitude).toBe(112n)
    expect(solution.columns.map((column) => [column.leftDigit, column.rightDigit, column.incoming, column.written, column.outgoing])).toEqual([
      [7, 5, 0, 2, 1],
      [4, 6, 1, 1, 1],
      [0, 0, 1, 1, 0],
    ])
    expect(solution.regrouped).toBe(true)
  })

  it('trades across the zeros in 300 − 126', () => {
    const solution = solve(skillById('g2.sub.acrossZero'), [exact(1, 300n, 0), exact(1, 126n, 0)])
    expect(solution.result.magnitude).toBe(174n)
    expect(solution.tradedAcrossZero).toBe(true)
    expect(solution.columns.map((column) => [column.leftDigit, column.rightDigit, column.written, column.outgoing, column.tradedAcrossZero])).toEqual([
      [0, 6, 4, 1, true],
      [9, 2, 7, 0, false],
      [2, 1, 1, 0, false],
    ])
  })

  it('trades across several zeros in 1000 − 1', () => {
    const solution = solve(skillById('g4.sub.4d.regroup'), [exact(1, 1000n, 0), exact(1, 1n, 0)])
    expect(solution.result.magnitude).toBe(999n)
    expect(solution.tradedAcrossZero).toBe(true)
  })

  it('records both partial products of 23 × 45', () => {
    const solution = solve(skillById('g4.mul.2d2d'), [exact(1, 23n, 0), exact(1, 45n, 0)])
    expect(solution.result.magnitude).toBe(1035n)
    expect(solution.partialProducts.map((partial) => [partial.digit, partial.shift, partial.unshifted, partial.shifted])).toEqual([
      [5, 0, 115n, 115n],
      [4, 1, 92n, 920n],
    ])
    expect(solution.decimalPlaces).toBe(0)
    expect(check('mul', solution).ok).toBe(true)
  })

  it('places the decimal after multiplying tenths', () => {
    const solution = solve(skillById('g5.mul.dec.tenths'), [exact(1, 23n, 1), exact(1, 15n, 1)])
    expect(solution.result).toEqual({ sign: 1, magnitude: 345n, scale: 2 })
    expect(solution.decimalPlaces).toBe(2)
  })

  it('divides 87 by 7 with remainder 3', () => {
    const solution = solve(skillById('g3.div.remainder.2d'), [exact(1, 87n, 0), exact(1, 7n, 0)])
    expect(solution.result.magnitude).toBe(12n)
    expect(solution.remainder).toBe(3n)
    expect(solution.divisionSteps.map((step) => [step.broughtDown, Number(step.working), step.quotientDigit, Number(step.product), Number(step.remainder)])).toEqual([
      [8, 8, 1, 7, 1],
      [7, 17, 2, 14, 3],
    ])
  })

  it('divides 4.8 by 2 and keeps the tenth', () => {
    const solution = solve(skillById('g5.div.dec.tenths'), [exact(1, 48n, 1), exact(1, 2n, 0)])
    expect(solution.result).toEqual({ sign: 1, magnitude: 24n, scale: 1 })
    expect(solution.remainder).toBe(0n)
    expect(solution.decimalPlaces).toBe(1)
  })

  it('applies integer addition sign rules', () => {
    const same = solve(skillById('g7.add.sameSign'), [exact(-1, 38n, 0), exact(-1, 47n, 0)])
    expect(same.result).toEqual({ sign: -1, magnitude: 85n, scale: 0 })
    expect(same.signRule).toBe('same-sign')
    expect(same.regrouped).toBe(true)

    const different = solve(skillById('g7.add.differentSigns'), [exact(1, 14n, 0), exact(-1, 30n, 0)])
    expect(different.result).toEqual({ sign: -1, magnitude: 16n, scale: 0 })
    expect(different.signRule).toBe('different-signs')
    expect(different.tradedAcrossZero).toBe(false)

    const rewritten = solve(skillById('g7.sub.integers'), [exact(1, 7n, 0), exact(-1, 3n, 0)])
    expect(rewritten.rewrittenAddition).toEqual([exact(1, 7n, 0), exact(1, 3n, 0)])
    expect(rewritten.result).toEqual({ sign: 1, magnitude: 10n, scale: 0 })
  })
})

describe('checker', () => {
  it('rejects a partial product that was changed after generation', () => {
    const problem = generate(skillById('g4.mul.2d2d'), 7)
    const partial = problem.solution.partialProducts[0]
    if (!partial) {
      throw new Error('missing partial')
    }
    partial.shifted += 1n
    const verdict = check('mul', problem.solution)
    expect(verdict.ok).toBe(false)
    expect(verdict.reasons.some((reason) => reason.includes('partial product'))).toBe(true)
  })

  it('rejects a remainder that does not satisfy the division identity', () => {
    const problem = generate(skillById('g3.div.remainder.2d'), 4)
    problem.solution.remainder = 0n
    const verdict = check('div', problem.solution)
    expect(verdict.ok).toBe(false)
  })
})

describe('generator bounds', () => {
  it('repeats a problem from the same seed', () => {
    const skill = skillById('g4.mul.2d2d')
    const first = generate(skill, 99)
    const second = generate(skill, 99)
    expect(sampleFixtures([99]).problems.find((problem) => problem.skillId === skill.id)?.width).toBe(first.width)
    expect(first.operands).toEqual(second.operands)
    expect(first.solution.result).toEqual(second.solution.result)
  })

  it('refuses a skill whose smallest operands already exceed 6 columns', () => {
    const skill = defineSkill({
      id: 'test.tooWide',
      grade: 8,
      op: 'add',
      name: 'Too wide',
      description: 'Seven-digit addends cannot fit.',
      operands: [
        { magnitudeMin: 1_000_000, magnitudeMax: 1_999_999, scale: 0, sign: 'non-negative' },
        { magnitudeMin: 1_000_000, magnitudeMax: 1_999_999, scale: 0, sign: 'non-negative' },
      ],
    })
    expect(() => generate(skill, 1)).toThrow(SkillCannotFitError)
    expect(() => generate(skill, 1)).toThrow(/smallest operands already span 7/)
  })

  it('refuses a remainder skill that can never leave a remainder', () => {
    const skill = defineSkill({
      id: 'test.noRemainder',
      grade: 4,
      op: 'div',
      name: 'Impossible remainder',
      description: 'A divisor of 1 never leaves a remainder.',
      operands: [
        { magnitudeMin: 10, magnitudeMax: 99, scale: 0, sign: 'non-negative' },
        { magnitudeMin: 1, magnitudeMax: 1, scale: 0, sign: 'non-negative' },
      ],
      requiresRemainder: true,
      division: 'remainder',
    })
    expect(() => generate(skill, 2)).toThrow(/after 64 attempts/)
  })
})

describe('curriculum', () => {
  it('lists every skill once, in grade order, with a one-line description', () => {
    const ids = curriculum.map((skill) => skill.id)
    expect(new Set(ids).size).toBe(ids.length)
    let previous = -1
    for (const skill of curriculum) {
      const rank = gradeRank(skill.grade)
      expect(rank).toBeGreaterThanOrEqual(previous)
      previous = rank
      expect(skill.description).not.toMatch(/[\r\n]/)
      expect(skill.factLimit === null || skill.isFact).toBe(true)
      if (skill.requiresRemainder) {
        expect(skill.op).toBe('div')
      }
      if (skill.grade === 'K' || (typeof skill.grade === 'number' && skill.grade <= 6)) {
        expect(skill.signRule).toBe('non-negative')
      }
    }
    const signedAddition = curriculum.filter((skill) => skill.op === 'add' && (skill.grade === 7 || skill.grade === 8))
    expect(signedAddition.map((skill) => skill.signRule)).toEqual(['same-sign', 'different-signs', 'either-sign'])
  })
})

describe('core isolation', () => {
  it('does not import the DOM, Preact, or the network', () => {
    const files = readdirSync(here).filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
    const banned = /\b(?:document|window|localStorage|sessionStorage|navigator|XMLHttpRequest|fetch)\b|from\s+['"]preact|Math\.random/
    for (const file of files) {
      const source = readFileSync(join(here, file), 'utf8')
      expect(source, file).not.toMatch(banned)
    }
  })
})
