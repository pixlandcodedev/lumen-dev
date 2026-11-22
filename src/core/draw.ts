import { budgetFor, skillById, type Grade, type Skill } from './catalog.ts'
import { colAdd, colDiv, colMul, colSub } from './columns.ts'
import {
  addNum,
  cmpBound,
  formatNum,
  intDigits,
  mulNum,
  parseDecimal,
  pow10,
  problemText,
  sameValue,
  subNum,
  type Num,
} from './num.ts'
import { rngFromSeed, type Rng } from './rng.ts'

export interface Problem {
  skillId: string
  op: Skill['op']
  a: Num
  b: Num
  result: Num
  remainder: number
  traded: boolean
  acrossZero: boolean
  partials: number[]
  steps: { product: number; difference: number }[]
  width: number
  text: string
  signed: boolean
  isFact: boolean
  needsRemainder: Skill['needsRemainder']
  /** Decimal places the child may use when they place the point. 0 when the point is pre-printed or absent. */
  childPointPlaces: number
  /** Fixed decimal places in the answer row for addition and subtraction. */
  answerScale: number
  /** Whole-number cells in the stacked sheet. */
  whole: number
  /** Decimal cells in the stacked sheet. */
  decimal: number
  budgetSeconds: number
}

export interface SlotTargets {
  wantTrade: boolean | null
  wantRemainder: boolean | null
}

function scaleBound(value: number, scale: number, mode: 'ceil' | 'floor'): number {
  const parsed = parseDecimal(value)
  const shift = scale - parsed.s
  const n = BigInt(parsed.n)
  if (shift >= 0) return Number(n * 10n ** BigInt(shift))
  const div = 10n ** BigInt(-shift)
  const q = n / div
  const r = n % div
  if (r === 0n) return Number(q)
  if (mode === 'floor') return Number(n >= 0n ? q : q - 1n)
  return Number(n >= 0n ? q + 1n : q)
}

export type OperandDigitRule = number | 'mixed'

/** Whole-number digits in the canonical writing, so 104 is 3 and 1000 is 4. */
function wholeDigits(value: number): number {
  return String(Math.trunc(Math.abs(value))).length
}

/** Digit widths already fixed by the published min/max or value list. */
function rangeRule(spec: Skill['operands'][number]): OperandDigitRule {
  const samples = spec.values && spec.values.length > 0 ? spec.values : [spec.min, spec.max]
  const widths = new Set(samples.map(wholeDigits))
  if (widths.size !== 1) return 'mixed'
  return [...widths][0] ?? 'mixed'
}

/**
 * Exact operand widths from the skill's name and line.
 * A skill that says "N-digit" operands must be exactly N digits.
 * Ranges that say "within", "up to", "two- or three-digit", decimals,
 * signed sizes from 1, or "either order" keep mixed widths.
 */
export function operandDigitRules(skill: Skill): [OperandDigitRule, OperandDigitRule] {
  if (skill.signed || skill.constraints.swapOrder) return ['mixed', 'mixed']
  if (skill.operands.some((spec) => spec.scales.some((scale) => scale > 0))) return ['mixed', 'mixed']
  const text = `${skill.name}. ${skill.line}`
  if (/\bwithin\b/i.test(skill.name) || /across a zero/i.test(text)) return ['mixed', 'mixed']
  if (/two- or three-digit/i.test(text) || /up to four digits/i.test(text)) return ['mixed', rangeRule(skill.operands[1])]
  if (/four-digit numbers/i.test(skill.name)) return [4, 4]
  if (/five-digit numbers/i.test(skill.name)) return [5, 5]
  if (/four digits by one digit|four-digit number times one digit/i.test(text)) return [4, 1]
  if (/two-digit by two-digit/i.test(text)) return [2, 2]
  if (/three-digit by two-digit/i.test(text)) return [3, 2]
  if (/two-digit plus ones|two-digit number plus a one-digit/i.test(text)) return [2, 1]
  if (/two-digit minus ones|two-digit number minus a one-digit/i.test(text)) return [2, 1]
  if (/three digits divided by/i.test(text)) return [3, 2]
  return [rangeRule(skill.operands[0]), rangeRule(skill.operands[1])]
}

