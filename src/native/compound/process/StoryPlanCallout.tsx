import { Pressable, Text, View } from 'react-native'
import type { ProcessRun } from 'thefactory-tools/types'

import {
  STORY_PLAN_OPEN_RUN,
  storyPlanDecisions,
  storyPlanRunPhase,
  useProcessRun,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import PlanGateBlock from './PlanGateBlock'
import PlanGateDecisions from './PlanGateDecisions'

export type StoryPlanCalloutProps = {
  run: Pick<ProcessRun, 'id' | 'projectId' | 'storyId' | 'status' | 'park' | 'ledger' | 'updatedAt'>
  onOpenRun: (runId: string) => void
}

/** Native peer of the web `StoryPlanCallout`. */
export default function StoryPlanCallout({ run, onOpenRun }: StoryPlanCalloutProps) {
  const { theme, status } = useNativeTheme()
  const live = useProcessRun(run.id)
  const current = live.run ?? run
  const ready = storyPlanRunPhase(current) === 'ready'
  const decisions = storyPlanDecisions(storyPlanRunPhase(current), live.answering?.choice)
  return (
    <View
      style={{
        gap: 8,
        padding: 12,
        borderRadius: nativeRadii[3],
        backgroundColor: status.review.softBg,
        borderColor: status.review.softBorder,
        borderWidth: 1,
      }}
    >
      <PlanGateBlock run={current} />
      <PlanGateDecisions
        decisions={decisions}
        onDecide={(choice, note) => void live.resume(choice, note)}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => onOpenRun(run.id)}
        style={{
          alignSelf: 'flex-start',
          borderRadius: nativeRadii[2],
          paddingHorizontal: 10,
          paddingVertical: 4,
          backgroundColor: theme.accent.softBg,
          borderColor: theme.accent.softBorder,
          borderWidth: 1,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '500', color: theme.accent.softFg }}>
          {ready ? STORY_PLAN_OPEN_RUN.ready : STORY_PLAN_OPEN_RUN.other}
        </Text>
      </Pressable>
    </View>
  )
}
