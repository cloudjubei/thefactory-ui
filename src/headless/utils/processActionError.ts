/**
 * The refusal a run page shows: the nested run's, while its stop is the one
 * shown and answered there, else the page run's own, else its chat's; `null`
 * when nothing was refused. Pure.
 */
export function processActionError(input: {
  nested: { run: unknown; actionError: string | null }
  own: string | null
  chat: string | null | undefined
}): string | null {
  return (input.nested.run ? input.nested.actionError : null) ?? input.own ?? input.chat ?? null
}
