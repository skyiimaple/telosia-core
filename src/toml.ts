import { jsonToToml, tomlToJson } from './data-internal.js'
import { jsonToYaml } from './data-internal.js'
import type { Result } from './result.js'

export { jsonToToml, tomlToJson }

export function tomlToYaml(input: string): Result<string> {
  const json = tomlToJson(input)
  return json.ok ? jsonToYaml(json.value) : json
}
