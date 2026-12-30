// Protocol for the App↔Overseer `postMessage` bridge between an embedded
// project app (iframe / `<WebView>`) and the `ProjectAppView` wrapper.
//
// Building an app surface? See docs/ARCHITECTURE.md "Embedded project apps (the
// App view)" — note the REQUIRED asset-freshness convention: `index.html` is
// always fresh (one-time viewToken URL) but stable-named external `app.js`/
// `style.css` can be held STALE by the embedding frame across reloads, so either
// inline them or load them with a per-load cache-bust (the canonical snippet is
// in that doc).

import type { AppDeepLink } from './appDeepLink'

export const BRIDGE_PREFIX = 'overseer:'

export interface BridgeRequest {
  /** Correlation id; omit for fire-and-forget. */
  id?: string
  type: string
  payload?: unknown
}

/** The `overseerBridgeResponse` marker lets the app filter responses from other messages. */
export interface BridgeResponse {
  overseerBridgeResponse: true
  id?: string
  ok: boolean
  result?: unknown
  error?: string
}

export function bridgeMessageName(type: string): string {
  return type.startsWith(BRIDGE_PREFIX) ? type.slice(BRIDGE_PREFIX.length) : type
}

/** What was posted, a JSON string (native WebView) read into its value; `null` for one that is no JSON. */
export function readBridgeData(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

/**
 * Normalize a raw `postMessage` payload into a `BridgeRequest`, or `null` if
 * it isn't an `overseer:`-prefixed message. Accepts a JSON string (native
 * WebView) or an object (web iframe).
 */
export function parseBridgeMessage(raw: unknown): BridgeRequest | null {
  const obj = readBridgeData(raw)
  if (typeof obj !== 'object' || obj === null) return null
  const rec = obj as Record<string, unknown>
  if (typeof rec.type !== 'string' || !rec.type.startsWith(BRIDGE_PREFIX)) return null
  const req: BridgeRequest = { type: rec.type }
  if (typeof rec.id === 'string') req.id = rec.id
  if ('payload' in rec) req.payload = rec.payload
  return req
}

/**
 * A host→app PUSH notifying an ALREADY-MOUNTED embedded app of a new deep-link. Fire-and-forget (no `id`) —
 * the app routes it by name and does not reply. Complements the boot-time `nav.current` PULL: that covers a
 * fresh mount, this covers a route change while the app stays mounted (the iframe/WebView does not remount).
 * Same `{view, params}` payload, so the app applies both through one path.
 */
export function buildNavOpenMessage(deepLink: AppDeepLink): BridgeRequest {
  return buildBridgePush('nav.open', deepLink)
}

/** A host→app push: fire-and-forget, no `id`, named `overseer:<name>`. */
export function buildBridgePush(name: string, payload: unknown): BridgeRequest {
  return { type: BRIDGE_PREFIX + name, payload }
}

export function buildBridgeResponse(
  req: BridgeRequest,
  outcome: { result?: unknown } | { error: string },
): BridgeResponse {
  const base: BridgeResponse = { overseerBridgeResponse: true, ok: !('error' in outcome) }
  if (req.id !== undefined) base.id = req.id
  if ('error' in outcome) base.error = outcome.error
  else base.result = outcome.result
  return base
}

/** The origin of a URL, or `null` when it is no URL. Pure. */
export function safeOrigin(url: string): string | null {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}
