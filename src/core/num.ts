/** A number is an integer plus a decimal scale: value = n / 10^s. Negatives live in n. */

export interface Num {
  n: number
  s: number
}

export function num(n: number, s: number): Num {
  return { n, s }
}

export function pow10(k: number): number {
  let v = 1
  for (let i = 0; i < k; i += 1) v *= 10
  return v
}

/** Parse a decimal the way the catalog writes it (0.1, 99.99, 19.998) into integer + scale. */
export function parseDecimal(value: number): Num {
  const text = Object.is(value, -0) ? '0' : JSON.stringify(value)
  const neg = text.startsWith('-')
  const body = neg ? text.slice(1) : text
  const [whole, frac = ''] = body.split('.')
  const digits = `${whole}${frac}`.replace(/^0+(?=\d)/, '') || '0'
  const n = Number(digits) * (neg ? -1 : 1)
  return { n, s: frac.length }
}

/** Compare n/10^s with a catalog bound. Returns -1, 0, or 1. */
export function cmpBound(value: Num, bound: number): number {
  const b = parseDecimal(bound)
  const left = BigInt(value.n) * 10n ** BigInt(b.s)
  const right = BigInt(b.n) * 10n ** BigInt(value.s)
  if (left < right) return -1
  if (left > right) return 1
  return 0
}

export function sameValue(a: Num, b: Num): boolean {
  return BigInt(a.n) * 10n ** BigInt(b.s) === BigInt(b.n) * 10n ** BigInt(a.s)
}

/** Digits to the left of the decimal point. 0.45 → 1. */
export function intDigits(value: Num): number {
  const whole = Math.trunc(Math.abs(value.n) / pow10(value.s))
  return String(whole).length
}

export function formatNum(value: Num): string {
  const neg = value.n < 0
  const abs = Math.abs(value.n)
  let body: string
  if (value.s <= 0) {
    body = String(abs)
  } else {
    const raw = String(abs).padStart(value.s + 1, '0')
    body = `${raw.slice(0, -value.s)}.${raw.slice(-value.s)}`
  }
  return `${neg ? '−' : ''}${body}`
}

const OP_SYMBOL = { add: '+', sub: '−', mul: '×', div: '÷' } as const

export function problemText(op: keyof typeof OP_SYMBOL, a: Num, b: Num): string {
  const right = b.n < 0 ? `(${formatNum(b)})` : formatNum(b)
  const left = formatNum(a)
  return `${left} ${OP_SYMBOL[op]} ${right}`
}

export function addNum(a: Num, b: Num): Num {
  const s = Math.max(a.s, b.s)
  return { n: a.n * pow10(s - a.s) + b.n * pow10(s - b.s), s }
}

export function subNum(a: Num, b: Num): Num {
  const s = Math.max(a.s, b.s)
  return { n: a.n * pow10(s - a.s) - b.n * pow10(s - b.s), s }
}

export function mulNum(a: Num, b: Num): Num {
  return { n: a.n * b.n, s: a.s + b.s }
}
