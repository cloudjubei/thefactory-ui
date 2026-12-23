import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { SyncKVStorage } from '../hooks/useStorageBackedState'
import { getActiveRunnerKind } from '../api/generated'
import { LLMConfigsProvider, useLLMConfigs } from './LLMConfigsContext'

vi.mock('../api', () => ({
  useApi: () => ({
    ws: { on: () => () => {} },
    wsState: 'open',
  }),
}))

vi.mock('../api/AuthContext', () => ({
  useAuth: () => ({ token: 'test' }),
}))

vi.mock('../api/generated', () => ({
  listLlmConfigs: vi.fn(async () => ({ data: [] })),
  createLlmConfig: vi.fn(),
  deleteLlmConfig: vi.fn(),
  updateLlmConfig: vi.fn(),
  getActiveRunnerKind: vi.fn(async () => ({ data: { kind: 'cli' } })),
  setActiveRunnerKind: vi.fn(),
  setAgentRunApiEffort: vi.fn(),
  setAgentRunCliPick: vi.fn(),
  setAgentRunLlmConfig: vi.fn(),
}))

function memoryStorage(seed: Record<string, string>): SyncKVStorage {
  const data = new Map(Object.entries(seed))
  return {
    get: (key) => data.get(key) ?? null,
    set: (key, value) => {
      data.set(key, value)
    },
    keys: () => [...data.keys()],
  }
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('saved CLI picks', () => {
  it('keeps a saved Antigravity activity pick', async () => {
    const storage = memoryStorage({
      'thefactory-overseer-web:activeActivityCliModel': JSON.stringify({
        cli: 'antigravity',
        modelId: 'gemini-4-hydrogen-medium',
      }),
    })
    const { result } = renderHook(useLLMConfigs, {
      wrapper: ({ children }) => (
        <LLMConfigsProvider storage={storage}>{children}</LLMConfigsProvider>
      ),
    })
    await waitFor(() => expect(result.current.isLoaded).toBe(true))
    expect(result.current.activeActivityCliModel).toEqual({
      cli: 'antigravity',
      modelId: 'gemini-4-hydrogen-medium',
    })
  })

  it('keeps a saved Antigravity agent-run pick from the server', async () => {
    vi.mocked(getActiveRunnerKind).mockResolvedValue({
      data: {
        activeRunnerKind: 'cli',
        cli: { cli: 'antigravity', model: 'gemini-4-hydrogen-medium' },
      },
    } as never)
    const storage = memoryStorage({})
    const { result } = renderHook(useLLMConfigs, {
      wrapper: ({ children }) => (
        <LLMConfigsProvider storage={storage}>{children}</LLMConfigsProvider>
      ),
    })
    await waitFor(() =>
      expect(result.current.activeAgentRunCliModel).toEqual({
        cli: 'antigravity',
        modelId: 'gemini-4-hydrogen-medium',
      }),
    )
  })
})
