import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import { check, checkWidth } from './check.ts'
import { curriculum } from './curriculum.ts'
import { MAX_PLACE_COLUMNS } from './exact.ts'
import { generate } from './generate.ts'
import type { Skill } from './types.ts'

function inSkillRange(skill: Skill, magnitude: bigint, index: 0 | 1): boolean {
  const spec = skill.operands[index]
  if (!spec) {
    return false
  }
  const value = Number(magnitude)
  return value >= spec.magnitudeMin && value <= spec.magnitudeMax
}

describe('generated problems', () => {
  for (const skill of curriculum) {
    it(`${skill.id} passes 2000 independent draws`, () => {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 2_147_483_647 }), (seed) => {
          const problem = generate(skill, seed)
          const verdict = check(skill.op, problem.solution)
          expect(verdict.ok, verdict.reasons.join('; ')).toBe(true)
          expect(problem.width).toBeLessThanOrEqual(MAX_PLACE_COLUMNS)
          expect(checkWidth(problem.solution).ok).toBe(true)
          expect(problem.solution.operands).toEqual(problem.operands)
          expect(inSkillRange(skill, problem.operands[0].magnitude, 0)).toBe(true)
          expect(inSkillRange(skill, problem.operands[1].magnitude, 1)).toBe(true)
          expect(problem.operands[0].scale).toBe(skill.operands[0].scale)
          expect(problem.operands[1].scale).toBe(skill.operands[1].scale)
          if (skill.requiresRegroup) {
            expect(problem.solution.regrouped).toBe(true)
          }
          if (skill.forbidsRegroup) {
            expect(problem.solution.regrouped).toBe(false)
          }
          if (skill.requiresAcrossZero) {
            expect(problem.solution.tradedAcrossZero).toBe(true)
          }
          if (skill.requiresRemainder) {
            expect(problem.solution.remainder).not.toBeNull()
            expect(problem.solution.remainder ?? 0n).toBeGreaterThan(0n)
          }
          if (skill.isFact && skill.factLimit !== null) {
            const limit = BigInt(skill.factLimit)
            const [left, right] = problem.operands
            if (skill.op === 'mul') {
              expect(left.magnitude).toBeLessThanOrEqual(limit)
              expect(right.magnitude).toBeLessThanOrEqual(limit)
            } else if (skill.op === 'div') {
              expect(right.magnitude).toBeGreaterThan(0n)
              expect(right.magnitude).toBeLessThanOrEqual(limit)
              expect(problem.solution.result.magnitude).toBeLessThanOrEqual(limit)
              expect(problem.solution.remainder).toBe(0n)
            } else if (skill.op === 'add') {
              expect(left.magnitude + right.magnitude).toBeLessThanOrEqual(limit)
            } else {
              expect(left.magnitude).toBeLessThanOrEqual(limit)
              expect(right.magnitude).toBeLessThanOrEqual(left.magnitude)
            }
          }
        }),
        { numRuns: 2000 },
      )
    })
  }
})
