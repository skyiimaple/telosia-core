// Shared by text Base64 and JWT. This module is intentionally absent from package exports.
type Alphabet = 'standard' | 'url'

const STANDARD_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

function sextet(code: number, alphabet: Alphabet): number {
  if (code >= 65 && code <= 90) return code - 65
  if (code >= 97 && code <= 122) return code - 97 + 26
  if (code >= 48 && code <= 57) return code - 48 + 52
  if (code === (alphabet === 'url' ? 45 : 43)) return 62
  if (code === (alphabet === 'url' ? 95 : 47)) return 63
  return -1
}

export function encodeBase64Bytes(bytes: Uint8Array, alphabet: Alphabet = 'standard'): string {
  const chars = alphabet === 'url' ? URL_ALPHABET : STANDARD_ALPHABET
  let encoded = ''

  for (let i = 0; i < bytes.length; i += 3) {
    const first = bytes[i]!
    const second = bytes[i + 1]
    const third = bytes[i + 2]
    encoded += chars[first >>> 2]
    encoded += chars[((first & 3) << 4) | ((second ?? 0) >>> 4)]
    if (second !== undefined) {
      encoded += chars[((second & 15) << 2) | ((third ?? 0) >>> 6)]
    } else if (alphabet === 'standard') {
      encoded += '='
    }
    if (third !== undefined) {
      encoded += chars[third & 63]
    } else if (alphabet === 'standard') {
      encoded += '='
    }
  }

  return encoded
}

export function decodeBase64Bytes(
  input: string,
  alphabet: Alphabet = 'standard',
): Uint8Array | null {
  const padding =
    alphabet === 'standard' ? (input.endsWith('==') ? 2 : input.endsWith('=') ? 1 : 0) : 0
  const contentLength = input.length - padding
  const remainder = contentLength % 4

  if (alphabet === 'standard') {
    if (
      input.length % 4 !== 0 ||
      (padding === 0 && remainder !== 0) ||
      (padding === 1 && remainder !== 3) ||
      (padding === 2 && remainder !== 2)
    ) {
      return null
    }
  } else if (remainder === 1) {
    return null
  }

  const byteLength = Math.floor(contentLength / 4) * 3 + (remainder === 0 ? 0 : remainder - 1)
  const bytes = new Uint8Array(byteLength)
  let bits = 0
  let buffer = 0
  let byteIndex = 0

  for (let i = 0; i < contentLength; i++) {
    const value = sextet(input.charCodeAt(i), alphabet)
    if (value < 0) return null
    buffer = (buffer << 6) | value
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes[byteIndex++] = (buffer >>> bits) & 255
      buffer &= (1 << bits) - 1
    }
  }

  // Non-zero unused bits admit multiple spellings for the same byte sequence.
  return buffer === 0 ? bytes : null
}
