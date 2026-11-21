import { sameValue, type Num } from './num.ts'
import type { Problem } from './draw.ts'

export type Verdict = 'Correct.' | 'Not yet.'

export interface FixedRow {
  slots: (string | null)[]
  /** Whole-number cells before the pre-printed point. 0 when there is no point. */
  whole: number
  decimal: number
}

export interface FluidRow {
  /** Digits left to right. The first typed digit is the rightmost character. */
  digits: string
  /** Null means no point. 0 is a bare trailing point. */
  pointPlaces: number | null
}

export interface MarkInput {
  answer?: FixedRow
  signMinus?: boolean
  product?: FluidRow
  partial1?: FixedRow
  partial2?: FixedRow
  sum?: FixedRow
  quotient?: (string | null)[]
  remainder?: (string | null)[]
}

export function mark(problem: Problem, input: MarkInput): Verdict {
  if (problem.op === 'add' || problem.op === 'sub') {
    if (!input.answer) return 'Not yet.'
    const read = readFixed(input.answer)
    if (read.kind !== 'value') return 'Not yet.'
    const signed = applySign(read.value, input.signMinus === true, problem.signed)
    return sameValue(signed, problem.result) ? 'Correct.' : 'Not yet.'
  }
  if (problem.op === 'mul' && problem.partials.length >= 2) {
    const row1 = input.partial1 ? readFixed(input.partial1) : { kind: 'blank' as const }
    const row2 = input.partial2 ? readFixed(input.partial2) : { kind: 'blank' as const }
    const sum = input.sum ? readFixed(input.sum) : { kind: 'blank' as const }
    if (row1.kind !== 'value' || row2.kind !== 'value' || sum.kind !== 'value') return 'Not yet.'
    const scale = problem.a.s
    const expected1 = { n: problem.partials[0] ?? 0, s: scale }
    const expected2 = { n: (problem.partials[1] ?? 0), s: scale }
    if (!sameValue(row1.value, expected1)) return 'Not yet.'
    // The printed ones 0 is already part of the slot reading when the row includes it,
    // and readShifted multiplies by 10 when the row is marked shifted.
    if (!sameValue(row2.value, expected2)) return 'Not yet.'
    if (!sameValue(sum.value, { n: problem.result.n, s: scale })) return 'Not yet.'
    return 'Correct.'
  }
  if (problem.op === 'mul') {
    if (!input.product) return 'Not yet.'
    const read = readFluid(input.product, problem.childPointPlaces)
    if (read === 'bad') return 'Not yet.'
    return sameValue(read, problem.result) ? 'Correct.' : 'Not yet.'
  }
  const quotient = readQuotient(input.quotient ?? [])
  if (quotient.kind !== 'value' || quotient.value.n !== problem.result.n) return 'Not yet.'
  if (problem.needsRemainder === 'none') return 'Correct.'
  const rem = readRemainder(input.remainder ?? [], problem.needsRemainder, problem.remainder)
  return rem ? 'Correct.' : 'Not yet.'
}

type Read = { kind: 'blank' } | { kind: 'bad' } | { kind: 'value'; value: Num }

export function readFixed(row: FixedRow): Read {
  const slots = row.slots
  if (slots.every((slot) => slot === null)) return { kind: 'blank' }
  const first = slots.findIndex((slot) => slot !== null)
  let last = -1
  for (let i = slots.length - 1; i >= 0; i -= 1) {
    if (slots[i] !== null) {
      last = i
      break
    }
  }
  for (let i = first; i <= last; i += 1) {
    if (slots[i] === null) return { kind: 'bad' }
  }
  const wholeEnd = row.decimal > 0 ? row.whole : slots.length
  for (let i = 0; i < wholeEnd; i += 1) {
    if (slots[i] === null && last >= 0 && last < wholeEnd && i > last) return { kind: 'bad' }
  }
  let whole = ''
  for (let i = 0; i < wholeEnd; i += 1) {
    const cell = slots[i]
    if (cell === null) continue
    whole += cell
  }
  if (whole === '') whole = '0'
  let frac = ''
  for (let i = wholeEnd; i < slots.length; i += 1) {
    const cell = slots[i]
    frac += cell === null ? '0' : cell
  }
  return { kind: 'value', value: { n: Number(whole + frac), s: row.decimal } }
}

/** Shifted partial: the printed 0 is not in the slots. Value is the typed number times 10. */
export function readShifted(slots: (string | null)[], scale: number): Read {
  const base = readFixed({ slots, whole: slots.length, decimal: 0 })
  if (base.kind !== 'value') return base
  return { kind: 'value', value: { n: base.value.n * 10, s: scale } }
}

export function readFluid(row: FluidRow, maxPlaces: number): Num | 'bad' {
  if (row.digits === '' && row.pointPlaces === null) return 'bad'
  if (row.pointPlaces === 0) return 'bad'
  if (row.pointPlaces === null) return { n: Number(row.digits || '0'), s: 0 }
  if (row.pointPlaces > maxPlaces) return 'bad'
  if (row.pointPlaces > row.digits.length) return 'bad'
  const frac = row.digits.slice(row.digits.length - row.pointPlaces)
  const whole = row.digits.slice(0, row.digits.length - row.pointPlaces) || '0'
  if (frac.length === 0) return 'bad'
  return { n: Number(whole + frac), s: row.pointPlaces }
}

function applySign(value: Num, minus: boolean, signed: boolean): Num {
  if (!signed) return value
  const abs = Math.abs(value.n)
  return { n: minus ? -abs : abs, s: value.s }
}

export function readQuotient(slots: (string | null)[]): Read {
  if (slots.length === 0 || slots.every((slot) => slot === null)) return { kind: 'blank' }
  const first = slots.findIndex((slot) => slot !== null)
  for (let i = first; i < slots.length; i += 1) {
    if (slots[i] === null) return { kind: 'bad' }
  }
  const digits = slots.slice(first).join('')
  return { kind: 'value', value: { n: Number(digits), s: 0 } }
}

function readRemainder(slots: (string | null)[], mode: Problem['needsRemainder'], expected: number): boolean {
  const blank = slots.length === 0 || slots.every((slot) => slot === null)
  if (blank) return mode === 'mixed' && expected === 0
  const read = readFixed({ slots, whole: slots.length, decimal: 0 })
  return read.kind === 'value' && read.value.n === expected
}

export function fixedFromDigits(text: string, whole: number, decimal: number): FixedRow {
  const [wholeText, fracText = ''] = text.replace('−', '').replace('-', '').split('.')
  const slots: (string | null)[] = Array.from({ length: whole + decimal }, () => null)
  const wholeDigits = wholeText ?? ''
  for (let i = 0; i < wholeDigits.length; i += 1) {
    const at = whole - wholeDigits.length + i
    if (at >= 0 && at < whole) slots[at] = wholeDigits[i] ?? null
  }
  for (let i = 0; i < decimal; i += 1) {
    const ch = fracText[i]
    if (ch) slots[whole + i] = ch
  }
  return { slots, whole, decimal }
}
