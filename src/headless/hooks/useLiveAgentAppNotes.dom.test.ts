import { act, renderHook } from '@testing-library/react'
import { getChatContextKey } from 'thefactory-tools/utils'
import { describe, expect, it, vi } from 'vitest'
import type { ChatContext } from '../api/generated'
import { APP_NOTE_CHANGED_EVENT } from '../utils/appNotesConstants'
import type { AppNote, AppNoteSocket } from '../utils/appNotesTypes'
import { useLiveAgentAppNotes, type UseLiveAgentAppNotesOptions } from './useLiveAgentAppNotes'

const TARGET = { kind: 'element', selector: '#u', outerHtml: '<button>Upgrade</button>' } as const
const agent = (id: string, comment = ''): AppNote => ({
  id,
  projectId: 'p',
  comment,
  author: 'agent',
  targets: [TARGET],
})
const GROUP: ChatContext = { type: 'GROUP', groupId: 'g1' }
const OTHER: ChatContext = { type: 'GROUP', groupId: 'g2' }

function fakeSocket() {
  const handlers = new Map<string, Set<(data: unknown) => void>>()
  const socket: AppNoteSocket = {
    on: <T>(event: string, handler: (data: T) => void) => {
      const set = handlers.get(event) ?? new Set()
      set.add(handler as (data: unknown) => void)
      handlers.set(event, set)
      return () => set.delete(handler as (data: unknown) => void)
    },
  }
  const emit = (data: unknown) =>
    act(() => handlers.get(APP_NOTE_CHANGED_EVENT)?.forEach((handler) => handler(data)))
  const listeners = () => handlers.get(APP_NOTE_CHANGED_EVENT)?.size ?? 0
  return { socket, emit, listeners }
}

function setup(overrides: Partial<UseLiveAgentAppNotesOptions> = {}) {
  const ws = fakeSocket()
  const onShown = vi.fn()
  const hook = renderHook((props: UseLiveAgentAppNotesOptions) => useLiveAgentAppNotes(props), {
    initialProps: { context: GROUP, agentNotes: [], onShown, socket: ws.socket, ...overrides },
  })
  return { ...ws, hook, onShown }
}

const change = (action: string, note: AppNote, context: ChatContext = GROUP) => ({
  context,
  chatKey: getChatContextKey(context),
  action,
  note,
})

describe('useLiveAgentAppNotes', () => {
  it('is the notes on the agent’s replies until the socket says more', () => {
    const stored = [agent('a1')]
    const { hook } = setup({ agentNotes: stored })
    expect(hook.result.current).toBe(stored)
  })

  it('adds, changes and removes the agent’s notes as the socket tells', () => {
    const { hook, emit } = setup({ agentNotes: [agent('a1')] })
    emit(change('added', agent('a2', 'Look')))
    expect(hook.result.current).toEqual([agent('a1'), agent('a2', 'Look')])
    emit(change('updated', agent('a1', 'Here')))
    expect(hook.result.current).toEqual([agent('a1', 'Here'), agent('a2', 'Look')])
    emit(change('removed', agent('a2')))
    expect(hook.result.current).toEqual([agent('a1', 'Here')])
  })

  it('flashes a note the agent shows, and ignores another chat', () => {
    const { hook, emit, onShown } = setup()
    emit(change('shown', agent('a1')))
    expect(onShown).toHaveBeenCalledExactlyOnceWith('a1')
    emit(change('added', agent('a9'), OTHER))
    emit(change('shown', agent('a9'), OTHER))
    expect(hook.result.current).toEqual([])
    expect(onShown).toHaveBeenCalledOnce()
  })

  it('names the page that still shows a note the agent shows, in whichever project it is', () => {
    const { emit, onShown } = setup()
    emit({ ...change('shown', agent('a1')), projectId: 'p2', sessionId: 's2' })
    expect(onShown).toHaveBeenCalledExactlyOnceWith('a1', { projectId: 'p2', sessionId: 's2' })
  })

  it('starts again for another chat and stops listening when gone', () => {
    const { hook, emit, listeners, onShown, socket } = setup()
    emit(change('added', agent('a2')))
    hook.rerender({ context: OTHER, agentNotes: [], onShown, socket })
    expect(hook.result.current).toEqual([])
    expect(listeners()).toBe(1)
    emit(change('added', agent('b1'), OTHER))
    expect(hook.result.current).toEqual([agent('b1')])
    hook.unmount()
    expect(listeners()).toBe(0)
  })

  it('listens to nothing without a socket', () => {
    const hook = renderHook(() => useLiveAgentAppNotes({ context: GROUP, agentNotes: [] }))
    expect(hook.result.current).toEqual([])
  })
})
