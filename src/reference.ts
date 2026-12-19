import { encodeHtmlEntities, type RegexCheatsheetEntry } from './text.js'

const NATO_WORDS = [
  'Alpha',
  'Bravo',
  'Charlie',
  'Delta',
  'Echo',
  'Foxtrot',
  'Golf',
  'Hotel',
  'India',
  'Juliett',
  'Kilo',
  'Lima',
  'Mike',
  'November',
  'Oscar',
  'Papa',
  'Quebec',
  'Romeo',
  'Sierra',
  'Tango',
  'Uniform',
  'Victor',
  'Whiskey',
  'X-ray',
  'Yankee',
  'Zulu',
] as const

const natoToLetter = new Map(
  NATO_WORDS.map((word, index) => [word.toLowerCase(), String.fromCharCode(65 + index)]),
)
const natoPattern = new RegExp(
  `\\b(?:${NATO_WORDS.join('|')})(?:\\s+(?:${NATO_WORDS.join('|')}))*\\b`,
  'gi',
)

export function toNatoAlphabet(input: string): string {
  return input.replace(/[A-Za-z]+/g, (word) =>
    [...word].map((letter) => NATO_WORDS[letter.toUpperCase().charCodeAt(0) - 65]).join(' '),
  )
}

export function fromNatoAlphabet(input: string): string {
  return input.replace(natoPattern, (phrase) =>
    phrase
      .split(/\s+/)
      .map((word) => natoToLetter.get(word.toLowerCase()))
      .join(''),
  )
}

export function decodeOutlookSafeLink(input: string): string {
  let wrapper: URL
  try {
    const source = input.trim()
    if (/%(?![\da-f]{2})/i.test(source)) throw new Error('invalid encoding')
    wrapper = new URL(source)
  } catch {
    throw new Error('请输入有效的 Outlook SafeLink URL。')
  }
  if (
    wrapper.protocol !== 'https:' ||
    !/^[a-z\d-]+\.safelinks\.protection\.outlook\.com$/i.test(wrapper.hostname) ||
    wrapper.username ||
    wrapper.password ||
    wrapper.searchParams.getAll('url').length !== 1
  )
    throw new Error('请输入包含单个 url 参数的 Outlook SafeLink。')

  const targetText = wrapper.searchParams.get('url') ?? ''
  let target: URL
  try {
    if (/%(?![\da-f]{2})/i.test(targetText)) throw new Error('invalid encoding')
    target = new URL(targetText)
  } catch {
    throw new Error('SafeLink 中的目标 URL 无效。')
  }
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) {
    throw new Error('目标 URL 必须是无凭据的 HTTP 或 HTTPS 链接。')
  }
  return target.href
}

export type GitCommand = { command: string; description: string }

export const COMMON_GIT_COMMANDS: GitCommand[] = [
  { command: 'git status', description: '查看工作区与暂存区状态' },
  { command: 'git diff', description: '查看尚未暂存的改动' },
  { command: 'git diff --staged', description: '查看已暂存的改动' },
  { command: 'git add <path>', description: '暂存指定文件或目录' },
  { command: 'git commit -m "message"', description: '提交已暂存的改动' },
  { command: 'git log --oneline', description: '简要查看提交历史' },
  { command: 'git branch', description: '列出本地分支' },
  { command: 'git switch <branch>', description: '切换到已有分支' },
  { command: 'git switch -c <branch>', description: '创建并切换分支' },
  { command: 'git fetch', description: '获取远端更新' },
  { command: 'git pull', description: '拉取并整合远端更新' },
  { command: 'git push', description: '推送本地提交' },
]

export function findGitCommands(query: string): GitCommand[] {
  const term = query.trim().toLowerCase()
  return term
    ? COMMON_GIT_COMMANDS.filter((item) =>
        `${item.command} ${item.description}`.toLowerCase().includes(term),
      )
    : COMMON_GIT_COMMANDS
}

export type CommonEmoji = { emoji: string; name: string; keywords: string }