/** Raise a loose floor (100–9999 on a four-digit skill) to the exact width. */
function withExactDigits(spec: Skill['operands'][number], rule: OperandDigitRule): Skill['operands'][number] {
  if (rule === 'mixed') return spec
  if (spec.values && spec.values.length > 0) {
    const values = spec.values.filter((value) => wholeDigits(value) === rule)
    return values.length > 0 ? { ...spec, values } : spec
  }
  const min = Math.max(spec.min, rule <= 1 ? 0 : 10 ** (rule - 1))
  const max = Math.min(spec.max, 10 ** rule - 1)
  if (min > max) return spec
  return { ...spec, min, max }
}

function drawOperand(spec: Skill['operands'][number], rng: Rng): Num | null {
  const s = rng.pick(spec.scales)
  let n: number
  if (spec.values && spec.values.length > 0) {
    n = rng.pick(spec.values) * pow10(s)
  } else {
    const lo = scaleBound(spec.min, s, 'ceil')
    const hi = scaleBound(spec.max, s, 'floor')
    if (lo > hi) return null
    n = rng.int(lo, hi)
  }
  if (s > 0 && n % 10 === 0) return null
  return { n, s }
}

function signedWidth(a: Num, b: Num, result: Num): number {
  const mags = [Math.abs(a.n), Math.abs(b.n), Math.abs(result.n)]
  return 1 + 1 + Math.max(...mags.map((m) => String(m).length))
}

function stackWidth(values: Num[], decimal: number): { width: number; whole: number } {
  const whole = Math.max(...values.map((value) => intDigits(value)))
  return { width: 1 + whole + decimal, whole }
}

export interface Built {
  problem: Problem
  reason: string | null
}

function fail(reason: string): Built {
  return { problem: undefined as unknown as Problem, reason }
}

