import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatDraftStore } from './chatDraftStore'
import { chatDraftStorageKey, serializeChatDraft } from './chatDraft'
import { CHAT_DRAFT_MAX_AGE_MS, EMPTY_CHAT_DRAFT } from './chatDraftConstants'
import type { SyncKVStorage } from '../hooks/useStorageBackedState'
import type { ChatDraft } from './chatDraftTypes'
import { moveProjectRenameStorage } from './projectRenameKeysUtils'

const NOW = 1_800_000_000_000
const KEY = '/projects/p1'

class MemoryStorage implements SyncKVStorage {
  readonly values = new Map<string, string>()
  sets = 0
  get(key: string): string | null {
    return this.values.get(key) ?? null
  }
  set(key: string, value: string): void {
    this.sets += 1
    this.values.set(key, value)
  }
  remove(key: string): void {
    this.values.delete(key)
  }
  keys(): string[] {
    return [...this.values.keys()]
  }
}

function withText(text: string): (prev: ChatDraft) => ChatDraft {
  return (prev) => ({ ...prev, text })
}

describe('ChatDraftStore', () => {
  let storage: MemoryStorage
  let now: number

  beforeEach(() => {
    vi.useFakeTimers()
    storage = new MemoryStorage()
    now = NOW
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function store(debounceMs = 300): ChatDraftStore {
    return new ChatDraftStore({ storage, now: () => now, debounceMs })
  }

  it('reads an empty draft for a chat with nothing stored', () => {
    expect(store().get(KEY)).toEqual(EMPTY_CHAT_DRAFT)
  })

  it('restores a stored draft', () => {
    const stored: ChatDraft = { ...EMPTY_CHAT_DRAFT, text: 'saved', attachments: ['a.png'] }
    storage.set(chatDraftStorageKey(KEY), serializeChatDraft(stored, NOW)!)
    expect(store().get(KEY)).toEqual(stored)
  })

  it('turns a stored draft’s marked video moments into notes once and writes it back', () => {
    const video = '.factory/attachments/chat/0a1b2c-run.mp4'
    storage.set(
      chatDraftStorageKey(KEY),
      JSON.stringify({
        savedAt: NOW,
        text: 'x',
        videoMarks: [{ video, timeSec: 4, note: 'Here' }],
      }),
    )
    const draft = store().get(KEY)
    expect(draft).not.toHaveProperty('videoMarks')
    expect(draft.appNotes).toEqual([
      expect.objectContaining({
        id: 'mark-1',
        comment: 'Here',
        targets: [{ kind: 'moment', timeSec: 4 }],
      }),
    ])
    const written = storage.values.get(chatDraftStorageKey(KEY))!
    expect(written).not.toContain('"videoMarks"')
    expect(JSON.parse(written).appNotes).toHaveLength(1)
  })

  it('leaves a stored draft with no marks unwritten on load', () => {
    storage.set(
      chatDraftStorageKey(KEY),
      serializeChatDraft({ ...EMPTY_CHAT_DRAFT, text: 'a' }, NOW)!,
    )
    const sets = storage.sets
    store().get(KEY)
    expect(storage.sets).toBe(sets)
  })

  it('drops an expired draft and its entry on load', () => {
    storage.set(
      chatDraftStorageKey(KEY),
      serializeChatDraft({ ...EMPTY_CHAT_DRAFT, text: 'old' }, NOW)!,
    )
    now = NOW + CHAT_DRAFT_MAX_AGE_MS + 1
    expect(store().get(KEY)).toEqual(EMPTY_CHAT_DRAFT)
    expect(storage.values.has(chatDraftStorageKey(KEY))).toBe(false)
  })

  it('drops an unreadable entry on load', () => {
    storage.set(chatDraftStorageKey(KEY), '{broken')
    expect(store().get(KEY)).toEqual(EMPTY_CHAT_DRAFT)
    expect(storage.values.has(chatDraftStorageKey(KEY))).toBe(false)
  })

  it('returns the same object until the draft changes', () => {
    const s = store()
    const first = s.get(KEY)
    expect(s.get(KEY)).toBe(first)
    s.update(KEY, withText('x'))
    expect(s.get(KEY)).not.toBe(first)
  })

  it('shows an update at once and writes it only after the debounce', () => {
    const s = store()
    s.update(KEY, withText('typed'))
    expect(s.get(KEY).text).toBe('typed')
    expect(storage.values.has(chatDraftStorageKey(KEY))).toBe(false)
    vi.advanceTimersByTime(299)
    expect(storage.values.has(chatDraftStorageKey(KEY))).toBe(false)
    vi.advanceTimersByTime(1)
    expect(JSON.parse(storage.get(chatDraftStorageKey(KEY))!)).toMatchObject({
      text: 'typed',
      savedAt: NOW,
    })
  })

  it('coalesces a burst of keystrokes into one write', () => {
    const s = store()
    for (const text of ['h', 'he', 'hel', 'hell', 'hello']) {
      s.update(KEY, withText(text))
      vi.advanceTimersByTime(100)
    }
    vi.advanceTimersByTime(300)
    expect(storage.sets).toBe(1)
    expect(JSON.parse(storage.get(chatDraftStorageKey(KEY))!).text).toBe('hello')
  })

  it('removes the entry once the draft is emptied', () => {
    const s = store()
    s.update(KEY, withText('typed'))
    s.flush()
    s.update(KEY, () => EMPTY_CHAT_DRAFT)
    s.flush()
    expect(storage.values.has(chatDraftStorageKey(KEY))).toBe(false)
  })

  it('falls back to a blank entry on storage with no remove', () => {
    const plain: SyncKVStorage = {
      get: (key) => storage.get(key),
      set: (key, value) => storage.set(key, value),
      keys: () => storage.keys(),
    }
    const s = new ChatDraftStore({ storage: plain, now: () => now })
    s.update(KEY, withText('typed'))
    s.flush()
    s.update(KEY, () => EMPTY_CHAT_DRAFT)
    s.flush()
    expect(storage.get(chatDraftStorageKey(KEY))).toBe('')
    expect(new ChatDraftStore({ storage: plain, now: () => now }).get(KEY)).toEqual(
      EMPTY_CHAT_DRAFT,
    )
  })

  it('writes everything pending on flush, without waiting', () => {
    const s = store()
    s.update(KEY, withText('one'))
    s.update('/projects/p2', withText('two'))
    s.flush()
    expect(JSON.parse(storage.get(chatDraftStorageKey(KEY))!).text).toBe('one')
    expect(JSON.parse(storage.get(chatDraftStorageKey('/projects/p2'))!).text).toBe('two')
    vi.advanceTimersByTime(1000)
    expect(storage.sets).toBe(2)
  })

  it('tells only that chat’s subscribers about a change, until they unsubscribe', () => {
    const s = store()
    const mine = vi.fn()
    const other = vi.fn()
    const off = s.subscribe(KEY, mine)
    s.subscribe('/projects/p2', other)
    s.update(KEY, withText('x'))
    expect(mine).toHaveBeenCalledTimes(1)
    expect(other).not.toHaveBeenCalled()
    off()
    s.update(KEY, withText('y'))
    expect(mine).toHaveBeenCalledTimes(1)
  })

  it('skips the write and the notification when an update changes nothing', () => {
    const s = store()
    const listener = vi.fn()
    s.subscribe(KEY, listener)
    s.update(KEY, (prev) => prev)
    vi.advanceTimersByTime(1000)
    expect(listener).not.toHaveBeenCalled()
    expect(storage.sets).toBe(0)
  })

  it('keeps drafts in memory when no storage is given', () => {
    const s = new ChatDraftStore()
    s.update(KEY, withText('x'))
    s.flush()
    expect(s.get(KEY).text).toBe('x')
  })

  it('survives storage that throws', () => {
    const failing: SyncKVStorage = {
      get: () => {
        throw new Error('blocked')
      },
      set: () => {
        throw new Error('quota')
      },
      keys: () => {
        throw new Error('blocked')
      },
    }
    const s = new ChatDraftStore({ storage: failing, now: () => now })
    expect(s.get(KEY)).toEqual(EMPTY_CHAT_DRAFT)
    s.update(KEY, withText('x'))
    expect(() => s.flush()).not.toThrow()
    expect(s.get(KEY).text).toBe('x')
  })

  it('flushes on dispose and stops the timer', () => {
    const s = store()
    s.update(KEY, withText('x'))
    s.dispose()
    expect(JSON.parse(storage.get(chatDraftStorageKey(KEY))!).text).toBe('x')
    vi.advanceTimersByTime(1000)
    expect(storage.sets).toBe(1)
  })

  describe('renameProject', () => {
    const rename = { fromId: 'p1', toId: 'p9' }
    const textAt = (chatKey: string) => {
      const raw = storage.get(chatDraftStorageKey(chatKey))
      return raw ? JSON.parse(raw).text : null
    }

    it('writes a keystroke still waiting under the new key and never back under the old one', () => {
      storage.set(
        chatDraftStorageKey(KEY),
        serializeChatDraft(withText('hel')(EMPTY_CHAT_DRAFT), NOW)!,
      )
      const s = store()
      s.update(KEY, withText('hello'))
      moveProjectRenameStorage(storage, rename)
      s.renameProject(rename)
      vi.advanceTimersByTime(1000)
      expect(textAt('/projects/p9')).toBe('hello')
      expect(storage.values.has(chatDraftStorageKey(KEY))).toBe(false)
      expect(s.get('/projects/p9').text).toBe('hello')
    })

    it('keeps the newest text when it runs before the stored keys move', () => {
      storage.set(
        chatDraftStorageKey(KEY),
        serializeChatDraft(withText('hel')(EMPTY_CHAT_DRAFT), NOW)!,
      )
      const s = store()
      s.update(KEY, withText('hello'))
      s.renameProject(rename)
      moveProjectRenameStorage(storage, rename)
      vi.advanceTimersByTime(1000)
      expect(textAt('/projects/p9')).toBe('hello')
      expect(storage.values.has(chatDraftStorageKey(KEY))).toBe(false)
    })

    it('moves a loaded draft of a nested chat and tells the new key’s subscribers', () => {
      const nested = '/projects/p1/stories/s1/features/f1'
      const s = store()
      s.update(nested, withText('queued'))
      s.flush()
      const listener = vi.fn()
      s.subscribe('/projects/p9/stories/s1/features/f1', listener)
      s.renameProject(rename)
      expect(s.get('/projects/p9/stories/s1/features/f1').text).toBe('queued')
      expect(listener).toHaveBeenCalledTimes(1)
    })

    it('keeps a draft already held under the new key', () => {
      const s = store()
      s.update('/projects/p9', withText('newer'))
      s.update(KEY, withText('older'))
      s.renameProject(rename)
      s.flush()
      expect(s.get('/projects/p9').text).toBe('newer')
      expect(textAt('/projects/p9')).toBe('newer')
      expect(storage.values.has(chatDraftStorageKey(KEY))).toBe(false)
    })

    it('leaves other projects’ drafts alone', () => {
      const s = store()
      s.update('/projects/p10', withText('other'))
      s.update('/groups/p1', withText('group'))
      s.renameProject(rename)
      s.flush()
      expect(textAt('/projects/p10')).toBe('other')
      expect(textAt('/groups/p1')).toBe('group')
      expect(s.get('/projects/p10').text).toBe('other')
    })
  })
})
