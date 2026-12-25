// Pull a human-readable error message out of a failed backend call. Walks
// the unknown thrown by SDK calls so the lift doesn't take a hard dep on
// `axios` types — both web's hey-api client and any other transport that
// rejects with `{ response: { status, data: { error } } }` work the same.

interface AxiosLikeError {
  isAxiosError?: boolean
  code?: string
  response?: {
    status?: number
    data?: { error?: unknown } & Record<string, unknown>
  }
}

function asAxiosLike(err: unknown): AxiosLikeError | null {
  if (!err || typeof err !== 'object') return null
  if (!('isAxiosError' in err)) return null
  return err as AxiosLikeError
}

/** The HTTP status a failed backend call answered with, or `undefined` when there was none. */
export function errorStatus(err: unknown): number | undefined {
  return asAxiosLike(err)?.response?.status
}

/** A field of the body a failed backend call answered with, beside its `error`. */
export function errorBodyField(err: unknown, field: string): unknown {
  return asAxiosLike(err)?.response?.data?.[field]
}

/** Whether a backend call failed because it ran out of time. */
export function isTimedOut(err: unknown): boolean {
  const ax = asAxiosLike(err)
  if (!ax) return false
  return ax.code === 'ECONNABORTED' || ax.code === 'ETIMEDOUT' || ax.response?.status === 408
}

const said = (text: unknown): string => (typeof text === 'string' ? text.trim() : '')

const SCHEMA_REFUSAL_CODE = 'FST_ERR_VALIDATION'

/**
 * What a refusal says. A route answers with its own sentence in `error`. A
 * request refused before its route, by a schema say, names only the status there:
 * what was wrong is in `message`, where the route's answer let it through, else
 * `fallback` says it better than “Bad Request”.
 */
function refusalText(data: Record<string, unknown> | undefined, fallback: string): string {
  const isBeforeRoute = typeof data?.statusCode === 'number' || data?.code === SCHEMA_REFUSAL_CODE
  return isBeforeRoute ? said(data?.message) || fallback : said(data?.error)
}

export function extractErrorMessage(err: unknown, fallback: string): string {
  const ax = asAxiosLike(err)
  if (ax) {
    const fromBody = refusalText(ax.response?.data, fallback)
    if (fromBody) return fromBody
    const status = ax.response?.status
    if (status === 401)
      return 'Not authorized. Check the backend bearer token in Developer settings.'
    if (status === 403) return 'Forbidden: the backend rejected this request.'
    if (status === 404) return 'Not found on the backend.'
    if (status === 408 || ax.code === 'ECONNABORTED') return 'The backend took too long to respond.'
    if (status === 502 || status === 503 || status === 504) {
      return 'The backend is temporarily unavailable. Try again in a moment.'
    }
    if (!ax.response) {
      return 'Could not reach the backend. Check that it is running and reachable.'
    }
  }
  if (err instanceof Error && err.message && err.message.trim().length > 0) return err.message
  if (typeof err === 'string' && err.length > 0) return err
  return fallback
}
