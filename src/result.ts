export type ToolError<C extends string = string> = Readonly<{
  code: C
  message: string
}>

export type Result<T, E extends ToolError = ToolError> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E }

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value }
}

export function err<C extends string>(code: C, message: string): Result<never, ToolError<C>> {
  return { ok: false, error: { code, message } }
}
