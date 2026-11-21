export const PIN_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const PIN_WAIT_MS = 30_000
export const PIN_FREE_TRIES = 5

export interface PinState {
  failedTries: number
  waitUntil: number | null
  failedSinceOpen: number
}

export function freshPinState(): PinState {
  return { failedTries: 0, waitUntil: null, failedSinceOpen: 0 }
}

export function pinWait(state: PinState, now: number): number {
  if (state.waitUntil === null || now >= state.waitUntil) return 0
  return state.waitUntil - now
}

/** A wrong PIN always returns to Student. After 5 misses, the next try waits 30 seconds. */
export function recordWrongPin(state: PinState, now: number): PinState {
  const failedTries = state.failedTries + 1
  const waitUntil = failedTries >= PIN_FREE_TRIES ? now + PIN_WAIT_MS : state.waitUntil
  return { failedTries, waitUntil, failedSinceOpen: state.failedSinceOpen + 1 }
}

export function recordCorrectPin(state: PinState): PinState {
  void state.failedTries
  return { failedTries: 0, waitUntil: null, failedSinceOpen: 0 }
}

export function normalizeRecovery(code: string): string {
  return code.toUpperCase().replace(/-/g, '').trim()
}

export function formatRecovery(code: string): string {
  const raw = normalizeRecovery(code)
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`
}

export function recoveryCode(bytes: Uint8Array): string {
  let out = ''
  for (const byte of bytes) {
    out += PIN_ALPHABET[byte % PIN_ALPHABET.length] ?? 'A'
    if (out.length === 8) break
  }
  if (out.length < 8) throw new Error('recovery code needs 8 characters')
  return formatRecovery(out)
}

export function pinsMatch(first: string, second: string): boolean {
  return /^\d{4}$/.test(first) && first === second
}

export function easyPin(pin: string): boolean {
  return pin === '1234' || pin === '0000' || /^(\d)\1{3}$/.test(pin)
}
