import { useState, type ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { GetProcessRunSlotsResponse } from '../../src/headless/api/generated/types.gen'
import { RUN_SLOTS_COPY } from '../../src/headless/utils/runSlotsConstants'
import { stripRunSlotWaitParenthetical } from '../../src/headless/utils/runSlots'
import ToneBadge from '../../src/native/compound/chips/ToneBadge'
import { RunSlotsChip } from '../../src/native/compound/process/RunSlotsChip'
import { Button } from '../../src/native/primitives/Button'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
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
  RUN_SLOTS_STATE_IDS,
  type RunSlotsStateId,
} from '../scenes/runSlotsFixtures'
import type { NativeView } from './views'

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
  onLeave,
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
  onLeave?: () => void
}) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ width: 390, maxWidth: '100%', backgroundColor: theme.surface.raised }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 14,
          paddingVertical: 10,
        }}
      >
        <Text style={{ flexShrink: 1, fontSize: 15, fontWeight: '600', color: theme.text.primary }}>
          {title}
        </Text>
        <ToneBadge tone={tone} label={status} />
        <RunSlotsChip
          runId={runId}
          fixture={{
            ...(snapshot ? { snapshot } : {}),
            ...(loading ? { loading } : {}),
            ...(error ? { error } : {}),
          }}
          defaultOpen={defaultOpen ?? false}
        />
      </View>
      {headline ? (
        <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary, padding: 14 }}>
          {headline}
        </Text>
      ) : null}
      {onLeave ? (
        <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
          <Button size="sm" variant="secondary" onPress={onLeave}>
            {LEAVE}
          </Button>
        </View>
      ) : null}
    </View>
  )
}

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
      {...(left ? {} : { onLeave: () => setLeft(true) })}
    />
  )
}

function body(id: RunSlotsStateId): ReactNode {
  switch (id) {
    case 'individual-queued':
      return <QueuedIndividual startOpen={false} />
    case 'individual-open':
      return <QueuedIndividual startOpen />
    case 'over-cap':
      return (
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
      return (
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
      return (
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
      return (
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
      return (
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
      return (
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

/**
 * The run-slots chip on a phone, at `?view=run-slots&state=` one of the web
 * scene's states. Fixture slots, not a live poll.
 */
export const RUN_SLOTS_VIEWS: NativeView[] = [
  {
    id: 'run-slots',
    title: 'Run slots',
    render: (address) => {
      const asked = address.get('state') ?? 'individual-queued'
      const id = (
        (RUN_SLOTS_STATE_IDS as readonly string[]).includes(asked) ? asked : 'individual-queued'
      ) as RunSlotsStateId
      return <View key={id}>{body(id)}</View>
    },
  },
]
