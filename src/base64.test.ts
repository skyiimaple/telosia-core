import { describe, expect, it } from 'vitest'
import { decodeBase64Bytes, encodeBase64Bytes } from './base64-internal.js'
import { decodeBase64Utf8, encodeBase64Utf8 } from './base64.js'

describe('UTF-8 Base64', () => {
  it.each([
    ['hello', 'aGVsbG8='],
    ['你好', '5L2g5aW9'],
    ['🌍', '8J+MjQ=='],
    ['𠮷', '8KCutw=='],
    ['', ''],
  ])('encodes and decodes %j', (plain, encoded) => {
    expect(encodeBase64Utf8(plain)).toBe(encoded)
    expect(decodeBase64Utf8(encoded)).toEqual({ ok: true, value: plain })
  })

  it('preserves a leading U+FEFF code point through a round trip', () => {
    const input = '\uFEFFx'
    expect(encodeBase64Utf8(input)).toBe('77u/eA==')
    expect(decodeBase64Utf8('77u/eA==')).toEqual({ ok: true, value: input })
  })

  it.each(['Zg', 'Zg=', 'Zg===', 'Z=m=', 'Zm9v=', 'Zg==\n', 'Zg== ', 'Zg_=', 'Zh==', 'Zm9='])(
    'rejects noncanonical or malformed Base64 %j',
    (encoded) => {
      expect(decodeBase64Utf8(encoded)).toEqual({
        ok: false,
        error: { code: 'INVALID_BASE64', message: 'Base64 格式无效' },
      })
    },
  )

  it.each(['/w==', 'wK8=', '7aA=', '4oI='])(
    'rejects invalid UTF-8 byte sequences %j',
    (encoded) => {
      expect(decodeBase64Utf8(encoded)).toEqual({
        ok: false,
        error: {
          code: 'INVALID_UTF8',
          message: 'Base64 内容不是有效的 UTF-8 文本',
        },
      })
    },
  )
})

describe('internal Base64 byte codec', () => {
  it('encodes bytes with standard and unpadded URL alphabets', () => {
    const bytes = Uint8Array.of(0xfb, 0xff)
    expect(encodeBase64Bytes(bytes)).toBe('+/8=')
    expect(encodeBase64Bytes(bytes, 'url')).toBe('-_8')
    expect(decodeBase64Bytes('+/8=')).toEqual(bytes)
    expect(decodeBase64Bytes('-_8', 'url')).toEqual(bytes)
  })

  it.each(['-w==', '+w', '_x', 'A'])('rejects malformed URL Base64 %j', (encoded) => {
    expect(decodeBase64Bytes(encoded, 'url')).toBeNull()
  })
})