export const COMMON_EMOJIS: CommonEmoji[] = [
  { emoji: '😀', name: 'smile', keywords: '笑脸 开心 微笑' },
  { emoji: '😂', name: 'joy', keywords: '笑哭 大笑 开心' },
  { emoji: '🥹', name: 'holding back tears', keywords: '感动 泪目' },
  { emoji: '😍', name: 'heart eyes', keywords: '喜欢 爱' },
  { emoji: '❤️', name: 'red heart', keywords: '爱心 红心 喜欢' },
  { emoji: '👍', name: 'thumbs up', keywords: '点赞 赞 好' },
  { emoji: '👏', name: 'clap', keywords: '鼓掌 喝彩' },
  { emoji: '🙏', name: 'thanks', keywords: '感谢 谢谢 祈祷' },
  { emoji: '🎉', name: 'party', keywords: '庆祝 派对' },
  { emoji: '🔥', name: 'fire', keywords: '火 热门' },
  { emoji: '✨', name: 'sparkles', keywords: '闪光 魔法' },
  { emoji: '🚀', name: 'rocket', keywords: '火箭 发射' },
  { emoji: '✅', name: 'check', keywords: '完成 正确 勾选' },
  { emoji: '❌', name: 'cross', keywords: '错误 取消' },
  { emoji: '⚠️', name: 'warning', keywords: '警告 注意' },
  { emoji: '💡', name: 'idea', keywords: '想法 灵感' },
  { emoji: '🐛', name: 'bug', keywords: '虫 漏洞' },
  { emoji: '🐱', name: 'cat', keywords: '猫 动物' },
  { emoji: '🌍', name: 'earth', keywords: '地球 世界' },
  { emoji: '☕', name: 'coffee', keywords: '咖啡 饮料' },
]

export function findCommonEmojis(query: string): CommonEmoji[] {
  const term = query.trim().toLowerCase()
  return term
    ? COMMON_EMOJIS.filter((item) =>
        `${item.emoji} ${item.name} ${item.keywords}`.toLowerCase().includes(term),
      )
    : COMMON_EMOJIS
}

export function basicAuthHeader(username: string, password: string) {
  if (username.includes(':')) throw new Error('用户名不能包含冒号')
  const bytes = new TextEncoder().encode(`${username}:${password}`)
  return `Basic ${btoa([...bytes].map((byte) => String.fromCharCode(byte)).join(''))}`
}


const FONT: Record<string, string[]> = {
  A: [' # ', '# #', '###', '# #', '# #'],
  B: ['## ', '# #', '## ', '# #', '## '],
  C: [' ##', '#  ', '#  ', '#  ', ' ##'],
  D: ['## ', '# #', '# #', '# #', '## '],
  E: ['###', '#  ', '## ', '#  ', '###'],
  F: ['###', '#  ', '## ', '#  ', '#  '],
  G: [' ##', '#  ', '# #', '# #', ' ##'],
  H: ['# #', '# #', '###', '# #', '# #'],
  I: ['###', ' # ', ' # ', ' # ', '###'],
  J: ['  #', '  #', '  #', '# #', ' # '],
  K: ['# #', '## ', '#  ', '## ', '# #'],
  L: ['#  ', '#  ', '#  ', '#  ', '###'],
  M: ['# #', '###', '###', '# #', '# #'],
  N: ['# #', '###', '###', '###', '# #'],
  O: [' # ', '# #', '# #', '# #', ' # '],
  P: ['## ', '# #', '## ', '#  ', '#  '],
  Q: [' # ', '# #', '# #', ' ##', '  #'],
  R: ['## ', '# #', '## ', '## ', '# #'],
  S: [' ##', '#  ', ' # ', '  #', '## '],
  T: ['###', ' # ', ' # ', ' # ', ' # '],
  U: ['# #', '# #', '# #', '# #', '###'],
  V: ['# #', '# #', '# #', '# #', ' # '],
  W: ['# #', '# #', '###', '###', '# #'],
  X: ['# #', '# #', ' # ', '# #', '# #'],
  Y: ['# #', '# #', ' # ', ' # ', ' # '],
  Z: ['###', '  #', ' # ', '#  ', '###'],
  '0': ['###', '# #', '# #', '# #', '###'],
  '1': [' # ', '## ', ' # ', ' # ', '###'],
  '2': ['## ', '  #', ' # ', '#  ', '###'],
  '3': ['## ', '  #', ' # ', '  #', '## '],
  '4': ['# #', '# #', '###', '  #', '  #'],
  '5': ['###', '#  ', '## ', '  #', '## '],
  '6': [' ##', '#  ', '## ', '# #', ' # '],
  '7': ['###', '  #', ' # ', ' # ', ' # '],
  '8': [' # ', '# #', ' # ', '# #', ' # '],
  '9': [' # ', '# #', ' ##', '  #', '## '],
  ' ': ['   ', '   ', '   ', '   ', '   '],
}

