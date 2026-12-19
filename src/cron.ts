import { CronExpressionParser } from 'cron-parser'
import { err, ok, type Result } from './result.js'
function describeField(value: string, label: string) {
  if (value === '*') return `每${label}`
  if (value.includes('/')) return `${label}按 ${value} 步进`
  if (value.includes(',')) return `${label}为 ${value} 中任一值`
  if (value.includes('-')) return `${label}在 ${value} 范围内`
  return `${label}为 ${value}`
}
export function analyzeCron(
  expression: string,
  from = new Date(),
  count = 5,
): Result<{ description: string; nextRuns: string[] }> {
  const fields = expression.trim().split(/\s+/)
  if (fields.length !== 5) return err('INVALID_CRON_FIELD_COUNT', '标准 Cron 表达式必须恰好包含 5 段')
  const limits = [
    [0, 59],
    [0, 23],
    [1, 31],
    [1, 12],
    [0, 7],
  ] as const
  const labels = ['分钟', '小时', '日期', '月份', '星期']
  for (let index = 0; index < fields.length; index += 1) {
    const field = fields[index]
    const limit = limits[index]
    const label = labels[index]
    if (!field || !limit || !label) return err('INVALID_CRON_FIELD_COUNT', '标准 Cron 表达式必须恰好包含 5 段')
    if (/^\d+$/.test(field)) {
      const value = Number(field)
      const [minimum, maximum] = limit
      if (value < minimum || value > maximum)
        return err('CRON_FAILED', `${label}字段超出允许范围 ${minimum}–${maximum}`)
    }
  }
  try {
    const interval = CronExpressionParser.parse(expression, { currentDate: from })
    const nextRuns = Array.from({ length: count }, () => interval.next().toDate().toISOString())
    return ok({
      description: fields.map((field, index) => describeField(field, labels[index] ?? '')).join('，'),
      nextRuns,
    })
  } catch {
    return err('INVALID_CRON', 'Cron 表达式无效，请检查各字段范围与格式')
  }
}
