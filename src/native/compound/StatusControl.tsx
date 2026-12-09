import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import {
  SETTABLE_STATUS_ORDER,
  STATUS_LABELS,
  STATUS_ORDER,
  isStoryStatus,
  statusKey,
  statusLabel,
  statusSettableFrom,
  type StatusSemanticKey,
  type StoryStatus,
} from '../../headless/utils/status'
import { nativePalette, nativeRadii, nativeSpace } from '../../tokens/native'
import { useNativeTheme } from '../hooks/useNativeTheme'
import BottomSheet from '../primitives/BottomSheet'

export type { StoryStatus, StatusSemanticKey }
export { STATUS_LABELS, STATUS_ORDER, statusKey, statusLabel }

/** A status's dot colour — what a status filter's options show, matching the web status pill. */
export const STATUS_DOT_COLOR: Record<StatusSemanticKey, string> = {
  queued: nativePalette.gray[500],
  working: nativePalette.orange[500],
  done: nativePalette.green[500],
  stuck: nativePalette.red[500],
  onhold: nativePalette.purple[500],
  review: nativePalette.blue[500],
  accent: nativePalette.brand[500],
}

export interface StatusControlProps {
  status: StoryStatus | string
  /** When set, the badge becomes a pressable that opens a status picker. */
  onChange?: (status: StoryStatus) => void
  size?: 'sm' | 'md'
}

interface StatusColors {
  bg: string
  fg: string
  border: string
}

const SEMANTIC_COLORS: Record<StatusSemanticKey, StatusColors> = {
  queued: {
    bg: nativePalette.gray[100],
    fg: nativePalette.gray[800],
    border: nativePalette.gray[300],
  },
  working: {
    bg: nativePalette.orange[100],
    fg: nativePalette.orange[800],
    border: nativePalette.orange[300],
  },
  done: {
    bg: nativePalette.green[100],
    fg: nativePalette.green[800],
    border: nativePalette.green[300],
  },
  stuck: {
    bg: nativePalette.red[100],
    fg: nativePalette.red[800],
    border: nativePalette.red[300],
  },
  onhold: {
    bg: nativePalette.purple[100],
    fg: nativePalette.purple[800],
    border: nativePalette.purple[300],
  },
  review: {
    bg: nativePalette.gold[100],
    fg: nativePalette.gold[800],
    border: nativePalette.gold[300],
  },
  accent: {
    bg: nativePalette.brand[100],
    fg: nativePalette.brand[700],
    border: nativePalette.brand[300],
  },
}

function resolve(status: StoryStatus | string): { colors: StatusColors; label: string } {
  const key: StatusSemanticKey = isStoryStatus(status) ? statusKey(status) : 'queued'
  return { colors: SEMANTIC_COLORS[key], label: statusLabel(status) }
}

export default function StatusControl({ status, onChange, size = 'sm' }: StatusControlProps) {
  const { theme } = useNativeTheme()
  const [open, setOpen] = useState(false)
  const { colors, label } = resolve(status)
  const interactive = onChange != null && statusSettableFrom(status)
  const padX = size === 'md' ? nativeSpace[6] : nativeSpace[5]
  const padY = size === 'md' ? nativeSpace[3] : nativeSpace[2]
  const fontSize = size === 'md' ? 13 : 11

  const badge = (
    <View
      accessibilityLabel={`Status: ${label}`}
      style={{
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: padX,
        paddingVertical: padY,
        borderRadius: nativeRadii.round,
        backgroundColor: colors.bg,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <Text style={{ fontSize, fontWeight: '500', color: colors.fg }}>{label}</Text>
    </View>
  )

  if (!interactive) return badge

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Change status (current: ${label})`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1, alignSelf: 'flex-start' })}
      >
        {badge}
      </Pressable>
      <BottomSheet isOpen={open} onClose={() => setOpen(false)} title="Set status">
        <View style={{ paddingBottom: nativeSpace[3] }}>
          {SETTABLE_STATUS_ORDER.map((opt) => {
            const optResolved = resolve(opt)
            const selected = opt === status
            return (
              <Pressable
                key={opt}
                accessibilityRole="menuitem"
                accessibilityState={{ selected }}
                onPress={() => {
                  onChange?.(opt)
                  setOpen(false)
                }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: nativeSpace[4],
                  minHeight: 48,
                  paddingVertical: nativeSpace[3],
                  paddingHorizontal: nativeSpace[3],
                  borderRadius: nativeRadii[3],
                  backgroundColor: pressed ? theme.surface.hover : 'transparent',
                })}
              >
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: optResolved.colors.fg,
                  }}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 15,
                    fontWeight: selected ? '600' : '400',
                    color: theme.text.primary,
                  }}
                >
                  {optResolved.label}
                </Text>
                {selected && <Text style={{ fontSize: 14, color: theme.accent.primary }}>✓</Text>}
              </Pressable>
            )
          })}
        </View>
      </BottomSheet>
    </>
  )
}