export function tryBuild(skill: Skill, rng: Rng, targets: SlotTargets): Built {
  const rules = operandDigitRules(skill)
  const drawn = skill.operands.map((spec, index) => drawOperand(withExactDigits(spec, rules[index] ?? 'mixed'), rng))
  if (drawn.some((item) => item === null)) return fail('draw')
  let a = drawn[0] as Num
  let b = drawn[1] as Num
  if (skill.constraints.swapOrder && rng.chance(0.5)) {
    const swap = a
    a = b
    b = swap
  }
  if (skill.signed) {
    let sa = rng.chance(0.5) ? 1 : -1
    let sb = rng.chance(0.5) ? 1 : -1
    const rule = skill.constraints.signs ?? 'any'
    if (rule === 'same-negative') {
      sa = -1
      sb = -1
    } else if (rule === 'different') {
      sb = -sa
    } else if (rule === 'second-negative') {
      sb = -1
    }
    a = { n: sa * Math.abs(a.n), s: 0 }
    b = { n: sb * Math.abs(b.n), s: 0 }
  }

  let result: Num = { n: 0, s: 0 }
  let traded = false
  let acrossZero = false
  let partials: number[] = []
  let steps: { product: number; difference: number }[] = []
  let remainder = 0
  let width = 0
  let whole = 1
  let decimal = 0
  let childPointPlaces = 0
  let answerScale = 0

  if (skill.op === 'add' && skill.signed) {
    const same = (a.n < 0) === (b.n < 0)
    if (same) {
      const worked = colAdd(a, b)
      const sign = a.n > 0 ? 1 : -1
      result = { n: worked.result.n * sign, s: 0 }
      traded = worked.traded
    } else {
      const big = Math.abs(a.n) >= Math.abs(b.n) ? a : b
      const small = big === a ? b : a
      const worked = colSub({ n: Math.abs(big.n), s: 0 }, { n: Math.abs(small.n), s: 0 })
      result = { n: worked.result.n * (big.n > 0 ? 1 : -1), s: 0 }
      traded = worked.traded
    }
    width = signedWidth(a, b, result)
    whole = width - 2
  } else if (skill.op === 'sub' && skill.signed) {
    const flipped = { n: -b.n, s: 0 }
    const same = (a.n < 0) === (flipped.n < 0)
    if (same) {
      const worked = colAdd(a, flipped)
      result = { n: worked.result.n * (a.n > 0 ? 1 : -1), s: 0 }
      traded = worked.traded
    } else {
      const big = Math.abs(a.n) >= Math.abs(flipped.n) ? a : flipped
      const small = big === a ? flipped : a
      const worked = colSub({ n: Math.abs(big.n), s: 0 }, { n: Math.abs(small.n), s: 0 })
      result = { n: worked.result.n * (big.n > 0 ? 1 : -1), s: 0 }
      traded = worked.traded
    }
    width = signedWidth(a, b, result)
    whole = width - 2
  } else if (skill.op === 'add') {
    const worked = colAdd(a, b)
    result = worked.result
    traded = worked.traded
    decimal = Math.max(a.s, b.s)
    const stacked = stackWidth([a, b, result], decimal)
    width = stacked.width
    whole = stacked.whole
    answerScale = decimal
  } else if (skill.op === 'sub') {
    if (cmpBound(a, 0) < 0 || a.n * pow10(Math.max(b.s - a.s, 0)) < b.n * pow10(Math.max(a.s - b.s, 0))) {
      if (subNum(a, b).n < 0) return fail('negative')
    }
    if (subNum(a, b).n < 0) return fail('negative')
    const worked = colSub(a, b)
    result = worked.result
    traded = worked.traded
    acrossZero = worked.acrossZero
    decimal = Math.max(a.s, b.s)
    const stacked = stackWidth([a, b, result], decimal)
    width = stacked.width
    whole = stacked.whole
    answerScale = decimal
  } else if (skill.op === 'mul') {
    if (skill.isFact) {
      result = { n: a.n * b.n, s: 0 }
      partials = [result.n]
      traded = false
    } else {
      const worked = colMul(a, b)
      result = worked.result
      partials = worked.partials
      traded = worked.traded
    }
    decimal = a.s + b.s
    const rows = [a, b, result, ...partials.map((part) => ({ n: part, s: a.s }))]
    const stacked = stackWidth(rows, decimal)
    width = stacked.width
    whole = stacked.whole
    answerScale = a.s
    childPointPlaces = decimal
    if (skill.constraints.multiplierNoZeroDigit && String(Math.abs(b.n)).includes('0')) return fail('zero digit')
  } else {
    const divided = colDiv(Math.abs(a.n), Math.abs(b.n))
    let tr = divided.traded
    if (skill.isFact || (skill.needsRemainder === 'required' && String(divided.quotient).length === 1)) tr = false
    result = { n: divided.quotient, s: 0 }
    remainder = divided.remainder
    traded = tr
    steps = divided.steps
    width = String(Math.abs(b.n)).length + 1 + String(Math.abs(a.n)).length
    whole = String(Math.abs(a.n)).length
  }

  const problem: Problem = {
    skillId: skill.id,
    op: skill.op,
    a,
    b,
    result,
    remainder,
    traded,
    acrossZero,
    partials,
    steps,
    width,
    text: problemText(skill.op, a, b),
    signed: skill.signed,
    isFact: skill.isFact,
    needsRemainder: skill.needsRemainder,
    childPointPlaces,
    answerScale,
    whole,
    decimal,
    budgetSeconds: budgetFor(skill),
  }
  const reason = rejectReason(skill, problem, targets)
  if (reason) return { problem, reason }
  const checked = selfCheck(problem)
  if (checked) return { problem, reason: checked }
  if (problem.width > skill.maxColumns || skill.maxColumns > 6) return { problem, reason: 'width' }
  return { problem, reason: null }
}

