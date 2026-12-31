// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { expect, it } from 'vitest'

import { AppSettingsProvider } from '../contexts/AppSettingsContext'
import { useProjectViewSwitch } from './useProjectViewSwitch'

const template = { id: 'recipe-box', metadata: { isTemplate: true, hasApp: true } }

const data = new Map<string, string>()
const storage = {
  get: (key: string) => data.get(key) ?? null,
  set: (key: string, value: string) => void data.set(key, value),
  keys: () => [...data.keys()],
}

function wrapper({ children }: { children: ReactNode }) {
  return createElement(AppSettingsProvider, { storage, children })
}

it('answers App when the picked view hides the tab on screen, and nothing otherwise', () => {
  const { result, rerender } = renderHook(
    ({ tab }: { tab: 'git' | 'chat' }) => useProjectViewSwitch(template, tab),
    { wrapper, initialProps: { tab: 'git' } as { tab: 'git' | 'chat' } },
  )
  expect(result.current).toMatchObject({ offered: true, view: 'dev' })

  let opens: string | undefined
  act(() => void (opens = result.current.pick('template')))
  expect(opens).toBe('app')
  expect(result.current.view).toBe('template')

  act(() => void (opens = result.current.pick('dev')))
  expect(opens).toBeUndefined()
  rerender({ tab: 'chat' })
  act(() => void (opens = result.current.pick('template')))
  expect(opens).toBeUndefined()
})

it('is not offered for a project made from a template, or any other', () => {
  const made = { id: 'mine', metadata: { templateProvenance: { templateId: 'x', commit: 'y' } } }
  expect(renderHook(() => useProjectViewSwitch(made, 'chat')).result.current.offered).toBe(false)
  expect(renderHook(() => useProjectViewSwitch(undefined, 'chat')).result.current.offered).toBe(
    false,
  )
})
