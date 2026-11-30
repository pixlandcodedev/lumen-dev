import type { Problem } from './draw.ts'
import { fixedFromDigits, mark, readShifted, type FixedRow, type FluidRow, type MarkInput, type Verdict } from './mark.ts'

export interface ScratchCell {
  id: string
  maxDigits: 1 | 2
  digits: string
}

export interface Entry {
  answer: FixedRow | null
  signMinus: boolean
  product: FluidRow | null
  partial1: FixedRow | null
  /** Slots exclude the printed ones 0. */
  partial2: (string | null)[] | null
  partial2Scale: number
  sum: FixedRow | null
  quotient: (string | null)[] | null
  remainder: (string | null)[] | null
  active: Active
  returnTo: Active
  scratch: ScratchCell[]
  /** Long-division working pairs currently shown. */
  divPairs: number
  divColumns: number
  divWork: string[][]
  pointSticky: boolean
  history: string[]
  productLog: Array<{ k: 'd' } | { k: 'p'; prev: number | null }>
}

export type Active =
  | { area: 'answer' | 'partial1' | 'sum' | 'remainder'; index: number }
  | { area: 'partial2'; index: number }
  | { area: 'product' }
  | { area: 'quotient'; index: number }
  | { area: 'scratch'; id: string }
  | { area: 'divwork'; pair: number; row: 0 | 1; index: number }

export function createEntry(problem: Problem, scratch: 'none' | 'one' | 'two' | 'division'): Entry {
  const digitCells = problem.whole + problem.decimal
  const entry: Entry = {
    answer: null,
    signMinus: false,
    product: null,
    partial1: null,
    partial2: null,
    partial2Scale: problem.a.s,
    sum: null,
    quotient: null,
    remainder: null,
    active: { area: 'answer', index: 0 },
    returnTo: { area: 'answer', index: 0 },
    scratch: [],
    divPairs: scratch === 'division' ? 1 : 0,
    divColumns: problem.op === 'div' ? String(Math.abs(problem.a.n)).length : 0,
    divWork: [],
    pointSticky: false,
    history: [],
    productLog: [],
  }
  if (problem.op === 'add' || problem.op === 'sub') {
    entry.answer = blankFixed(digitCells, problem.whole, problem.decimal)
    const index = Math.max(0, digitCells - 1)
    entry.active = { area: 'answer', index }
    entry.returnTo = { area: 'answer', index }
  } else if (problem.op === 'mul' && problem.partials.length >= 2) {
    entry.partial1 = blankFixed(digitCells, problem.whole, 0)
    entry.partial2 = Array.from({ length: Math.max(1, problem.whole - 1) }, () => null)
    entry.sum = blankFixed(digitCells, problem.whole, 0)
    const index = Math.max(0, digitCells - 1)
    entry.active = { area: 'partial1', index }
    entry.returnTo = { area: 'partial1', index }
  } else if (problem.op === 'mul') {
    entry.product = { digits: '', pointPlaces: null }
    entry.active = { area: 'product' }
    entry.returnTo = { area: 'product' }
  } else {
    const q = String(Math.abs(problem.a.n)).length
    entry.quotient = Array.from({ length: q }, () => null)
    if (problem.needsRemainder !== 'none') {
      entry.remainder = Array.from({ length: Math.max(1, String(Math.abs(problem.b.n)).length) }, () => null)
    }
    entry.active = { area: 'quotient', index: 0 }
    entry.returnTo = { area: 'quotient', index: 0 }
    entry.divColumns = q
    if (scratch === 'division') entry.divWork = [blankWork(q), blankWork(q)]
  }
  if (scratch === 'one' || scratch === 'two') {
    const count = problem.whole + problem.decimal
    const maxDigits: 1 | 2 = problem.op === 'sub' ? 2 : 1
    entry.scratch = Array.from({ length: count }, (_, index) => ({ id: `c${index}`, maxDigits, digits: '' }))
    if (scratch === 'two') {
      entry.scratch.push(...Array.from({ length: count }, (_, index) => ({ id: `s${index}`, maxDigits: 1 as const, digits: '' })))
    }
  }
  return entry
}

function blankFixed(length: number, whole: number, decimal: number): FixedRow {
  return { slots: Array.from({ length }, () => null), whole: decimal > 0 ? whole : length, decimal }
}

function blankWork(columns: number): string[] {
  return Array.from({ length: columns }, () => '')
}

