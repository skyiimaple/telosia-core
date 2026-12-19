import { err, ok, type Result } from './result.js'

export type Radix = 2 | 8 | 10 | 16
export type QueryParameter = { key: string; value: string }

export const encodeUrlComponent = (input: string) => encodeURIComponent(input)

export function decodeUrlComponent(input: string): Result<string> {
  try {
    return ok(decodeURIComponent(input))
  } catch {
    return err('INVALID_URL_ENCODING', 'URL 编码无效')
  }
}

export function parseQueryParameters(input: string): Result<QueryParameter[]> {
  const trimmed = input.trim()
  let query: string
  try {
    query =
      /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) || trimmed.startsWith('/')
        ? new URL(trimmed, 'https://vork.local').search.slice(1)
        : (trimmed.replace(/^\?/, '').split('#', 1)[0] ?? '')
  } catch {
    return err('INVALID_URL', 'URL 格式无效')
  }
  if (!query) return ok([])
  try {
    return ok(
      query
        .split('&')
        .filter(Boolean)
        .map((part) => {
          const separator = part.indexOf('=')
          const rawKey = separator < 0 ? part : part.slice(0, separator)
          const rawValue = separator < 0 ? '' : part.slice(separator + 1)
          return {
            key: decodeURIComponent(rawKey.replace(/\+/g, ' ')),
            value: decodeURIComponent(rawValue.replace(/\+/g, ' ')),
          }
        }),
    )
  } catch {
    return err('INVALID_QUERY_ENCODING', '查询参数编码无效')
  }
}

const radixNames: Record<Radix, string> = { 2: '二', 8: '八', 10: '十', 16: '十六' }
const digitValue = (character: string) => {
  const code = character.toUpperCase().charCodeAt(0)
  return code >= 48 && code <= 57 ? code - 48 : code >= 65 && code <= 70 ? code - 55 : -1
}

export function convertRadix(input: string, from: Radix, to: Radix): Result<string> {
  let normalized = input.trim()
  if (!normalized) return err('EMPTY_RADIX_INPUT', '请输入要转换的整数')
  const negative = normalized.startsWith('-')
  if (normalized[0] === '-' || normalized[0] === '+') normalized = normalized.slice(1)
  const prefix = from === 2 ? /^0b/i : from === 8 ? /^0o/i : from === 16 ? /^0x/i : /$^/
  normalized = normalized.replace(prefix, '')
  if (
    !normalized ||
    [...normalized].some((character) => digitValue(character) < 0 || digitValue(character) >= from)
  ) {
    return err('ENCODING_FAILED', `输入不是有效的${radixNames[from]}进制整数`)
  }
  let value = 0n
  for (const character of normalized) value = value * BigInt(from) + BigInt(digitValue(character))
  if (negative) value = -value
  return ok(value.toString(to).toUpperCase())
}

export function textToBinary(input: string) {
  return [...new TextEncoder().encode(input)]
    .map((byte) => byte.toString(2).padStart(8, '0'))
    .join(' ')
}

export function binaryToText(input: string) {
  const bits = input.trim().split(/\s+/)
  if (!input.trim()) return ''
  if (bits.some((part) => !/^[01]{8}$/.test(part))) {
    throw new Error('请输入以空格分隔的 8 位二进制字节')
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(
      Uint8Array.from(bits, (part) => Number.parseInt(part, 2)),
    )
  } catch {
    throw new Error('输入不是有效的 UTF-8 字节序列')
  }
}

export function textToUnicode(input: string) {
  return [...input]
    .map(
      (character) => `U+${character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`,
    )
    .join(' ')
}

export function unicodeToText(input: string) {
  if (!input.trim()) return ''
  return input
    .trim()
    .split(/\s+/)
    .map((part) => {
      if (!/^U\+[\dA-Fa-f]{4,6}$/.test(part)) throw new Error('请输入 U+XXXX 格式的 Unicode 码点')
      const codePoint = Number.parseInt(part.slice(2), 16)
      if (codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
        throw new Error('Unicode 码点无效')
      }
      return String.fromCodePoint(codePoint)
    })
    .join('')
}

