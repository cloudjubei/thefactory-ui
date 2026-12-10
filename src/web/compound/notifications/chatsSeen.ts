/**
 * `localStorage`-backed adapter around the headless `ChatsSeenMap`. Same
 * read-state map every per-device app needs (web + desktop renderer) —
 * mobile has its own MMKV-backed peer that mirrors this surface.
 *
 * Two-layer surface:
 *  - `readChatsSeen()` / `writeChatsSeen()` are imperative APIs that hit
 *    `localStorage` directly. Tests, scripts, and one-off callers use them.
 *  - `useChatsSeen()` is the React hook layer backed by
 *    `useSyncExternalStore` + an in-memory snapshot that is re-read whenever
 *    the stored value differs from the one it was parsed from, so a write that
 *    skipped this module (a project rename moving the map) shows on the next
 *    render. Same-tab writes notify subscribers via `queueMicrotask` (storage
 *    events don't fire in the originating document); cross-tab writes notify
 *    via the `storage` event.
 *
 * Pure helpers (`isChatUnread`, `markSeen`) live in
 * `thefactory-ui/headless` — this file is the browser binding only.
 */

import { useSyncExternalStore } from 'react'
import type { ChatsSeenMap } from '../../../headless/utils/chatRowStatus'
import { CHATS_SEEN_STORAGE_KEY as STORAGE_KEY } from '../../../headless/utils/projectStorageKeysConstants'

export type { ChatsSeenMap }

const EVT_KEY = 'thefactory.chatsSeen:changed'

export const CHATS_SEEN_EVENT = EVT_KEY

export function readChatsSeen(): ChatsSeenMap {
  return parseChatsSeen(readRaw())
}

export function writeChatsSeen(next: ChatsSeenMap): void {
  const raw = JSON.stringify(next)
  try {
    window.localStorage.setItem(STORAGE_KEY, raw)
    snapshotRaw = raw
  } catch {
    snapshotRaw = readRaw()
  }
  snapshot = next
  queueMicrotask(notify)
  try {
    window.dispatchEvent(new CustomEvent(EVT_KEY))
  } catch {
    /* unavailable */
  }
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function parseChatsSeen(raw: string | null): ChatsSeenMap {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return parsed as ChatsSeenMap
  } catch {
    return {}
  }
}

let snapshotRaw: string | null = null
let snapshot: ChatsSeenMap = {}
const listeners = new Set<() => void>()

function notify() {
  for (const l of listeners) l()
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (ev) => {
    if (ev.key !== STORAGE_KEY) return
    notify()
  })
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

function getSnapshot(): ChatsSeenMap {
  const raw = readRaw()
  if (raw !== snapshotRaw) {
    snapshotRaw = raw
    snapshot = parseChatsSeen(raw)
  }
  return snapshot
}

/**
 * React hook returning the current `ChatsSeenMap`. Use instead of
 * `useState(readChatsSeen)` + a window-event listener — it integrates with
 * React's scheduler and avoids cross-component setState warnings.
 */
export function useChatsSeen(): ChatsSeenMap {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
