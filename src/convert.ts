export type TemperatureScale = 'C' | 'F' | 'K'

export function convertTemperature(value: number, from: TemperatureScale, to: TemperatureScale) {
  if (!Number.isFinite(value)) throw new Error('请输入有效温度')
  const kelvin =
    from === 'K' ? value : from === 'C' ? value + 273.15 : ((value - 32) * 5) / 9 + 273.15
  if (kelvin < -1e-9) throw new Error('温度不能低于绝对零度')
  const result =
    to === 'K' ? kelvin : to === 'C' ? kelvin - 273.15 : ((kelvin - 273.15) * 9) / 5 + 32
  return Number(result.toFixed(10))
}

export function chmodInfo(input: string) {
  const normalized = input.startsWith('0') && input.length === 4 ? input.slice(1) : input
  if (!/^[0-7]{3}$/.test(normalized)) throw new Error('请输入三位八进制权限，例如 755')
  const symbolic = [...normalized]
    .map((digit) => {
      const value = Number(digit)
      return `${value & 4 ? 'r' : '-'}${value & 2 ? 'w' : '-'}${value & 1 ? 'x' : '-'}`
    })
    .join('')
  return { octal: normalized, symbolic }
}

const romanTokens: [number, string][] = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
]

export function integerToRoman(input: number) {
  if (!Number.isInteger(input) || input < 1 || input > 3999) {
    throw new Error('请输入 1 到 3999 之间的整数')
  }
  let remaining = input
  let output = ''
  for (const [value, token] of romanTokens) {
    while (remaining >= value) {
      output += token
      remaining -= value
    }
  }
  return output
}

export function romanToInteger(input: string) {
  const normalized = input.trim().toUpperCase()
  let value = 0
  let rest = normalized
  for (const [amount, token] of romanTokens) {
    while (rest.startsWith(token)) {
      value += amount
      rest = rest.slice(token.length)
    }
  }
  if (!value || integerToRoman(value) !== normalized) throw new Error('请输入规范的罗马数字')
  return value
}

