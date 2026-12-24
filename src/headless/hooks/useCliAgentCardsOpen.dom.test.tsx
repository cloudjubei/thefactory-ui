import type { ReactNode } from 'react'
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { AppSettingsProvider, useOptionalAppSettings } from '../contexts/AppSettingsContext'
import { useCliAgentCardsOpen } from './useCliAgentCardsOpen'
import type { SyncKVStorage } from './useStorageBackedState'

afterEach(cleanup)

function device() {
  const values = new Map<string, string>()
  const storage: SyncKVStorage = {
    get: (key) => values.get(key) ?? null,
    set: (key, value) => void values.set(key, value),
    keys: () => [...values.keys()],
  }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AppSettingsProvider storage={storage}>{children}</AppSettingsProvider>
  )
  return () =>
    renderHook(
      () => ({ cards: useCliAgentCardsOpen(), settings: useOptionalAppSettings()?.settings }),
      { wrapper },
    )
}

describe('useCliAgentCardsOpen', () => {
  it('remembers the open cards on the device, and forgets a card closed again', () => {
    const open = device()
    const first = open()
    expect(first.result.current.cards.isOpen('codex')).toBe(false)
    act(() => first.result.current.cards.toggle('codex'))
    act(() => first.result.current.cards.toggle('claude-code'))
    first.unmount()

    const second = open()
    expect(second.result.current.cards.isOpen('codex')).toBe(true)
    expect(second.result.current.cards.isOpen('claude-code')).toBe(true)
    expect(second.result.current.cards.isOpen('antigravity')).toBe(false)
    act(() => second.result.current.cards.toggle('codex'))
    second.unmount()

    expect(open().result.current.settings?.userPreferences.openCliAgentCards).toEqual({
      'claude-code': true,
    })
  })

  it.each([
    ['with app settings', device()],
    ['without them', () => renderHook(() => ({ cards: useCliAgentCardsOpen() }))],
  ] as const)('keeps both of two presses made at once, %s', (_, open) => {
    const { result } = open()
    act(() => {
      result.current.cards.toggle('codex')
      result.current.cards.toggle('cursor-agent')
    })
    expect(['codex', 'cursor-agent', 'antigravity'].map(result.current.cards.isOpen)).toEqual([
      true,
      true,
      false,
    ])
    act(() => {
      result.current.cards.toggle('codex')
      result.current.cards.toggle('codex')
    })
    expect(result.current.cards.isOpen('codex')).toBe(true)
  })

  it('lasts only while the view is open without app settings', () => {
    const view = renderHook(() => useCliAgentCardsOpen())
    act(() => view.result.current.toggle('codex'))
    expect(view.result.current.isOpen('codex')).toBe(true)
    view.unmount()
    expect(renderHook(() => useCliAgentCardsOpen()).result.current.isOpen('codex')).toBe(false)
  })
})
