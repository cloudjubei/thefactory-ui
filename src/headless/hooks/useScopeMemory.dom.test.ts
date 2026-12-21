import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ScopeMemory, ScopeMemoryEntry, WorkQueueScope } from 'thefactory-tools/types'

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

  it('shows an added entry at once, sends the whole list without its key, and keeps what the server answers', async () => {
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
        { kind: 'watch', text: 'Check the dark theme too.' },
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

  it('starts over for another scope', async () => {
    const hook = await mounted()
    act(() => hook.result.current.toggleSection('decision'))
    api.read.mockResolvedValue({ version: 0, entries: [] })
    hook.rerender({ s: { kind: 'overseer' } })
    await waitFor(() => expect(hook.result.current.view?.empty).toBe(true))
    expect(hook.result.current.view?.sections[0]?.open).toBe(true)
    expect(api.read).toHaveBeenLastCalledWith({ kind: 'overseer' })
  })
})
