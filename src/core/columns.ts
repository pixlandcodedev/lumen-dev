import { digitCount, fromDigits, toDigits } from './exact.ts'
import type { ColumnStep, DivisionStep, PartialProduct } from './types.ts'

export function columnAdd(
  left: bigint,
  right: bigint,
): { magnitude: bigint; columns: ColumnStep[]; regrouped: boolean } {
  const length = Math.max(digitCount(left), digitCount(right))
  const a = toDigits(left, length)
  const b = toDigits(right, length)
  const columns: ColumnStep[] = []
  let carry = 0
  for (let place = 0; place < length; place += 1) {
    const leftDigit = a[place] ?? 0
    const rightDigit = b[place] ?? 0
    const sum = leftDigit + rightDigit + carry
    const written = sum % 10
    const outgoing = Math.floor(sum / 10)
    columns.push({
      place,
      leftDigit,
      rightDigit,
      incoming: carry,
      written,
      outgoing,
      regrouped: carry > 0 || outgoing > 0,
      tradedAcrossZero: false,
    })
    carry = outgoing
  }
  if (carry > 0) {
    columns.push({
      place: length,
      leftDigit: 0,
      rightDigit: 0,
      incoming: carry,
      written: carry,
      outgoing: 0,
      regrouped: true,
      tradedAcrossZero: false,
    })
  }
  const regrouped = columns.some((column) => column.outgoing > 0)
  return { magnitude: fromDigits(columns.map((column) => column.written)), columns, regrouped }
}

export function columnSubtract(
  minuend: bigint,
  subtrahend: bigint,
): { magnitude: bigint; columns: ColumnStep[]; regrouped: boolean; tradedAcrossZero: boolean } {
  if (subtrahend > minuend) {
    throw new Error('column subtraction requires the minuend to be at least the subtrahend')
  }
  const length = Math.max(digitCount(minuend), digitCount(subtrahend))
  const top = toDigits(minuend, length)
  const bottom = toDigits(subtrahend, length)
  const columns: ColumnStep[] = []
  let tradedAcrossZero = false
  for (let place = 0; place < length; place += 1) {
    const leftDigit = top[place] ?? 0
    const rightDigit = bottom[place] ?? 0
    let outgoing = 0
    let across = false
    if (leftDigit < rightDigit) {
      let lender = place + 1
      while (lender < length && (top[lender] ?? 0) === 0) {
        lender += 1
      }
      if (lender >= length) {
        throw new Error('column subtraction could not find a column to trade from')
      }
      across = lender > place + 1
      top[lender] = (top[lender] ?? 0) - 1
      for (let between = lender - 1; between > place; between -= 1) {
        top[between] = 9
      }
      outgoing = 1
    }
    const written = leftDigit + 10 * outgoing - rightDigit
    top[place] = written
    if (across) {
      tradedAcrossZero = true
    }
    columns.push({
      place,
      leftDigit,
      rightDigit,
      incoming: 0,
      written,
      outgoing,
      regrouped: outgoing === 1,
      tradedAcrossZero: across,
    })
  }
  return {
    magnitude: fromDigits(columns.map((column) => column.written)),
    columns,
    regrouped: columns.some((column) => column.outgoing > 0),
    tradedAcrossZero,
  }
}

export function columnMultiply(
  multiplicand: bigint,
  digit: number,
): { unshifted: bigint; columns: ColumnStep[] } {
  if (digit < 0 || digit > 9) {
    throw new Error(`multiplier digit ${digit} is outside 0..9`)
  }
  const digits = toDigits(multiplicand)
  const columns: ColumnStep[] = []
  let carry = 0
  for (let place = 0; place < digits.length; place += 1) {
    const leftDigit = digits[place] ?? 0
    const product = leftDigit * digit + carry
    const written = product % 10
    const outgoing = Math.floor(product / 10)
    columns.push({
      place,
      leftDigit,
      rightDigit: digit,
      incoming: carry,
      written,
      outgoing,
      regrouped: carry > 0 || outgoing > 0,
      tradedAcrossZero: false,
    })
    carry = outgoing
  }
  if (carry > 0) {
    columns.push({
      place: digits.length,
      leftDigit: 0,
      rightDigit: digit,
      incoming: carry,
      written: carry,
      outgoing: 0,
      regrouped: true,
      tradedAcrossZero: false,
    })
  }
  return { unshifted: fromDigits(columns.map((column) => column.written)), columns }
}

export function partialProducts(multiplicand: bigint, multiplier: bigint): PartialProduct[] {
  const digits = toDigits(multiplier)
  return digits.map((digit, shift) => {
    const product = columnMultiply(multiplicand, digit)
    const shifted = product.unshifted * 10n ** BigInt(shift)
    return {
      digit,
      shift,
      unshifted: product.unshifted,
      shifted,
      columns: product.columns,
    }
  })
}

export function sumPartialProducts(partials: readonly PartialProduct[]): {
  magnitude: bigint
  columns: ColumnStep[]
} {
  const first = partials[0]
  if (!first) {
    throw new Error('multiplication requires at least one partial product')
  }
  if (partials.length === 1 && first.shift === 0) {
    return { magnitude: first.unshifted, columns: first.columns }
  }
  let acc = 0n
  let columns: ColumnStep[] = []
  for (const partial of partials) {
    const sum = columnAdd(acc, partial.shifted)
    acc = sum.magnitude
    columns = sum.columns
  }
  return { magnitude: acc, columns }
}

export function longDivision(
  dividend: bigint,
  divisor: bigint,
): { quotient: bigint; remainder: bigint; steps: DivisionStep[] } {
  if (divisor <= 0n) {
    throw new Error('divisor must be positive')
  }
  if (dividend < 0n) {
    throw new Error('long division magnitude must be non-negative')
  }
  const digits = dividend === 0n ? [0] : [...dividend.toString()].map((ch) => Number(ch))
  const steps: DivisionStep[] = []
  let remainder = 0n
  for (let index = 0; index < digits.length; index += 1) {
    const broughtDown = digits[index] ?? 0
    const working = remainder * 10n + BigInt(broughtDown)
    const quotientDigit = working / divisor
    const product = quotientDigit * divisor
    const nextRemainder = working - product
    steps.push({
      index,
      broughtDown,
      working,
      quotientDigit: Number(quotientDigit),
      product,
      remainder: nextRemainder,
    })
    remainder = nextRemainder
  }
  let quotient = 0n
  for (const step of steps) {
    quotient = quotient * 10n + BigInt(step.quotientDigit)
  }
  return { quotient, remainder, steps }
}
