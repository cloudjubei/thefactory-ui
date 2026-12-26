import { act, renderHook } from '@testing-library/react'
import type { ProcessRun } from 'thefactory-tools/types'
import { expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ bringInProcessRunPushed: vi.fn() }))
vi.mock('../api/processRunBringInPushedApi', () => api)
vi.mock('../api', async (load) => ({
  ...(await load<typeof import('../api')>()),
  useApi: () => ({ client: 'web' }),
}))

import { useProcessRunBringInPushed } from './useProcessRunBringInPushed'

it('asks to bring in what was pushed for the stop it is offered at', async () => {
  const run = { id: 'r1', park: { reason: 'integration-failed', parkedAt: 7 } }
  api.bringInProcessRunPushed.mockResolvedValue(run)
  const { result } = renderHook(() => useProcessRunBringInPushed(run as unknown as ProcessRun))
  await act(async () => void (await result.current.bringIn()))
  expect(api.bringInProcessRunPushed.mock.calls).toEqual([['r1', 'web', 7]])
})