export function rejectReason(skill: Skill, problem: Problem, targets: SlotTargets): string | null {
  const limit = skill.constraints.result ?? {}
  if (limit.min !== undefined && cmpBound(problem.result, limit.min) < 0) return 'result<min'
  if (limit.max !== undefined && cmpBound(problem.result, limit.max) > 0) return 'result>max'
  if (limit.nonZero && problem.result.n === 0) return 'zero result'
  if (skill.constraints.anyDecimal && problem.a.s === 0 && problem.b.s === 0) return 'no decimal'
  if (skill.constraints.someScale !== undefined && problem.a.s !== skill.constraints.someScale && problem.b.s !== skill.constraints.someScale) {
    return 'no thousandths'
  }
  if (skill.constraints.acrossZero && !problem.acrossZero) return 'not across zero'
  if (skill.constraints.quotientMinDigits !== undefined && String(Math.abs(problem.result.n)).length < skill.constraints.quotientMinDigits) {
    return 'quotient short'
  }
  if (skill.signed && Math.abs(problem.a.n) === Math.abs(problem.b.n)) return 'equal sizes'
  if (skill.op === 'div') {
    if (skill.needsRemainder === 'none' && problem.remainder !== 0) return 'remainder'
    if (skill.needsRemainder === 'required' && problem.remainder === 0) return 'no remainder'
    if (targets.wantRemainder !== null && (problem.remainder !== 0) !== targets.wantRemainder) return 'rem mix'
  }
  if (skill.needsTrade === 'never' && problem.traded) return 'trade'
  if (skill.needsTrade === 'always' && !problem.traded) return 'no trade'
  if (targets.wantTrade !== null && problem.traded !== targets.wantTrade) return 'trade mix'
  return null
}

function operandWidthIssue(problem: Problem): string | null {
  const rules = operandDigitRules(skillById(problem.skillId))
  const values = [problem.a, problem.b]
  for (let index = 0; index < values.length; index += 1) {
    const rule = rules[index]
    const value = values[index]
    if (rule === 'mixed' || !value) continue
    const digits = String(Math.abs(value.n))
    if (value.s !== 0 || digits.length !== rule) return 'operand width'
  }
  return null
}

/** Recompute the answer from the operands, including partial products and the remainder. */
export function selfCheck(problem: Problem): string | null {
  const width = operandWidthIssue(problem)
  if (width) return width
  if (problem.op === 'div') {
    if (problem.result.n * problem.b.n + problem.remainder !== problem.a.n) return 'division identity'
    if (problem.remainder < 0 || problem.remainder >= Math.abs(problem.b.n)) return 'remainder range'
    if (problem.steps.length > 0 && problem.steps[problem.steps.length - 1]?.difference !== problem.remainder) {
      return 'last step'
    }
    if (problem.steps.some((step) => step.difference >= Math.abs(problem.b.n))) return 'step remainder'
    return null
  }
  const expected =
    problem.op === 'add' ? addNum(problem.a, problem.b) : problem.op === 'sub' ? subNum(problem.a, problem.b) : mulNum(problem.a, problem.b)
  if (!sameValue(problem.result, expected)) return 'answer'
  if (problem.op === 'mul') {
    if (problem.partials.reduce((sum, part) => sum + part, 0) !== problem.result.n) return 'partial sum'
    if (!problem.isFact && String(Math.abs(problem.b.n)).length === 2) {
      const ones = Math.abs(problem.b.n) % 10
      const tens = Math.floor(Math.abs(problem.b.n) / 10)
      const row1 = Math.abs(problem.a.n) * ones
      const row2 = Math.abs(problem.a.n) * tens * 10
      if (problem.partials[0] !== row1 || problem.partials[1] !== row2) return 'partial rows'
    }
  }
  return null
}

export function targetsFor(skill: Skill, rng: Rng): SlotTargets {
  const tradeShare = skill.needsTrade === 'mixed' ? skill.constraints.tradeShare : undefined
  const remainderShare = skill.needsRemainder === 'mixed' ? skill.constraints.remainderShare : undefined
  return {
    wantTrade: tradeShare === undefined ? null : rng.chance(tradeShare),
    wantRemainder: remainderShare === undefined ? null : rng.chance(remainderShare),
  }
}

export interface DrawOptions {
  used?: Set<string>
  previousText?: string | null
  allowDuplicate?: boolean
  targets?: SlotTargets
}

