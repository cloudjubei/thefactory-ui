import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { NotesPanelInput } from '../utils/notesPanelTypes'
import { useNotesPanel, useNotesPanelShownNote } from './useNotesPanel'

const INPUT: NotesPanelInput = { mine: [], agent: [], elsewhere: 0, phone: false }

describe('useNotesPanel', () => {
  it('moves the panel through tab, overlay and pin, and opens a message’s notes', () => {
    const { result } = renderHook(() => useNotesPanel(INPUT))
    expect(result.current.view.shown).toBe('hidden')
    act(() => result.current.reveal())
    expect(result.current.view.shown).toBe('revealed')
    act(() => result.current.leave())
    expect(result.current.view.shown).toBe('hidden')
    act(() => result.current.togglePin())
    expect(result.current.view.shown).toBe('pinned')
    act(() => result.current.hide())
    expect(result.current.view.shown).toBe('hidden')
    act(() => result.current.select('n1'))
    expect(result.current.view.selectedNoteId).toBe('n1')
    act(() => result.current.openMessage('agent', '10:44', 'a1'))
    expect([
      result.current.view.shown,
      result.current.view.caption,
      result.current.view.selectedNoteId,
    ]).toEqual(['pinned', 'Agent’s message, 10:44', 'a1'])
    act(() => result.current.showFile())
    expect(result.current.view.title).toBe('Notes on this file')
  })

  it('starts where it is told to', () => {
    const { result } = renderHook(() =>
      useNotesPanel(INPUT, {
        shown: 'pinned',
        focus: { kind: 'message', author: 'person', time: '9:00' },
        selectedNoteId: 'p',
      }),
    )
    expect(result.current.view.caption).toBe('Your message, 9:00')
  })
})

describe('useNotesPanelShownNote', () => {
  it('selects each note shown, once, and nothing while none is shown', () => {
    const select = vi.fn()
    const { rerender } = renderHook(({ shown }) => useNotesPanelShownNote({ select }, shown), {
      initialProps: { shown: null as string | null },
    })
    expect(select).not.toHaveBeenCalled()
    rerender({ shown: 'a' })
    rerender({ shown: 'a' })
    rerender({ shown: null })
    rerender({ shown: 'b' })
    expect(select.mock.calls).toEqual([['a'], ['b']])
  })
})
