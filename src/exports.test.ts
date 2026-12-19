import { describe, expect, it } from 'vitest'
import * as root from './index.js'
import * as result from './result.js'
import * as json from './json.js'
import * as base64 from './base64.js'
import * as jwt from './jwt.js'
import * as hash from './hash.js'
import * as timestamp from './timestamp.js'
import * as uuid from './uuid.js'

describe('public export contract', () => {
  it.each([
    [
      'root',
      root,
      [
        'decodeBase64Utf8',
        'decodeJwt',
        'encodeBase64Utf8',
        'err',
        'formatJson',
        'generateUuidBatch',
        'generateUuidV4',
        'hashText',
        'minifyJson',
        'ok',
        'parseDateTime',
        'parseTimestamp',
      ],
    ],
    ['result', result, ['err', 'ok']],
    ['json', json, ['diffJson', 'formatJson', 'minifyJson']],
    ['base64', base64, ['decodeBase64Utf8', 'encodeBase64Utf8']],
    ['jwt', jwt, ['decodeJwt']],
    ['hash', hash, ['hashText', 'hmacHex']],
    ['timestamp', timestamp, ['parseDateTime', 'parseTimestamp']],
    ['uuid', uuid, ['generateUlid', 'generateUuidBatch', 'generateUuidV4']],
  ] as const)('%s exposes only its intended runtime API', (_name, module, names) => {
    expect(Object.keys(module).sort()).toEqual([...names].sort())
    for (const value of Object.values(module)) {
      expect(value).toBeTypeOf('function')
    }
  })
})
