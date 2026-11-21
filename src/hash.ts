const ITERATIONS = 150_000

function bytesToBase64(bytes: Uint8Array): string {
  let text = ''
  for (const byte of bytes) text += String.fromCharCode(byte)
  return btoa(text)
}

function base64ToBytes(value: string): Uint8Array {
  const text = atob(value)
  const bytes = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i += 1) bytes[i] = text.charCodeAt(i)
  return bytes
}

/** PBKDF2-SHA-256, 150,000 iterations, 16-byte salt, 32-byte hash. The secret is never stored. */
export async function hashSecret(secret: string, salt?: Uint8Array): Promise<{ salt: string; hash: string }> {
  const used = new Uint8Array(16)
  if (salt) used.set(salt.subarray(0, 16))
  else crypto.getRandomValues(used)
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: used, iterations: ITERATIONS },
    key,
    256,
  )
  return { salt: bytesToBase64(used), hash: bytesToBase64(new Uint8Array(bits)) }
}

export async function verifySecret(secret: string, salt: string, hash: string): Promise<boolean> {
  const next = await hashSecret(secret, base64ToBytes(salt))
  return next.hash === hash
}
