import { describe, expect, expectTypeOf, it } from 'vitest'
import { decodeJwt, type DecodedJwt } from './index.js'
import type { Result, ToolError } from './result.js'

const header = 'eyJhbGciOiJIUzI1NiJ9'
const payload = 'eyJzdWIiOiIxMjMifQ'
const signature = 'c2ln'

const structureError = {
  ok: false,
  error: { code: 'INVALID_JWT_STRUCTURE', message: 'JWT 必须由三段组成' },
}
const encodingError = {
  ok: false,
  error: { code: 'INVALID_JWT_ENCODING', message: 'JWT 编码无效' },
}
const jsonError = {
  ok: false,
  error: {
    code: 'INVALID_JWT_JSON',
    message: 'JWT Header 或 Payload 不是有效 JSON',
  },
}

describe('decodeJwt', () => {
  it('decodes a three-segment token and preserves its unverified signature', () => {
    const result = decodeJwt(`${header}.${payload}.${signature}`)

    expect(result).toEqual({
      ok: true,
      value: {
        header: { alg: 'HS256' },
        payload: { sub: '123' },
        signature,
      },
    })
    expectTypeOf(result).toEqualTypeOf<
      Result<
        DecodedJwt,
        ToolError<'INVALID_JWT_STRUCTURE' | 'INVALID_JWT_ENCODING' | 'INVALID_JWT_JSON'>
      >
    >()
  })

  it('decodes a Unicode payload without checking the signature', () => {
    expect(decodeJwt(`${header}.eyJtZXNzYWdlIjoi5L2g5aW9IPCfjIoifQ.wK8`)).toEqual({
      ok: true,
      value: {
        header: { alg: 'HS256' },
        payload: { message: '你好 🌊' },
        signature: 'wK8',
      },
    })
  })

  it.each([
    '',
    `${header}.${payload}`,
    `${header}.${payload}.${signature}.extra`,
    `.${payload}.${signature}`,
    `${header}..${signature}`,
    `${header}.${payload}.`,
  ])('rejects empty or missing or extra segments in %j', (token) => {
    expect(decodeJwt(token)).toEqual(structureError)
  })

  it.each([
    `+.${payload}.${signature}`,
    `${header}.A.${signature}`,
    `${header}.${payload}.=`,
    `${header}.${payload}._x`,
  ])('rejects malformed Base64URL in any segment of %j', (token) => {
    expect(decodeJwt(token)).toEqual(encodingError)
  })

  it.each([`wK8.${payload}.${signature}`, `${header}.wK8.${signature}`])(
    'rejects non-UTF-8 JSON bytes in %j',
    (token) => {
      expect(decodeJwt(token)).toEqual(encodingError)
    },
  )

  it.each([`bm90IGpzb24.${payload}.${signature}`, `${header}.bm90IGpzb24.${signature}`])(
    'rejects non-JSON header or payload in %j',
    (token) => {
      expect(decodeJwt(token)).toEqual(jsonError)
    },
  )
})
