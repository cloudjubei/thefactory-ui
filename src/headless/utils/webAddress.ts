const SCHEME = /^([a-z][a-z0-9+.-]*):/i
const PORT_AFTER_HOST = /^\d+(\/|\?|#|$)/
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:|\/|\?|#|$)/i
const WEB_ADDRESS = /^(https?):\/\/([^/?#@\s]+)([/?#].*)?$/i

/**
 * The address a person typed as the browser opens it: http and https only, one with no scheme as
 * https, and localhost as http. `null` for anything else.
 */
export function normalizeAddress(raw: string): string | null {
  const typed = raw.trim()
  if (!typed || /\s/.test(typed)) return null
  const scheme = SCHEME.exec(typed)
  const hasScheme = !!scheme && !PORT_AFTER_HOST.test(typed.slice(scheme[0].length))
  if (hasScheme && !/^https?$/i.test(scheme[1])) return null
  const full = hasScheme ? typed : `${LOCAL_HOST.test(typed) ? 'http' : 'https'}://${typed}`
  const parts = WEB_ADDRESS.exec(full)
  if (!parts) return null
  return `${parts[1].toLowerCase()}://${parts[2].toLowerCase()}${parts[3] || '/'}`
}

/** An address without its scheme: `acme.dev/pricing`. */
export function shortAddress(address: string): string {
  const parts = WEB_ADDRESS.exec(address)
  if (!parts) return address
  const rest = parts[3].startsWith('/?') ? parts[3].slice(1) : parts[3] === '/' ? '' : parts[3]
  return `${parts[2]}${rest}`
}
