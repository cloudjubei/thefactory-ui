import { Pressable, Text } from 'react-native'
import type { WorkQueueEntry } from 'thefactory-tools/types'

import type { UseWorkQueue } from '../../../headless/hooks/useWorkQueue'
import { queueChipView } from '../../../headless/utils/supervisorDrawer'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type QueueChipProps = {
  /** The scope's queue hook: its view places the entry, and its `add` queues it at once. */
  queue: Pick<UseWorkQueue, 'view' | 'add'>
  entry: WorkQueueEntry
  /** False for work done or running: then only a queued entry shows. */
  startable: boolean
  /** Open the supervisor's Queue tab with this entry outlined. */
  onOpenQueue: (entryKey: string) => void
}

/** Native peer of the web `QueueChip`; its press is its own, never the row's. */
export default function QueueChip({ queue, entry, startable, onOpenQueue }: QueueChipProps) {
  const { theme, status } = useNativeTheme()
  const view = queueChipView(queue.view, entry, startable)
  if (!view) return null
  const pill = {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    alignSelf: 'flex-start' as const,
  }
  const label = { fontSize: 11, fontWeight: '600' as const, lineHeight: 18 }
  if (view.kind === 'add') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={view.label}
        accessibilityHint={view.title}
        hitSlop={6}
        onPress={() => queue.add(entry)}
        style={{ ...pill, borderStyle: 'dashed', borderColor: theme.border.strong }}
      >
        <Text style={{ ...label, color: theme.text.secondary }}>{view.label}</Text>
      </Pressable>
    )
  }
  const tone = status[view.tone]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={view.label}
      accessibilityHint={view.title}
      hitSlop={6}
      onPress={() => onOpenQueue(view.key)}
      style={{ ...pill, backgroundColor: tone.softBg, borderColor: tone.softBorder }}
    >
      <Text style={{ ...label, color: tone.softFg }}>{view.label}</Text>
    </Pressable>
  )
}
