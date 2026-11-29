import { describe, expect, it, vi } from 'vitest'

import { connectReviewEvidenceRefresh } from './reviewEvidenceRefresh'
import { REVIEW_EVIDENCE_UPDATED_EVENT } from './reviewEvidenceRefreshConstants'

function fakeWs() {
  const handlers = new Map<string, Set<(data: unknown) => void>>()
  const reconnects = new Set<() => void>()
  return {
    on: <T = unknown>(event: string, handler: (data: T) => void) => {
      const set = handlers.get(event) ?? new Set()
      set.add(handler as (data: unknown) => void)
      handlers.set(event, set)
      return () => set.delete(handler as (data: unknown) => void)
    },
    onReconnect: (handler: () => void) => {
      reconnects.add(handler)
      return () => reconnects.delete(handler)
    },
    emit: (event: string, data: unknown) => handlers.get(event)?.forEach((h) => h(data)),
    reconnect: () => reconnects.forEach((h) => h()),
    listening: () => [...handlers.values()].reduce((n, set) => n + set.size, 0) + reconnects.size,
  }
}

describe('connectReviewEvidenceRefresh', () => {
  it('re-reads when this project’s evidence changed, and not for another project’s', () => {
    const ws = fakeWs()
    const refresh = vi.fn()
    connectReviewEvidenceRefresh(ws, 'p1', refresh)
    ws.emit(REVIEW_EVIDENCE_UPDATED_EVENT, { projectId: 'p2' })
    expect(refresh).not.toHaveBeenCalled()
    ws.emit(REVIEW_EVIDENCE_UPDATED_EVENT, { projectId: 'p1' })
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('does not re-read on a chat message: a filing is announced on its own', () => {
    const ws = fakeWs()
    const refresh = vi.fn()
    connectReviewEvidenceRefresh(ws, 'p1', refresh)
    ws.emit('chats:updated', { action: 'messages_added', context: { projectId: 'p1' } })
    expect(refresh).not.toHaveBeenCalled()
  })

  it('re-reads on a state change of this project’s runs, which can mark a filing replaced', () => {
    const ws = fakeWs()
    const refresh = vi.fn()
    connectReviewEvidenceRefresh(ws, 'p1', refresh)
    ws.emit('cli:run-update', { type: 'transcriptAppend', projectId: 'p1' })
    ws.emit('cli:run-update', { type: 'status', projectId: 'p2' })
    expect(refresh).not.toHaveBeenCalled()
    ws.emit('cli:run-update', { type: 'status', projectId: 'p1' })
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('re-reads after the socket reconnects, and stops listening once disconnected', () => {
    const ws = fakeWs()
    const refresh = vi.fn()
    const disconnect = connectReviewEvidenceRefresh(ws, 'p1', refresh)
    ws.reconnect()
    expect(refresh).toHaveBeenCalledTimes(1)
    disconnect()
    expect(ws.listening()).toBe(0)
  })

  it('treats an announcement that names no project as a change', () => {
    const ws = fakeWs()
    const refresh = vi.fn()
    connectReviewEvidenceRefresh(ws, 'p1', refresh)
    ws.emit(REVIEW_EVIDENCE_UPDATED_EVENT, undefined)
    expect(refresh).toHaveBeenCalledTimes(1)
  })
})
