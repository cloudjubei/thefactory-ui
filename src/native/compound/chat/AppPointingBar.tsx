import { useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { appPointingHint, appPointingModes } from '../../../headless/utils/appNotes'
import {
  APP_NOTE_TEXT,
  APP_POINTING_OPTIONS,
  APP_POINTING_TEXT,
} from '../../../headless/utils/appNotesConstants'
import type { AppPointing, AppPointingMode } from '../../../headless/utils/appNotesTypes'
import { red } from '../../../tokens/colors'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconClose, IconListBullets, IconPointer, IconSettings, IconTarget } from '../../icons'
import SegmentedControl from '../../primitives/SegmentedControl'
import { Switch } from '../../primitives/Switch'

export interface AppPointingBarProps {
  pointing: AppPointing
  /** A phone: under the full-screen page, the modes as a dock beside the chat. */
  compact?: boolean
  noteCount?: number
  onShowChat?: () => void
  /** What the chat's agent shares meanwhile: `RemoteBrowserShareCard` for the browser it drives. */
  share?: ReactNode
}

/**
 * The tools while a chat points at a page: what is pointed at, Browse / Pick / Mark (and Capture,
 * when the page can be captured), Options and a red Close that stops pointing and closes the page.
 * Native peer of web's `AppPointingBar`.
 */
export default function AppPointingBar({
  pointing,
  compact = false,
  noteCount = 0,
  onShowChat,
  share,
}: AppPointingBarProps) {
  const { theme } = useNativeTheme()
  const [optionsOpen, setOptionsOpen] = useState(false)
  const title = APP_POINTING_TEXT.pointingAt(pointing.name)
  const modes = appPointingModes(!!pointing.capture)
  const modeIcon = (mode: AppPointingMode, color: string): ReactNode =>
    mode === 'browse' ? (
      <IconPointer size={18} color={color} />
    ) : mode === 'pick' ? (
      <IconTarget size={18} color={color} />
    ) : mode === 'mark' ? (
      <View
        style={{ width: 16, height: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: color }}
      />
    ) : (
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
        <View
          style={{ width: 6, height: 6, borderRadius: 3, borderWidth: 2, borderColor: color }}
        />
      </View>
    )
  const live = (
    <View
      style={{
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: theme.accent.primary,
        borderWidth: 2,
        borderColor: theme.accent.softBorder,
      }}
    />
  )
  const close = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={APP_POINTING_TEXT.closeLabel}
      onPress={pointing.onClose}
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
  const band = {
    borderTopWidth: 2,
    borderTopColor: theme.accent.primary,
    backgroundColor: theme.accent.softBg,
    paddingHorizontal: nativeSpace[4],
    paddingTop: nativeSpace[3],
    gap: nativeSpace[3],
  } as const
  if (compact)
    return (
      <View style={{ ...band, paddingBottom: nativeSpace[5] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
          {live}
          <Text
            numberOfLines={1}
            style={{ flex: 1, fontSize: 14, fontWeight: '600', color: theme.accent.softFg }}
          >
            {title}
          </Text>
          {close}
        </View>
        {share ?? null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {modes.map((mode) => {
            const on = pointing.mode === mode.value
            const color = on ? theme.text.onAccent : theme.text.secondary
            return (
              <Pressable
                key={mode.value}
                accessibilityRole="button"
                accessibilityLabel={mode.label}
                accessibilityState={{ selected: on }}
                onPress={() => pointing.onModeChange(mode.value)}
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
                {modeIcon(mode.value, color)}
                <Text style={{ fontSize: 12, color }}>{mode.label}</Text>
              </Pressable>
            )
          })}
          {onShowChat ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                noteCount
                  ? APP_POINTING_TEXT.chatWithNotes(APP_NOTE_TEXT.count(noteCount))
                  : APP_POINTING_TEXT.chat
              }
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
              <Text style={{ fontSize: 12, color: theme.accent.primary }}>
                {noteCount
                  ? APP_POINTING_TEXT.chatWithNotes(APP_NOTE_TEXT.count(noteCount))
                  : APP_POINTING_TEXT.chat}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    )
  const hint = appPointingHint(pointing.mode, pointing.capture?.phase)
  return (
    <View accessibilityLabel={title} style={{ ...band, paddingBottom: nativeSpace[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
        {live}
        <Text style={{ fontSize: 13, fontWeight: '600', color: theme.accent.softFg }}>{title}</Text>
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, color: theme.text.secondary }}>
          {pointing.source.url ?? ''}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={APP_POINTING_TEXT.options}
          accessibilityState={{ expanded: optionsOpen }}
          onPress={() => setOptionsOpen(!optionsOpen)}
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: optionsOpen ? theme.accent.primary : theme.border.default,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.surface.raised,
          }}
        >
          <IconSettings size={16} color={theme.text.secondary} />
        </Pressable>
        {close}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
        <SegmentedControl
          size="sm"
          ariaLabel={APP_POINTING_TEXT.modes}
          value={pointing.mode}
          options={modes.map((mode) => ({ value: mode.value, label: mode.label }))}
          onChange={(value) => pointing.onModeChange(value as AppPointingMode)}
        />
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, color: theme.text.secondary }}>
          {hint}
        </Text>
      </View>
      {share ?? null}
      {optionsOpen
        ? APP_POINTING_OPTIONS.map((option) => (
            <View
              key={option.key}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text style={{ fontSize: 12, color: theme.text.secondary }}>{option.label}</Text>
              <Switch
                checked={pointing.options[option.key]}
                accessibilityLabel={option.label}
                onCheckedChange={(checked) =>
                  pointing.onOptionsChange({ ...pointing.options, [option.key]: checked })
                }
              />
            </View>
          ))
        : null}
    </View>
  )
}
