import { mkdirSync, writeFileSync } from 'node:fs'
import { skillsByGrade, type Grade } from '../src/core/catalog.ts'
import { checkSkills } from '../src/core/check-plan.ts'
import { drawProblem, selfCheck } from '../src/core/draw.ts'
import { rngFromSeed } from '../src/core/rng.ts'

const grades: Grade[] = ['K', '1', '2', '3', '4', '5', '6', '7', '8']

function drawList(skills: ReturnType<typeof checkSkills>, seed: number, avoid: Set<string>) {
  const rng = rngFromSeed(seed)
  const used = new Set(avoid)
  const out = []
  for (const skill of skills) {
    const problem = drawProblem(skill, rng, { used, previousText: out[out.length - 1]?.text ?? null })
    if (selfCheck(problem) || problem.width > skill.maxColumns || problem.width > 6 || used.has(problem.text)) return null
    used.add(problem.text)
    out.push(problem)
  }
  return out
}

const lists: Record<string, { beginning: unknown[]; ending: unknown[] }> = {}
const seeds: Record<string, { beginning: number; ending: number }> = {}

for (const grade of grades) {
  const beginningSkills = checkSkills(grade, 'beginning')
  const endingSkills = checkSkills(grade, 'ending')
  let beginning: NonNullable<ReturnType<typeof drawList>> | null = null
  let beginningSeed = 0
  for (let seed = 5000 + grades.indexOf(grade) * 50; seed < 20000; seed += 1) {
    beginning = drawList(beginningSkills, seed, new Set())
    if (beginning) {
      beginningSeed = seed
      break
    }
  }
  if (!beginning) throw new Error(`no beginning list for ${grade}`)
  const avoid = new Set(beginning.map((problem) => problem.text))
  let ending: NonNullable<ReturnType<typeof drawList>> | null = null
  let endingSeed = 0
  for (let seed = 9000 + grades.indexOf(grade) * 50; seed < 30000; seed += 1) {
    ending = drawList(endingSkills, seed, avoid)
    if (ending && ending.every((problem) => !avoid.has(problem.text))) {
      endingSeed = seed
      break
    }
    ending = null
  }
  if (!ending) throw new Error(`no ending list for ${grade}`)
  lists[grade] = { beginning, ending }
  seeds[grade] = { beginning: beginningSeed, ending: endingSeed }
  console.log(grade, beginningSeed, endingSeed, beginning.length, ending.length)
}

const body = JSON.stringify({ seeds, lists })
mkdirSync('src/core', { recursive: true })
writeFileSync('src/core/checks.json', body)
console.log('bytes', body.length)
