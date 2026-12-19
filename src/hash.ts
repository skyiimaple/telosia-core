import { err, ok, type Result, type ToolError } from './result.js'

export type HashAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'
export type CryptoDigestProvider = Pick<Crypto, 'subtle'>

export async function hashText(
  input: string,
  algorithm: HashAlgorithm,
  cryptoProvider?: CryptoDigestProvider,
): Promise<Result<string, ToolError<'CRYPTO_UNAVAILABLE' | 'HASH_FAILED'>>> {
  try {
    const subtle = (cryptoProvider ?? globalThis.crypto)?.subtle
    if (!subtle) {
      return err('CRYPTO_UNAVAILABLE', '当前环境不支持 Web Crypto')
    }

    const digest = await subtle.digest(algorithm, new TextEncoder().encode(input))
    const hex = Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
    return ok(hex)
  } catch {
    return err('HASH_FAILED', '哈希计算失败')
  }
}

export async function hmacHex(
  key: string,
  message: string,
  algorithm: 'SHA-256' | 'SHA-384' | 'SHA-512',
) {
  if (!key) throw new Error('请输入密钥')
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(key),
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign'],
  )
  const digest = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(message))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

