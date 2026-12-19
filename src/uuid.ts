import { err, ok, type Result, type ToolError } from './result.js'

export type RandomProvider = Pick<Crypto, 'getRandomValues'> & Partial<Pick<Crypto, 'randomUUID'>>

export function generateUuidV4(
  cryptoProvider?: RandomProvider,
): Result<string, ToolError<'CRYPTO_UNAVAILABLE' | 'UUID_GENERATION_FAILED'>> {
  try {
    const provider = cryptoProvider ?? globalThis.crypto
    if (!provider) {
      return err('CRYPTO_UNAVAILABLE', '当前环境不支持 Web Crypto')
    }

    if (typeof provider.randomUUID === 'function') {
      return ok(provider.randomUUID())
    }

    if (typeof provider.getRandomValues !== 'function') {
      return err('CRYPTO_UNAVAILABLE', '当前环境不支持 Web Crypto')
    }

    const bytes = new Uint8Array(16)
    provider.getRandomValues(bytes)
    bytes[6] = (bytes[6]! & 0x0f) | 0x40
    bytes[8] = (bytes[8]! & 0x3f) | 0x80

    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
    return ok(
      `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`,
    )
  } catch {
    return err('UUID_GENERATION_FAILED', 'UUID 生成失败')
  }
}

export function generateUuidBatch(
  count: number,
  cryptoProvider?: RandomProvider,
): Result<
  readonly string[],
  ToolError<'INVALID_UUID_COUNT' | 'CRYPTO_UNAVAILABLE' | 'UUID_GENERATION_FAILED'>
> {
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    return err('INVALID_UUID_COUNT', '生成数量必须是 1 到 100 之间的整数')
  }

  const values: string[] = []
  for (let index = 0; index < count; index++) {
    const result = generateUuidV4(cryptoProvider)
    if (!result.ok) return result
    values.push(result.value)
  }
  return ok(values)
}

const crockford = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

export function generateUlid(now = Date.now()) {
  if (!Number.isSafeInteger(now) || now < 0 || now > 0xffffffffffff) {
    throw new Error('时间超出 ULID 支持范围')
  }
  const random = crypto.getRandomValues(new Uint8Array(10))
  let randomBits = 0n
  for (const byte of random) randomBits = (randomBits << 8n) | BigInt(byte)
  let value = (BigInt(now) << 80n) | randomBits
  let output = ''
  for (let index = 0; index < 26; index++) {
    output = `${crockford[Number(value & 31n)] ?? ''}${output}`
    value >>= 5n
  }
  return output
}

