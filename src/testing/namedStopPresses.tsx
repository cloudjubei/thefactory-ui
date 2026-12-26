import type { ComponentType } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ProcessParkChoice, ProcessRun } from 'thefactory-tools/types'
import { expect, it, vi } from 'vitest'

import {
  PROCESS_PUBLISH_NOW_COPY,
  type ParkAnswerHolds,
  type ProcessSignOffBaseRow,
  type UseProcessDelivery,
} from '../headless'
import { publishProcessRunNow } from '../headless/api/processDeliveryApi'

type PublishNow = ComponentType<{ runId: string; parkedAt?: number }>
type SignoffBase = ComponentType<{
  run: Pick<ProcessRun, 'id' | 'park'>
  delivery: UseProcessDelivery
  choices: readonly ProcessParkChoice[]
  holds: ParkAnswerHolds
}>

const RUN = { id: 'r1', park: { reason: 'gate', stepId: 'sign-off', message: '', parkedAt: 7 } }

const PUSHED = {
  runId: 'r1',
  name: 'Recipes',
  base: {
    badge: { label: 'Up to date', tone: 'done' },
    text: '',
    files: [],
    pushed: {
      text: '2 commits pushed',
      commits: [],
      bringIn: { label: 'Bring them in', detail: '', busy: false },
    },
  },
} as unknown as ProcessSignOffBaseRow

/** A run's own buttons beside its answers: what they do is sent for the stop they were shown at. */
export function namedStopPresses(Publish: PublishNow, Base: SignoffBase): void {
  it('publishes a run now for the stop it was shown at', async () => {
    vi.mocked(publishProcessRunNow).mockResolvedValue({ repos: [] })
    render(<Publish runId="r1" parkedAt={7} />)
    await act(
      async () =>
        void fireEvent.click(screen.getByRole('button', { name: PROCESS_PUBLISH_NOW_COPY.action })),
    )
    expect(vi.mocked(publishProcessRunNow).mock.calls).toEqual([['r1', 7]])
  })

  it('brings in what was pushed for the sign-off it was shown at', () => {
    const bringInPushed = vi.fn(async () => true)
    render(
      <Base
        run={RUN as Pick<ProcessRun, 'id' | 'park'>}
        delivery={{ signOffBase: [PUSHED], bringInPushed } as unknown as UseProcessDelivery}
        choices={[]}
        holds={{}}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Bring them in' }))
    expect(bringInPushed.mock.calls).toEqual([['r1', 7]])
  })
}
