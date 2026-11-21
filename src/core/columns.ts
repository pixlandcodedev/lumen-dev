import { pow10, type Num } from './num.ts'

/** Column addition of the absolute values. Matches the reference validator. */
export function colAdd(a: Num, b: Num): { result: Num; traded: boolean } {
  let x = Math.abs(a.n)
  let y = Math.abs(b.n)
  const s = Math.max(a.s, b.s)
  x *= pow10(s - a.s)
  y *= pow10(s - b.s)
  let carry = 0
  const out: number[] = []
  let traded = false
  while (x || y || carry) {
    const d = (x % 10) + (y % 10) + carry
    out.push(d % 10)
    carry = Math.floor(d / 10)
    if (carry > 0) traded = true
    x = Math.floor(x / 10)
    y = Math.floor(y / 10)
  }
  const n = out.reduceRight((acc, digit) => acc * 10 + digit, 0)
  return { result: { n, s }, traded }
}

/** Column subtraction of absolute values. The first number must be at least the second. */
export function colSub(a: Num, b: Num): { result: Num; traded: boolean; acrossZero: boolean } {
  const s = Math.max(a.s, b.s)
  const x = Math.abs(a.n) * pow10(s - a.s)
  const y = Math.abs(b.n) * pow10(s - b.s)
  const xd = [...String(x)].reverse().map((ch) => Number(ch))
  const yd = [...String(y)].reverse().map((ch) => Number(ch))
  while (yd.length < xd.length) yd.push(0)
  const out: number[] = []
  let borrow = 0
  let traded = false
  let acrossZero = false
  for (let i = 0; i < xd.length; i += 1) {
    let d = (xd[i] ?? 0) - (yd[i] ?? 0) - borrow
    if (d < 0) {
      d += 10
      traded = true
      if (borrow === 0 && i + 1 < xd.length && xd[i + 1] === 0) acrossZero = true
      borrow = 1
    } else {
      borrow = 0
    }
    out.push(d)
  }
  const n = out.reduceRight((acc, digit) => acc * 10 + digit, 0)
  return { result: { n, s }, traded, acrossZero }
}

/** One- or two-digit whole multiplier. */
export function colMul(a: Num, b: Num): { result: Num; partials: number[]; traded: boolean } {
  const bd = [...String(Math.abs(b.n))].reverse().map((ch) => Number(ch))
  const partials: number[] = []
  let traded = false
  const width = String(Math.abs(a.n)).length
  for (let place = 0; place < bd.length; place += 1) {
    const digit = bd[place] ?? 0
    let carry = 0
    let x = Math.abs(a.n)
    const out: number[] = []
    if (x === 0) out.push(0)
    while (x) {
      const p = (x % 10) * digit + carry
      out.push(p % 10)
      carry = Math.floor(p / 10)
      if (carry > 0 && width > 1) traded = true
      x = Math.floor(x / 10)
    }
    while (carry) {
      out.push(carry % 10)
      carry = Math.floor(carry / 10)
    }
    partials.push(out.reduceRight((acc, d) => acc * 10 + d, 0) * pow10(place))
  }
  let total = partials[0] ?? 0
  if (partials.length > 1) {
    let acc: Num = { n: partials[0] ?? 0, s: 0 }
    for (const part of partials.slice(1)) {
      const sum = colAdd(acc, { n: part, s: 0 })
      acc = sum.result
      if (sum.traded) traded = true
    }
    total = acc.n
  }
  return { result: { n: total, s: a.s }, partials, traded }
}

export function colDiv(dividend: number, divisor: number): {
  quotient: number
  remainder: number
  traded: boolean
  steps: { product: number; difference: number }[]
} {
  const digits = String(dividend)
  let running = 0
  let traded = false
  let started = false
  const quotientDigits: number[] = []
  const steps: { product: number; difference: number }[] = []
  for (let i = 0; i < digits.length; i += 1) {
    running = running * 10 + Number(digits[i])
    const qd = Math.floor(running / divisor)
    running -= qd * divisor
    if (qd) started = true
    if (started) steps.push({ product: qd * divisor, difference: running })
    quotientDigits.push(qd)
    if (started && running && i + 1 < digits.length) traded = true
  }
  return { quotient: Number(quotientDigits.join('')), remainder: running, traded, steps }
}
