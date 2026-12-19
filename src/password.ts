import { err, ok, type Result } from './result.js'

export interface PasswordOptions {
  length: number
  lower: boolean
  upper: boolean
  digits: boolean
  symbols: boolean
}

const groups = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}',
}

function secureIndex(size: number): number {
  const range = 0x100000000
  const limit = Math.floor(range / size) * size
  const sample = new Uint32Array(1)
  do {
    crypto.getRandomValues(sample)
  } while ((sample[0] ?? limit) >= limit)
  return (sample[0] ?? 0) % size
}

export function generatePassword(options: PasswordOptions): Result<string> {
  const selected = (Object.keys(groups) as Array<keyof typeof groups>)
    .filter((key) => options[key])
    .map((key) => groups[key])
  if (!selected.length) return err('PASSWORD_CHARSET_REQUIRED', '请至少选择一种字符类别')
  if (!Number.isInteger(options.length) || options.length < 4 || options.length > 128)
    return err('INVALID_PASSWORD_LENGTH', '密码长度须为 4 到 128')
  if (options.length < selected.length) return err('PASSWORD_LENGTH_TOO_SHORT', '密码长度不能少于所选字符类别数')
  if (!globalThis.crypto?.getRandomValues) return err('CRYPTO_UNAVAILABLE', '当前浏览器不支持安全随机源')
  const all = selected.join('')
  const chars = selected.map((group) => group[secureIndex(group.length)])
  while (chars.length < options.length) chars.push(all[secureIndex(all.length)])
  for (let index = chars.length - 1; index > 0; index--) {
    const other = secureIndex(index + 1)
    ;[chars[index], chars[other]] = [chars[other], chars[index]]
  }
  return ok(chars.join(''))
}

export function analyzePassword(input: string): { level: '弱' | '一般' | '强'; feedback: string } {
  if (!input) return { level: '弱', feedback: '输入或生成密码后查看强度。' }
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((pattern) =>
    pattern.test(input),
  ).length
  const common = /password|123456|qwerty|admin|abcdef/i.test(input)
  if (common) return { level: '弱', feedback: '包含常见密码片段，请换用随机密码。' }
  if (input.length >= 16 && classes >= 3)
    return { level: '强', feedback: '长度和字符种类较充分；仍请勿重复用于多个账户。' }
  if (input.length >= 10 && classes >= 2)
    return { level: '一般', feedback: '建议增加长度并混合更多字符类别。' }
  return { level: '弱', feedback: '建议使用至少 16 位、包含多种字符的随机密码。' }
}

export function generateToken(length: number, alphabet: string): string {
  const chars = Array.from(alphabet)
  if (!Number.isInteger(length) || length < 1 || length > 4096)
    throw new Error('令牌长度须为 1 到 4096')
  if (chars.length < 2 || chars.length > 256 || new Set(chars).size !== chars.length)
    throw new Error('字符集须包含 2 到 256 个不重复字符')
  if (!globalThis.crypto?.getRandomValues) throw new Error('当前环境不支持安全随机源')
  const limit = Math.floor(256 / chars.length) * chars.length
  const sample = new Uint8Array(1)
  let output = ''
  while (Array.from(output).length < length) {
    crypto.getRandomValues(sample)
    const byte = sample[0]
    if (byte !== undefined && byte < limit) output += chars[byte % chars.length] ?? ''
  }
  return output
}

export function analyzePasswordStrength(password: string): {
  level: '弱' | '一般' | '强'
  feedback: string
} {
  if (!password) return { level: '弱', feedback: '输入密码后查看估算结果。' }
  if (/password|123456|qwerty|admin|abcdef/i.test(password))
    return { level: '弱', feedback: '包含常见密码片段，建议更换。' }
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((pattern) =>
    pattern.test(password),
  ).length
  if (password.length >= 20 || (password.length >= 16 && classes >= 3))
    return { level: '强', feedback: '长度较充分；请避免重复使用。' }
  if (password.length >= 10 && classes >= 2)
    return { level: '一般', feedback: '建议增加长度，优先使用随机密码。' }
  return { level: '弱', feedback: '建议使用更长的随机密码。' }
}

