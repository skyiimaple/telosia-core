export type TextCaseMode = 'camel' | 'pascal' | 'snake' | 'kebab' | 'title' | 'upper' | 'lower'
export type ListSort = 'none' | 'asc' | 'desc'

function words(input: string): string[] {
  return input
    .trim()
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z\p{L}])(\d)/gu, '$1 $2')
    .replace(/(\d)([A-Za-z\p{L}])/gu, '$1 $2')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((word) => word.toLocaleLowerCase())
}

const capitalize = (word: string) =>
  word ? `${(word[0] ?? '').toLocaleUpperCase()}${word.slice(1)}` : ''

export function convertTextCase(input: string, mode: TextCaseMode): string {
  const parts = words(input)
  if (mode === 'upper') return parts.join(' ').toLocaleUpperCase()
  if (mode === 'lower') return parts.join(' ')
  if (mode === 'camel')
    return parts.map((word, index) => (index ? capitalize(word) : word)).join('')
  if (mode === 'pascal') return parts.map(capitalize).join('')
  if (mode === 'snake') return parts.join('_')
  if (mode === 'kebab') return parts.join('-')
  return parts.map(capitalize).join(' ')
}

export function processList(
  input: string,
  options: { deduplicate: boolean; sort: ListSort },
): {
  lines: string[]
  output: string
  inputCount: number
  outputCount: number
  duplicateCount: number
  emptyCount: number
} {
  const source = input.split(/\r?\n/)
  const cleaned = source.map((line) => line.trim())
  const emptyCount = cleaned.filter((line) => !line).length
  const nonEmpty = cleaned.filter(Boolean)
  const unique = [...new Set(nonEmpty)]
  const duplicateCount = nonEmpty.length - unique.length
  const lines = options.deduplicate ? unique : [...nonEmpty]
  if (options.sort !== 'none') {
    lines.sort((left, right) => left.localeCompare(right, 'zh-CN', { numeric: true }))
    if (options.sort === 'desc') lines.reverse()
  }
  return {
    lines,
    output: lines.join('\n'),
    inputCount: source.length,
    outputCount: lines.length,
    duplicateCount,
    emptyCount,
  }
}

export function encodeHtmlEntities(input: string) {
  return input.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character] ?? character
  })
}

const namedEntities: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
}

export function decodeHtmlEntities(input: string) {
  return input.replace(/&(#(?:[xX][\da-fA-F]+|\d+)|[a-zA-Z]+);/g, (entity, reference: string) => {
    if (!reference.startsWith('#')) return namedEntities[reference] ?? entity
    const hex = reference[1]?.toLowerCase() === 'x'
    const codePoint = Number.parseInt(reference.slice(hex ? 2 : 1), hex ? 16 : 10)
    return codePoint > 0 && codePoint <= 0x10ffff && !(codePoint >= 0xd800 && codePoint <= 0xdfff)
      ? String.fromCodePoint(codePoint)
      : entity
  })
}

export type TextDiffLine = { kind: 'same' | 'added' | 'removed'; value: string }

export function diffTextLines(before: string, after: string): TextDiffLine[] {
  const left = before.split(/\r?\n/)
  const right = after.split(/\r?\n/)
  if (left.length * right.length > 250_000) {
    throw new Error('文本过长，请将两侧内容各控制在约 500 行以内')
  }
  const lengths = Array.from({ length: left.length + 1 }, () => new Uint16Array(right.length + 1))
  for (let i = left.length - 1; i >= 0; i--) {
    for (let j = right.length - 1; j >= 0; j--) {
      const current = lengths[i]
      const next = lengths[i + 1]
      if (!current || !next) throw new Error('文本差异计算失败')
      current[j] =
        left[i] === right[j] ? (next[j + 1] ?? 0) + 1 : Math.max(next[j] ?? 0, current[j + 1] ?? 0)
    }
  }
  const output: TextDiffLine[] = []
  let i = 0
  let j = 0
  while (i < left.length || j < right.length) {
    if (i < left.length && j < right.length && left[i] === right[j]) {
      output.push({ kind: 'same', value: left[i++] ?? '' })
      j++
    } else if (
      j < right.length &&
      (i === left.length || (lengths[i]?.[j + 1] ?? 0) > (lengths[i + 1]?.[j] ?? 0))
    ) {
      output.push({ kind: 'added', value: right[j++] ?? '' })
    } else {
      output.push({ kind: 'removed', value: left[i++] ?? '' })
    }
  }
  return output
}


export function textStats(input: string) {
  return {
    characters: [...input].length,
    words: input.match(/[\p{L}\p{N}]+/gu)?.length ?? 0,
    lines: input ? input.split(/\r?\n/).length : 0,
    bytes: new TextEncoder().encode(input).length,
  }
}

export function numeronym(input: string) {
  const characters = [...input.trim()]
  return characters.length > 2
    ? `${characters[0]}${characters.length - 2}${characters.at(-1)}`
    : characters.join('')
}

export function slugify(input: string) {
  return input
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
}


export interface RegexCheatsheetEntry {
  syntax: string
  name: string
  description: string
}

const loremParagraphs = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  'Curabitur pretium tincidunt lacus. Nulla gravida orci a odio. Nullam varius, turpis et commodo pharetra, est eros bibendum elit, nec luctus magna felis sollicitudin mauris.',
]

export function generateLoremIpsum(paragraphCount: number): string {
  if (!Number.isInteger(paragraphCount) || paragraphCount < 1 || paragraphCount > 20) {
    throw new Error('段落数量须为 1 至 20 的整数')
  }
  return Array.from(
    { length: paragraphCount },
    (_, index) => loremParagraphs[index % loremParagraphs.length],
  ).join('\n\n')
}

export function maskText(input: string, keepStart: number, keepEnd: number): string {
  if (
    !Number.isSafeInteger(keepStart) ||
    keepStart < 0 ||
    !Number.isSafeInteger(keepEnd) ||
    keepEnd < 0
  ) {
    throw new Error('保留字符数量须为非负整数')
  }
  const characters = Array.from(input)
  const start = Math.min(keepStart, characters.length)
  const end = Math.min(keepEnd, characters.length - start)
  return (
    characters.slice(0, start).join('') +
    '*'.repeat(characters.length - start - end) +
    characters.slice(characters.length - end).join('')
  )
}

export function normalizeEmail(input: string): string {
  const trimmed = input.trim()
  const at = trimmed.indexOf('@')
  if (at < 1 || at === trimmed.length - 1 || trimmed.indexOf('@', at + 1) !== -1) return trimmed
  return `${trimmed.slice(0, at)}@${trimmed.slice(at + 1).toLowerCase()}`
}

