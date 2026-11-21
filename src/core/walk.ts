import type { Problem } from './draw.ts'
import type { Entry } from './entry.ts'
import { formatNum, pow10, type Num } from './num.ts'

export type StepKind =
  | 'add'
  | 'add-carry'
  | 'trade'
  | 'trade-zero'
  | 'sub'
  | 'mul'
  | 'mul-tens'
  | 'sum'
  | 'point'
  | 'sign'
  | 'quotient'
  | 'product'
  | 'difference'
  | 'bring'

export interface WalkCell {
  area: 'answer' | 'partial1' | 'partial2' | 'sum' | 'quotient' | 'remainder'
  index: number
  digit: string
}

export interface WalkWrite {
  cells?: WalkCell[]
  scratch?: { id: string; digits: string }[]
  productDigits?: string
  pointPlaces?: number
  signMinus?: boolean
  remainder?: string
  div?: { pair: number; row: 0 | 1; text: string; end: number }
}

export interface WalkStep {
  kind: StepKind
  prompt: string
  /** Said, not asked. Shown with the step and never contains this step's answer. */
  said: string | null
  expected: number | null
  /** Left-to-right digit column the step is about. -1 when it is the sign or the point. */
  column: number
  pointPlaces: number | null
  signMinus: boolean | null
  nudge: string
  reveal: string
  write: WalkWrite
}

const NUDGE = {
  addCarry: 'Not yet. Did you add the 1 you carried?',
  add: 'Not yet. Add the two digits in the marked column again.',
  trade: 'Not yet. You traded 1 ten. How many ones do you have now?',
  tradeZero: 'Not yet. The 0 has nothing to give, so it first gets 10 from the next place. What is left after it passes 1 on?',
  sub: 'Not yet. Take the bottom digit away from the top digit, using the top digit after any trade.',
  mul: 'Not yet. Multiply the digit by the multiplier, then add the carry.',
  mulTens: 'Not yet. This row multiplies by the tens digit. Work it like the first row.',
  sum: 'Not yet. Add the two rows in this column, and the carry if there is one.',
  point: 'Not yet. Count the decimal places in the decimal number. The answer has the same number.',
  signDiff: 'Not yet. Which size is bigger? The answer takes that number\'s sign.',
  signSame: 'Not yet. Both numbers have the same sign, so the answer keeps it.',
  quotient: 'Not yet. How many whole times does the divisor fit without going over?',
  product: 'Not yet. Multiply the quotient digit you just wrote by the divisor.',
  difference: 'Not yet. Take the product away from the number above it.',
  bring: 'Not yet. Bring down the next digit and write it after the difference.',
} as const

const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands']

function placeName(index: number, whole: number): string {
  const fromOnes = whole - 1 - index
  return fromOnes >= 0 ? (PLACES[fromOnes] ?? 'column') : 'column'
}

function digits(value: number, width: number): number[] {
  return [...String(Math.abs(value)).padStart(width, '0')].map((ch) => Number(ch))
}

function scaled(value: Num, decimal: number): number {
  return Math.abs(value.n) * pow10(decimal - value.s)
}

function cmpAbs(a: Num, b: Num): number {
  const s = Math.max(a.s, b.s)
  return Math.abs(a.n) * pow10(s - a.s) - Math.abs(b.n) * pow10(s - b.s)
}

function addReveal(total: number, digit: number, carry: number): string {
  if (carry > 0) return `It's ${total}. Write ${digit}, carry ${carry}.`
  return `It's ${total}.`
}

function makeStep(partial: Omit<WalkStep, 'said' | 'pointPlaces' | 'signMinus'> & { said?: string | null; pointPlaces?: number | null; signMinus?: boolean | null }): WalkStep {
  return {
    ...partial,
    said: partial.said ?? null,
    pointPlaces: partial.pointPlaces ?? null,
    signMinus: partial.signMinus ?? null,
  }
}

