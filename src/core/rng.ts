/** Seeded 32-bit generator. Draws use integers only; it never produces an answer. */

export interface Rng {
  /** Inclusive. */
  int(min: number, max: number): number
  bit(): number
}

export function rngFromSeed(seed: number): Rng {
  let state = seed >>> 0
  if (state === 0) {
    state = 0x6d2b79f5
  }

  const next = (): number => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    state >>>= 0
    return state
  }

  return {
    int(min: number, max: number): number {
      if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
        throw new Error(`rng.int expected an integer range, received ${min}..${max}`)
      }
      const span = max - min + 1
      return min + (next() % span)
    },
    bit(): number {
      return next() & 1
    },
  }
}
