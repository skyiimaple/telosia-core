import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import * as tools from './index.js'
import type { RandomProvider } from './uuid.js'
import type { Result, ToolError } from './result.js'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('generateUuidV4', () => {
  it('returns an RFC 4122 version 4 UUID from the global provider', () => {
    const result = tools.generateUuidV4()
    expectTypeOf(result).toEqualTypeOf<
      Result<string, ToolError<'CRYPTO_UNAVAILABLE' | 'UUID_GENERATION_FAILED'>>
    >()
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      )
    }
  })

  it('prefers randomUUID when an injected provider offers it', () => {
    const provider = {
      randomUUID: () => '12345678-1234-4234-8234-123456789abc',
      getRandomValues: () => {
        throw new Error('fallback should not run')
      },
    } as unknown as RandomProvider
    expect(tools.generateUuidV4(provider)).toEqual({
      ok: true,
      value: '12345678-1234-4234-8234-123456789abc',
    })
  })

  it('sets RFC 4122 version and variant bits in the getRandomValues fallback', () => {
    const provider = {
      getRandomValues: (bytes: Uint8Array) => {
        bytes.set(Array.from({ length: 16 }, (_, index) => index))
        return bytes
      },
    } as RandomProvider
    expect(tools.generateUuidV4(provider)).toEqual({
      ok: true,
      value: '00010203-0405-4607-8809-0a0b0c0d0e0f',
    })
  })

  it('returns CRYPTO_UNAVAILABLE when global Web Crypto is absent', () => {
    vi.stubGlobal('crypto', undefined)
    expect(tools.generateUuidV4()).toEqual({
      ok: false,
      error: { code: 'CRYPTO_UNAVAILABLE', message: '当前环境不支持 Web Crypto' },
    })
  })

  it('returns CRYPTO_UNAVAILABLE when no secure random method is available', () => {
    vi.stubGlobal('crypto', {})
    expect(tools.generateUuidV4()).toEqual({
      ok: false,
      error: { code: 'CRYPTO_UNAVAILABLE', message: '当前环境不支持 Web Crypto' },
    })
  })

  it('maps a throwing global crypto getter to UUID_GENERATION_FAILED', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'crypto')
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true,
      get() {
        throw new Error('crypto getter failed')
      },
    })
    try {
      expect(tools.generateUuidV4()).toEqual({
        ok: false,
        error: { code: 'UUID_GENERATION_FAILED', message: 'UUID 生成失败' },
      })
    } finally {
      if (original) Object.defineProperty(globalThis, 'crypto', original)
      else Reflect.deleteProperty(globalThis, 'crypto')
    }
  })

  it('maps a throwing randomUUID getter to UUID_GENERATION_FAILED', () => {
    const provider = {
      get randomUUID() {
        throw new Error('randomUUID getter failed')
      },
      getRandomValues: () => {
        throw new Error('fallback should not run')
      },
    } as unknown as RandomProvider
    expect(tools.generateUuidV4(provider)).toEqual({
      ok: false,
      error: { code: 'UUID_GENERATION_FAILED', message: 'UUID 生成失败' },
    })
  })

  it('maps a throwing getRandomValues getter to UUID_GENERATION_FAILED', () => {
    const provider = {
      randomUUID: undefined,
      get getRandomValues() {
        throw new Error('getRandomValues getter failed')
      },
    } as unknown as RandomProvider
    expect(tools.generateUuidV4(provider)).toEqual({
      ok: false,
      error: { code: 'UUID_GENERATION_FAILED', message: 'UUID 生成失败' },
    })
  })

  it('maps randomUUID provider failures to UUID_GENERATION_FAILED', () => {
    const provider = {
      randomUUID: () => {
        throw new Error('random source failed')
      },
      getRandomValues: () => {
        throw new Error('fallback should not run')
      },
    } as unknown as RandomProvider
    expect(tools.generateUuidV4(provider)).toEqual({
      ok: false,
      error: { code: 'UUID_GENERATION_FAILED', message: 'UUID 生成失败' },
    })
  })

  it('maps getRandomValues provider failures to UUID_GENERATION_FAILED', () => {
    const provider = {
      getRandomValues: () => {
        throw new Error('random source failed')
      },
    } as unknown as RandomProvider
    expect(tools.generateUuidV4(provider)).toEqual({
      ok: false,
      error: { code: 'UUID_GENERATION_FAILED', message: 'UUID 生成失败' },
    })
  })
})

describe('generateUuidBatch', () => {
  it.each([0, -1, 101, 1.5, NaN, Infinity, -Infinity])('rejects invalid count %s', (count) => {
    expect(tools.generateUuidBatch(count)).toEqual({
      ok: false,
      error: { code: 'INVALID_UUID_COUNT', message: '生成数量必须是 1 到 100 之间的整数' },
    })
  })

  it.each([1, 100])('generates exactly %i UUIDs at an accepted boundary', (count) => {
    let next = 0
    const provider = {
      randomUUID: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
      getRandomValues: () => {
        throw new Error('fallback should not run')
      },
    } as unknown as RandomProvider
    const result = tools.generateUuidBatch(count, provider)
    expectTypeOf(result).toEqualTypeOf<
      Result<
        readonly string[],
        ToolError<'INVALID_UUID_COUNT' | 'CRYPTO_UNAVAILABLE' | 'UUID_GENERATION_FAILED'>
      >
    >()
    expect(result).toEqual({
      ok: true,
      value: Array.from(
        { length: count },
        (_, index) => `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      ),
    })
  })

  it('returns the provider error if generation fails partway through a batch', () => {
    let next = 0
    const provider = {
      randomUUID: () => {
        if (++next === 2) throw new Error('random source failed')
        return '00000000-0000-4000-8000-000000000001'
      },
      getRandomValues: () => {
        throw new Error('fallback should not run')
      },
    } as unknown as RandomProvider
    expect(tools.generateUuidBatch(3, provider)).toEqual({
      ok: false,
      error: { code: 'UUID_GENERATION_FAILED', message: 'UUID 生成失败' },
    })
  })
})
