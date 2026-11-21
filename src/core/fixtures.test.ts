import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { curriculum } from './curriculum.ts'
import { sampleFixtures } from './fixtures.ts'

it('shares one JSON fixture of sample problems for every skill', () => {
  const path = join(dirname(fileURLToPath(import.meta.url)), 'fixtures/problems.json')
  const saved = readFileSync(path, 'utf8')
  const fresh = sampleFixtures()
  expect(saved).toBe(`${JSON.stringify(fresh, null, 2)}\n`)
  const ids = new Set(fresh.problems.map((problem) => problem.skillId))
  expect(ids.size).toBe(curriculum.length)
  expect(fresh.problems).toHaveLength(curriculum.length * 2)
})
