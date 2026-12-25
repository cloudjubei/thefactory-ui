import { View } from 'react-native'
import type { GoalLoopBanner as GoalLoopBannerView } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import GoalLoopText from './GoalLoopText'
import GoalLoopTinted from './GoalLoopTinted'

export interface GoalLoopBannerProps {
  banner: GoalLoopBannerView
  /** Goes on after a fault of the host, or without changes that no longer hold. */
  onGoOn: () => void
  onRaiseBudget: (byUsd: number) => void
  onNewLoop: () => void
}

/** Native peer of web's `GoalLoopBanner`: what a loop that waits or reached its target leads with, and the way on. */
export default function GoalLoopBanner({
  banner,
  onGoOn,
  onRaiseBudget,
  onNewLoop,
}: GoalLoopBannerProps) {
  const { status } = useNativeTheme()
  const tone = status[banner.tone]
  const act = (action: GoalLoopBannerView['actions'][number]) => {
    if (action.kind === 'go-on') onGoOn()
    else if (action.kind === 'budget') onRaiseBudget(action.byUsd)
    else onNewLoop()
  }
  return (
    <GoalLoopTinted
      tint={tone.softBg}
      share={0.6}
      border={tone.softBorder}
      style={{ gap: nativeSpace[5] }}
    >
      <View>
        <GoalLoopText accessibilityRole="header" size={15} weight="700">
          {banner.title}
        </GoalLoopText>
        <GoalLoopText>{banner.body}</GoalLoopText>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[4] }}>
        {banner.actions.map((action, at) => (
          <Button
            key={action.label}
            size="sm"
            variant={at === 0 && action.kind !== 'new-loop' ? 'primary' : 'secondary'}
            onPress={() => act(action)}
          >
            {action.label}
          </Button>
        ))}
      </View>
    </GoalLoopTinted>
  )
}
