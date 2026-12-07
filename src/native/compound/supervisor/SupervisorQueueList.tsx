import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { workQueueEntryKey } from 'thefactory-tools/utils'

import type { UseWorkQueue } from '../../../headless/hooks/useWorkQueue'
import { SUPERVISOR_DRAWER_COPY } from '../../../headless/utils/supervisorDrawerConstants'
import { WORK_QUEUE_COPY } from '../../../headless/utils/workQueueConstants'
import type { WorkQueueRowView } from '../../../headless/utils/workQueueTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconArrowDown, IconArrowUp, IconClose, IconPlus } from '../../icons'

export type SupervisorQueueListProps = {
  queue: Pick<
    UseWorkQueue,
    'view' | 'candidates' | 'error' | 'moveUp' | 'moveDown' | 'remove' | 'add'
  >
  onOpen?: (row: WorkQueueRowView) => void
  /** The key of the entry to outline. */
  highlightKey?: string
  /** Told where the outlined entry sits in the list, once laid out and whenever it is outlined anew. */
  onHighlightAt?: (y: number) => void
}

/** Native peer of the web `SupervisorQueueList`. */
export default function SupervisorQueueList({
  queue,
  onOpen,
  highlightKey,
  onHighlightAt,
}: SupervisorQueueListProps) {
  const { theme, status } = useNativeTheme()
  const [adding, setAdding] = useState(false)
  const rowAt = useRef(new Map<string, number>())
  const reportRef = useRef(onHighlightAt)
  reportRef.current = onHighlightAt
  useEffect(() => {
    const y = highlightKey === undefined ? undefined : rowAt.current.get(highlightKey)
    if (y !== undefined) reportRef.current?.(y)
  }, [highlightKey])
  const view = queue.view
  const candidates = queue.candidates
  const small = { fontSize: 12, color: theme.text.secondary }
  const iconButton = (label: string, disabled: boolean, onPress: () => void, icon: ReactNode) => (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={{ padding: 6, opacity: disabled ? 0.35 : 1 }}
    >
      {icon}
    </Pressable>
  )
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ ...small, flex: 1 }}>{SUPERVISOR_DRAWER_COPY.queueHint}</Text>
        {candidates.length > 0 ? (
          <Pressable
            accessibilityLabel={WORK_QUEUE_COPY.add}
            accessibilityRole="button"
            accessibilityState={{ expanded: adding }}
            onPress={() => setAdding((open) => !open)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              borderWidth: 1,
              borderColor: theme.border.default,
              backgroundColor: theme.surface.raised,
              borderRadius: 6,
              paddingHorizontal: 8,
              paddingVertical: 4,
            }}
          >
            <IconPlus size={14} color={theme.text.primary} />
            <Text style={{ fontSize: 12, color: theme.text.primary }}>{WORK_QUEUE_COPY.add}</Text>
          </Pressable>
        ) : null}
      </View>
      {view?.capReached ? (
        <Text style={{ fontSize: 12, color: status.on_hold.softFg }}>
          {WORK_QUEUE_COPY.capReached}
        </Text>
      ) : null}
      {queue.error ? (
        <Text style={{ fontSize: 12, color: status.stuck.fg }}>{queue.error}</Text>
      ) : null}
      {adding ? (
        <View
          accessibilityLabel={WORK_QUEUE_COPY.addPick}
          style={{
            borderWidth: 1,
            borderColor: theme.border.subtle,
            borderRadius: 8,
            backgroundColor: theme.surface.raised,
          }}
        >
          {candidates.map((candidate) => (
            <Pressable
              key={workQueueEntryKey(candidate.entry)}
              accessibilityLabel={`Queue ${candidate.title}`}
              accessibilityRole="button"
              onPress={() => {
                queue.add(candidate.entry)
                setAdding(false)
              }}
              style={{ paddingHorizontal: 12, paddingVertical: 10 }}
            >
              <Text style={{ fontSize: 14, color: theme.text.primary }}>{candidate.title}</Text>
              {candidate.where ? <Text style={small}>{candidate.where}</Text> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
      {view && view.rows.length === 0 ? (
        <Text style={{ fontSize: 13, color: theme.text.secondary }}>{WORK_QUEUE_COPY.empty}</Text>
      ) : null}
      {view?.rows.map((row) => {
        const tone = status[row.tone]
        const lit = row.key === highlightKey
        return (
          <View
            key={row.key}
            nativeID={row.key}
            testID={lit ? 'queue-row-highlighted' : 'queue-row'}
            onLayout={(e) => {
              const y = e.nativeEvent.layout.y
              rowAt.current.set(row.key, y)
              if (lit) onHighlightAt?.(y)
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingLeft: 12,
              paddingRight: 6,
              paddingVertical: 10,
              borderRadius: 12,
              borderWidth: lit ? 2 : 1,
              borderColor: lit ? theme.accent.primary : theme.border.subtle,
              backgroundColor: theme.surface.raised,
            }}
          >
            <Pressable
              accessibilityLabel={`Open ${row.title}`}
              accessibilityRole="button"
              disabled={!onOpen}
              onPress={() => onOpen?.(row)}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}
            >
              <Text
                style={{ width: 16, textAlign: 'right', fontSize: 13, color: theme.text.muted }}
              >
                {row.index + 1}
              </Text>
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 14, fontWeight: '500', color: theme.text.primary }}
                >
                  {row.title}
                </Text>
                <View
                  style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}
                >
                  <View
                    style={{
                      borderWidth: 1,
                      borderRadius: 999,
                      paddingHorizontal: 8,
                      backgroundColor: tone.softBg,
                      borderColor: tone.softBorder,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '600',
                        lineHeight: 18,
                        color: tone.softFg,
                      }}
                    >
                      {row.stateLabel}
                    </Text>
                  </View>
                  <Text numberOfLines={1} style={small}>
                    {row.where}
                    {row.skipsPlanning ? ` · ${WORK_QUEUE_COPY.skipsPlanning}` : ''}
                  </Text>
                </View>
                {row.detail ? <Text style={small}>{row.detail}</Text> : null}
              </View>
            </Pressable>
            {iconButton(
              WORK_QUEUE_COPY.moveUp,
              !row.canMoveUp,
              () => queue.moveUp(row.entry),
              <IconArrowUp size={14} color={theme.text.muted} />,
            )}
            {iconButton(
              WORK_QUEUE_COPY.moveDown,
              !row.canMoveDown,
              () => queue.moveDown(row.entry),
              <IconArrowDown size={14} color={theme.text.muted} />,
            )}
            {iconButton(
              WORK_QUEUE_COPY.remove,
              false,
              () => queue.remove(row.entry),
              <IconClose size={14} color={theme.text.muted} />,
            )}
          </View>
        )
      })}
    </View>
  )
}
