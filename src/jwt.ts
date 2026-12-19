import { decodeBase64Bytes } from './base64-internal.js'
import { err, ok, type Result, type ToolError } from './result.js'

export type DecodedJwt = Readonly<{
  header: unknown
  payload: unknown
  signature: string
}>

const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })

export function decodeJwt(
  token: string,
  options: { signatureMode?: 'strict' | 'inspection' } = {},
): Result<
  DecodedJwt,
  ToolError<'INVALID_JWT_STRUCTURE' | 'INVALID_JWT_ENCODING' | 'INVALID_JWT_JSON'>
> {
  const segments = token.split('.')
  if (
    segments.length !== 3 ||
    segments.slice(0, 2).some((segment) => segment.length === 0) ||
    (segments[2] === '' && options.signatureMode !== 'inspection')
  ) {
    return err('INVALID_JWT_STRUCTURE', 'JWT 必须由三段组成')
  }

  const encodedHeader = segments[0]!
  const encodedPayload = segments[1]!
  const signature = segments[2]!
  const headerBytes = decodeBase64Bytes(encodedHeader, 'url')
  const payloadBytes = decodeBase64Bytes(encodedPayload, 'url')
  if (
    headerBytes === null ||
    payloadBytes === null ||
    (options.signatureMode !== 'inspection' && decodeBase64Bytes(signature, 'url') === null)
  ) {
    return err('INVALID_JWT_ENCODING', 'JWT 编码无效')
  }

  let headerText: string
  let payloadText: string
  try {
    const activeDecoder =
      options.signatureMode === 'inspection' ? new TextDecoder('utf-8', { fatal: true }) : decoder
    headerText = activeDecoder.decode(headerBytes)
    payloadText = activeDecoder.decode(payloadBytes)
  } catch (error) {
    if (error instanceof TypeError) {
      return err('INVALID_JWT_ENCODING', 'JWT 编码无效')
    }
    throw error
  }

  let header: unknown
  let payload: unknown
  try {
    header = JSON.parse(headerText)
    payload = JSON.parse(payloadText)
  } catch (error) {
    if (error instanceof SyntaxError) {
      return err('INVALID_JWT_JSON', 'JWT Header 或 Payload 不是有效 JSON')
    }
    throw error
  }

  return ok({ header, payload, signature })
}