function addSteps(a: Num, b: Num, whole: number, decimal: number, said: string | null): WalkStep[] {
  const width = whole + decimal
  const left = digits(scaled(a, decimal), width)
  const right = digits(scaled(b, decimal), width)
  const steps: WalkStep[] = []
  let carry = 0
  for (let index = width - 1; index >= 0; index -= 1) {
    const top = left[index] ?? 0
    const bot = right[index] ?? 0
    if (top === 0 && bot === 0 && carry === 0 && index < width - 1) continue
    const total = top + bot + carry
    const digit = total % 10
    const next = Math.floor(total / 10)
    const scratch = next > 0 && index > 0 ? [{ id: `c${index - 1}`, digits: String(next) }] : []
    const cells: WalkCell[] = [{ area: 'answer', index, digit: String(digit) }]
    if (next > 0 && index === 0) {
      /* the sheet's width already includes a leading column when the sum needs one */
    }
    steps.push(
      makeStep({
        kind: carry > 0 ? 'add-carry' : 'add',
        prompt: 'Add this column.',
        said: steps.length === 0 ? said : null,
        expected: total,
        column: index,
        nudge: carry > 0 ? NUDGE.addCarry : NUDGE.add,
        reveal: addReveal(total, digit, next),
        write: { cells, scratch },
      }),
    )
    carry = next
  }
  return steps
}

function subSteps(a: Num, b: Num, whole: number, decimal: number, said: string | null): WalkStep[] {
  const width = whole + decimal
  const top = digits(scaled(a, decimal), width)
  const bottom = digits(scaled(b, decimal), width)
  const steps: WalkStep[] = []
  const push = (step: WalkStep) => {
    if (steps.length === 0 && said) step.said = said
    steps.push(step)
  }
  for (let index = width - 1; index >= 0; index -= 1) {
    if ((top[index] ?? 0) < (bottom[index] ?? 0)) {
      let source = index - 1
      while (source >= 0 && top[source] === 0) source -= 1
      if (source < 0) source = 0
      const across = source < index - 1
      top[source] = (top[source] ?? 0) - 1
      if (across) {
        push(tradeStep(source, top[source] ?? 0, whole, 'trade-zero'))
        for (let k = source + 1; k < index; k += 1) {
          top[k] = 9
          push(tradeStep(k, 9, whole, 'trade-zero'))
        }
        top[index] = (top[index] ?? 0) + 10
        push(tradeStep(index, top[index] ?? 0, whole, 'trade'))
      } else {
        top[index] = (top[index] ?? 0) + 10
        const neighbor = top[source] ?? 0
        const step = tradeStep(index, top[index] ?? 0, whole, 'trade')
        step.write.scratch = [...(step.write.scratch ?? []), { id: `c${source}`, digits: String(neighbor) }]
        push(step)
      }
    }
    const diff = (top[index] ?? 0) - (bottom[index] ?? 0)
    push(
      makeStep({
        kind: 'sub',
        prompt: 'What is left in this column?',
        expected: diff,
        column: index,
        nudge: NUDGE.sub,
        reveal: `It's ${diff}.`,
        write: { cells: [{ area: 'answer', index, digit: String(diff) }] },
      }),
    )
  }
  return steps
}

function tradeStep(index: number, value: number, whole: number, kind: 'trade' | 'trade-zero'): WalkStep {
  const place = placeName(index, whole)
  const reveal = value >= 10 ? `It's ${value}. The ${place} are now ${value}.` : `It's ${value}.`
  return makeStep({
    kind,
    prompt: kind === 'trade-zero' ? 'What is left in this place after the trade?' : 'What does the top digit become?',
    expected: value,
    column: index,
    nudge: kind === 'trade-zero' ? NUDGE.tradeZero : NUDGE.trade,
    reveal,
    write: { scratch: [{ id: `c${index}`, digits: String(value) }] },
  })
}

function mulRow(factor: number[], multiplier: number, width: number, area: WalkCell['area'], kind: 'mul' | 'mul-tens', scratchAt: (index: number) => string): WalkStep[] {
  const start = width - factor.length
  const steps: WalkStep[] = []
  let carry = 0
  for (let index = width - 1; index >= start; index -= 1) {
    const total = (factor[index - start] ?? 0) * multiplier + carry
    const digit = total % 10
    const next = Math.floor(total / 10)
    const cells: WalkCell[] = [{ area, index, digit: String(digit) }]
    const scratch = next > 0 && index > start ? [{ id: scratchAt(index - 1), digits: String(next) }] : []
    if (next > 0 && index === start) {
      const carryDigits = [...String(next)]
      carryDigits.forEach((ch, offset) => {
        const at = index - carryDigits.length + offset
        if (at >= 0) cells.push({ area, index: at, digit: ch })
      })
    }
    steps.push(
      makeStep({
        kind,
        prompt: 'Multiply this digit.',
        expected: total,
        column: index,
        nudge: kind === 'mul-tens' ? NUDGE.mulTens : NUDGE.mul,
        reveal: addReveal(total, digit, next),
        write: { cells, scratch },
      }),
    )
    carry = next
  }
  return steps
}

