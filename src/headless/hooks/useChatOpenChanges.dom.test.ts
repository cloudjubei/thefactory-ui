import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  read: vi.fn(),
  discard: vi.fn(),
  rebuild: vi.fn(),
}))
const socket = vi.hoisted(() => {
  const handlers = new Map<string, Array<(data: unknown) => void>>()
  const apiValue = {
    ws: {
      on: (event: string, fn: (data: unknown) => void) => {
        handlers.set(event, [...(handlers.get(event) ?? []), fn])
        return () => {}
      },
      onReconnect: () => () => {},
    },
  }
  const emit = (event: string, data: unknown) => {
    for (const fn of handlers.get(event) ?? []) fn(data)
  }
  return { handlers, apiValue, emit }
})
vi.mock('../api', () => ({
  useApi: () => socket.apiValue,
  getChatOpenChanges: api.read,
  discardChatOpenChanges: api.discard,
  rebuildChatOpenChanges: api.rebuild,
}))

import { useChatOpenChanges } from './useChatOpenChanges'

const TARGET = { projectId: 'p1', chatContextId: 'chat' }

const openChanges = (runId: string) => ({
  runId,
  projectId: 'p1',
  review: { branch: `agent/${runId}`, baseSha: 'b', headSha: `h-${runId}` },
  openSince: 1,
  files: [],
  changed: [],
  heldRunIds: [],
})

function shows(runId: string | null) {
  api.read.mockResolvedValue({ data: { openChanges: runId ? openChanges(runId) : null } })
}

beforeEach(() => {
  socket.handlers.clear()
  api.read.mockReset()
  api.discard.mockReset().mockResolvedValue({ data: {} })
  api.rebuild.mockReset().mockResolvedValue({ data: { ok: true, replacedRunIds: [] } })
})

afterEach(() => {
  cleanup()
})

describe('useChatOpenChanges: the card’s discard names the open changes it shows', () => {
  it('sends the run the card shows, so the discard takes what the person saw', async () => {
    shows('P')
    const hook = renderHook(() => useChatOpenChanges(TARGET))
    await waitFor(() => expect(hook.result.current.openChanges?.runId).toBe('P'))

    await act(() => hook.result.current.discard())

    expect(api.discard).toHaveBeenCalledTimes(1)
    expect(api.discard.mock.calls[0]![0].body).toEqual({ ...TARGET, runId: 'P' })
  })

  it('sends the run it shows after a run update moved the card on', async () => {
    shows('P')
    const hook = renderHook(() => useChatOpenChanges(TARGET))
    await waitFor(() => expect(hook.result.current.openChanges?.runId).toBe('P'))
    shows('R')
    act(() => socket.emit('cli:run-update', { type: 'review', projectId: 'p1' }))
    await waitFor(() => expect(hook.result.current.openChanges?.runId).toBe('R'))

    await act(() => hook.result.current.discard())

    expect(api.discard.mock.calls[0]![0].body).toEqual({ ...TARGET, runId: 'R' })
  })
})
