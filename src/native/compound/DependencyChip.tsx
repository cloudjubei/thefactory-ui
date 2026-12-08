import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import Tooltip from '../primitives/Tooltip'
import { IconWrench, IconXCircle } from '../icons'
import { nativePalette, nativeRadii, nativeSpace } from '../../tokens/native'
import { useNativeTheme } from '../hooks/useNativeTheme'

export type DependencyChipKind = 'story' | 'feature' | 'missing' | 'loading'
export type DependencyChipVariant = 'ok' | 'blocks' | 'missing' | 'loading'

export interface DependencyChipProps {
  /** Text shown after the leading `#` (e.g. `"3"` or `"3.2"`). */
  display: string
  /** Another project's name, shown before the `#` of its story or feature. */
  project?: string
  /** That project is an owner's tools: its name wears the wrench. */
  tools?: boolean
  kind: DependencyChipKind
  variant: DependencyChipVariant
  tooltip?: ReactNode
  /** When true, suppress the tooltip even if provided. */
  disableHoverInfo?: boolean
  interactive?: boolean
  onPress?: () => void
  onRemove?: () => void
  className?: string
  style?: StyleProp<ViewStyle>
  title?: string
}

interface ChipColors {
  bg: string
  fg: string
  border: string
}

function chipColors(kind: DependencyChipKind, variant: DependencyChipVariant): ChipColors {
  const { theme } = useNativeTheme()
  if (kind === 'missing' || variant === 'missing') {
    return {
      bg: nativePalette.red[50],
      fg: nativePalette.red[800],
      border: nativePalette.red[200],
    }
  }
  if (kind === 'story') {
    return {
      bg: nativePalette.blue[50],
      fg: nativePalette.blue[800],
      border: variant === 'blocks' ? nativePalette.purple[700] : nativePalette.blue[700],
    }
  }
  if (kind === 'feature') {
    return {
      bg: nativePalette.green[50],
      fg: nativePalette.green[800],
      border: variant === 'blocks' ? nativePalette.red[700] : nativePalette.green[700],
    }
  }
  return {
    bg: theme.surface.base,
    fg: theme.text.secondary,
    border: theme.border.default,
  }
}

export default function DependencyChip({
  display,
  project,
  tools = false,
  kind,
  variant,
  tooltip,
  disableHoverInfo = false,
  interactive = true,
  onPress,
  onRemove,
  className,
  style,
  title,
}: DependencyChipProps) {
  const colors = chipColors(kind, variant)
  // Mirrors web: the chip body fires `onPress` whenever it's interactive and
  // a handler is provided. When `onRemove` is also set, the inline X button
  // owns its own press (stops propagation via the nested Pressable below).
  const isInteractive = interactive && onPress != null

  const body = (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[2],
          height: 24,
          paddingHorizontal: nativeSpace[5],
          borderRadius: nativeRadii.round,
          backgroundColor: colors.bg,
          borderWidth: 1,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {project && tools ? <IconWrench size={12} /> : null}
      <Text style={{ fontSize: 12, color: colors.fg }}>
        {project ? `${project} ` : ''}#{display}
      </Text>
      {onRemove && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Remove"
          onPress={onRemove}
          hitSlop={4}
          style={({ pressed }) => ({ opacity: pressed ? 0.5 : 0.8 })}
        >
          <IconXCircle size={14} color={colors.fg} />
        </Pressable>
      )}
    </View>
  )

  const chip = isInteractive ? (
    <Pressable
      className={className}
      accessibilityRole="button"
      accessibilityLabel={title ?? display}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      {body}
    </Pressable>
  ) : (
    <View className={className} accessibilityLabel={title ?? display}>
      {body}
    </View>
  )

  if (!tooltip || disableHoverInfo) return chip
  return (
    <Tooltip content={tooltip} variant="bare">
      {chip}
    </Tooltip>
  )
}