function sumSteps(left: number, right: number, whole: number): WalkStep[] {
  const a = digits(left, whole)
  const b = digits(right, whole)
  const pending: WalkStep[] = []
  let carry = 0
  for (let index = whole - 1; index >= 0; index -= 1) {
    const total = (a[index] ?? 0) + (b[index] ?? 0) + carry
    const digit = total % 10
    const next = Math.floor(total / 10)
    pending.push(
      makeStep({
        kind: 'sum',
        prompt: 'Add this column of the partial products.',
        expected: total,
        column: index,
        nudge: NUDGE.sum,
        reveal: addReveal(total, digit, next),
        write: {
          cells: [{ area: 'sum', index, digit: String(digit) }],
          scratch: next > 0 && index > 0 ? [{ id: `s${index - 1}`, digits: String(next) }] : [],
        },
      }),
    )
    carry = next
  }
  const trimmed = [...pending]
  while (trimmed.length > 1 && trimmed[trimmed.length - 1]?.expected === 0 && (trimmed[trimmed.length - 1]?.write.scratch?.length ?? 0) === 0) {
    trimmed.pop()
  }
  return trimmed
}

function shortMul(problem: Problem): WalkStep[] {
  const factor = [...String(Math.abs(problem.a.n))].map((ch) => Number(ch))
  const multiplier = Math.abs(problem.b.n)
  const product = Math.abs(problem.a.n) * multiplier
  const width = Math.max(String(product).length, factor.length)
  const steps = mulRow(factor, multiplier, width, 'answer', 'mul', (index) => `c${index}`)
  const grid = Array.from({ length: width }, () => '')
  for (const step of steps) {
    for (const cell of step.write.cells ?? []) grid[cell.index] = cell.digit
    const body = grid.join('')
    step.write.productDigits = body.replace(/^0+/, '') || '0'
  }
  if (problem.childPointPlaces > 0) {
    const plain = String(product)
    const places = problem.childPointPlaces
    const padded = plain.padStart(places + 1, '0')
    const display = `${padded.slice(0, -places)}.${padded.slice(-places)}`
    steps.push(
      makeStep({
        kind: 'point',
        prompt: 'Where does the decimal point go?',
        expected: null,
        column: -1,
        pointPlaces: places,
        nudge: NUDGE.point,
        reveal: `The point goes here: ${display}.`,
        write: { productDigits: plain, pointPlaces: places },
      }),
    )
  }
  for (const step of steps) {
    if (step.kind !== 'point' && step.write.productDigits) {
      step.write.productDigits = step.write.productDigits.replace(/^0+(?=\d)/, '') || '0'
    }
  }
  return steps
}

function longMul(problem: Problem): WalkStep[] {
  const factor = [...String(Math.abs(problem.a.n))].map((ch) => Number(ch))
  const mult = [...String(Math.abs(problem.b.n))].map((ch) => Number(ch))
  const ones = mult[mult.length - 1] ?? 0
  const tens = mult[mult.length - 2] ?? 0
  const whole = Math.max(problem.whole, String(problem.partials[0] ?? 0).length, String(problem.partials[1] ?? 0).length)
  const row1 = mulRow(factor, ones, whole, 'partial1', 'mul', (index) => `c${index}`)
  const row2Width = Math.max(1, whole - 1)
  const row2 = mulRow(factor, tens, row2Width, 'partial2', 'mul-tens', (index) => `c${index}`)
  if (row2[0]) row2[0].said = `We are multiplying by ${tens} tens, so the ones place gets 0.`
  const sum = sumSteps(problem.partials[0] ?? 0, problem.partials[1] ?? 0, whole)
  return [...row1, ...row2, ...sum]
}

