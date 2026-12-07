import { useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import type { ChatContext, ProcessManagerCauseMove } from 'thefactory-tools/types'
import { processStopCauseView, type ProcessStopCausePending } from 'thefactory-ui/headless'
import ToneBadge from '../../src/native/compound/chips/ToneBadge'
import RunNeedsYouCard from '../../src/native/compound/process/RunNeedsYouCard'
import RunStopCauseCard from '../../src/native/compound/process/RunStopCauseCard'
import { STOP_CAUSE_CASES, STOP_CAUSE_STEP, type StopCauseCase } from '../scenes/stopCauseFixtures'
import type { NativeView } from './views'

function Phone({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>{children}</View>
    </ScrollView>
  )
}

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
    <Phone>
      {view.state === 'offer' ? (
        <RunNeedsYouCard
          where={<ToneBadge tone="on_hold" label={STOP_CAUSE_STEP} />}
          tone="on_hold"
        >
          <RunStopCauseCard view={view} embedded onTake={take} />
        </RunNeedsYouCard>
      ) : (
        <RunStopCauseCard view={view} onOpenChat={setOpened} />
      )}
      <Text testID="opened-readout" style={{ fontSize: 11, fontFamily: 'monospace' }}>
        {opened ? `Opened: ${JSON.stringify(opened)}` : 'Opened: nothing yet'}
      </Text>
    </Phone>
  )
}

/** A stop caused in another project on mobile, at `?view=stop-cause&state=offer|held|delivered`, the same states as the web scene. */
export const STOP_CAUSE_VIEWS: readonly NativeView[] = [
  {
    id: 'stop-cause',
    title: 'Stop caused in another project',
    render: (address) => {
      const state = address.get('state')
      return <StopCause kase={state === 'held' || state === 'delivered' ? state : 'offer'} />
    },
  },
]