export function drawAsciiText(input: string): string {
  if (!input) return ''
  const characters = Array.from(input.toUpperCase())
  const unsupported = characters.find((character) => !FONT[character])
  if (unsupported) throw new Error(`不支持字符：${unsupported}；仅支持英文字母、数字和空格`)
  return Array.from({ length: 5 }, (_, row) =>
    characters.map((character) => FONT[character]?.[row] ?? '').join(' '),
  ).join('\n')
}

const regexEntries: RegexCheatsheetEntry[] = [
  { syntax: '.', name: '任意字符', description: '匹配除换行外的单个字符；s 标志下也匹配换行。' },
  { syntax: '^', name: '开头锚点', description: '匹配输入开头；m 标志下也匹配每行开头。' },
  { syntax: '$', name: '结尾锚点', description: '匹配输入结尾；m 标志下也匹配每行结尾。' },
  { syntax: '\\d', name: '数字字符', description: '匹配 ASCII 数字，等价于 [0-9]。' },
  { syntax: '\\w', name: '单词字符', description: '匹配 ASCII 字母、数字或下划线。' },
  { syntax: '\\s', name: '空白字符', description: '匹配空格、制表符或换行等空白字符。' },
  { syntax: '\\b', name: '单词边界', description: '匹配单词字符与非单词字符之间的位置。' },
  { syntax: '[abc]', name: '字符类', description: '匹配方括号内的一个字符。' },
  { syntax: '[^abc]', name: '否定字符类', description: '匹配方括号内字符以外的一个字符。' },
  { syntax: '*', name: '零次或多次量词', description: '前一项出现零次或多次。' },
  { syntax: '+', name: '一次或多次量词', description: '前一项出现一次或多次。' },
  { syntax: '?', name: '可选量词', description: '前一项出现零次或一次；跟在量词后可改为非贪婪。' },
  { syntax: '{n,m}', name: '范围量词', description: '前一项出现至少 n 次、至多 m 次。' },
  { syntax: '(abc)', name: '捕获组', description: '匹配并捕获组内内容。' },
  { syntax: '(?:abc)', name: '非捕获组', description: '分组但不创建捕获结果。' },
  { syntax: 'a|b', name: '或', description: '匹配左侧或右侧表达式。' },
  { syntax: '(?=...)', name: '正向前瞻', description: '要求后续内容匹配，但不消耗字符。' },
  { syntax: '(?!...)', name: '负向前瞻', description: '要求后续内容不匹配。' },
  { syntax: '(?<=...)', name: '正向后顾', description: '要求前方内容匹配，但不消耗字符。' },
  { syntax: '\\p{L}', name: 'Unicode 属性', description: 'u 或 v 标志下匹配 Unicode 字母。' },
  {
    syntax: '/.../gi',
    name: '常用标志',
    description: 'g 全局、i 忽略大小写；其他常见标志有 m、s、u、v、y、d。',
  },
]

export function searchRegexCheatsheet(query: string): RegexCheatsheetEntry[] {
  const needle = query.trim().toLocaleLowerCase()
  if (!needle) return regexEntries
  return regexEntries.filter(({ syntax, name, description }) =>
    `${syntax} ${name} ${description}`.toLocaleLowerCase().includes(needle),
  )
}

export function generateOgTags(input: {
  title: string
  description: string
  url: string
  image?: string
}) {
  const entries = [
    ['og:title', input.title],
    ['og:description', input.description],
    ['og:url', input.url],
    ['og:image', input.image ?? ''],
  ]
  return entries
    .filter((entry) => Boolean(entry[1]?.trim()))
    .map(
      ([property, value]) =>
        `<meta property="${property}" content="${encodeHtmlEntities(value ?? '')}">`,
    )
    .join('\n')
}

export function generateSvgPlaceholder(
  width: number,
  height: number,
  color: string,
  label: string,
) {
  if (![width, height].every((value) => Number.isInteger(value) && value >= 1 && value <= 4096)) {
    throw new Error('尺寸须为 1 到 4096 的整数')
  }
  if (!/^#[\da-fA-F]{6}$/.test(color)) throw new Error('颜色须为六位 HEX 格式')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${color}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="20">${encodeHtmlEntities(label)}</text></svg>`
}

