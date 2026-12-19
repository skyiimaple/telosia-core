import { err, ok, type Result } from './result.js'

export type Delimiter = ',' | '\t'

function parseRows(input: string, delimiter: Delimiter): Result<string[][]> {
  if (!input.trim()) return err('EMPTY_DELIMITED', '请输入 CSV 或 TSV 内容')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  let afterQuote = false
  let atStart = true
  for (let index = 0; index < input.length; index++) {
    const char = input[index]
    if (quoted) {
      if (char === '"' && input[index + 1] === '"') {
        field += '"'
        index++
      } else if (char === '"') {
        quoted = false
        afterQuote = true
      } else field += char
      continue
    }
    if (char === '"' && atStart) {
      quoted = true
      atStart = false
    } else if (char === delimiter || char === '\n' || char === '\r') {
      row.push(field)
      field = ''
      atStart = true
      afterQuote = false
      if (char !== delimiter) {
        rows.push(row)
        row = []
        if (char === '\r' && input[index + 1] === '\n') index++
      }
    } else if (afterQuote || char === '"') {
      return err('INVALID_DELIMITED_QUOTE', '引号格式无效：引号只能包裹完整单元格')
    } else {
      field += char
      atStart = false
    }
  }
  if (quoted) return err('UNCLOSED_QUOTE', '引号未闭合')
  if (row.length || field || !/[\r\n]$/.test(input)) {
    row.push(field)
    rows.push(row)
  }
  return ok(rows)
}

export function delimitedToJson(input: string, delimiter: Delimiter): Result<string> {
  const parsed = parseRows(input, delimiter)
  if (!parsed.ok) return parsed
  const [header, ...rows] = parsed.value
  if (!header?.length || header.some((name) => !name.trim())) return err('EMPTY_HEADER', '表头不能为空')
  if (new Set(header).size !== header.length) return err('DUPLICATE_HEADER', '表头不能重复')
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index]
    if (!row || row.length !== header.length)
      return err('CSV_FAILED', `第 ${index + 2} 行列数与表头不一致`)
  }
  return ok(
    JSON.stringify(
      rows.map((row) => Object.fromEntries(header.map((name, index) => [name, row[index]]))),
      null,
      2,
    ),
  )
}

function escapeCell(value: string, delimiter: Delimiter): string {
  return value.includes(delimiter) || /["\r\n]/.test(value)
    ? `"${value.replaceAll('"', '""')}"`
    : value
}

export function jsonToDelimited(input: string, delimiter: Delimiter): Result<string> {
  let parsed: unknown
  try {
    parsed = JSON.parse(input)
  } catch {
    return err('INVALID_JSON', 'JSON 格式无效')
  }
  if (
    !Array.isArray(parsed) ||
    !parsed.length ||
    parsed.some((row) => !row || typeof row !== 'object' || Array.isArray(row))
  )
    return err('INVALID_JSON_OBJECT_ARRAY', '请输入非空的 JSON 对象数组')
  const records = parsed as Record<string, unknown>[]
  const columns = [...new Set(records.flatMap((row) => Object.keys(row)))]
  if (!columns.length) return err('EMPTY_OBJECT_FIELDS', '对象至少需要一个字段')
  const lines = [columns.map((name) => escapeCell(name, delimiter)).join(delimiter)]
  for (const row of records) {
    const values: string[] = []
    for (const column of columns) {
      const value = row[column]
      if (value !== null && value !== undefined && typeof value === 'object')
        return err('CSV_FAILED', `字段 ${column} 包含嵌套值，无法转换为单元格`)
      values.push(escapeCell(value == null ? '' : String(value), delimiter))
    }
    lines.push(values.join(delimiter))
  }
  return ok(lines.join('\r\n'))
}
