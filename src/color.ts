import { err, ok, type Result } from './result.js'

export interface ColorValues {
  hex: string
  rgb: string
  hsl: string
}
type Channels = [number, number, number]

function fromHsl(h: number, s: number, l: number): Channels {
  const chroma = (1 - Math.abs(2 * l - 1)) * s
  const secondary = chroma * (1 - Math.abs(((h / 60) % 2) - 1))
  const base: Channels =
    h < 60
      ? [chroma, secondary, 0]
      : h < 120
        ? [secondary, chroma, 0]
        : h < 180
          ? [0, chroma, secondary]
          : h < 240
            ? [0, secondary, chroma]
            : h < 300
              ? [secondary, 0, chroma]
              : [chroma, 0, secondary]
  const offset = l - chroma / 2
  return base.map((part) => Math.round((part + offset) * 255)) as Channels
}

function toHsl([r, g, b]: Channels): string {
  const red = r / 255
  const green = g / 255
  const blue = b / 255
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min
  const lightness = (max + min) / 2
  let hue = 0
  if (delta) {
    if (max === red) hue = ((green - blue) / delta) % 6
    else if (max === green) hue = (blue - red) / delta + 2
    else hue = (red - green) / delta + 4
    hue = (hue * 60 + 360) % 360
  }
  const saturation = delta ? delta / (1 - Math.abs(2 * lightness - 1)) : 0
  return `hsl(${Math.round(hue)}, ${Math.round(saturation * 100)}%, ${Math.round(lightness * 100)}%)`
}

export function convertColor(input: string): Result<ColorValues> {
  const value = input.trim()
  let channels: Channels
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(value)
  const rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(value)
  const hsl = /^hsl\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%\s*\)$/i.exec(
    value,
  )
  if (hex?.[1]) {
    const digits = hex[1]
    const expanded = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits
    channels = [
      parseInt(expanded.slice(0, 2), 16),
      parseInt(expanded.slice(2, 4), 16),
      parseInt(expanded.slice(4, 6), 16),
    ]
  } else if (rgb) {
    const red = Number(rgb[1])
    const green = Number(rgb[2])
    const blue = Number(rgb[3])
    channels = [red, green, blue]
    if (channels.some((part) => part > 255)) return err('RGB_OUT_OF_RANGE', 'RGB 数值须在 0 到 255 之间')
  } else if (hsl) {
    const h = Number(hsl[1])
    const s = Number(hsl[2])
    const l = Number(hsl[3])
    if (h > 360 || s > 100 || l > 100) return err('HSL_OUT_OF_RANGE', 'HSL 色相须在 0 到 360，百分比须在 0 到 100')
    channels = fromHsl(h === 360 ? 0 : h, s / 100, l / 100)
  } else return err('INVALID_COLOR', '请输入 HEX、rgb(...) 或 hsl(...) 颜色')
  return ok({
    hex: `#${channels
      .map((part) => part.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()}`,
    rgb: `rgb(${channels.join(', ')})`,
    hsl: toHsl(channels),
  })
}
