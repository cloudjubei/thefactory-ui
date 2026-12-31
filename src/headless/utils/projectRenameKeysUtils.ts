import { getChatsProjectsFolder } from 'thefactory-tools/utils'
import type { ProjectRenameRecord } from 'thefactory-tools/types'
import type { SyncKVStorage } from '../hooks/useStorageBackedState'
import type { ChatsSeenMap } from './chatRowStatus'
import type { ProjectRename, StorageKeyMove } from './projectRenameKeysTypes'
import {
  CHAT_KEY_PREFIXES,
  CHATS_SEEN_STORAGE_KEY,
  PROJECT_ID_KEY_PREFIXES,
} from './projectStorageKeysConstants'

/** The `projects:updated` payload of a rename, or `undefined` for any other change. */
export function readProjectRenamed(data: unknown): ProjectRename | undefined {
  if (!data || typeof data !== 'object') return undefined
  const { action, projectId, previousProjectId } = data as Record<string, unknown>
  if (action !== 'renamed') return undefined
  if (typeof projectId !== 'string' || typeof previousProjectId !== 'string') return undefined
  if (!projectId || !previousProjectId || projectId === previousProjectId) return undefined
  return { fromId: previousProjectId, toId: projectId }
}

/** One finished rename told apart from every other, a rename back and forth included. */
export function projectRenameRecordKey(record: ProjectRenameRecord): string {
  return JSON.stringify([record.fromId, record.toId, record.renamedAt])
}

/** The list with the renamed project under its new id, so the selection holds until the list is fetched again. */
export function renameProjectInList<P extends { id: string }>(
  projects: P[],
  rename: ProjectRename,
): P[] {
  if (!projects.some((p) => p.id === rename.fromId)) return projects
  if (projects.some((p) => p.id === rename.toId)) {
    return projects.filter((p) => p.id !== rename.fromId)
  }
  return projects.map((p) => (p.id === rename.fromId ? { ...p, id: rename.toId } : p))
}

/** A chat key of the renamed project under its new id; any other chat key unchanged. */
export function renameProjectInChatKey(chatKey: string, rename: ProjectRename): string {
  const fromRoot = getChatsProjectsFolder(rename.fromId)
  if (chatKey !== fromRoot && !chatKey.startsWith(`${fromRoot}/`)) return chatKey
  return `${getChatsProjectsFolder(rename.toId)}${chatKey.slice(fromRoot.length)}`
}

/** Where a stored key of the renamed project moves to, or `undefined` when it is not one. */
export function renameProjectStorageKey(key: string, rename: ProjectRename): string | undefined {
  for (const prefix of PROJECT_ID_KEY_PREFIXES) {
    if (key === `${prefix}${rename.fromId}`) return `${prefix}${rename.toId}`
  }
  for (const prefix of CHAT_KEY_PREFIXES) {
    if (!key.startsWith(prefix)) continue
    const chatKey = key.slice(prefix.length)
    const moved = renameProjectInChatKey(chatKey, rename)
    if (moved !== chatKey) return `${prefix}${moved}`
  }
  return undefined
}

/** The keys to move: those named by the project id always, plus every listed key of the project. */
export function projectRenameKeyMoves(
  keys: readonly string[],
  rename: ProjectRename,
): StorageKeyMove[] {
  const moves = new Map<string, string>()
  for (const prefix of PROJECT_ID_KEY_PREFIXES) {
    moves.set(`${prefix}${rename.fromId}`, `${prefix}${rename.toId}`)
  }
  for (const key of keys) {
    if (moves.has(key)) continue
    const to = renameProjectStorageKey(key, rename)
    if (to !== undefined) moves.set(key, to)
  }
  return [...moves].map(([from, to]) => ({ from, to }))
}

/** The seen map with the renamed project's chats under the new id; a value already there wins. */
export function renameProjectInChatsSeen(map: ChatsSeenMap, rename: ProjectRename): ChatsSeenMap {
  let changed = false
  const next: ChatsSeenMap = {}
  for (const [chatKey, seenAt] of Object.entries(map)) {
    const moved = renameProjectInChatKey(chatKey, rename)
    if (moved === chatKey) {
      next[chatKey] = seenAt
      continue
    }
    changed = true
    if (!(moved in map)) next[moved] = seenAt
  }
  return changed ? next : map
}

/**
 * Moves this device's stored state of a renamed project to its new id: project settings,
 * merge preferences, the app tab's last-opened time, the view picked for it, and the chats'
 * drafts, last-read and seen times.
 */
export function moveProjectRenameStorage(storage: SyncKVStorage, rename: ProjectRename): void {
  for (const move of projectRenameKeyMoves(listKeys(storage), rename)) {
    tryStorage(() => moveKey(storage, move))
  }
  tryStorage(() => moveChatsSeen(storage, rename))
}

function listKeys(storage: SyncKVStorage): string[] {
  try {
    return storage.keys()
  } catch {
    return []
  }
}

function moveKey(storage: SyncKVStorage, move: StorageKeyMove): void {
  const value = storage.get(move.from)
  if (!value) return
  if (!storage.get(move.to)) storage.set(move.to, value)
  if (storage.remove) storage.remove(move.from)
  else storage.set(move.from, '')
}

function moveChatsSeen(storage: SyncKVStorage, rename: ProjectRename): void {
  const raw = storage.get(CHATS_SEEN_STORAGE_KEY)
  if (!raw) return
  const parsed: unknown = JSON.parse(raw)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return
  const map = parsed as ChatsSeenMap
  const next = renameProjectInChatsSeen(map, rename)
  if (next !== map) storage.set(CHATS_SEEN_STORAGE_KEY, JSON.stringify(next))
}

function tryStorage(run: () => void): void {
  try {
    run()
  } catch {
    return
  }
}