export function typeDigit(entry: Entry, digit: string): Entry {
  const next = clone(entry)
  next.pointSticky = false
  const active = next.active
  if (active.area === 'scratch') {
    const box = next.scratch.find((cell) => cell.id === active.id)
    if (!box) return next
    if (box.digits.length >= box.maxDigits) box.digits = digit
    else box.digits += digit
    if (box.digits.length >= box.maxDigits) next.active = next.returnTo
    return next
  }
  if (active.area === 'divwork') {
    const row = next.divWork[active.pair * 2 + active.row]
    if (!row) return next
    row[active.index] = digit
    if (active.index > 0) active.index -= 1
    if (active.row === 1 && active.pair === next.divPairs - 1 && next.divPairs < next.divColumns) {
      next.divPairs += 1
      next.divWork.push(blankWork(next.divColumns), blankWork(next.divColumns))
    }
    return next
  }
  if (active.area === 'product' && next.product) {
    next.product.digits = `${digit}${next.product.digits}`
    next.productLog.push({ k: 'd' })
    return next
  }
  if (active.area === 'quotient' && next.quotient) {
    next.quotient[active.index] = digit
    next.history.push(`q${active.index}`)
    if (active.index < next.quotient.length - 1) active.index += 1
    return next
  }
  const row = rowOf(next, active.area)
  if (!row || !('index' in active)) return next
  row[active.index] = digit
  next.history.push(`${active.area}${active.index}`)
  if (active.area !== 'quotient' && active.index > 0) active.index -= 1
  return next
}

export function typePoint(entry: Entry): Entry {
  if (!entry.product || entry.active.area !== 'product') return entry
  return placePoint(entry, entry.product.digits.length)
}

/** Move the decimal point to a gap. `placesToRight` is how many typed digits sit to its right. */
export function placePoint(entry: Entry, placesToRight: number): Entry {
  if (!entry.product) return entry
  const next = clone(entry)
  if (!next.product) return next
  next.active = { area: 'product' }
  next.returnTo = { area: 'product' }
  next.productLog.push({ k: 'p', prev: next.product.pointPlaces })
  next.product.pointPlaces = placesToRight
  next.pointSticky = true
  return next
}

/** Up focuses the scratch box over the current column. Down returns to the answer cursor. */
export function moveScratch(entry: Entry, dir: 'up' | 'down'): Entry {
  if (dir === 'down') {
    if (entry.active.area !== 'scratch' && entry.active.area !== 'divwork') return entry
    const next = clone(entry)
    next.active = next.returnTo
    return next
  }
  const next = clone(entry)
  if (next.active.area === 'scratch' || next.active.area === 'divwork') return next
  if (isRow(next.active)) next.returnTo = next.active
  if (next.divPairs > 0 && next.active.area === 'quotient') {
    next.active = { area: 'divwork', pair: 0, row: 0, index: next.active.index }
    return next
  }
  const index = 'index' in next.active ? next.active.index : 0
  const box = next.scratch.find((cell) => cell.id === `c${index}`) ?? next.scratch[0]
  if (!box) return entry
  next.active = { area: 'scratch', id: box.id }
  return next
}

export function erase(entry: Entry): Entry {
  const next = clone(entry)
  if (next.pointSticky && next.product) {
    next.product.pointPlaces = null
    next.pointSticky = false
    return next
  }
  const active = next.active
  if (active.area === 'scratch') {
    const box = next.scratch.find((cell) => cell.id === active.id)
    if (box) box.digits = ''
    next.active = next.returnTo
    return next
  }
  if (active.area === 'divwork') {
    const row = next.divWork[active.pair * 2 + active.row]
    if (row) row[active.index] = ''
    next.active = next.returnTo
    return next
  }
  if (active.area === 'product' && next.product) {
    const last = next.productLog.pop()
    if (!last) return next
    if (last.k === 'p') next.product.pointPlaces = last.prev
    else if (next.product.digits.length > 0) next.product.digits = next.product.digits.slice(1)
    next.pointSticky = false
    return next
  }
  if (active.area === 'quotient' && next.quotient) {
    const filled = lastFilled(next.quotient)
    if (filled >= 0) {
      next.quotient[filled] = null
      active.index = filled
    }
    return next
  }
  const row = rowOf(next, active.area)
  if (row && 'index' in active) {
    const from = Math.min(row.length - 1, active.index + 1)
    for (let i = from; i < row.length; i += 1) {
      if (row[i] !== null) {
        row[i] = null
        active.index = i
        break
      }
    }
  }
  return next
}

