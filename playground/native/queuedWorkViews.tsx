import { ScrollView, Text, View } from 'react-native'
import { processStepStates } from 'thefactory-tools/utils'

import {
  processNodeLook,
  processNodeState,
  processStepRowView,
  processTimeDetailsView,
} from '../../src/headless'
import TimeDetailsBody from '../../src/native/compound/chips/TimeDetailsBody'
import ProcessCheckList from '../../src/native/compound/process/ProcessCheckList'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  QUEUED_CHECK_STEP,
  QUEUED_DONE_TIME,
  QUEUED_DONE_WORK_MS,
  QUEUED_NOW,
  queuedCheckRun,
  queuedCheckState,
} from '../scenes/queuedWorkFixtures'
import type { NativeView } from './views'

/**
 * The checks step on a phone at a place in the line: its row's name and line as the pipeline reads
 * them from `processStepRowView`, the list under it, and its time once done.
 */
function QueuedStep({ id }: { id: string | null }) {
  const { theme, status } = useNativeTheme()
  const state = queuedCheckState(id)
  const run = queuedCheckRun(state.attempt)
  const step = processStepStates(run).find((one) => one.step.id === 'checks')!
  const row = processStepRowView(step, undefined, run, undefined, QUEUED_NOW)
  const look = processNodeLook(processNodeState(step, undefined), false, 0)
  const time =
    state.id === 'done' ? processTimeDetailsView(QUEUED_DONE_TIME, QUEUED_DONE_WORK_MS) : undefined
  return (
    <ScrollView style={{ backgroundColor: theme.surface.base }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>
        <View
          testID="queued-step-row"
          style={{
            flexDirection: 'row',
            gap: 10,
            padding: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
          }}
        >
          <View
            style={{
              width: 10,
              height: 10,
              marginTop: 4,
              borderRadius: 5,
              backgroundColor: status[look.tone].softFg,
            }}
          />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '600', color: theme.text.primary }}>
              {step.step.name}
            </Text>
            {row.result ? (
              <Text numberOfLines={2} style={{ fontSize: 12.5, color: theme.text.secondary }}>
                {row.result}
              </Text>
            ) : null}
          </View>
        </View>
        <ProcessCheckList step={QUEUED_CHECK_STEP} latest={state.attempt} now={QUEUED_NOW} />
        {time ? <TimeDetailsBody view={time} /> : null}
      </View>
    </ScrollView>
  )
}

export const QUEUED_WORK_VIEWS: readonly NativeView[] = [
  {
    id: 'queued-check-step',
    title:
      'Checks step in the queue (?state=queued-next|queued-in-line|queued-for-project|queued-for-project-holder-waits|running|done)',
    render: (address) => <QueuedStep id={address.get('state')} />,
  },
]
