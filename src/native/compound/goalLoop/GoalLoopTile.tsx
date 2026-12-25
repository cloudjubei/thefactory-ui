import { View } from 'react-native'
import { nativeAlpha, nativePalette, nativeRadii } from '../../../tokens/native'
import { IconLoop } from '../../icons'

export interface GoalLoopTileProps {
  /** `md` — the header's 32pt tile; `lg` — the start page's 52pt one. */
  size?: 'md' | 'lg'
}

/** Native peer of web's `GoalLoopTile`: the loop's own tile, in the shape every page's header leads with. */
export default function GoalLoopTile({ size = 'md' }: GoalLoopTileProps) {
  const box = size === 'md' ? 32 : 52
  const tint = nativePalette.brand[600]
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{
        width: box,
        height: box,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: size === 'md' ? nativeRadii[3] : 14,
        borderWidth: 1,
        borderColor: nativeAlpha(tint, 0.3),
        backgroundColor: nativeAlpha(tint, 0.1),
      }}
    >
      <IconLoop size={size === 'md' ? 18 : 28} />
    </View>
  )
}
