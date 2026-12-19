import { err, ok, type Result, type ToolError } from './result.js'

const DATE_LIMIT_MS = 8_640_000_000_000_000
const INVALID_TIMESTAMP_MESSAGE = '时间戳必须是有限数字'
const INVALID_DATE_TIME_MESSAGE = '日期时间格式无效'
const OUT_OF_RANGE_MESSAGE = '日期时间超出 JavaScript Date 范围'
const ISO_DATE_TIME =
  /^([+]\d{6}|-(?!000000)\d{6}|\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|[+-]\d{2}:\d{2})?)?$/

export type TimestampUnit = 'seconds' | 'milliseconds'
export type TimestampResult = Readonly<{
  iso: string
  seconds: number
  milliseconds: number
}>

export function parseTimestamp(
  input: string | number,
  unit: TimestampUnit,
): Result<TimestampResult, ToolError<'INVALID_TIMESTAMP' | 'TIMESTAMP_OUT_OF_RANGE'>> {
  if (typeof input === 'string' && input.trim() === '') {
    return err('INVALID_TIMESTAMP', INVALID_TIMESTAMP_MESSAGE)
  }

  const value = typeof input === 'number' ? input : Number(input.trim())
  if (!Number.isFinite(value)) {
    return err('INVALID_TIMESTAMP', INVALID_TIMESTAMP_MESSAGE)
  }

  const milliseconds = unit === 'seconds' ? secondsToMilliseconds(value) : value
  if (Math.abs(milliseconds) > DATE_LIMIT_MS) {
    return err('TIMESTAMP_OUT_OF_RANGE', OUT_OF_RANGE_MESSAGE)
  }

  return fromMilliseconds(milliseconds)
}

function secondsToMilliseconds(seconds: number): number {
  // Scale the decimal value instead of multiplying binary floats: 1.001 * 1000
  // is 1000.9999999999999, which Date would incorrectly clip to 1000 ms.
  const text = seconds.toString()
  const negative = text.startsWith('-')
  const unsigned = negative ? text.slice(1) : text
  const [mantissa, exponentText] = unsigned.split('e')
  const [whole, fraction = ''] = mantissa!.split('.')
  const digits = BigInt(`${whole}${fraction}`)
  const power = Number(exponentText ?? 0) - fraction.length + 3
  const magnitude = power >= 0 ? digits * 10n ** BigInt(power) : digits / 10n ** BigInt(-power)
  return Number(negative ? -magnitude : magnitude)
}

export function parseDateTime(
  input: string,
): Result<TimestampResult, ToolError<'INVALID_DATE_TIME' | 'TIMESTAMP_OUT_OF_RANGE'>> {
  const match = ISO_DATE_TIME.exec(input.trim())
  if (!match) {
    return err('INVALID_DATE_TIME', INVALID_DATE_TIME_MESSAGE)
  }

  const [, yearText, monthText, dayText, hourText, minuteText, secondText, fractionText, zoneText] =
    match
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const hour = Number(hourText ?? 0)
  const minute = Number(minuteText ?? 0)
  const second = Number(secondText ?? 0)
  const daysInMonth = new Date(Date.UTC(2000, month, 0)).getUTCDate()
  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const validDay = day <= (month === 2 ? (isLeapYear ? 29 : 28) : daysInMonth)
  const offsetHour = zoneText && zoneText !== 'Z' ? Number(zoneText.slice(1, 3)) : 0
  const offsetMinute = zoneText && zoneText !== 'Z' ? Number(zoneText.slice(4, 6)) : 0

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    !validDay ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    offsetHour > 23 ||
    offsetMinute > 59
  ) {
    return err('INVALID_DATE_TIME', INVALID_DATE_TIME_MESSAGE)
  }

  // Date-only strings are UTC by specification; timezone-free date-times are
  // also interpreted as UTC here so results do not depend on the host locale.
  const normalized =
    hourText === undefined
      ? input.trim()
      : `${yearText}-${monthText}-${dayText}T${hourText}:${minuteText}:${secondText ?? '00'}${fractionText === undefined ? '' : `.${fractionText}`}${zoneText ?? 'Z'}`
  const milliseconds = Date.parse(normalized)
  if (Number.isNaN(milliseconds)) {
    return err('TIMESTAMP_OUT_OF_RANGE', OUT_OF_RANGE_MESSAGE)
  }

  return fromMilliseconds(milliseconds)
}

function fromMilliseconds(
  milliseconds: number,
): Result<TimestampResult, ToolError<'TIMESTAMP_OUT_OF_RANGE'>> {
  const date = new Date(milliseconds)
  const clippedMilliseconds = date.getTime()
  if (Number.isNaN(clippedMilliseconds)) {
    return err('TIMESTAMP_OUT_OF_RANGE', OUT_OF_RANGE_MESSAGE)
  }

  return ok({
    iso: date.toISOString(),
    seconds: clippedMilliseconds / 1_000,
    milliseconds: clippedMilliseconds,
  })
}
