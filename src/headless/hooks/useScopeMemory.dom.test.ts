import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type {
  ScopeMemory,
  ScopeMemoryEdit,
  ScopeMemoryEntry,
  WorkQueueScope,
} from 'thefactory-tools/types'
import { scopeMemoryReplace } from 'thefactory-tools/utils'

import type { ScopeMemorySaveAnswer } from '../utils/scopeMemoryTypes'

const api = vi.hoisted(() => ({ read: vi.fn(), save: vi.fn() }))
vi.mock('../api/scopeMemoryApi', () => ({
  readScopeMemory: api.read,
  saveScopeMemory: api.save,
}))

import { useScopeMemory } from './useScopeMemory'

const NOW = 1_800_000_000_000
const SCOPE: WorkQueueScope = { kind: 'project', projectId: 'tools' }

const entry = (
  over: Partial<ScopeMemoryEntry> & Pick<ScopeMemoryEntry, 'key'>,
): ScopeMemoryEntry => ({
  kind: 'fault',
  text: `Entry ${over.key}`,
  by: 'manager',
  at: NOW - 60_000,
  ...over,
})

const MEMORY: ScopeMemory = {
  version: 2,
  entries: [
    entry({ key: 'd', kind: 'decision', by: 'person', text: 'Group runs merge into main.' }),
    entry({ key: 'f', refs: ['run/r1/stop/5'], seen: 3 }),
  ],
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((done, fail) => {
    resolve = done
    reject = fail
  })
  return { promise, resolve, reject }
}

const refused = (status: number) =>
  Object.assign(new Error('refused'), {
    isAxiosError: true,
    response: { status, data: { error: 'Text is too long.' } },
  })

async function mounted(memory: ScopeMemory = MEMORY, scope: WorkQueueScope | undefined = SCOPE) {
  api.read.mockResolvedValue(memory)
  const hook = renderHook(({ s }) => useScopeMemory(s, { now: () => NOW }), {
    initialProps: { s: scope },
  })
  if (scope) await waitFor(() => expect(hook.result.current.view).toBeDefined())
  return hook
}

/** The host behind the saves, each answered when told to: the real save on the memory it holds. */
function host(held: ScopeMemory = MEMORY) {
  let memory = held
  const waiting: (() => void)[] = []
  api.save.mockImplementation(
    (_scope: WorkQueueScope, edit: ScopeMemoryEdit) =>
      new Promise<ScopeMemorySaveAnswer>((answer, refuse) => {
        waiting.push(() => {
          const saved = scopeMemoryReplace(memory, edit, NOW, 'person')
          if (saved.kind === 'invalid') return refuse(refused(400))
          memory = saved.memory
          answer(saved)
        })
      }),
  )
  return {
    memory: () => memory,
    meanwhile: (entries: ScopeMemoryEntry[]) => {
      memory = { version: memory.version + 1, entries }
    },
    answer: async () => act(async () => waiting.shift()?.()),
    waiting: () => waiting.length,
  }
}

type Hook = Awaited<ReturnType<typeof mounted>>['result']

const rowsOf = (result: Hook) =>
  result.current.view?.sections.flatMap((s) => s.rows.map((r) => [r.kind, r.text, r.meta]))

function reword(result: Hook, key: string, text: string) {
  act(() => result.current.startEdit(key))
  act(() => result.current.setDraftText(text))
  act(() => result.current.save())
}

function add(result: Hook, kind: ScopeMemoryEntry['kind'], text: string) {
  act(() => result.current.startAdd(kind))
  act(() => result.current.setDraftText(text))
  act(() => result.current.save())
}

const keyOf = (result: Hook, text: string) =>
  result.current.view?.sections.flatMap((s) => s.rows).find((r) => r.text === text)?.key ?? ''

