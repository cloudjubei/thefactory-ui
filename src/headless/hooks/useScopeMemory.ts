import { useCallback, useEffect, useLayoutEffect, useReducer, useRef } from 'react'
import { SCOPE_MEMORY_MAX_ENTRIES, SCOPE_MEMORY_TEXT_MAX_CHARS } from 'thefactory-tools/constants'
import type {
  ScopeMemory,
  ScopeMemoryEntry,
  ScopeMemoryKind,
  WorkQueueScope,
} from 'thefactory-tools/types'
import { scopeMemoryKeyOf } from 'thefactory-tools/utils'

import { extractErrorMessage } from '../api/errorMessage'
import { readScopeMemory, saveScopeMemory } from '../api/scopeMemoryApi'
import {
  scopeMemoryArrived,
  scopeMemoryChanged,
  scopeMemoryEditOf,
  scopeMemoryView,
} from '../utils/scopeMemory'
import { SCOPE_MEMORY_COPY, SCOPE_MEMORY_SAVE_TRIES } from '../utils/scopeMemoryConstants'
import type { ScopeMemoryChange, ScopeMemoryDraft, UseScopeMemory } from '../utils/scopeMemoryTypes'

export type UseScopeMemoryOptions = {
  /** The clock rows are dated against and new entries are stamped with. */
  now?: () => number
}

type Held = {
  key: string | undefined
  memory?: ScopeMemory
  pending: ScopeMemoryChange[]
  /** How many of the pending changes, from the first, the save on its way carries. */
  sent: number
  draft?: ScopeMemoryDraft
  folded: ReadonlySet<ScopeMemoryKind>
  fresh: ReadonlySet<string>
  removed?: { entry: ScopeMemoryEntry; index: number }
  note?: string
  error?: string
}

const fresh = (key: string | undefined): Held => ({
  key,
  pending: [],
  sent: 0,
  folded: new Set(),
  fresh: new Set(),
})

/** The memory as the save on its way will keep it, then as the one after it will. */
function shownOf({ memory, pending, sent }: Held, now: number): ScopeMemory | undefined {
  return (
    memory &&
    scopeMemoryChanged(
      scopeMemoryChanged(memory, pending.slice(0, sent), now),
      pending.slice(sent),
      now,
    )
  )
}

/**
 * A scope's memory — the decisions, known faults and things to watch its
 * runs keep in mind — as the supervisor's drawer edits it. Every add, edit,
 * removal and Undo shows at once as its save will keep it, and is saved
 * behind it as the whole list;
 * one refused as made on an older version (a manager or the supervisor added
 * meanwhile) is made again on the memory as it is now and saved, saying so;
 * any other refusal takes it back with the reason. Changes of a scope left
 * before they were saved are still saved, and show again if it is opened.
 */
