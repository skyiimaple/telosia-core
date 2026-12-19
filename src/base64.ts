import { decodeBase64Bytes, encodeBase64Bytes } from './base64-internal.js'
import { err, ok, type Result, type ToolError } from './result.js'

const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })

export function encodeBase64Utf8(input: string): string {
  return encodeBase64Bytes(encoder.encode(input))
}

export function decodeBase64Utf8(
  input: string,
): Result<string, ToolError<'INVALID_BASE64' | 'INVALID_UTF8'>> {
  const bytes = decodeBase64Bytes(input)
  if (bytes === null) {
    return err('INVALID_BASE64', 'Base64 格式无效')
  }

  try {
    return ok(decoder.decode(bytes))
  } catch (error) {
    if (error instanceof TypeError) {
      return err('INVALID_UTF8', 'Base64 内容不是有效的 UTF-8 文本')
    }
    throw error
  }
}
