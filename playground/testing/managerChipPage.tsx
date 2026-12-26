import type { ComponentType } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { ProcessManagerLimits, ProcessRun } from 'thefactory-tools/types'
import { FilesProvider, PROCESS_MANAGER_LIMITS_COPY, useApi } from 'thefactory-ui/headless'
import { expect, it, vi } from 'vitest'

import { MANAGER_CHIP_RUN } from '../scenes/managerChipFixtures'
import { FixtureRefusal, OnFixtures } from '../scenes/onFixtures'
import { pipelineRoutes } from './pipelinePressesFixtures'

const WAIT = { timeout: 20_000 }
const TEST_MS = 60_000
const ENDED = 'This run has ended: its manager limits can no longer be raised.'

const limits = (questions: number): ProcessManagerLimits => ({
  turns: 20,
  spendUsd: 10,
  wallClockMs: 2 * 60 * 60_000,
  questions,
})

const run = (over: Partial<ProcessRun>, questions: number, used?: number): ProcessRun =>
  ({
    ...MANAGER_CHIP_RUN,
    status: 'running',
    park: undefined,
    input: { manager: { limits: limits(questions), autonomy: 'act' } },
    manager: used === undefined ? undefined : { questions: used, turnCosts: [] },
    ...over,
  }) as ProcessRun

type Hears = { onMessage: (message: { data: string }) => void }

/** A run's page on fixtures: the Manager chip's limits, and what a raise from it sends. */
export function managerChipPage(Pipeline: ComponentType<{ runId: string }>): void {
  let tell = (_run: ProcessRun) => {}
  function Host() {
    const { ws } = useApi()
    tell = (next) =>
      (ws as unknown as Hears).onMessage({
        data: JSON.stringify({ event: 'process:run-update', data: { runId: next.id, run: next } }),
      })
    return null
  }

  const page = (runs: readonly ProcessRun[], refusal?: string) => {
    const sent = vi.fn()
    render(
      <OnFixtures
        routes={{
          ...pipelineRoutes(runs[0]!, () => {}),
          '/api/v1/process-runs/{runId}': ({ runId }) => {
            const found = runs.find((r) => r.id === runId)
            if (!found) throw new FixtureRefusal(404, { error: 'No such run.' })
            return found
          },
          'POST /api/v1/process-runs/{runId}/manager/limits': (_params, _query, body) => {
            sent((body as { limits: unknown }).limits)
            if (refusal) throw new FixtureRefusal(400, { error: refusal })
            return { runId: runs[0]!.id }
          },
        }}
      >
        <Host />
        <FilesProvider>
          <MemoryRouter>
            <Pipeline runId={runs[0]!.id} />
          </MemoryRouter>
        </FilesProvider>
      </OnFixtures>,
    )
    return sent
  }

  const openLimits = async () => {
    const chip = await screen.findByText(/^Manager · /, {}, WAIT)
    fireEvent.click(chip)
    await waitFor(() => expect(callout()).not.toBeNull(), WAIT)
  }
  const callout = () => screen.queryByLabelText(PROCESS_MANAGER_LIMITS_COPY.callout)
  const raise = () => screen.queryByRole('button', { name: PROCESS_MANAGER_LIMITS_COPY.raise })
  const askOneMoreQuestion = async () => {
    fireEvent.click(raise()!)
    fireEvent.click(
      screen.getByRole('button', { name: PROCESS_MANAGER_LIMITS_COPY.higher('Questions') }),
    )
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: PROCESS_MANAGER_LIMITS_COPY.apply }))
    })
  }

  it(
    'on a variant’s page shows and raises the limits of its top-level run, however far down it is',
    async () => {
      const root = run({ id: 'root-live' }, 8, 3)
      const feature = run({ id: 'feature-live', parentRunId: root.id }, 6)
      const variant = run(
        { id: 'variant-live', parentRunId: feature.id, variant: 'b', status: 'succeeded' } as never,
        5,
      )
      const sent = page([variant, feature, root])
      await openLimits()
      expect(callout()!.textContent).toContain('3 / 8')
      await askOneMoreQuestion()
      expect(sent.mock.calls).toEqual([[{ questions: 9 }]])
      expect(callout()!.textContent).toContain('3 / 9')
    },
    TEST_MS,
  )

  it(
    'on a variant’s page of an ended top-level run offers no raise, whatever the variant’s own status',
    async () => {
      const root = run({ id: 'root-ended', status: 'succeeded' }, 8, 3)
      const variant = run({ id: 'variant-ended', parentRunId: root.id, variant: 'b' } as never, 5)
      page([variant, root])
      await openLimits()
      expect(callout()!.textContent).toContain('3 / 8')
      expect(raise()).toBeNull()
    },
    TEST_MS,
  )

  it(
    'keeps why a raise was refused once the run ended, and drops it when the run is revived',
    async () => {
      const live = run({ id: 'refused' }, 5, 2)
      page([live], ENDED)
      await openLimits()
      await askOneMoreQuestion()
      await waitFor(() => expect(callout()!.textContent).toContain(ENDED), WAIT)
      expect(callout()!.textContent).toContain('2 / 5')
      act(() => tell({ ...live, status: 'cancelled', updatedAt: live.updatedAt + 10 }))
      expect(callout()!.textContent).toContain(ENDED)
      expect(raise()).toBeNull()
      act(() => tell({ ...live, updatedAt: live.updatedAt + 20 }))
      expect(raise()).not.toBeNull()
      expect(callout()!.textContent).not.toContain(ENDED)
    },
    TEST_MS,
  )
}
