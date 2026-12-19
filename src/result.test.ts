import { describe, expect, expectTypeOf, it } from 'vitest'
import { err, ok, type Result, type ToolError } from './result.js'

describe('Result constructors', () => {
  it('creates a discriminated success value', () => {
    const result = ok(42)

    expect(result).toEqual({ ok: true, value: 42 })
    if (result.ok) {
      expect(result.value).toBe(42)
    } else {
      throw new Error('ok() must produce a successful result')
    }
  })

  it('creates a discriminated error value and preserves its literal code', () => {
    const result = err('NOT_FOUND', 'Item was not found')

    expect(result).toEqual({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Item was not found' },
    })
    expectTypeOf(result).toEqualTypeOf<Result<never, ToolError<'NOT_FOUND'>>>()
    if (result.ok) {
      throw new Error('err() must produce an error result')
    } else {
      expect(result.error.code).toBe('NOT_FOUND')
    }
  })

  it('exposes readonly result and error fields', () => {
    const success = ok('value')
    const failure = err('INVALID', 'Invalid input')

    expectTypeOf(success).toEqualTypeOf<Result<string, never>>()
    // @ts-expect-error Result fields are readonly
    success.value = 'another value'
    if (failure.ok) {
      throw new Error('err() must produce an error result')
    } else {
      expectTypeOf(failure.error).toEqualTypeOf<ToolError<'INVALID'>>()
      // @ts-expect-error ToolError fields are readonly
      failure.error.message = 'A different message'
    }
  })
})
