import { afterEach, describe, expect, it, vi } from 'vitest'
import * as tools from './index.js'
import type { CryptoDigestProvider, HashAlgorithm } from './hash.js'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('hashText', () => {
  it.each<[HashAlgorithm, string]>([
    ['SHA-1', 'a9993e364706816aba3e25717850c26c9cd0d89d'],
    ['SHA-256', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    [
      'SHA-384',
      'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
    ],
    [
      'SHA-512',
      'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
    ],
  ])('hashes abc with %s to a lowercase hex digest', async (algorithm, expected) => {
    expect(await tools.hashText('abc', algorithm)).toEqual({ ok: true, value: expected })
  })

  it('hashes Unicode as UTF-8 bytes', async () => {
    expect(await tools.hashText('你好🌍', 'SHA-256')).toEqual({
      ok: true,
      value: '25feb68e8651a1e87d13b2a93c080d75e40174800e19388820c27be17009cd66',
    })
  })

  it('hashes an empty string', async () => {
    expect(await tools.hashText('', 'SHA-256')).toEqual({
      ok: true,
      value: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    })
  })

  it('uses an injected digest provider with UTF-8 input and lowercase padded hex output', async () => {
    let receivedAlgorithm: AlgorithmIdentifier | undefined
    let receivedInput: Uint8Array | undefined
    const provider: CryptoDigestProvider = {
      subtle: {
        async digest(algorithm: AlgorithmIdentifier, data: BufferSource) {
          receivedAlgorithm = algorithm
          receivedInput = new Uint8Array(data as Uint8Array)
          return Uint8Array.of(0, 15, 171, 255).buffer
        },
      } as SubtleCrypto,
    }

    expect(await tools.hashText('é', 'SHA-384', provider)).toEqual({
      ok: true,
      value: '000fabff',
    })
    expect(receivedAlgorithm).toBe('SHA-384')
    expect(receivedInput).toEqual(Uint8Array.of(0xc3, 0xa9))
  })

  it('returns CRYPTO_UNAVAILABLE when global Web Crypto is absent', async () => {
    vi.stubGlobal('crypto', undefined)
    expect(await tools.hashText('abc', 'SHA-256')).toEqual({
      ok: false,
      error: { code: 'CRYPTO_UNAVAILABLE', message: '当前环境不支持 Web Crypto' },
    })
  })

  it('returns CRYPTO_UNAVAILABLE when subtle is absent', async () => {
    vi.stubGlobal('crypto', {})
    expect(await tools.hashText('abc', 'SHA-256')).toEqual({
      ok: false,
      error: { code: 'CRYPTO_UNAVAILABLE', message: '当前环境不支持 Web Crypto' },
    })
  })

  it('maps a throwing global crypto getter to HASH_FAILED', async () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'crypto')
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true,
      get() {
        throw new Error('crypto getter failed')
      },
    })
    try {
      expect(await tools.hashText('abc', 'SHA-256')).toEqual({
        ok: false,
        error: { code: 'HASH_FAILED', message: '哈希计算失败' },
      })
    } finally {
      if (original) Object.defineProperty(globalThis, 'crypto', original)
      else Reflect.deleteProperty(globalThis, 'crypto')
    }
  })

  it('maps a throwing subtle getter to HASH_FAILED', async () => {
    const provider = {
      get subtle() {
        throw new Error('subtle getter failed')
      },
    } as unknown as CryptoDigestProvider
    expect(await tools.hashText('abc', 'SHA-256', provider)).toEqual({
      ok: false,
      error: { code: 'HASH_FAILED', message: '哈希计算失败' },
    })
  })

  it('returns HASH_FAILED when digest rejects', async () => {
    const provider: CryptoDigestProvider = {
      subtle: {
        async digest(_algorithm: AlgorithmIdentifier, _data: BufferSource): Promise<ArrayBuffer> {
          throw new Error('unavailable digest')
        },
      } as SubtleCrypto,
    }
    expect(await tools.hashText('abc', 'SHA-256', provider)).toEqual({
      ok: false,
      error: { code: 'HASH_FAILED', message: '哈希计算失败' },
    })
  })
})