/** Draw one problem. Throws only when even the deterministic fallback cannot fit, which the catalog forbids. */
export function drawProblem(skill: Skill, rng: Rng, options: DrawOptions = {}): Problem {
  const fixed = options.targets ?? targetsFor(skill, rng)
  const phases: SlotTargets[] = [
    fixed,
    { wantTrade: null, wantRemainder: null },
    { wantTrade: null, wantRemainder: null },
  ]
  for (let phase = 0; phase < phases.length; phase += 1) {
    const targets = phases[phase] ?? fixed
    const allowDuplicate = options.allowDuplicate === true || phase === 2
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const built = tryBuild(skill, rng, targets)
      if (built.reason || !built.problem) continue
      if (!allowDuplicate && options.used?.has(built.problem.text)) continue
      if (allowDuplicate && options.previousText && built.problem.text === options.previousText) continue
      return built.problem
    }
  }
  const fallback = fallbackProblem(skill)
  if (!fallback) throw new Error(`Skill ${skill.id} cannot produce a problem that passes the checker`)
  return fallback
}

function fallbackProblem(skill: Skill): Problem | null {
  const rules = operandDigitRules(skill)
  const left = withExactDigits(skill.operands[0], rules[0])
  const right = withExactDigits(skill.operands[1], rules[1])
  const scaleA = left.scales[0] ?? 0
  const scaleB = right.scales[0] ?? 0
  const loA = scaleBound(left.min, scaleA, 'ceil')
  const hiA = Math.min(scaleBound(left.max, scaleA, 'floor'), loA + 40)
  const loB = scaleBound(right.min, scaleB, 'ceil')
  const hiB = Math.min(scaleBound(right.max, scaleB, 'floor'), loB + 40)
  for (let nA = loA; nA <= hiA; nA += 1) {
    if (scaleA > 0 && nA % 10 === 0) continue
    for (let nB = loB; nB <= hiB; nB += 1) {
      if (scaleB > 0 && nB % 10 === 0) continue
      const probe = rngFromSeed((Math.abs(nA) * 10007 + Math.abs(nB)) >>> 0)
      for (let k = 0; k < 8; k += 1) {
        const built = tryBuild(skill, probe, { wantTrade: null, wantRemainder: null })
        if (!built.reason && built.problem) return built.problem
      }
    }
  }
  return null
}

export function drawMany(skill: Skill, count: number, seed: number): Problem[] {
  const rng = rngFromSeed(seed)
  const used = new Set<string>()
  const out: Problem[] = []
  for (let i = 0; i < count; i += 1) {
    const problem = drawProblem(skill, rng, { used, previousText: out[out.length - 1]?.text ?? null })
    used.add(problem.text)
    out.push(problem)
  }
  return out
}

export interface SetRequest {
  grade: Grade
  ops: { add: boolean; sub: boolean; mul: boolean; div: boolean }
  setSize: number
  mastered: ReadonlySet<string>
  seed: number
  /** Single skill, the misses pool, or a start-practice mix. */
  kind: 'start' | 'skill' | 'misses'
  skillId?: string
  missSkillIds?: string[]
  /** Paper keeps the walked path order. Start practice shuffles after its first pass. */
  order?: 'walked'
}

const OP_ORDER: Skill['op'][] = ['add', 'sub', 'mul', 'div']

function fisherYates<T>(items: T[], rng: Rng): void {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i)
    const swap = items[i] as T
    items[i] = items[j] as T
    items[j] = swap
  }
}

function repair(items: Problem[], rng: Rng): void {
  for (let i = 1; i < items.length; i += 1) {
    if (items[i]?.skillId !== items[i - 1]?.skillId) continue
    for (let j = i + 1; j < items.length; j += 1) {
      const candidate = items[j]
      const current = items[i]
      if (!candidate || !current) continue
      if (candidate.skillId === current.skillId) continue
      const next = items[j + 1]
      const prev = items[j - 1]
      if (next && next.skillId === current.skillId) continue
      if (prev && prev !== current && prev.skillId === candidate.skillId) continue
      items[j] = current
      items[i] = candidate
      break
    }
  }
  void rng
}