export function useScopeMemory(
  scope: WorkQueueScope | undefined,
  { now = Date.now }: UseScopeMemoryOptions = {},
): UseScopeMemory {
  const scopeKey = scope ? JSON.stringify(scope) : undefined
  const held = useRef<Held>(fresh(scopeKey))
  const [, rendered] = useReducer((n: number) => n + 1, 0)
  const nowRef = useRef(now)
  const scopeKeyRef = useRef(scopeKey)
  useLayoutEffect(() => {
    nowRef.current = now
    scopeKeyRef.current = scopeKey
  })
  const left = useRef(new Map<string, Held>())
  const saving = useRef(new Set<string>())

  if (held.current.key !== scopeKey) {
    const { key, memory, pending, sent } = held.current
    if (key && pending.length > 0) left.current.set(key, { ...fresh(key), memory, pending, sent })
    const opened = scopeKey ? left.current.get(scopeKey) : undefined
    if (scopeKey) left.current.delete(scopeKey)
    held.current = opened ?? fresh(scopeKey)
  }

  const heldOf = useCallback(
    (key: string) => (held.current.key === key ? held.current : left.current.get(key)),
    [],
  )

  const update = useCallback(
    (key: string, next: (h: Held) => Held) => {
      const was = heldOf(key)
      if (!was) return
      const is = next(was)
      if (held.current.key === key) {
        held.current = is
        rendered()
      } else if (is.pending.length > 0) left.current.set(key, is)
      else left.current.delete(key)
    },
    [heldOf],
  )

  useEffect(() => {
    if (!scopeKey) return
    let live = true
    readScopeMemory(JSON.parse(scopeKey) as WorkQueueScope)
      .then((memory) => {
        if (live) update(scopeKey, (h) => (h.sent > 0 ? h : { ...h, memory, error: undefined }))
      })
      .catch((err: unknown) => {
        if (live)
          update(scopeKey, (h) => ({
            ...h,
            error: extractErrorMessage(err, SCOPE_MEMORY_COPY.loadFailed),
          }))
      })
    return () => {
      live = false
    }
  }, [scopeKey, update])

  const flush = useCallback(async () => {
    const key = held.current.key
    if (!key || saving.current.has(key)) return
    saving.current.add(key)
    let tries = 0
    try {
      for (;;) {
        const h = heldOf(key)
        if (!h?.memory || h.pending.length === 0) return
        const sent = h.pending
        const base = h.memory
        const body = scopeMemoryEditOf(base, sent)
        if (!body) {
          update(key, (was) => ({ ...was, pending: [], sent: 0 }))
          return
        }
        update(key, (was) => ({ ...was, sent: sent.length }))
        const failed = (err: unknown) =>
          update(key, (was) => ({
            ...was,
            pending: was.pending.slice(sent.length),
            sent: 0,
            error: extractErrorMessage(err, SCOPE_MEMORY_COPY.saveFailed),
          }))
        let answer
        try {
          answer = await saveScopeMemory(JSON.parse(key) as WorkQueueScope, body)
        } catch (err) {
          failed(err)
          continue
        }
        if (answer.kind === 'saved') {
          const memory = answer.memory
          update(key, (was) => ({
            ...was,
            memory,
            pending: was.pending.slice(sent.length),
            sent: 0,
            error: undefined,
          }))
          tries = 0
          continue
        }
        tries += 1
        if (tries >= SCOPE_MEMORY_SAVE_TRIES) {
          const memory = answer.memory
          update(key, (was) => ({ ...was, memory }))
          failed(undefined)
          continue
        }
        const arrived = scopeMemoryArrived(base, answer.memory)
        const memory = answer.memory
        update(key, (was) => ({
          ...was,
          memory,
          fresh: new Set([...was.fresh, ...arrived.keys]),
          note: SCOPE_MEMORY_COPY.changedMeanwhile(arrived.by),
        }))
      }
    } finally {
      saving.current.delete(key)
    }
  }, [heldOf, update])

  const change = useCallback(
    (next: (h: Held, shown: ScopeMemory) => Held | undefined) => {
      const key = scopeKeyRef.current
      const h = held.current
      const shown = shownOf(h, nowRef.current())
      if (!key || h.key !== key || !shown) return
      const after = next(h, shown)
      if (!after) return
      update(key, () => after)
      void flush()
    },
    [flush, update],
  )

  const edit = useCallback(
    (next: (h: Held, shown: ScopeMemory) => Held | undefined) => {
      const key = scopeKeyRef.current
      const h = held.current
      const shown = shownOf(h, nowRef.current())
      if (!key || h.key !== key || !shown) return
      const after = next(h, shown)
      if (after) update(key, () => after)
    },
    [update],
  )

  const toggleSection = useCallback(
    (kind: ScopeMemoryKind) =>
      edit((h, shown) => {
        const folded = new Set(h.folded)
        const { draft, ...rest } = h
        const writingIn = draft?.key
          ? shown.entries.find((e) => e.key === draft.key)?.kind
          : draft?.kind
        if (writingIn === kind) return { ...rest, folded: folded.add(kind) }
        if (!folded.delete(kind)) folded.add(kind)
        return { ...h, folded }
      }),
    [edit],
  )

  const startAdd = useCallback(
    (kind: ScopeMemoryKind) =>
      edit((h, shown) => {
        if (shown.entries.length >= SCOPE_MEMORY_MAX_ENTRIES) return undefined
        const { removed: _removed, note: _note, ...rest } = h
        return { ...rest, draft: { kind, text: '' } }
      }),
    [edit],
  )

  const startEdit = useCallback(
    (key: string) =>
      edit((h, shown) => {
        const entry = shown.entries.find((e) => e.key === key)
        if (!entry) return undefined
        const { removed: _removed, note: _note, ...rest } = h
        return { ...rest, draft: { key, kind: entry.kind, text: entry.text } }
      }),
    [edit],
  )

  const setDraftText = useCallback(
    (text: string) =>
      edit((h) =>
        h.draft
          ? { ...h, draft: { ...h.draft, text: text.slice(0, SCOPE_MEMORY_TEXT_MAX_CHARS) } }
          : undefined,
      ),
    [edit],
  )

  const setDraftKind = useCallback(
    (kind: ScopeMemoryKind) =>
      edit((h) => (h.draft ? { ...h, draft: { ...h.draft, kind } } : undefined)),
    [edit],
  )

  const cancel = useCallback(
    () =>
      edit((h) => {
        const { draft: _draft, ...rest } = h
        return rest
      }),
    [edit],
  )

  const save = useCallback(
    () =>
      change((h, shown) => {
        const { draft, ...rest } = h
        if (!draft) return undefined
        const text = draft.text.trim()
        if (!text) return rest
        if (draft.key === undefined) {
          if (shown.entries.length >= SCOPE_MEMORY_MAX_ENTRIES) return rest
          const entry = { kind: draft.kind, text }
          return {
            ...rest,
            pending: [...h.pending, { kind: 'add', key: scopeMemoryKeyOf(entry), entry }],
          }
        }
        const before = shown.entries.find((e) => e.key === draft.key)
        if (before && before.kind === draft.kind && before.text === text) return rest
        return {
          ...rest,
          pending: [
            ...h.pending,
            { kind: 'edit', key: draft.key, entry: { kind: draft.kind, text } },
          ],
        }
      }),
    [change],
  )

  const remove = useCallback(
    (key: string) =>
      change((h, shown) => {
        const index = shown.entries.findIndex((e) => e.key === key)
        const entry = shown.entries[index]
        if (!entry) return undefined
        const { draft: _draft, note: _note, ...rest } = h
        return {
          ...rest,
          pending: [...h.pending, { kind: 'remove', key }],
          removed: { entry, index },
        }
      }),
    [change],
  )

  const undo = useCallback(
    () =>
      change((h) => {
        const { removed, ...rest } = h
        if (!removed) return undefined
        return {
          ...rest,
          pending: [...h.pending, { kind: 'restore', entry: removed.entry, index: removed.index }],
        }
      }),
    [change],
  )

  const h = held.current
  const at = now()
  const shown = shownOf(h, at)
  const view =
    shown && scope
      ? scopeMemoryView(shown, {
          now: at,
          scope,
          folded: h.folded,
          ...(h.draft ? { draft: h.draft } : {}),
          fresh: h.fresh,
          removed: h.removed !== undefined,
          ...(h.note ? { note: h.note } : {}),
        })
      : undefined

  return {
    view,
    ...(h.error ? { error: h.error } : {}),
    toggleSection,
    startAdd,
    startEdit,
    setDraftText,
    setDraftKind,
    cancel,
    save,
    remove,
    undo,
  }
}
