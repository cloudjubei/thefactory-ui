// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { ProcessRun } from 'thefactory-tools/types'
import { useProcessRun } from 'thefactory-ui/headless'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { STOPPED_RUN } from '../testing/pipelinePressesFixtures'
import { FixtureRefusal, OnFixtures } from './onFixtures'

afterEach(cleanup)

const FINISH = 'POST /api/v1/process-runs/{runId}/finish-by-hand'
const DELEGATE = 'POST /api/v1/process-runs/{runId}/delegate'
const PAUSE = 'POST /api/v1/process-runs/{runId}/agent-pause/stop'
const DRAFT = { commit: 'abc1234', toStepId: 'checks' }

const opened = async (id: string, route: string, refusal: (next: ProcessRun) => object) => {
  const run = { ...STOPPED_RUN, id } as ProcessRun
  const next = { ...run, park: { ...run.park!, parkedAt: 77 }, updatedAt: 20 } as ProcessRun
  const read = vi.fn(() => run)
  const sent = vi.fn()
  const { result } = renderHook(() => useProcessRun(id), {
    wrapper: ({ children }) => (
      <OnFixtures
        routes={{
          '/api/v1/process-runs/{runId}': read,
          [route]: (_, __, body) => {
            sent(body)
            throw new FixtureRefusal(409, refusal(next))
          },
        }}
      >
        {children}
      </OnFixtures>
    ),
  })
  await waitFor(() => expect(result.current.run?.id).toBe(id))
  read.mockClear()
  return { result, read, sent }
}

const movedOn = (run: ProcessRun) => ({ error: 'It moved on.', code: 'stop-moved-on', run })

describe('an answer the host refuses', () => {
  it('hands an ask on naming the stop it was opened at, and shows the stop now when that is gone', async () => {
    const { result, read, sent } = await opened('run-hand-on', DELEGATE, movedOn)
    let handed: unknown
    await act(async () => void (handed = await result.current.delegate('Try the drawer.', 3)))
    expect(sent).toHaveBeenCalledWith({ note: 'Try the drawer.', parkedAt: 3 })
    expect(handed).toBeUndefined()
    expect(result.current.actionError).toBe('It moved on.')
    expect(result.current.run?.park?.parkedAt).toBe(77)
    expect(read).not.toHaveBeenCalled()
  })

  it('tells a finish for a stop that is gone from one whose commit is behind', async () => {
    const gone = await opened('run-finish-gone', FINISH, movedOn)
    await act(async () => void (await gone.result.current.finishByHand(DRAFT, 3)))
    expect(gone.sent).toHaveBeenCalledWith(expect.objectContaining({ parkedAt: 3 }))
    expect(gone.result.current.run?.park?.parkedAt).toBe(77)
    cleanup()
    const behind = await opened('run-finish-behind', FINISH, () => ({ error: 'It is behind.' }))
    await act(async () => void (await behind.result.current.finishByHand(DRAFT, 5)))
    expect(behind.result.current.actionError).toBe('It is behind.')
    expect(behind.result.current.run?.park?.parkedAt).toBe(STOPPED_RUN.park!.parkedAt)
    expect(behind.read).not.toHaveBeenCalled()
  })

  it('names the pause an answer to a paused agent is for, and shows the stop now when that is gone', async () => {
    const { result, sent } = await opened('run-pause-gone', PAUSE, movedOn)
    let taken: unknown
    await act(async () => void (taken = await result.current.decideAgentPause('stop', 'Enough.')))
    expect(taken).toBe(false)
    expect(sent).toHaveBeenCalledWith({
      decidedVia: 'web',
      note: 'Enough.',
      parkedAt: STOPPED_RUN.park!.parkedAt,
    })
    expect(result.current.actionError).toBe('It moved on.')
    expect(result.current.run?.park?.parkedAt).toBe(77)
  })
})