export function buildSet(path: Skill[], request: SetRequest): Problem[] {
  const rng = rngFromSeed(request.seed)
  if (request.kind === 'skill') {
    const skill = path.find((item) => item.id === request.skillId) ?? path[0]
    if (!skill) return []
    return drawMany(skill, request.setSize, request.seed)
  }
  if (request.kind === 'misses') {
    const ids = request.missSkillIds ?? []
    const chosen = path.filter((skill) => ids.includes(skill.id))
    if (chosen.length === 0) return []
    const base = Math.floor(request.setSize / chosen.length)
    let leftover = request.setSize % chosen.length
    const counts = new Map(chosen.map((skill) => [skill.id, base]))
    for (const skill of chosen) {
      if (leftover <= 0) break
      counts.set(skill.id, (counts.get(skill.id) ?? 0) + 1)
      leftover -= 1
    }
    const drawn: Problem[] = []
    const used = new Set<string>()
    for (const skill of chosen) {
      const n = counts.get(skill.id) ?? 0
      for (let i = 0; i < n; i += 1) {
        const problem = drawProblem(skill, rng, { used, previousText: drawn[drawn.length - 1]?.text ?? null })
        used.add(problem.text)
        drawn.push(problem)
      }
    }
    fisherYates(drawn, rng)
    repair(drawn, rng)
    return drawn
  }
  const enabled = path.filter((skill) => request.ops[skill.op])
  const ops = OP_ORDER.filter((op) => request.ops[op])
  if (ops.length === 0 || enabled.length === 0) return []
  const byOp = new Map<Skill['op'], Skill[]>()
  for (const op of ops) byOp.set(op, enabled.filter((skill) => skill.op === op))
  const windows = ops.map((op) => {
    const list = byOp.get(op) ?? []
    const currentIndex = list.findIndex((skill) => !request.mastered.has(skill.id))
    const allMastered = currentIndex === -1
    const window = allMastered ? list : list.slice(currentIndex, currentIndex + 3)
    const current = window[0]
    return { op, window, current, pathIndex: current ? path.findIndex((skill) => skill.id === current.id) : 999 }
  })
  const base = Math.floor(request.setSize / ops.length)
  let leftover = request.setSize % ops.length
  const counts = new Map(ops.map((op) => [op, base]))
  const earliest = [...windows].sort((a, b) => a.pathIndex - b.pathIndex)
  for (const item of earliest) {
    if (leftover <= 0) break
    counts.set(item.op, (counts.get(item.op) ?? 0) + 1)
    leftover -= 1
  }
  const slots: { skill: Skill; index: number }[] = []
  for (const item of windows) {
    const n = counts.get(item.op) ?? 0
    for (let i = 0; i < n; i += 1) {
      const skill = item.window[i % item.window.length]
      if (skill) slots.push({ skill, index: i })
    }
  }
  slots.sort((a, b) => a.skill.order - b.skill.order || a.index - b.index)
  const used = new Set<string>()
  const drawn = slots.map((slot) => {
    const problem = drawProblem(slot.skill, rng, { used })
    used.add(problem.text)
    return { slot, problem }
  })
  if (request.order === 'walked') return drawn.map((entry) => entry.problem)
  const first: Problem[] = []
  const rest: Problem[] = []
  const taken = new Set<number>()
  for (const op of ops) {
    const item = windows.find((entry) => entry.op === op)
    if (!item) continue
    const n = counts.get(op) ?? 0
    const shown = item.window.slice(0, Math.min(n, item.window.length))
    for (const skill of shown) {
      const index = drawn.findIndex((entry, i) => !taken.has(i) && entry.slot.skill.id === skill.id)
      if (index >= 0) {
        taken.add(index)
        const problem = drawn[index]?.problem
        if (problem) first.push(problem)
      }
    }
  }
  drawn.forEach((entry, index) => {
    if (!taken.has(index)) rest.push(entry.problem)
  })
  fisherYates(rest, rng)
  const combined = [...first, ...rest]
  if (first.length > 0) repair(combined.slice(first.length - 1), rng)
  return [...first, ...combined.slice(first.length)]
}

export function displayAnswer(problem: Problem): string {
  return formatNum(problem.result)
}