export function tapSlot(entry: Entry, area: Active['area'], index = 0): Entry {
  const next = clone(entry)
  if (area === 'scratch') {
    next.returnTo = isRow(next.active) ? next.active : next.returnTo
    next.active = { area: 'scratch', id: `c${index}` }
    return next
  }
  if (area === 'product') {
    next.active = { area: 'product' }
    next.returnTo = { area: 'product' }
    return next
  }
  if (area === 'quotient' || area === 'answer' || area === 'partial1' || area === 'partial2' || area === 'sum' || area === 'remainder') {
    next.active = { area, index }
    next.returnTo = { area, index }
  }
  return next
}

export function focusWork(entry: Entry, pair: number, row: 0 | 1, index: number): Entry {
  const next = clone(entry)
  if (isRow(next.active)) next.returnTo = next.active
  next.active = { area: 'divwork', pair, row, index }
  return next
}

export function tapScratch(entry: Entry, id: string): Entry {
  const next = clone(entry)
  if (isRow(next.active)) next.returnTo = next.active
  next.active = { area: 'scratch', id }
  return next
}

export function toggleSign(entry: Entry): Entry {
  const next = clone(entry)
  next.signMinus = !next.signMinus
  return next
}

export function toMarkInput(entry: Entry): MarkInput {
  let partial2: FixedRow | undefined
  if (entry.partial2) {
    const read = readShifted(entry.partial2, entry.partial2Scale)
    partial2 = {
      slots: read.kind === 'value' ? fixedFromDigits(String(read.value.n), String(read.value.n).length, 0).slots : entry.partial2,
      whole: entry.partial2.length + 1,
      decimal: 0,
    }
    // Compare using the shifted value directly by storing it as a fixed row whose digits are the full number.
    if (read.kind === 'value') {
      const text = String(read.value.n)
      partial2 = fixedFromDigits(text, Math.max(text.length, entry.partial2.length + 1), 0)
    }
  }
  return {
    answer: entry.answer ?? undefined,
    signMinus: entry.signMinus,
    product: entry.product ?? undefined,
    partial1: entry.partial1 ?? undefined,
    partial2,
    sum: entry.sum ?? undefined,
    quotient: entry.quotient ?? undefined,
    remainder: entry.remainder ?? undefined,
  }
}

export function verdict(problem: Problem, entry: Entry): Verdict {
  return mark(problem, toMarkInput(entry))
}

export function hasAnswerDigit(entry: Entry): boolean {
  const rows = [entry.answer?.slots, entry.partial1?.slots, entry.partial2, entry.sum?.slots, entry.quotient, entry.remainder]
  if (rows.some((slots) => slots?.some((slot) => slot !== null))) return true
  return (entry.product?.digits.length ?? 0) > 0
}

function rowOf(entry: Entry, area: Active['area']): (string | null)[] | null {
  if (area === 'answer') return entry.answer?.slots ?? null
  if (area === 'partial1') return entry.partial1?.slots ?? null
  if (area === 'partial2') return entry.partial2
  if (area === 'sum') return entry.sum?.slots ?? null
  if (area === 'remainder') return entry.remainder
  if (area === 'quotient') return entry.quotient
  return null
}

function isRow(active: Active): active is Active & { index: number } {
  return active.area !== 'scratch' && active.area !== 'product' && active.area !== 'divwork'
}

function lastFilled(slots: (string | null)[]): number {
  for (let i = slots.length - 1; i >= 0; i -= 1) if (slots[i] !== null) return i
  return -1
}

function clone(entry: Entry): Entry {
  return {
    ...entry,
    answer: entry.answer ? { ...entry.answer, slots: [...entry.answer.slots] } : null,
    product: entry.product ? { ...entry.product } : null,
    partial1: entry.partial1 ? { ...entry.partial1, slots: [...entry.partial1.slots] } : null,
    partial2: entry.partial2 ? [...entry.partial2] : null,
    sum: entry.sum ? { ...entry.sum, slots: [...entry.sum.slots] } : null,
    quotient: entry.quotient ? [...entry.quotient] : null,
    remainder: entry.remainder ? [...entry.remainder] : null,
    scratch: entry.scratch.map((cell) => ({ ...cell })),
    divWork: entry.divWork.map((row) => [...row]),
    history: [...entry.history],
    productLog: entry.productLog.map((item) => ({ ...item })),
    active: { ...entry.active },
    returnTo: { ...entry.returnTo },
  }
}

export function fillFixed(entry: Entry, area: 'answer' | 'partial1' | 'sum', text: string): Entry {
  const next = clone(entry)
  const row = area === 'answer' ? next.answer : area === 'partial1' ? next.partial1 : next.sum
  if (!row) return next
  const filled = fixedFromDigits(text, row.decimal > 0 ? row.whole : row.slots.length, row.decimal)
  row.slots = filled.slots
  return next
}

