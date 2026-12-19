# @telosia/core

Pure TypeScript ESM utilities for Node.js 22 or newer and modern browsers. The root entry exports the lightweight canonical APIs and does not import optional parser libraries. Heavier algorithms are available from named subpaths and declare their own runtime dependencies. Hashing and UUID generation use Web Crypto, which generally requires HTTPS or localhost in browsers.

Install with `pnpm add @telosia/core` (or your preferred package manager). Import from the root or from a named subpath:

```ts
import { formatJson, generateUuidV4 } from '@telosia/core'
import { formatSql } from '@telosia/core/sql'
import { encodeBase64Utf8 } from '@telosia/core/base64'

console.log(encodeBase64Utf8('你好')) // 5L2g5aW9

const json = formatJson('{"answer":42}')
if (json.ok) console.log(json.value)
else console.error(json.error.code, json.error.message)

const uuid = generateUuidV4()
if (uuid.ok) console.log(uuid.value)

const sql = formatSql('select 1')
if (sql.ok) console.log(sql.value)
```

## Result and errors

Operations that can fail return `Result<T, ToolError>` (or a promise of one). Check `ok` before reading `value` or `error`. Errors have a stable `code` and a human-readable `message`; use `code` for program logic. `ok(value)` and `err(code, message)` are exported from the root and `@telosia/core/result`.

```ts
import { decodeBase64Utf8 } from '@telosia/core/base64'

const result = decodeBase64Utf8('not base64!')
if (!result.ok && result.error.code === 'INVALID_BASE64') {
  console.error('Please enter valid Base64 text.')
}
```

## Root APIs

| Subpath      | Functions                                                                      | Notes and error codes                                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/result`    | `ok`, `err`                                                                    | Create success or failure results. Exports `Result` and `ToolError` types.                                                                                                                                                                    |
| `/json`      | `formatJson(input, indent = 2)`, `minifyJson(input)`, `diffJson(left, right)`   | Parse and reserialize JSON, or compare two JSON documents. Invalid JSON: `INVALID_JSON`; indent outside integer 0–10: `INVALID_INDENT`.                                                                                                      |
| `/base64`    | `encodeBase64Utf8(input)`, `decodeBase64Utf8(input)`                           | Encode UTF-8 text to standard Base64; decode to UTF-8. Decoder errors: `INVALID_BASE64`, `INVALID_UTF8`.                                                                                                                                      |
| `/jwt`       | `decodeJwt(token)`                                                             | Returns decoded `header`, `payload`, and original `signature`. Errors: `INVALID_JWT_STRUCTURE`, `INVALID_JWT_ENCODING`, `INVALID_JWT_JSON`.                                                                                                   |
| `/hash`      | `hashText(input, algorithm, cryptoProvider?)`, `hmacHex(key, message, algorithm)` | Async lowercase hexadecimal digest or HMAC. Hash algorithms: `SHA-1`, `SHA-256`, `SHA-384`, or `SHA-512`.                                                                                                                                     |
| `/timestamp` | `parseTimestamp(input, unit)`, `parseDateTime(input)`                          | Return UTC ISO text plus seconds and milliseconds. Unit is `seconds` or `milliseconds`; date input is an ISO date or date-time. Errors: `INVALID_TIMESTAMP`, `INVALID_DATE_TIME`, `TIMESTAMP_OUT_OF_RANGE`. Timezone-free date-times use UTC. |
| `/uuid`      | `generateUuidV4(cryptoProvider?)`, `generateUuidBatch(count, cryptoProvider?)`, `generateUlid(now?)` | Secure v4 UUIDs and ULIDs. UUID batch count must be an integer from 1 to 100.                                                                                                                                              |

The functions `formatJson`, `minifyJson`, `encodeBase64Utf8`, `decodeBase64Utf8`, `decodeJwt`, `hashText`, `parseDateTime`, `parseTimestamp`, `generateUuidV4`, and `generateUuidBatch` are also exported from the package root. `diffJson`, `hmacHex`, and `generateUlid` stay on their subpaths.

## Domain subpaths

| Subpath | Purpose |
| ------- | ------- |
| `/yaml` | YAML formatting and YAML/JSON/TOML conversion |
| `/toml` | TOML/JSON/YAML conversion |
| `/csv` | CSV/TSV and JSON conversion |
| `/sql` | SQL formatting |
| `/text` | Case conversion, lists, stats, HTML entities, masking |
| `/regex` | Regular expression matching |
| `/encoding` | URL, radix, binary, and Unicode conversion |
| `/password` | Password and token generation |
| `/crypto` | AES-GCM, TOTP, RSA, bcrypt, and BIP39 helpers |
| `/network` | IPv4, IPv6, MAC, and ephemeral port helpers |
| `/phone` | Phone number inspection |
| `/iban` | IBAN inspection |
| `/user-agent` | User-Agent parsing |
| `/color` | HEX/RGB/HSL conversion |
| `/cron` | Cron expression analysis |
| `/qr` | QR and WiFi payload generation |
| `/docker` | `docker run` to Compose conversion |
| `/http` | MIME type and HTTP status lookup |
| `/math` | Expression evaluation, ETA, percentage |
| `/convert` | Temperature, Roman numerals, chmod |
| `/reference` | NATO, SafeLink, Git/emoji/regex lookup, ASCII art, OG tags |

## JWT safety

`decodeJwt` only decodes Base64url JSON. It does **not** verify the signature, token claims, expiry, issuer, or audience. Treat decoded content as untrusted input. Use a JWT verification library and a trusted key before relying on a token for authentication or authorization.

`decodeJwt(token, { signatureMode: 'inspection' })` permits unsigned or opaque signatures for token-inspection UI. The default remains strict about signature encoding; neither mode authenticates a token.

Browser-only DOM, file, and storage adapters stay in the calling application, not this package.
