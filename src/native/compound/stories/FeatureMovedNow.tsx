import { Text, View } from 'react-native'
import type { FeatureMovedTo } from 'thefactory-tools/types'
import { featureMoveRef } from 'thefactory-tools/utils'

import { FEATURE_MOVED_NOW } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import DependencyRef from './DependencyRef'

export type FeatureMovedNowProps = {
  movedTo: FeatureMovedTo
}

/**
 * What a moved feature shows in place of its description: Now, and the chip of
 * the feature it became in the other project, which opens it.
 * Web peer: `web/compound/stories/FeatureMovedNow`.
 */
export default function FeatureMovedNow({ movedTo }: FeatureMovedNowProps) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
      <Text style={{ fontSize: 12, color: theme.text.muted }}>{FEATURE_MOVED_NOW}</Text>
      <DependencyRef dependency={featureMoveRef(movedTo)} />
    </View>
  )
}
