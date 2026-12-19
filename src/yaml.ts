import { parseDocument } from 'yaml'
import { err, ok, type Result } from './result.js'
import { jsonToToml, jsonToYaml, yamlToJson } from './data-internal.js'

export { jsonToYaml, yamlToJson }

export function yamlToToml(input: string): Result<string> {
  const json = yamlToJson(input)
  return json.ok ? jsonToToml(json.value) : json
}

export function formatYaml(input: string): Result<string> {
  try {
    const document = parseDocument(input, { intAsBigInt: true, uniqueKeys: true })
    if (document.errors.length) return err('INVALID_YAML', 'YAML 格式无效')
    return ok(document.toString({ indent: 2, lineWidth: 0 }).trimEnd())
  } catch {
    return err('INVALID_YAML', 'YAML 格式无效')
  }
}
