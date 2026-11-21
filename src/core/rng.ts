/** Seeded integer generator. Chance checks use integer thresholds, not floating answers. */

export interface Rng {
  next(): number
  int(min: number, max: number): number
  /** True with probability p, p in 0..1, compared in ten-thousandths. */
  chance(p: number): boolean
  pick<T>(items: readonly T[]): T
}

export function rngFromSeed(seed: number): Rng {
  let state = seed >>> 0
  if (state === 0) state = 0x6d2b79f5
  const next = (): number => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return state >>> 0
  }
  return {
    next,
    int(min: number, max: number): number {
      const span = max - min + 1
      if (span <= 0) throw new Error(`empty range ${min}..${max}`)
      return min + (next() % span)
    },
    chance(p: number): boolean {
      const threshold = Math.round(p * 10000)
      return next() % 10000 < threshold
    },
    pick<T>(items: readonly T[]): T {
      const item = items[next() % items.length]
      if (item === undefined) throw new Error('empty pick')
      return item
    },
  }
}