function divSteps(problem: Problem): WalkStep[] {
  const dividend = String(Math.abs(problem.a.n))
  const divisor = Math.abs(problem.b.n)
  const steps: WalkStep[] = []
  let running = 0
  for (let i = 0; i < dividend.length; i += 1) {
    running = running * 10 + Number(dividend[i])
    const qd = Math.floor(running / divisor)
    const product = qd * divisor
    const diff = running - product
    steps.push(
      makeStep({
        kind: 'quotient',
        prompt: 'How many times does the divisor fit?',
        expected: qd,
        column: i,
        nudge: NUDGE.quotient,
        reveal: `It's ${qd}.`,
        write: { cells: [{ area: 'quotient', index: i, digit: String(qd) }] },
      }),
    )
    steps.push(
      makeStep({
        kind: 'product',
        prompt: 'Multiply that digit by the divisor.',
        expected: product,
        column: i,
        nudge: NUDGE.product,
        reveal: `It's ${product}.`,
        write: { div: { pair: i, row: 0, text: String(product), end: i } },
      }),
    )
    const last = i === dividend.length - 1
    steps.push(
      makeStep({
        kind: 'difference',
        prompt: 'Subtract.',
        expected: diff,
        column: i,
        nudge: NUDGE.difference,
        reveal: `It's ${diff}.`,
        write: last
          ? { div: { pair: i, row: 1, text: String(diff), end: i }, remainder: String(diff) }
          : { div: { pair: i, row: 1, text: String(diff), end: i } },
      }),
    )
    if (!last) {
      const brought = diff * 10 + Number(dividend[i + 1])
      steps.push(
        makeStep({
          kind: 'bring',
          prompt: 'Bring down the next digit.',
          expected: brought,
          column: i + 1,
          nudge: NUDGE.bring,
          reveal: `It's ${brought}.`,
          write: { div: { pair: i + 1, row: 0, text: String(brought), end: i + 1 } },
        }),
      )
    }
    running = diff
  }
  return steps
}

function signedSteps(problem: Problem): WalkStep[] {
  const subtracting = problem.op === 'sub'
  const right = subtracting ? { n: -problem.b.n, s: problem.b.s } : problem.b
  const saidRewrite = subtracting
    ? `Taking away ${formatNum(problem.b)} is the same as adding ${formatNum(right)}: ${formatNum(problem.a)} + (${formatNum(right)}).`
    : null
  const same = (problem.a.n < 0) === (right.n < 0)
  const saidSigns = same ? 'The signs are the same, so add the sizes.' : 'The signs are different, so subtract the sizes.'
  const said = [saidRewrite, saidSigns].filter(Boolean).join(' ')
  const absA = { n: Math.abs(problem.a.n), s: problem.a.s }
  const absB = { n: Math.abs(right.n), s: right.s }
  let steps: WalkStep[]
  let minus: boolean
  if (same) {
    minus = problem.a.n < 0
    steps = addSteps(absA, absB, problem.whole, problem.decimal, said)
  } else if (cmpAbs(absA, absB) >= 0) {
    minus = problem.a.n < 0
    steps = subSteps(absA, absB, problem.whole, problem.decimal, said)
  } else {
    minus = right.n < 0
    steps = subSteps(absB, absA, problem.whole, problem.decimal, said)
  }
  const resultAbs = Math.abs(problem.result.n)
  const resultText = problem.result.s > 0 ? formatNum({ n: resultAbs, s: problem.result.s }) : String(resultAbs)
  steps.push(
    makeStep({
      kind: 'sign',
      prompt: 'What sign does the answer have?',
      expected: null,
      column: -1,
      signMinus: minus,
      nudge: same ? NUDGE.signSame : NUDGE.signDiff,
      reveal: minus ? `It's negative: −${resultText}.` : `It's positive: ${resultText}.`,
      write: { signMinus: minus },
    }),
  )
  return steps
}

