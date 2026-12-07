import { useState } from 'react'
import type { ChatContext, ProcessManagerCauseMove } from 'thefactory-tools/types'
import { processStopCauseView, type ProcessStopCausePending } from 'thefactory-ui/headless'
// Not on the package's public surface: the pipeline draws its stop itself. The showcase reaches
// into the source for it, as the playground renders the library from source.
import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import RunNeedsYouCard from '../../src/web/compound/process/RunNeedsYouCard'
import RunStopCauseCard from '../../src/web/compound/process/RunStopCauseCard'
import type { Scene } from '../showcase/types'
import { STOP_CAUSE_CASES, STOP_CAUSE_STEP, type StopCauseCase } from './stopCauseFixtures'

/** What a row opened, shown under the card: fixture proof only, never product UI. */
function OpenedReadout({ opened }: { opened: ChatContext | undefined }) {
  return (
    <pre
      data-testid="opened-readout"
      className="m-0 rounded-md border border-dashed border-(--border-subtle) bg-(--surface-raised) p-2 text-[11px] text-(--text-secondary)"
    >
      {opened ? `Opened: ${JSON.stringify(opened)}` : 'Opened: nothing yet'}
    </pre>
  )
}

/** The stop as the run page draws it: the offer inside the stop card, the wait in its place. */
function StopCause({ kase }: { kase: StopCauseCase }) {
  const input = STOP_CAUSE_CASES[kase]
  const [pending, setPending] = useState<ProcessStopCausePending | undefined>()
  const [opened, setOpened] = useState<ChatContext | undefined>()
  const view = processStopCauseView({ ...input, ...(pending ? { pending } : {}) })
  if (!view) return null
  const take = (move: ProcessManagerCauseMove) => {
    if (pending || !input.holder.park) return
    setPending({ runId: input.holder.id, parkedAt: input.holder.park.parkedAt, move })
  }
  return (
    <div className="flex max-w-[760px] flex-col gap-3 pb-4">
      {view.state === 'offer' ? (
        <RunNeedsYouCard
          where={<ToneBadge tone="on_hold">{STOP_CAUSE_STEP}</ToneBadge>}
          tone="on_hold"
          className=""
        >
          <RunStopCauseCard view={view} embedded onTake={take} />
        </RunNeedsYouCard>
      ) : (
        <RunStopCauseCard view={view} onOpenChat={setOpened} />
      )}
      <OpenedReadout opened={opened} />
    </div>
  )
}

export const STOP_CAUSE_SCENES: Scene[] = [
  {
    id: 'stop-cause',
    title: 'Stop caused in another project',
    component: 'RunStopCauseCard',
    group: 'Process',
    description:
      'A run stopped and its manager found the cause in another project: the stop card offers Fix it here or Ask <project>; once one is taken the run waits on that request, its row and status opening it, and goes on by itself once it is delivered.',
    states: [
      {
        id: 'offer',
        title: 'Offer',
        description: 'Inside the stop card: what the run needs from Factory UI and both moves.',
        render: () => <StopCause kase="offer" />,
      },
      {
        id: 'held',
        title: 'Held',
        description:
          'Fixed here: waiting on Factory UI, the request with its status, and that project’s chat.',
        render: () => <StopCause kase="held" />,
      },
      {
        id: 'delivered',
        title: 'Delivered',
        description: 'The request is delivered: the run carries on by itself.',
        render: () => <StopCause kase="delivered" />,
      },
    ],
  },
]
