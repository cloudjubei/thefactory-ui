import type { ComponentType } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ProcessRun } from 'thefactory-tools/types'
import {
  FilesProvider,
  PARK_ANSWERS_COPY,
  PARK_NOTE_COPY,
  STOP_DRAFT_COPY,
  useApi,
} from 'thefactory-ui/headless'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'

import { OnFixtures } from '../scenes/onFixtures'
import {
  missedLeadRun,
  missedNestedRoutes,
  missedParentRun,
  missedRoutes,
} from './missedAnswerFixtures'
import {
  pipelineRoutes,
  PRESSED_NOTE,
  SIGN_OFF_RUN,
  STALE_ANSWER,
  staleRoutes,
  STOPPED_RUN,
} from './pipelinePressesFixtures'

const WAIT = { timeout: 20_000 }

const TEST_MS = 60_000

type Hears = { onMessage: (message: { data: string }) => void }

/** Tells the page a run changed, as the host does. */
function Host({ hears }: { hears: (tell: (run: ProcessRun) => void) => void }) {
  const { ws } = useApi()
  hears((run) =>
    (ws as unknown as Hears).onMessage({
      data: JSON.stringify({ event: 'process:run-update', data: { runId: run.id, run } }),
    }),
  )
  return null
}

/** A run's page on fixtures, from a press on it to the answer sent and what every open page of the run shows. */
export function pipelinePresses(
  Pipeline: ComponentType<{ runId: string; onOpenRun?: (runId: string) => void }>,
): void {
  let tell = (_run: ProcessRun) => {}
  const pages = (run: ProcessRun, count: number, next?: ProcessRun, silent?: boolean) => {
    const sent = vi.fn()
    const routes = next ? staleRoutes(run, next, sent, silent) : pipelineRoutes(run, sent)
    render(
      <OnFixtures routes={routes}>
        <Host hears={(told) => (tell = told)} />
        <FilesProvider>
          <MemoryRouter>
            {Array.from({ length: count }, (_, at) => (
              <section key={at} aria-label={`page ${at}`}>
                <Pipeline runId={run.id} />
              </section>
            ))}
          </MemoryRouter>
        </FilesProvider>
      </OnFixtures>,
    )
    return sent
  }

  it(
    'shows the answer that was pressed on its way, and sends its words',
    async () => {
      const sent = pages(STOPPED_RUN, 1)
      const raises = () => screen.getAllByRole('button', { name: /Raise the limit and try again/ })
      await waitFor(() => expect(raises()).toHaveLength(2), WAIT)
      fireEvent.click(raises()[0]!)
      fireEvent.click(screen.getByRole('button', { name: PARK_ANSWERS_COPY.send }))
      await waitFor(() => expect(sent).toHaveBeenCalledTimes(1), WAIT)
      expect(sent.mock.calls[0]![0]).toMatchObject({ choice: 'retry', note: PRESSED_NOTE })
      expect(sent.mock.calls[0]![0]).not.toHaveProperty('recovery')
      expect(
        raises().map((b) => !!b.querySelector('[role="status"],[role="progressbar"]')),
      ).toEqual([true, false])
    },
    TEST_MS,
  )

  it.each([
    ['moved-on', '“A timer on each step” had moved on, so it did not take the answer.'],
    ['failed', 'The answer did not go through for “A timer on each step”.'],
  ] as const)(
    'names the run an answer for all of them missed (%s), once this one goes on, until it is closed',
    async (how, line) => {
      const onOpenRun = vi.fn()
      render(
        <OnFixtures routes={missedRoutes(how)}>
          <FilesProvider>
            <MemoryRouter>
              <Pipeline runId={missedLeadRun(how).id} onOpenRun={onOpenRun} />
            </MemoryRouter>
          </FilesProvider>
        </OnFixtures>,
      )
      await screen.findByText('All 3 runs', undefined, WAIT)
      await act(async () => undefined)
      fireEvent.click(screen.getAllByRole('button', { name: 'Try again' })[0]!)
      const said = () => document.body.textContent ?? ''
      await waitFor(() => expect(said()).toContain(line), WAIT)
      await waitFor(() => expect(screen.queryByText('All 3 runs')).toBeNull(), WAIT)
      expect(said()).toContain(line)
      expect(said()).not.toContain('Switch between cups and grams')
      fireEvent.click(screen.getByText('Open run'))
      expect(onOpenRun).toHaveBeenCalledWith('run-timer', 'recipes-web')
      fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
      expect(said()).not.toContain(line)
    },
    TEST_MS,
  )

  it(
    'still names the run an answer missed once the run it was given to, nested in this one, goes on',
    async () => {
      const parent = missedParentRun('failed')
      const line = 'The answer did not go through for “A timer on each step”.'
      render(
        <OnFixtures routes={missedNestedRoutes('failed')}>
          <Host hears={(told) => (tell = told)} />
          <FilesProvider>
            <MemoryRouter>
              <Pipeline runId={parent.id} />
            </MemoryRouter>
          </FilesProvider>
        </OnFixtures>,
      )
      await screen.findByText('All 3 runs', undefined, WAIT)
      await act(async () => undefined)
      fireEvent.click(screen.getAllByRole('button', { name: 'Try again' })[0]!)
      const said = () => document.body.textContent ?? ''
      await waitFor(() => expect(said()).toContain(line), WAIT)
      const { park: _, ...going } = parent
      act(() =>
        tell({ ...going, status: 'running', updatedAt: parent.updatedAt + 1 } as ProcessRun),
      )
      expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
      expect(said()).toContain(line)
    },
    TEST_MS,
  )

  it(
    'sends an answer with an added note once, however often it is pressed',
    async () => {
      const sent = pages({ ...STOPPED_RUN, id: 'run-noted-once' }, 1)
      const notes = () => screen.getAllByRole('button', { name: PARK_ANSWERS_COPY.addNote })
      await waitFor(() => expect(notes().length).toBeGreaterThan(0), WAIT)
      fireEvent.click(notes().at(-1)!)
      const submit = screen.getByRole('button', { name: /carry on/i })
      fireEvent.click(submit)
      fireEvent.click(submit)
      await waitFor(() => expect(sent).toHaveBeenCalled(), WAIT)
      expect(sent).toHaveBeenCalledTimes(1)
      expect(sent.mock.calls[0]![0]).toMatchObject({ choice: 'continue' })
    },
    TEST_MS,
  )

  it(
    'shows a sign-off’s answer on its way on every open page of the run',
    async () => {
      const sent = pages(SIGN_OFF_RUN, 2)
      const asks = () => screen.getAllByRole('button', { name: 'Request changes' })
      await waitFor(() => expect(asks()).toHaveLength(2), WAIT)
      fireEvent.click(asks()[0]!)
      fireEvent.click(await screen.findByRole('button', { name: PARK_NOTE_COPY.submitLabel }))
      await waitFor(() => expect(sent).toHaveBeenCalledTimes(1), WAIT)
      expect(screen.getAllByText('Sending it back…')).toHaveLength(2)
      await waitFor(
        () => expect(screen.queryByRole('button', { name: 'Request changes' })).toBeNull(),
        WAIT,
      )
    },
    TEST_MS,
  )

  it(
    'keeps words from a stop that went, by way of the run going on, and names the stop it answers',
    async () => {
      const run = { ...STOPPED_RUN, id: 'run-moved-on', manager: undefined } as ProcessRun
      const sent = pages(run, 1)
      const notes = () => screen.queryAllByRole('button', { name: PARK_ANSWERS_COPY.addNote })
      await waitFor(() => expect(notes().length).toBeGreaterThan(0), WAIT)
      fireEvent.click(notes().at(-1)!)
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Good enough.' } })
      const { park, ...going } = run
      act(() => tell({ ...going, status: 'running', updatedAt: 10 } as ProcessRun))
      expect(notes()).toHaveLength(0)
      expect(document.body.textContent).toContain('Good enough.')
      act(() => tell({ ...run, park: { ...park!, parkedAt: 77 }, updatedAt: 20 } as ProcessRun))
      expect(document.body.textContent).toContain(STOP_DRAFT_COPY.changed)
      fireEvent.click(screen.getByRole('button', { name: /carry on/i }))
      await waitFor(() => expect(sent).toHaveBeenCalledTimes(1), WAIT)
      expect(sent.mock.calls[0]![0]).toMatchObject({ choice: 'continue', parkedAt: 77 })
      expect(sent.mock.calls[0]![0]).not.toHaveProperty('note')
    },
    TEST_MS,
  )

  it(
    'says why an answer given for a stop the run left was not used, keeps its words and shows the stop it is at',
    async () => {
      const run = { ...STOPPED_RUN, id: 'run-stale', manager: undefined } as ProcessRun
      const next = { ...run, park: { ...run.park!, parkedAt: 77 }, updatedAt: 20 } as ProcessRun
      const sent = pages(run, 1, next)
      const notes = () => screen.queryAllByRole('button', { name: PARK_ANSWERS_COPY.addNote })
      await waitFor(() => expect(notes().length).toBeGreaterThan(0), WAIT)
      fireEvent.click(notes().at(-1)!)
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Good enough.' } })
      fireEvent.click(screen.getByRole('button', { name: /carry on/i }))
      await waitFor(() => expect(document.body.textContent).toContain(STALE_ANSWER), WAIT)
      await waitFor(
        () => expect(document.body.textContent).toContain(STOP_DRAFT_COPY.refused),
        WAIT,
      )
      expect(document.body.textContent).toContain('Good enough.')
      expect(screen.queryByRole('textbox')).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: /carry on/i }))
      await waitFor(() => expect(sent).toHaveBeenCalledTimes(2), WAIT)
      expect(sent.mock.calls[1]![0]).toMatchObject({ choice: 'continue', parkedAt: 77 })
      expect(sent.mock.calls[1]![0]).not.toHaveProperty('note')
    },
    TEST_MS,
  )

  it(
    'keeps a sign-off’s request for changes that came too late, and says why',
    async () => {
      const run = { ...SIGN_OFF_RUN, id: 'run-stale-sign-off' } as ProcessRun
      const next = {
        ...run,
        park: { ...run.park!, parkedAt: run.park!.parkedAt + 50 },
        updatedAt: run.updatedAt + 50,
      } as ProcessRun
      const sent = pages(run, 1, next, true)
      const asks = () => screen.getAllByRole('button', { name: 'Request changes' })
      await waitFor(() => expect(asks()).toHaveLength(1), WAIT)
      fireEvent.click(asks()[0]!)
      const send = await screen.findByRole('button', { name: PARK_NOTE_COPY.submitLabel })
      fireEvent.change(screen.getAllByRole('textbox')[0]!, { target: { value: 'Both sides.' } })
      fireEvent.click(send)
      await waitFor(() => expect(sent).toHaveBeenCalledTimes(1), WAIT)
      await waitFor(
        () => expect(document.body.textContent).toContain(STOP_DRAFT_COPY.refused),
        WAIT,
      )
      expect(document.body.textContent).toContain('Both sides.')
      expect(document.body.textContent).toContain(STALE_ANSWER)
      fireEvent.click(asks()[0]!)
      expect((screen.getAllByRole('textbox')[0] as HTMLTextAreaElement).value).toBe('Both sides.')
    },
    TEST_MS,
  )

  it(
    'says nothing was left behind once the words were sent',
    async () => {
      const run = { ...STOPPED_RUN, id: 'run-sent-on', manager: undefined } as ProcessRun
      const sent = pages(run, 1)
      const notes = () => screen.queryAllByRole('button', { name: PARK_ANSWERS_COPY.addNote })
      await waitFor(() => expect(notes().length).toBeGreaterThan(0), WAIT)
      fireEvent.click(notes().at(-1)!)
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Good enough.' } })
      fireEvent.click(screen.getByRole('button', { name: /carry on/i }))
      await waitFor(() => expect(sent).toHaveBeenCalledTimes(1), WAIT)
      act(() => tell({ ...run, park: { ...run.park!, parkedAt: 77 }, updatedAt: 20 } as ProcessRun))
      expect(document.body.textContent).not.toContain('Good enough.')
      expect(document.body.textContent).not.toContain(STOP_DRAFT_COPY.changed)
    },
    TEST_MS,
  )
}
