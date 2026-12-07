import { Text } from 'react-native'
import type { StoryPlanFeatureMark } from 'thefactory-tools/types'

import { STORY_PLAN_MARK_LABELS, STORY_PLAN_MARK_TONES } from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type PlanGateMarkChipProps = {
  mark: StoryPlanFeatureMark
}

/** Native peer of the web `PlanGateMarkChip`. */
export default function PlanGateMarkChip({ mark }: PlanGateMarkChipProps) {
  const { status } = useNativeTheme()
  const tone = status[STORY_PLAN_MARK_TONES[mark]]
  return (
    <Text
      style={{
        fontSize: 10.5,
        fontWeight: '600',
        textTransform: 'uppercase',
        color: tone.softFg,
        backgroundColor: tone.softBg,
        borderColor: tone.softBorder,
        borderWidth: 1,
        borderRadius: nativeRadii.round,
        paddingHorizontal: 8,
        paddingVertical: 1,
        overflow: 'hidden',
      }}
    >
      {STORY_PLAN_MARK_LABELS[mark]}
    </Text>
  )
}
