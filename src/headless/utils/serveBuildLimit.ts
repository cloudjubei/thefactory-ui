import {
  SERVE_BUILD_LIMIT_COPY,
  SERVE_BUILD_LIMIT_DEFAULT_MS,
  SERVE_BUILD_LIMIT_MINUTE_MS,
} from './serveBuildLimitConstants'

/**
 * The limit a blank field gives and where it comes from: the project's serve
 * stack, its main group's (`groupTitle` when known), or the default.
 */
export type ServeBuildLimitInherited = {
  ms: number
  source: 'serveStack' | 'mainGroup' | 'default'
  groupTitle?: string
}

/** The build limit as the serve settings field shows it. */
export type ServeBuildLimitField = {
  /** What the field shows. Empty when the project uses the default and nothing is typed. */
  text: string
  /** The limit a blank field gives, in minutes, shown while the field is empty. */
  placeholder: string
  /** What a blank field gives and where that comes from. */
  hint: string
  /** Why the typed value cannot be saved. */
  error?: string
  /** A save would change the limit the project holds. */
  dirty: boolean
}

const heldMs = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : undefined

/** The minutes a stored millisecond limit shows, without trailing zeros. */
export function serveBuildLimitMinutesText(ms: number): string {
  const minutes = ms / SERVE_BUILD_LIMIT_MINUTE_MS
  if (Number.isInteger(minutes)) return String(minutes)
  return minutes.toFixed(6).replace(/0+$/, '').replace(/\.$/, '')
}

const DEFAULT_INHERITED: ServeBuildLimitInherited = {
  ms: SERVE_BUILD_LIMIT_DEFAULT_MS,
  source: 'default',
}

const INHERITED_SOURCES = new Set<unknown>(['serveStack', 'mainGroup', 'default'])

/**
 * The limit a blank field gives, as the serve settings report it, with the
 * group's id for a main group's. Undefined when the answer has none to read.
 */
export function readServeBuildLimitInherited(
  settings: unknown,
): (Omit<ServeBuildLimitInherited, 'groupTitle'> & { groupId?: string }) | undefined {
  if (!settings || typeof settings !== 'object') return undefined
  const inherited = (settings as { inherited?: unknown }).inherited
  if (!inherited || typeof inherited !== 'object') return undefined
  const { buildTimeoutMs, source, groupId } = inherited as Record<string, unknown>
  const ms = heldMs(buildTimeoutMs)
  if (ms === undefined || !INHERITED_SOURCES.has(source)) return undefined
  return {
    ms,
    source: source as ServeBuildLimitInherited['source'],
    ...(source === 'mainGroup' && typeof groupId === 'string' ? { groupId } : {}),
  }
}

function inheritedHint({ ms, source, groupTitle }: ServeBuildLimitInherited): string {
  const minutes = serveBuildLimitMinutesText(ms)
  if (source === 'serveStack') return SERVE_BUILD_LIMIT_COPY.hintServeStack(minutes)
  if (source === 'mainGroup') return SERVE_BUILD_LIMIT_COPY.hintMainGroup(minutes, groupTitle)
  return SERVE_BUILD_LIMIT_COPY.hint(minutes)
}

/**
 * The build limit a project's serve settings hold, in milliseconds.
 * Anything that is not a positive whole number of milliseconds counts as unset, so the default applies.
 */
export function readServeBuildTimeoutMs(
  settings: { buildTimeoutMs: unknown } | undefined,
): number | undefined {
  return heldMs(settings?.buildTimeoutMs)
}

function parseMinutes(text: string): { ms?: number; error?: string } {
  const trimmed = text.trim()
  if (trimmed === '') return {}
  const value = Number(trimmed)
  const ms = Math.round(value * SERVE_BUILD_LIMIT_MINUTE_MS)
  if (!Number.isFinite(value) || !Number.isSafeInteger(ms) || ms <= 0) {
    return { error: SERVE_BUILD_LIMIT_COPY.invalid }
  }
  return { ms }
}

/**
 * The field for a stored limit and what the person has typed.
 * `typed` left out shows the stored limit, or an empty field when the project sets none.
 * `inherited` is what a blank field gives; left out, the default.
 */
export function serveBuildLimitField(
  storedMs: number | undefined,
  typed: string | undefined,
  inherited: ServeBuildLimitInherited = DEFAULT_INHERITED,
): ServeBuildLimitField {
  const stored = heldMs(storedMs)
  const storedText = stored === undefined ? '' : serveBuildLimitMinutesText(stored)
  const text = typed ?? storedText
  const parsed = parseMinutes(text)
  const next = parsed.error ? undefined : parsed.ms
  const same = next === stored
  return {
    text,
    placeholder: serveBuildLimitMinutesText(inherited.ms),
    hint: inheritedHint(inherited),
    ...(parsed.error ? { error: parsed.error } : {}),
    dirty: !parsed.error && !same,
  }
}

/**
 * The limit a save of the field's text sends: milliseconds, `null` for a blank
 * field so the inherited limit applies, `undefined` when the text is not a limit.
 */
export function serveBuildTimeoutMsToSave(text: string): number | null | undefined {
  const parsed = parseMinutes(text)
  if (parsed.error) return undefined
  return parsed.ms ?? null
}
