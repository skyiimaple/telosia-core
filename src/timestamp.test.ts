import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  parseDateTime,
  parseTimestamp,
  type TimestampResult,
  type TimestampUnit,
} from './timestamp.js'
import type { Result, ToolError } from './result.js'

const invalidTimestamp = {
  ok: false,
  error: { code: 'INVALID_TIMESTAMP', message: '时间戳必须是有限数字' },
}
const invalidDateTime = {
  ok: false,
  error: { code: 'INVALID_DATE_TIME', message: '日期时间格式无效' },
}
const outOfRange = {
  ok: false,
  error: { code: 'TIMESTAMP_OUT_OF_RANGE', message: '日期时间超出 JavaScript Date 范围' },
}

describe('parseTimestamp', () => {
  it('converts epoch seconds to all three UTC representations', () => {
    const result = parseTimestamp('0', 'seconds')

    expect(result).toEqual({
      ok: true,
      value: { iso: '1970-01-01T00:00:00.000Z', seconds: 0, milliseconds: 0 },
    })
    expectTypeOf(result).toEqualTypeOf<
      Result<TimestampResult, ToolError<'INVALID_TIMESTAMP' | 'TIMESTAMP_OUT_OF_RANGE'>>
    >()
    expectTypeOf<TimestampUnit>().toEqualTypeOf<'seconds' | 'milliseconds'>()
  })

  it('converts numeric epoch milliseconds without rescaling', () => {
    expect(parseTimestamp(1_000, 'milliseconds')).toEqual({
      ok: true,
      value: { iso: '1970-01-01T00:00:01.000Z', seconds: 1, milliseconds: 1_000 },
    })
  })

  it('converts negative timestamps before the epoch', () => {
    expect(parseTimestamp(-1, 'seconds')).toEqual({
      ok: true,
      value: { iso: '1969-12-31T23:59:59.000Z', seconds: -1, milliseconds: -1_000 },
    })
  })

  it('accepts fractional seconds and truncates sub-millisecond precision toward zero', () => {
    expect(parseTimestamp('1.2345', 'seconds')).toEqual({
      ok: true,
      value: { iso: '1970-01-01T00:00:01.234Z', seconds: 1.234, milliseconds: 1_234 },
    })
    expect(parseTimestamp('-0.0009', 'seconds')).toEqual({
      ok: true,
      value: { iso: '1970-01-01T00:00:00.000Z', seconds: 0, milliseconds: 0 },
    })
  })

  it('preserves exact milliseconds when decimal seconds produce a floating-point product below an integer', () => {
    expect(parseTimestamp('1.001', 'seconds')).toEqual({
      ok: true,
      value: { iso: '1970-01-01T00:00:01.001Z', seconds: 1.001, milliseconds: 1_001 },
    })
    expect(parseTimestamp('-1.001', 'seconds')).toEqual({
      ok: true,
      value: { iso: '1969-12-31T23:59:58.999Z', seconds: -1.001, milliseconds: -1_001 },
    })
  })

  it('truncates fractional milliseconds toward zero', () => {
    expect(parseTimestamp(-1.9, 'milliseconds')).toEqual({
      ok: true,
      value: { iso: '1969-12-31T23:59:59.999Z', seconds: -0.001, milliseconds: -1 },
    })
  })

  it.each(['', '   ', 'abc', 'Infinity', 'NaN', Number.NaN, Infinity, -Infinity])(
    'rejects empty and non-finite timestamps: %s',
    (input) => {
      expect(parseTimestamp(input, 'seconds')).toEqual(invalidTimestamp)
    },
  )

  it('rejects finite timestamps outside the Date range', () => {
    expect(parseTimestamp(8_640_000_000_000_001, 'milliseconds')).toEqual(outOfRange)
    expect(parseTimestamp(-8_640_000_000_001, 'seconds')).toEqual(outOfRange)
  })

  it('accepts the inclusive Date range boundary', () => {
    expect(parseTimestamp(8_640_000_000_000_000, 'milliseconds')).toEqual({
      ok: true,
      value: {
        iso: '+275760-09-13T00:00:00.000Z',
        seconds: 8_640_000_000_000,
        milliseconds: 8_640_000_000_000_000,
      },
    })
  })
})

describe('parseDateTime', () => {
  it('normalizes an ISO date-time with a timezone offset to UTC', () => {
    const result = parseDateTime('2024-02-29T12:34:56.789+08:00')

    expect(result).toEqual({
      ok: true,
      value: {
        iso: '2024-02-29T04:34:56.789Z',
        seconds: 1_709_181_296.789,
        milliseconds: 1_709_181_296_789,
      },
    })
    expectTypeOf(result).toEqualTypeOf<
      Result<TimestampResult, ToolError<'INVALID_DATE_TIME' | 'TIMESTAMP_OUT_OF_RANGE'>>
    >()
  })

  it.each([
    '',
    '   ',
    'not a date',
    '2024-02-30T00:00:00Z',
    '2023-02-29T00:00:00Z',
    '-000000-01-01T00:00:00Z',
  ])('rejects invalid dates: %s', (input) => {
    expect(parseDateTime(input)).toEqual(invalidDateTime)
  })

  it('distinguishes a valid calendar date outside the Date range', () => {
    expect(parseDateTime('+275761-01-01T00:00:00.000Z')).toEqual(outOfRange)
  })
})
