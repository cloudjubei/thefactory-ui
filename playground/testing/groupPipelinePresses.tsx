import type { ComponentType } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ProcessGroupRun } from 'thefactory-tools/types'
import { FilesProvider, PARK_ANSWERS_COPY, STOP_DRAFT_COPY, useApi } from 'thefactory-ui/headless'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'

import { GROUP_STOP_NOTE_STATES } from '../scenes/groupStopNoteFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import { groupPipelineRoutes, groupStoppedAt } from './groupPipelineFixtures'
import { STALE_ANSWER } from './pipelinePressesFixtures'

const WAIT = { timeout: 20_000 }

const TEST_MS = 60_000

const STOPPED = GROUP_STOP_NOTE_STATES.find((state) => state.id === 'answers')!.group

const NOTE = 'Remove the old copy.'

const REFRESH_KEY = 'provider@9f2c1d7'

const contractStop = (run: ProcessGroupRun): ProcessGroupRun =>
  ({
    ...run,
    park: {
      ...run.park!,
      reason: 'contract-not-ready',
      contract: {
        consumerId: 'recipes-web',
        canRequestRefresh: true,
        refresh: { key: REFRESH_KEY },
      },
    },
  }) as unknown as ProcessGroupRun

type Hears = { onMessage: (message: { data: string }) => void }

/** Tells the page the group run changed, as the host does. */
function Host({ hears }: { hears: (tell: (run: ProcessGroupRun) => void) => void }) {
  const { ws } = useApi()
  hears((run) =>
    (ws as unknown as Hears).onMessage({
      data: JSON.stringify({
        event: 'process:group-run-update',
        data: { groupRunId: run.id, run },
      }),
    }),
  )
  return null
}

/** A group run's page on fixtures, from the note written at its stop to the answer sent. */
export function groupPipelinePresses(
  Pipeline: ComponentType<{ groupRunId: string; onOpenLegRun: () => void }>,
): void {
  let tell = (_run: ProcessGroupRun) => {}
  /** The page of `run`; an answer finds it at `next`, when given, and is refused. */
  const page = (run: ProcessGroupRun, next?: ProcessGroupRun) => {
    const sent = vi.fn()
    render(
      <OnFixtures routes={groupPipelineRoutes(run, sent, next)}>
        <Host hears={(told) => (tell = told)} />
        <FilesProvider>
          <MemoryRouter>
            <Pipeline groupRunId={run.id} onOpenLegRun={() => {}} />
          </MemoryRouter>
        </FilesProvider>
      </OnFixtures>,
    )
    return sent
  }
  const said = () => document.body.textContent ?? ''
  const field = () => screen.queryByRole('textbox')
  const write = async () => {
    await screen.findByText('Run this leg again', undefined, WAIT)
    await act(async () => undefined)
    fireEvent.click(screen.getAllByRole('button', { name: PARK_ANSWERS_COPY.addNote })[0]!)
    fireEvent.change(field()!, { target: { value: NOTE } })
  }
  const press = (name: string | RegExp) =>
    act(async () => void fireEvent.click(screen.getByRole('button', { name })))

  it(
    'names the stop its answer is for',
    async () => {
      const sent = page(STOPPED)
      await write()
      await press('Run this leg again')
      expect(sent.mock.calls).toEqual([
        [{ choice: 'retry-leg', note: NOTE, parkedAt: STOPPED.park!.parkedAt }],
      ])
      await waitFor(() => expect(screen.queryByText('Run this leg again')).toBeNull(), WAIT)
      expect(said()).not.toContain(NOTE)
    },
    TEST_MS,
  )

  it(
    'keeps the words of an answer that came too late, says why, and shows the stop it is at',
    async () => {
      const sent = page(STOPPED, groupStoppedAt(STOPPED, 77))
      await write()
      await press('Run this leg again')
      await waitFor(() => expect(said()).toContain(STOP_DRAFT_COPY.changed), WAIT)
      expect(said()).toContain(STALE_ANSWER)
      expect(said()).toContain(NOTE)
      expect(field()).toBeNull()
      await press('Run this leg again')
      expect(sent.mock.calls[1]).toEqual([{ choice: 'retry-leg', parkedAt: 77 }])
    },
    TEST_MS,
  )

  it(
    'keeps words from a stop that went, by way of the group run going on',
    async () => {
      page(STOPPED)
      await write()
      const { park: _, ...going } = STOPPED
      act(() => tell({ ...going, status: 'running' }))
      expect(field()).toBeNull()
      expect(said()).toContain(NOTE)
      act(() => tell(groupStoppedAt(STOPPED, 77)))
      expect(said()).toContain(STOP_DRAFT_COPY.changed)
      expect(said()).toContain(NOTE)
      fireEvent.click(screen.getAllByRole('button', { name: PARK_ANSWERS_COPY.addNote })[0]!)
      expect((field() as HTMLTextAreaElement).value).toBe(NOTE)
    },
    TEST_MS,
  )

  it(
    'approves the provider refresh it shows, by its key',
    async () => {
      const run = contractStop(STOPPED)
      const sent = page(run)
      await screen.findByText('Refresh the provider', undefined, WAIT)
      await act(async () => undefined)
      await press('Refresh the provider')
      expect(sent.mock.calls).toEqual([
        [
          {
            choice: 'refresh-contract',
            contractRefreshKey: REFRESH_KEY,
            parkedAt: run.park!.parkedAt,
          },
        ],
      ])
    },
    TEST_MS,
  )
}