const keysOf = (view: ReturnType<typeof useScopeMemory>['view']) =>
  view?.sections.map((s) => s.rows.map((r) => r.key))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('useScopeMemory', () => {
  it('reads the scope’s memory into its sections, and reads nothing without a scope', async () => {
    const { result } = await mounted()
    expect(api.read).toHaveBeenCalledWith(SCOPE)
    expect(result.current.view?.count).toBe(2)
    expect(keysOf(result.current.view)).toEqual([['d'], ['f'], []])
    const none = renderHook(() => useScopeMemory(undefined))
    expect(none.result.current.view).toBeUndefined()
    expect(api.read).toHaveBeenCalledTimes(1)
  })

  it('says why the memory could not be read', async () => {
    api.read.mockRejectedValue(refused(404))
    const { result } = renderHook(() => useScopeMemory(SCOPE))
    await waitFor(() => expect(result.current.error).toBe('Text is too long.'))
    expect(result.current.view).toBeUndefined()
  })

  it('shows an added entry at once, sends the whole list, and keeps what the server answers', async () => {
    const { result } = await mounted()
    const answer = deferred<ScopeMemorySaveAnswer>()
    api.save.mockReturnValue(answer.promise)
    act(() => result.current.startAdd('watch'))
    expect(result.current.view?.draft).toMatchObject({ kind: 'watch', saveLabel: 'Add' })
    expect(result.current.view?.sections[2]?.adding).toBe(true)
    act(() => result.current.setDraftText('  Check the dark theme too.  '))
    act(() => result.current.save())
    expect(result.current.view?.draft).toBeUndefined()
    expect(result.current.view?.sections[2]?.rows.map((r) => [r.text, r.meta])).toEqual([
      ['Check the dark theme too.', 'You · just now'],
    ])
    expect(api.save).toHaveBeenCalledWith(SCOPE, {
      version: 2,
      entries: [
        { kind: 'decision', text: 'Group runs merge into main.', key: 'd' },
        { kind: 'fault', text: 'Entry f', key: 'f', refs: ['run/r1/stop/5'] },
        { kind: 'watch', text: 'Check the dark theme too.', key: expect.any(String) },
      ],
    })
    const saved: ScopeMemory = {
      version: 3,
      entries: [
        ...MEMORY.entries,
        entry({
          key: 'watch:dark',
          kind: 'watch',
          by: 'person',
          text: 'Check the dark theme too.',
        }),
      ],
    }
    await act(async () => answer.resolve({ kind: 'saved', memory: saved }))
    expect(keysOf(result.current.view)).toEqual([['d'], ['f'], ['watch:dark']])
  })

  it('takes a refused change back and says why', async () => {
    const { result } = await mounted()
    api.save.mockRejectedValue(refused(400))
    act(() => result.current.startEdit('f'))
    act(() => result.current.setDraftText('Changed'))
    act(() => result.current.save())
    expect(result.current.view?.sections[1]?.rows[0]?.text).toBe('Changed')
    await waitFor(() => expect(result.current.error).toBe('Text is too long.'))
    expect(result.current.view?.sections[1]?.rows[0]?.text).toBe('Entry f')
  })

  it('makes the person’s edit again on the memory a manager changed meanwhile, saves it, and says nothing was lost', async () => {
    const { result } = await mounted()
    const meanwhile: ScopeMemory = {
      version: 3,
      entries: [...MEMORY.entries, entry({ key: 'new-fault', at: NOW - 1000 })],
    }
    api.save
      .mockResolvedValueOnce({ kind: 'conflict', memory: meanwhile })
      .mockImplementationOnce(async (_scope, edit: { version: number }) => ({
        kind: 'saved',
        memory: {
          version: edit.version + 1,
          entries: meanwhile.entries.map((e) =>
            e.key === 'd' ? { ...e, text: 'Merge into main, never dev.' } : e,
          ),
        },
      }))
    act(() => result.current.startEdit('d'))
    act(() => result.current.setDraftText('Merge into main, never dev.'))
    act(() => result.current.save())
    await waitFor(() => expect(api.save).toHaveBeenCalledTimes(2))
    expect(api.save.mock.calls[1]?.[1]).toMatchObject({
      version: 3,
      entries: [
        { key: 'd', text: 'Merge into main, never dev.' },
        { key: 'f' },
        { key: 'new-fault' },
      ],
    })
    await waitFor(() =>
      expect(result.current.view?.note).toBe(
        'A manager added an entry while you were editing. Your change is saved on top; nothing was lost.',
      ),
    )
    expect(result.current.view?.sections[1]?.rows.map((r) => [r.key, r.fresh])).toEqual([
      ['new-fault', true],
      ['f', false],
    ])
    expect(result.current.view?.sections[0]?.rows[0]?.text).toBe('Merge into main, never dev.')
    expect(result.current.error).toBeUndefined()
  })

  it('gives up with an error when the memory keeps changing under the save', async () => {
    const { result } = await mounted()
    api.save.mockImplementation(async (_scope, edit: { version: number }) => ({
      kind: 'conflict',
      memory: { ...MEMORY, version: edit.version + 1 },
    }))
    act(() => result.current.remove('f'))
    await waitFor(() => expect(result.current.error).toBe('The change could not be saved.'))
    expect(api.save).toHaveBeenCalledTimes(3)
    expect(keysOf(result.current.view)).toEqual([['d'], ['f'], []])
  })

  it('removes at once with Undo, which puts the entry back where it was and saves that', async () => {
    const { result } = await mounted()
    api.save.mockImplementation(
      async (_scope, edit: { version: number; entries: { key?: string }[] }) => ({
        kind: 'saved',
        memory: {
          version: edit.version + 1,
          entries: MEMORY.entries.filter((e) => edit.entries.some((s) => s.key === e.key)),
        },
      }),
    )
    act(() => result.current.remove('f'))
    expect(result.current.view?.removed).toBe(true)
    expect(keysOf(result.current.view)).toEqual([['d'], [], []])
    await waitFor(() => expect(api.save).toHaveBeenCalledTimes(1))
    act(() => result.current.undo())
    expect(result.current.view?.removed).toBe(false)
    expect(keysOf(result.current.view)).toEqual([['d'], ['f'], []])
    await waitFor(() => expect(api.save).toHaveBeenCalledTimes(2))
    expect(api.save.mock.calls[1]?.[1]).toEqual({
      version: 3,
      entries: [
        { kind: 'decision', text: 'Group runs merge into main.', key: 'd' },
        { kind: 'fault', text: 'Entry f', key: 'f', refs: ['run/r1/stop/5'] },
      ],
    })
  })

  it('sends nothing for an edit that changed nothing, an empty add, or Cancel', async () => {
    const { result } = await mounted()
    act(() => result.current.startEdit('d'))
    act(() => result.current.save())
    act(() => result.current.startAdd('fault'))
    act(() => result.current.setDraftText('   '))
    act(() => result.current.save())
    act(() => result.current.startAdd('fault'))
    act(() => result.current.setDraftText('Something'))
    act(() => result.current.cancel())
    expect(result.current.view?.draft).toBeUndefined()
    expect(api.save).not.toHaveBeenCalled()
  })

  it('edits or drops an entry added and not yet saved in its own add', async () => {
    const { result } = await mounted()
    const first = deferred<ScopeMemorySaveAnswer>()
    api.save.mockReturnValueOnce(first.promise)
    act(() => result.current.startEdit('f'))
    act(() => result.current.setDraftText('Edited f'))
    act(() => result.current.save())
    act(() => result.current.startAdd('watch'))
    act(() => result.current.setDraftText('One'))
    act(() => result.current.save())
    const added = result.current.view?.sections[2]?.rows[0]?.key ?? ''
    act(() => result.current.startEdit(added))
    act(() => result.current.setDraftText('One, edited'))
    act(() => result.current.save())
    expect(result.current.view?.sections[2]?.rows.map((r) => r.text)).toEqual(['One, edited'])
    api.save.mockImplementation(async (_scope, edit: { version: number }) => ({
      kind: 'saved',
      memory: { ...MEMORY, version: edit.version + 1 },
    }))
    await act(async () => first.resolve({ kind: 'saved', memory: { ...MEMORY, version: 3 } }))
    await waitFor(() => expect(api.save).toHaveBeenCalledTimes(2))
    const sent = api.save.mock.calls[1]?.[1] as { entries: { text: string }[] }
    expect(sent.entries.map((e) => e.text)).toEqual([
      'Group runs merge into main.',
      'Entry f',
      'One, edited',
    ])
  })

  it('folds a section, opens it to write in it, and cuts the words at 240', async () => {
    const { result } = await mounted()
    act(() => result.current.toggleSection('fault'))
    expect(result.current.view?.sections[1]?.open).toBe(false)
    act(() => result.current.startEdit('f'))
    expect(result.current.view?.sections[1]?.open).toBe(true)
    act(() => result.current.setDraftText('x'.repeat(300)))
    expect(result.current.view?.draft?.counter).toBe('240 / 240')
    act(() => result.current.setDraftKind('watch'))
    expect(result.current.view?.draft?.kind).toBe('watch')
    act(() => result.current.toggleSection('fault'))
    expect(result.current.view?.draft).toBeUndefined()
    act(() => result.current.toggleSection('fault'))
    expect(result.current.view?.sections[1]?.open).toBe(true)
  })

  it('adds nothing once full', async () => {
    const full: ScopeMemory = {
      version: 1,
      entries: Array.from({ length: 40 }, (_, i) => entry({ key: `k${i}` })),
    }
    const { result } = await mounted(full)
    expect(result.current.view?.cap).toBe('full')
    act(() => result.current.startAdd('decision'))
    expect(result.current.view?.draft).toBeUndefined()
  })

  describe('another scope opened while a save is on its way', () => {
    const OTHER: WorkQueueScope = { kind: 'project', projectId: 'ui' }

    it('saves a change made in the new scope at once, not behind the other’s save', async () => {
      const saves = host()
      const { result, rerender } = await mounted()
      add(result, 'fault', 'Said in tools.')
      await waitFor(() => expect(saves.waiting()).toBe(1))
      rerender({ s: OTHER })
      await waitFor(() => expect(result.current.view).toBeDefined())
      add(result, 'fault', 'Said in ui.')
      await waitFor(() => expect(saves.waiting()).toBe(2))
      expect(api.save.mock.calls.map(([scope]) => scope)).toEqual([SCOPE, OTHER])
    })

    it('still saves what was queued behind the save it left', async () => {
      const saves = host()
      const { result, rerender } = await mounted()
      add(result, 'fault', 'First.')
      await waitFor(() => expect(saves.waiting()).toBe(1))
      add(result, 'watch', 'Second.')
      rerender({ s: OTHER })
      await waitFor(() => expect(result.current.view).toBeDefined())
      await saves.answer()
      await waitFor(() => expect(saves.waiting()).toBe(1))
      await saves.answer()
      expect(saves.memory().entries.map((e) => e.text)).toEqual(
        expect.arrayContaining(['First.', 'Second.']),
      )
      expect(rowsOf(result)?.map(([, text]) => text)).not.toContain('Second.')
    })

    it('shows its changes, still on their way, when it is opened again', async () => {
      const saves = host()
      const { result, rerender } = await mounted()
      add(result, 'fault', 'Said in tools.')
      await waitFor(() => expect(saves.waiting()).toBe(1))
      rerender({ s: OTHER })
      await waitFor(() => expect(result.current.view).toBeDefined())
      rerender({ s: SCOPE })
      expect(rowsOf(result)?.map(([, text]) => text)).toContain('Said in tools.')
    })
  })

  it('starts over for another scope', async () => {
    const hook = await mounted()
    act(() => hook.result.current.toggleSection('decision'))
    api.read.mockResolvedValue({ version: 0, entries: [] })
    hook.rerender({ s: { kind: 'overseer' } })
    await waitFor(() => expect(hook.result.current.view?.empty).toBe(true))
    expect(hook.result.current.view?.sections[0]?.open).toBe(true)
    expect(api.read).toHaveBeenLastCalledWith({ kind: 'overseer' })
  })

  describe('shows at once what the save will keep, with nothing to flip back', () => {
    const STORED: ScopeMemory = {
      version: 7,
      entries: [
        entry({ key: 'd', kind: 'decision', text: 'Legs merge in order.', at: NOW - 200_000_000 }),
        entry({ key: 'mine', kind: 'decision', by: 'person', at: NOW - 400_000_000 }),
        entry({ key: 'f', by: 'supervisor', refs: ['run/r1/stop/5'], seen: 7 }),
      ],
    }

    it('a reworded entry reads just now before and after its save', async () => {
      const { result } = await mounted(STORED)
      const server = host(STORED)
      reword(result, 'd', 'Legs merge in any order.')
      const shown = rowsOf(result)
      expect(shown?.[0]).toEqual(['decision', 'Legs merge in any order.', 'You · just now'])
      await server.answer()
      expect(rowsOf(result)).toEqual(shown)
    })

    it('an entry moved to another kind with the same words', async () => {
      const { result } = await mounted(STORED)
      const server = host(STORED)
      act(() => result.current.startEdit('f'))
      act(() => result.current.setDraftKind('watch'))
      act(() => result.current.save())
      const shown = rowsOf(result)
      expect(shown?.[2]).toEqual(['watch', 'Entry f', 'You · Seen 7× · just now'])
      expect(api.save.mock.calls[0]?.[1].entries[2]).toEqual({
        kind: 'watch',
        text: 'Entry f',
        key: 'f',
        refs: ['run/r1/stop/5'],
      })
      await server.answer()
      expect(rowsOf(result)).toEqual(shown)
    })

    it.each(['d', 'mine'])(
      'an entry reworded and put back in one save (%s) keeps its author and time',
      async (key) => {
        const { result } = await mounted(STORED)
        const server = host(STORED)
        const words = STORED.entries.find((e) => e.key === key)!.text
        reword(result, key, 'Other words.')
        reword(result, key, words)
        server.meanwhile([...STORED.entries, entry({ key: 'arrived', kind: 'watch' })])
        await server.answer()
        const settled = rowsOf(result)
        expect(settled?.find((r) => r[1] === words)?.[2]).toBe(
          key === 'd' ? 'Manager · 2 days ago' : 'You · 5 days ago',
        )
        await server.answer()
        expect(rowsOf(result)).toEqual(settled)
        expect(server.memory().entries.slice(0, 3)).toEqual(STORED.entries)
      },
    )

    it('an entry put back after its removal was saved is the person’s, from now, as the save keeps it', async () => {
      const { result } = await mounted(STORED)
      const server = host(STORED)
      act(() => result.current.remove('f'))
      await server.answer()
      act(() => result.current.undo())
      const shown = rowsOf(result)
      expect(shown?.find((r) => r[1] === 'Entry f')?.[2]).toBe('You · just now')
      await server.answer()
      expect(rowsOf(result)).toEqual(shown)
    })

    it('the same for an Undo while the removal is on its way', async () => {
      const { result } = await mounted(STORED)
      const server = host(STORED)
      act(() => result.current.remove('f'))
      act(() => result.current.undo())
      const shown = rowsOf(result)
      expect(shown?.find((r) => r[1] === 'Entry f')?.[2]).toBe('You · just now')
      await server.answer()
      expect(rowsOf(result)).toEqual(shown)
      await server.answer()
      expect(rowsOf(result)).toEqual(shown)
    })

    it('an entry removed and put back before either is sent keeps its author, count and time', async () => {
      const { result } = await mounted(STORED)
      const server = host(STORED)
      reword(result, 'd', 'Other words.')
      act(() => result.current.remove('f'))
      act(() => result.current.undo())
      expect(rowsOf(result)?.find((r) => r[1] === 'Entry f')?.[2]).toBe(
        'Supervisor · Seen 7× · 1 min ago',
      )
      await server.answer()
      expect(rowsOf(result)?.find((r) => r[1] === 'Entry f')?.[2]).toBe(
        'Supervisor · Seen 7× · 1 min ago',
      )
      expect(api.save).toHaveBeenCalledTimes(1)
    })

    it.each([
      ['Docker disk near full.', 'watch', 1],
      ['DOCKER disk near full', 'watch', 1],
      ['Docker disk near full', 'fault', 2],
    ] as const)(
      'an added entry the save counts on a held one: %s as %s',
      async (text, kind, rows) => {
        const first = scopeMemoryReplace(
          { version: 0, entries: [] },
          { version: 0, entries: [{ kind: 'watch', text: 'Docker disk near full' }] },
          NOW - 7_200_000,
          'manager',
        )
        if (first.kind !== 'saved') throw new Error('unsaved')
        const { result } = await mounted(first.memory)
        const server = host(first.memory)
        add(result, kind, text)
        const shown = rowsOf(result)
        expect(shown).toHaveLength(rows)
        if (rows === 1) expect(shown?.[0]?.[2]).toBe('Manager · Seen 2× · 2 hours ago')
        await server.answer()
        expect(rowsOf(result)).toEqual(shown)
      },
    )
  })

  describe('changes made while an add is on its way', () => {
    it('an edit of the new entry is saved after it', async () => {
      const { result } = await mounted()
      const server = host()
      add(result, 'watch', 'One')
      reword(result, keyOf(result, 'One'), 'One, edited')
      const shown = rowsOf(result)
      await server.answer()
      expect(rowsOf(result)).toEqual(shown)
      expect(server.waiting()).toBe(1)
      await server.answer()
      expect(rowsOf(result)).toEqual(shown)
      expect(server.memory().entries.map((e) => e.text)).toEqual([
        'Group runs merge into main.',
        'Entry f',
        'One, edited',
      ])
    })

    it('an editor open on the new entry stays on it when the add is saved', async () => {
      const { result } = await mounted()
      const server = host()
      add(result, 'watch', 'One')
      act(() => result.current.startEdit(keyOf(result, 'One')))
      act(() => result.current.setDraftText('One, edited'))
      await server.answer()
      expect(result.current.view?.sections[2]?.rows.map((r) => r.editing)).toEqual([true])
      act(() => result.current.save())
      await server.answer()
      expect(
        server
          .memory()
          .entries.slice(2)
          .map((e) => e.text),
      ).toEqual(['One, edited'])
    })

    it('a removal of the new entry is saved, and the next edit is not dropped', async () => {
      const { result } = await mounted()
      const server = host()
      add(result, 'watch', 'One')
      act(() => result.current.remove(keyOf(result, 'One')))
      reword(result, 'd', 'Merge into main, never dev.')
      const shown = rowsOf(result)
      await server.answer()
      expect(rowsOf(result)).toEqual(shown)
      await server.answer()
      expect(rowsOf(result)).toEqual(shown)
      expect(server.memory().entries.map((e) => e.text)).toEqual([
        'Merge into main, never dev.',
        'Entry f',
      ])
    })

    it('a refused add drops only itself: the next change is still sent', async () => {
      const { result } = await mounted()
      const answer = deferred<ScopeMemorySaveAnswer>()
      api.save.mockReturnValueOnce(answer.promise)
      add(result, 'watch', 'One')
      act(() => result.current.remove(keyOf(result, 'One')))
      const server = host()
      reword(result, 'd', 'Merge into main, never dev.')
      await act(async () => answer.reject(refused(400)))
      await server.answer()
      expect(server.memory().entries.map((e) => e.text)).toEqual([
        'Merge into main, never dev.',
        'Entry f',
      ])
    })

    it('sends nothing for an entry added and removed before it was sent', async () => {
      const { result } = await mounted()
      const server = host()
      reword(result, 'd', 'Merge into main, never dev.')
      add(result, 'watch', 'One')
      act(() => result.current.remove(keyOf(result, 'One')))
      await server.answer()
      expect(api.save).toHaveBeenCalledTimes(1)
      expect(server.memory().entries).toHaveLength(2)
    })
  })
})
