// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { describe, expect, it } from 'vitest'

import { AppSettingsProvider } from '../contexts/AppSettingsContext'
import { PROJECT_VIEW_STORAGE_PREFIX } from '../utils/projectStorageKeysConstants'
import { useProjectViews } from './useProjectViews'
import type { SyncKVStorage } from './useStorageBackedState'

const TEMPLATE = { id: 'recipe-box', metadata: { isTemplate: true } }
const OTHER = { id: 'shelf', metadata: { isTemplate: true } }

function memory(): SyncKVStorage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    get: (key) => data.get(key) ?? null,
    set: (key, value) => void data.set(key, value),
    keys: () => [...data.keys()],
  }
}

const over = (storage: SyncKVStorage) => ({
  wrapper: ({ children }: { children: ReactNode }) =>
    createElement(AppSettingsProvider, { storage, children }),
})

describe('useProjectViews', () => {
  it('changes one project at once for every reader and keeps the pick on this device', () => {
    const storage = memory()
    const sidebar = renderHook(() => useProjectViews(), over(storage))
    const page = renderHook(() => useProjectViews(), over(storage))
    expect(page.result.current.viewOf(TEMPLATE)).toBe('dev')

    act(() => sidebar.result.current.setView('recipe-box', 'template'))

    expect(page.result.current.viewOf(TEMPLATE)).toBe('template')
    expect(page.result.current.viewOf(OTHER)).toBe('dev')
    expect(storage.data.get(`${PROJECT_VIEW_STORAGE_PREFIX}recipe-box`)).toBe('template')
    const later = renderHook(() => useProjectViews(), over(storage))
    expect(later.result.current.viewOf(TEMPLATE)).toBe('template')
  })

  it('shows no project, and any project outside the settings, as it starts', () => {
    const { result } = renderHook(() => useProjectViews())
    expect(result.current.viewOf(undefined)).toBe('dev')
    expect(result.current.viewOf(TEMPLATE)).toBe('dev')
  })
})
