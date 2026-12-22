import { useState, type ReactNode } from 'react'
import type { GetProcessRunSlotsResponse } from '../../src/headless/api/generated/types.gen'
import { RUN_SLOTS_COPY } from '../../src/headless/utils/runSlotsConstants'
import { stripRunSlotWaitParenthetical } from '../../src/headless/utils/runSlots'
import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import { RunSlotsCluster } from '../../src/web/compound/process/RunSlotsChip'
import type { Scene, SceneState } from '../showcase/types'
import {
  EMPTY_SLOTS,
  GROUP_QUEUED_HEADLINE,
  GROUP_QUEUED_SLOTS,
  INDIVIDUAL_LEFT_SLOTS,
  INDIVIDUAL_QUEUED_HEADLINE,
  INDIVIDUAL_QUEUED_SLOTS,
  OVER_CAP_SLOTS,
  PLANNING_SLOTS,
  RUN_SLOTS_GROUP_ID,
  RUN_SLOTS_RUN_ID,
  RUN_SLOTS_STATE_COPY,
  RUN_SLOTS_STATE_IDS,
  type RunSlotsStateId,
} from './runSlotsFixtures'

const LEAVE = 'Take this run out of the queue'

function Frame({
  title,
  status,
  tone,
  runId,
  snapshot,
  loading,
  error,
  defaultOpen,
  headline,
  control,
}: {
  title: string
  status: string
  tone: 'queued' | 'running'
  runId: string
  snapshot?: GetProcessRunSlotsResponse
  loading?: boolean
  error?: string
  defaultOpen?: boolean
  headline?: string
  control?: ReactNode
}) {
  return (
    <div className="p-4">
      <div
        className="overflow-hidden rounded-lg border border-(--border-subtle) bg-(--surface-raised)"
        style={{ width: 720, maxWidth: '100%' }}
      >
        <RunSlotsCluster
          runId={runId}
          {...(snapshot ? { snapshot } : {})}
          {...(loading ? { loading } : {})}
          {...(error ? { error } : {})}
          {...(defaultOpen ? { defaultOpen } : {})}
        >
          {({ chip, panel }) => (
            <>
              <div className="flex min-w-0 flex-wrap items-center gap-2 px-3.5 py-2.5">
                <h1 className="m-0 min-w-0 truncate text-[15px] font-semibold text-(--text-primary)">
                  {title}
                </h1>
                <ToneBadge tone={tone}>{status}</ToneBadge>
                {chip}
              </div>
              {panel}
              {headline ? (
                <p className="m-0 border-t border-(--border-subtle) px-3.5 py-3 text-[13px] font-semibold text-(--text-primary)">
                  {headline}
                </p>
              ) : null}
            </>
          )}
        </RunSlotsCluster>
        {control ? (
          <div className="border-t border-(--border-subtle) px-3.5 py-3">{control}</div>
        ) : null}
      </div>
    </div>
  )
}

function Leave({ onLeave }: { onLeave: () => void }) {
  return (
    <button
      type="button"
      onClick={onLeave}
      className="inline-flex h-8 items-center rounded-md border border-(--border-default) px-2.5 text-[12px] text-(--text-secondary)"
    >
      {LEAVE}
    </button>
  )
}

/** A queued individual run, and the control that takes it out of the line. */
function QueuedIndividual({ startOpen }: { startOpen: boolean }) {
  const [left, setLeft] = useState(false)
  return (
    <Frame
      title="Inspect the live run-slot queue"
      status={left ? 'Running' : 'Parked'}
      tone={left ? 'running' : 'queued'}
      runId={RUN_SLOTS_RUN_ID}
      snapshot={left ? INDIVIDUAL_LEFT_SLOTS : INDIVIDUAL_QUEUED_SLOTS}
      defaultOpen={startOpen}
      headline={
        left ? 'The run is working.' : stripRunSlotWaitParenthetical(INDIVIDUAL_QUEUED_HEADLINE)
      }
      control={left ? undefined : <Leave onLeave={() => setLeft(true)} />}
    />
  )
}

function stateRender(id: RunSlotsStateId): () => ReactNode {
  switch (id) {
    case 'individual-queued':
      return () => <QueuedIndividual startOpen={false} />
    case 'individual-open':
      return () => <QueuedIndividual startOpen />
    case 'over-cap':
      return () => (
        <Frame
          title="Inspect the live run-slot queue"
          status="Parked"
          tone="queued"
          runId={RUN_SLOTS_RUN_ID}
          snapshot={OVER_CAP_SLOTS}
          defaultOpen
          headline={stripRunSlotWaitParenthetical(
            'Waiting for a free run slot (11 of 10 runs working, number 1 in line)',
          )}
        />
      )
    case 'planning':
      return () => (
        <Frame
          title="Inspect the live run-slot queue"
          status="Parked"
          tone="queued"
          runId={RUN_SLOTS_RUN_ID}
          snapshot={PLANNING_SLOTS}
          defaultOpen
          headline={stripRunSlotWaitParenthetical(
            'Waiting for a free planning slot (4 of 4 planners at work on this machine, number 1 in line)',
          )}
        />
      )
    case 'empty':
      return () => (
        <Frame
          title="Inspect the live run-slot queue"
          status="Running"
          tone="running"
          runId={RUN_SLOTS_RUN_ID}
          snapshot={EMPTY_SLOTS}
          defaultOpen
        />
      )
    case 'loading':
      return () => (
        <Frame
          title="Inspect the live run-slot queue"
          status="Parked"
          tone="queued"
          runId={RUN_SLOTS_RUN_ID}
          loading
          defaultOpen
        />
      )
    case 'error':
      return () => (
        <Frame
          title="Inspect the live run-slot queue"
          status="Parked"
          tone="queued"
          runId={RUN_SLOTS_RUN_ID}
          error={RUN_SLOTS_COPY.readFailed}
          defaultOpen
        />
      )
    case 'group-queued':
      return () => (
        <Frame
          title="Renewal reminders"
          status="Parked"
          tone="queued"
          runId={RUN_SLOTS_GROUP_ID}
          snapshot={GROUP_QUEUED_SLOTS}
          defaultOpen
          headline={stripRunSlotWaitParenthetical(GROUP_QUEUED_HEADLINE)}
        />
      )
  }
}

const states: SceneState[] = RUN_SLOTS_STATE_IDS.map((id) => ({
  id,
  title: RUN_SLOTS_STATE_COPY[id].title,
  description: RUN_SLOTS_STATE_COPY[id].description,
  render: stateRender(id),
}))

export const RUN_SLOTS_SCENES: Scene[] = [
  {
    id: 'run-slots',
    title: 'Run slots',
    component: 'RunSlotsChip',
    group: 'Process',
    description:
      'The run-slots chip beside a run’s status, and the scheduler queue it opens. Fixture slots, not a live poll: a queued individual run and a queued group run, the place clearing when the run leaves, an over-cap count, and loading, empty and error.',
    states,
  },
]
