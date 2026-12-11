import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { APP_NOTE_TEXT, APP_POINTING_TEXT } from '../../../../headless/utils/appNotesConstants'
import type { AppPointingMode } from '../../../../headless/utils/appNotesTypes'
import { red } from '../../../../tokens/colors'
import { nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconClose, IconListBullets, IconPointer, IconTarget } from '../../../icons'

/** The icon of a pointing mode, as the dock and the bar draw it. */
export function PointingModeIcon({ mode, color }: { mode: AppPointingMode; color: string }) {
  if (mode === 'browse') return <IconPointer size={18} color={color} />
  if (mode === 'pick') return <IconTarget size={18} color={color} />
  if (mode === 'mark')
    return (
      <View
        style={{ width: 16, height: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: color }}
      />
    )
  return (
    <View
      style={{
        width: 18,
        height: 14,
        borderWidth: 2,
        borderRadius: 3,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ width: 6, height: 6, borderRadius: 3, borderWidth: 2, borderColor: color }} />
    </View>
  )
}

/** The red Close that stops pointing and closes what is pointed at. */
export function PointingCloseButton({
  onPress,
  compact = false,
}: {
  onPress: () => void
  compact?: boolean
}) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={APP_POINTING_TEXT.closeLabel}
      onPress={onPress}
      style={{
        height: compact ? 40 : 32,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingLeft: 8,
        paddingRight: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: red[600],
        backgroundColor: theme.surface.raised,
      }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: red[600],
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <IconClose size={12} color="#ffffff" />
      </View>
      <Text style={{ fontSize: 14, fontWeight: '600', color: red[700] }}>
        {APP_POINTING_TEXT.close}
      </Text>
    </Pressable>
  )
}

/** The dot beside what is pointed at: the accent while a person points, the agent's while it works. */
export function PointingLiveDot({ agent = false }: { agent?: boolean }) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      style={{
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: agent ? status.running.bg : theme.accent.primary,
        borderWidth: 2,
        borderColor: agent ? status.running.softBorder : theme.accent.softBorder,
      }}
    />
  )
}

export interface PointingDockProps {
  /** What is pointed at, with its dot and any caption: one line that never wraps. */
  head: ReactNode
  /** Close, or the agent's Hide. */
  end: ReactNode
  modes: readonly { value: AppPointingMode; label: string }[]
  mode: AppPointingMode
  onModeChange: (mode: AppPointingMode) => void
  /** The composer's notes, on Chat · N notes. */
  noteCount?: number
  /** Back to the chat and the composer's rows; left out, no Chat. */
  onShowChat?: () => void
}

/**
 * The pointing tools on a phone, under what is pointed at: what it is and Close on one line, the
 * modes as a dock with Chat · notes at its end. Shared by the app's and a file's pointing.
 */
export default function PointingDock({
  head,
  end,
  modes,
  mode,
  onModeChange,
  noteCount = 0,
  onShowChat,
}: PointingDockProps) {
  const { theme } = useNativeTheme()
  const chatLabel = noteCount
    ? APP_POINTING_TEXT.chatWithNotes(APP_NOTE_TEXT.count(noteCount))
    : APP_POINTING_TEXT.chat
  return (
    <View
      style={{
        borderTopWidth: 2,
        borderTopColor: theme.accent.primary,
        backgroundColor: theme.accent.softBg,
        paddingHorizontal: nativeSpace[4],
        paddingTop: nativeSpace[3],
        paddingBottom: nativeSpace[5],
        gap: nativeSpace[3],
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
        <View
          style={{
            flex: 1,
            minWidth: 0,
            flexDirection: 'row',
            alignItems: 'center',
            gap: nativeSpace[3],
          }}
        >
          {head}
        </View>
        {end}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {modes.map((entry) => {
          const on = mode === entry.value
          const color = on ? theme.text.onAccent : theme.text.secondary
          return (
            <Pressable
              key={entry.value}
              accessibilityRole="button"
              accessibilityLabel={entry.label}
              accessibilityState={{ selected: on }}
              onPress={() => onModeChange(entry.value)}
              style={{
                flex: 1,
                minHeight: 48,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                backgroundColor: on ? theme.accent.primary : 'transparent',
              }}
            >
              <PointingModeIcon mode={entry.value} color={color} />
              <Text style={{ fontSize: 12, color }}>{entry.label}</Text>
            </Pressable>
          )
        })}
        {onShowChat ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={chatLabel}
            onPress={onShowChat}
            style={{
              flex: 1.4,
              minHeight: 48,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
            }}
          >
            <IconListBullets size={18} color={theme.accent.primary} />
            <Text style={{ fontSize: 12, color: theme.accent.primary }}>{chatLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  )
}