/** The guided and reveal Walkthroughs use the same steps, in the same order. */
export function buildSteps(problem: Problem): WalkStep[] {
  if (problem.signed && (problem.op === 'add' || problem.op === 'sub')) return signedSteps(problem)
  if (problem.op === 'add') {
    const said = problem.decimal > 0 ? 'The decimal points already line up.' : null
    return addSteps(problem.a, problem.b, problem.whole, problem.decimal, said)
  }
  if (problem.op === 'sub') {
    const said = problem.decimal > 0 ? 'The decimal points already line up.' : null
    return subSteps(problem.a, problem.b, problem.whole, problem.decimal, said)
  }
  if (problem.op === 'mul' && problem.partials.length >= 2) return longMul(problem)
  if (problem.op === 'mul') return shortMul(problem)
  return divSteps(problem)
}

export type StepInput = { type: 'number'; digits: string } | { type: 'point'; placesToRight: number } | { type: 'sign'; minus: boolean }

export interface StepMark {
  outcome: 'right' | 'nudge' | 'reveal' | 'empty'
  message: string
}

/** First miss nudges and writes nothing. Second miss reveals and the caller writes the step. */
export function markWalkStep(step: WalkStep, input: StepInput, priorMisses: number): StepMark {
  if (step.kind === 'point') {
    if (input.type !== 'point') return { outcome: 'empty', message: '' }
    if (input.placesToRight === step.pointPlaces) return { outcome: 'right', message: step.reveal }
  } else if (step.kind === 'sign') {
    if (input.type !== 'sign') return { outcome: 'empty', message: '' }
    if (input.minus === step.signMinus) return { outcome: 'right', message: step.reveal }
  } else {
    if (input.type !== 'number' || input.digits === '') return { outcome: 'empty', message: '' }
    if (Number(input.digits) === step.expected) return { outcome: 'right', message: step.reveal }
  }
  if (priorMisses >= 1) return { outcome: 'reveal', message: step.reveal }
  return { outcome: 'nudge', message: step.nudge }
}

export function applyWrite(entry: Entry, write: WalkWrite): Entry {
  const next = structuredClone(entry)
  for (const cell of write.cells ?? []) {
    if (cell.area === 'answer' && next.answer) next.answer.slots[cell.index] = cell.digit
    if (cell.area === 'partial1' && next.partial1) next.partial1.slots[cell.index] = cell.digit
    if (cell.area === 'partial2' && next.partial2) next.partial2[cell.index] = cell.digit
    if (cell.area === 'sum' && next.sum) next.sum.slots[cell.index] = cell.digit
    if (cell.area === 'quotient' && next.quotient) next.quotient[cell.index] = cell.digit
    if (cell.area === 'remainder' && next.remainder) {
      const at = Math.min(cell.index, next.remainder.length - 1)
      if (at >= 0) next.remainder[at] = cell.digit
    }
  }
  for (const box of write.scratch ?? []) {
    const found = next.scratch.find((item) => item.id === box.id)
    if (found) found.digits = box.digits
  }
  if (write.productDigits !== undefined && next.product) next.product.digits = write.productDigits
  if (write.pointPlaces !== undefined && next.product) next.product.pointPlaces = write.pointPlaces
  if (write.signMinus !== undefined) next.signMinus = write.signMinus
  if (write.remainder !== undefined && next.remainder) {
    const chars = [...write.remainder]
    const start = next.remainder.length - chars.length
    next.remainder = next.remainder.map(() => null)
    chars.forEach((ch, offset) => {
      const at = start + offset
      if (at >= 0 && next.remainder) next.remainder[at] = ch
    })
  }
  if (write.div) {
    while (next.divPairs <= write.div.pair) {
      next.divPairs += 1
      next.divWork.push(Array.from({ length: next.divColumns }, () => ''), Array.from({ length: next.divColumns }, () => ''))
    }
    const row = next.divWork[write.div.pair * 2 + write.div.row]
    if (row) {
      const chars = [...write.div.text]
      const start = write.div.end - chars.length + 1
      chars.forEach((ch, offset) => {
        const at = start + offset
        if (at >= 0 && at < row.length) row[at] = ch
      })
    }
  }
  return next
}

/** A retry never becomes the stored attempt. Only the first Check counts. */
export function storedAttempt(first: { correct: boolean; seconds: number }, retry: { correct: boolean } | null): { correct: boolean; seconds: number } {
  void retry
  return { correct: first.correct, seconds: first.seconds }
}
