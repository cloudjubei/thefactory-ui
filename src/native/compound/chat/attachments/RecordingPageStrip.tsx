import { Pressable, Text, View } from 'react-native'
import { RECORDING_PAGES_TEXT } from '../../../../headless/utils/recordingPagesConstants'
import type { RecordingPageBlock } from '../../../../headless/utils/recordingPagesTypes'

export interface RecordingPageStripProps {
  blocks: readonly RecordingPageBlock[]
  /** Goes to the second a page was visited. */
  onSeek: (timeSec: number) => void
}

/**
 * Under a recording's scrubber: one block a page visited, as long as the visit, its name readable
 * without hover; the page showing now is bold. A press goes to where its visit began. Native peer
 * of web's `RecordingPageStrip`.
 */
export default function RecordingPageStrip({ blocks, onSeek }: RecordingPageStripProps) {
  if (!blocks.length) return null
  return (
    <View accessibilityLabel={RECORDING_PAGES_TEXT.strip} style={{ height: 20, width: '100%' }}>
      {blocks.map((block) => (
        <Pressable
          key={block.key}
          accessibilityRole="button"
          accessibilityLabel={RECORDING_PAGES_TEXT.goTo(block.label)}
          accessibilityState={{ selected: block.current }}
          onPress={() => onSeek(block.startSec)}
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${block.at * 100}%`,
            width: `${block.width * 100}%`,
            justifyContent: 'center',
            paddingHorizontal: 6,
            borderRightWidth: 2,
            borderRightColor: '#000000',
            backgroundColor: block.current ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)',
          }}
        >
          <Text
            numberOfLines={1}
            style={{
              fontSize: 11,
              fontWeight: block.current ? '600' : '400',
              color: block.current ? '#ffffff' : 'rgba(255,255,255,0.8)',
            }}
          >
            {block.label}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}
