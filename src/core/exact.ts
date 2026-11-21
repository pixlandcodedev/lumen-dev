/** Exact decimal: value = sign × magnitude / 10^scale. Answers never use floating point. */

export const SCALES = [0, 1, 2, 3] as const
export type Scale = (typeof SCALES)[number]
export type Sign = 1 | -1

export const MAX_PLACE_COLUMNS = 6

export interface Exact {
  /** Zero is always stored as +1. */
  sign: Sign
  /** Non-negative integer count of 10^-scale units. */
  magnitude: bigint
  scale: Scale
}

export function isScale(value: number): value is Scale {
  return value === 0 || value === 1 || value === 2 || value === 3
}

export function exact(sign: Sign, magnitude: bigint, scale: Scale): Exact {
  if (magnitude < 0n) {
    throw new Error('magnitude must be non-negative')
  }
  if (!isScale(scale)) {
    throw new Error(`scale ${scale} is outside 0..3`)
  }
  if (magnitude === 0n) {
    return { sign: 1, magnitude: 0n, scale }
  }
  return { sign, magnitude, scale }
}

export function digitCount(magnitude: bigint): number {
  if (magnitude < 0n) {
    throw new Error('digitCount expects a non-negative magnitude')
  }
  if (magnitude === 0n) {
    return 1
  }
  return magnitude.toString().length
}

/** Least-significant digit first. Pads with leading zeros out to `length`. */
export function toDigits(magnitude: bigint, length = 0): number[] {
  if (magnitude < 0n) {
    throw new Error('toDigits expects a non-negative magnitude')
  }
  const digits = magnitude === 0n ? [0] : [...magnitude.toString()].reverse().map((ch) => Number(ch))
  const target = Math.max(length, digits.length)
  while (digits.length < target) {
    digits.push(0)
  }
  return digits
}

/** Most-significant digit first. Zero is `[0]`. */
export function msbDigits(magnitude: bigint): number[] {
  if (magnitude < 0n) {
    throw new Error('msbDigits expects a non-negative magnitude')
  }
  if (magnitude === 0n) {
    return [0]
  }
  return [...magnitude.toString()].map((ch) => Number(ch))
}

export function fromDigits(lsb: readonly number[]): bigint {
  let magnitude = 0n
  for (let index = lsb.length - 1; index >= 0; index -= 1) {
    magnitude = magnitude * 10n + BigInt(lsb[index] ?? 0)
  }
  return magnitude
}

export function alignMagnitude(value: Exact, scale: Scale): bigint {
  if (scale < value.scale) {
    throw new Error('cannot align a number to a finer scale than it already has')
  }
  return value.magnitude * 10n ** BigInt(scale - value.scale)
}

/**
 * Digit columns occupied by a written number, from the ones place (or the
 * highest integer place) through the last decimal place. The leading zero in
 * front of a pure decimal ("0.005") counts as the ones column. A minus sign
 * and the decimal point do not count.
 */
export function columnsFor(magnitude: bigint, scale: Scale): number {
  const digits = magnitude === 0n ? 1 : digitCount(magnitude)
  const integerPlaces = Math.max(1, digits - scale)
  return integerPlaces + scale
}

export function negateSign(sign: Sign): Sign {
  return sign === 1 ? -1 : 1
}

/** Signed magnitude in units of 10^-scale. */
export function signedUnits(value: Exact, scale: Scale): bigint {
  const magnitude = alignMagnitude(value, scale)
  return value.sign === -1 ? -magnitude : magnitude
}
