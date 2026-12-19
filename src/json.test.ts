import { describe, expect, it } from 'vitest'
import { formatJson, minifyJson } from './json.js'

describe('formatJson', () => {
  it('formats objects and arrays with the default indentation', () => {
    const result = formatJson('{"items":[1,{"active":true}]}')

    expect(result).toEqual({
      ok: true,
      value: '{\n  "items": [\n    1,\n    {\n      "active": true\n    }\n  ]\n}',
    })
  })

  it('preserves Unicode characters', () => {
    expect(formatJson('{"问候":"你好 🌊"}')).toEqual({
      ok: true,
      value: '{\n  "问候": "你好 🌊"\n}',
    })
  })

  it('supports zero-space indentation', () => {
    expect(formatJson('{"a":[1,2]}', 0)).toEqual({
      ok: true,
      value: '{"a":[1,2]}',
    })
  })

  it('supports ten-space indentation', () => {
    expect(formatJson('{"a":1}', 10)).toEqual({
      ok: true,
      value: '{\n          "a": 1\n}',
    })
  })

  it('returns a typed error for invalid JSON', () => {
    expect(formatJson('{broken')).toEqual({
      ok: false,
      error: { code: 'INVALID_JSON', message: 'JSON 格式无效' },
    })
  })

  it.each([-1, 11, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid indentation %s',
    (indent) => {
      expect(formatJson('{}', indent)).toEqual({
        ok: false,
        error: {
          code: 'INVALID_INDENT',
          message: '缩进必须是 0 到 10 之间的整数',
        },
      })
    },
  )
})

describe('minifyJson', () => {
  it('removes formatting whitespace from objects and arrays', () => {
    expect(minifyJson(' { "items" : [ 1, 2 ] } ')).toEqual({
      ok: true,
      value: '{"items":[1,2]}',
    })
  })

  it('preserves Unicode characters', () => {
    expect(minifyJson('{ "问候" : "你好 🌊" }')).toEqual({
      ok: true,
      value: '{"问候":"你好 🌊"}',
    })
  })

  it('returns a typed error for invalid JSON', () => {
    expect(minifyJson('{broken')).toEqual({
      ok: false,
      error: { code: 'INVALID_JSON', message: 'JSON 格式无效' },
    })
  })
})
