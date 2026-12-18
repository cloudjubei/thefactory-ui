import { useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import {
  appNoteSourceAddress,
  appPointingHint,
  appPointingModes,
} from '../../../headless/utils/appNotes'
import { APP_POINTING_OPTIONS, APP_POINTING_TEXT } from '../../../headless/utils/appNotesConstants'
import {
  REMOTE_BROWSER_AGENT_TEXT,
  REMOTE_BROWSER_TEXT,
} from '../../../headless/utils/remoteBrowserConstants'
import type { AppPointing, AppPointingMode } from '../../../headless/utils/appNotesTypes'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconEyeOff, IconSettings } from '../../icons'
import SegmentedControl from '../../primitives/SegmentedControl'
import { Switch } from '../../primitives/Switch'
import RecordButton from '../remoteBrowser/RecordButton'
import RemoteBrowserRecordingNotice from '../remoteBrowser/RemoteBrowserRecordingNotice'
import PointingDock, { PointingCloseButton, PointingLiveDot } from './pointing/PointingDock'

export interface AppPointingBarProps {
  pointing: AppPointing
  /** A phone: under the full-screen page, the modes as a dock beside the chat. */
  compact?: boolean
  noteCount?: number
  onShowChat?: () => void
  /** Beside Close; the in-app browser's Record comes from `pointing.recording`. */
  actions?: ReactNode
  /** Instead of the mode's hint (under the title on a phone); why a page's recording stopped comes from `pointing.recording`. */
  notice?: ReactNode
}

/**
 * The tools while a chat points at a page: what is pointed at, Browse / Pick / Mark (and Capture,
 * when the page can be captured), Options and a red Close that stops pointing and closes the page;
 * while the page shown is the one the agent drives, the agent's bar (while it works, what it is
 * doing; the modes) and a neutral Hide, since hiding never stops the agent.
 * Native peer of web's `AppPointingBar`.
 */
export default function AppPointingBar({
  pointing,
  compact = false,
  noteCount = 0,
  onShowChat,
  actions: givenActions,
  notice: givenNotice,
}: AppPointingBarProps) {
  const agentDrives = !!pointing.agentDrives
  const working = agentDrives && !!pointing.agentWorking
  const recording = pointing.recording
  const actions =
    givenActions ??
    (recording?.onRecord ? (
      <RecordButton
        label={REMOTE_BROWSER_TEXT.record}
        title={REMOTE_BROWSER_TEXT.recordLabel}
        compact={compact}
        onPress={recording.onRecord}
      />
    ) : null)
  const notice =
    givenNotice ??
    (recording?.notice ? <RemoteBrowserRecordingNotice text={recording.notice} /> : null)
  const { theme, status } = useNativeTheme()
  const [optionsOpen, setOptionsOpen] = useState(false)
  const title = !agentDrives
    ? APP_POINTING_TEXT.pointingAt(pointing.name)
    : working
      ? REMOTE_BROWSER_AGENT_TEXT.usingThisPage
      : REMOTE_BROWSER_AGENT_TEXT.agentsPage
  const titleColor = !agentDrives
    ? theme.accent.softFg
    : working
      ? status.running.softFg
      : theme.text.primary
  const modes = appPointingModes(!!pointing.capture)
  const live = agentDrives && !working ? null : <PointingLiveDot agent={working} />
  const caption =
    working && pointing.agentCaption ? (
      <Text
        testID="agent-caption"
        numberOfLines={1}
        accessibilityLiveRegion="polite"
        style={{ fontSize: 12, color: theme.text.secondary }}
      >
        {pointing.agentCaption}
      </Text>
    ) : null
  const close = <PointingCloseButton onPress={pointing.onClose} compact={compact} />
  const hide = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        working ? REMOTE_BROWSER_AGENT_TEXT.hideLabel : REMOTE_BROWSER_AGENT_TEXT.hideIdleLabel
      }
      onPress={pointing.onClose}
      style={{
        height: compact ? 40 : 32,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingLeft: 10,
        paddingRight: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: theme.border.default,
        backgroundColor: theme.surface.raised,
      }}
    >
      <IconEyeOff size={16} color={theme.text.secondary} />
      <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
        {REMOTE_BROWSER_AGENT_TEXT.hide}
      </Text>
    </Pressable>
  )
  const keepsWorking = (
    <Text numberOfLines={1} style={{ fontSize: 12, color: theme.text.secondary }}>
      {REMOTE_BROWSER_AGENT_TEXT.keepsWorking}
    </Text>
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
      <PointingDock
        head={
          <>
            {live}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                numberOfLines={1}
                style={{ fontSize: 14, fontWeight: '600', color: titleColor }}
              >
                {title}
              </Text>
              {caption}
              {working ? keepsWorking : null}
              {notice}
            </View>
          </>
        }
        end={
          <>
            {actions}
            {agentDrives ? hide : close}
          </>
        }
        modes={modes}
        mode={pointing.mode}
        onModeChange={pointing.onModeChange}
        noteCount={noteCount}
        {...(onShowChat ? { onShowChat } : {})}
      />
    )
  const hint = appPointingHint(pointing.mode, pointing.capture?.phase)
  return (
    <View accessibilityLabel={title} style={{ ...band, paddingBottom: nativeSpace[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
        {live}
        <Text
          numberOfLines={1}
          style={{ flexShrink: 1, fontSize: 13, fontWeight: '600', color: titleColor }}
        >
          {title}
        </Text>
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, color: theme.text.secondary }}>
          {appNoteSourceAddress(pointing.source)}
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
        {actions}
        {agentDrives ? hide : close}
      </View>
      {caption ? <View style={{ paddingLeft: 16 }}>{caption}</View> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
        <SegmentedControl
          size="sm"
          ariaLabel={APP_POINTING_TEXT.modes}
          value={pointing.mode}
          options={modes.map((mode) => ({ value: mode.value, label: mode.label }))}
          onChange={(value) => pointing.onModeChange(value as AppPointingMode)}
        />
        {working ? (
          <View style={{ flex: 1, minWidth: 0 }}>{keepsWorking}</View>
        ) : notice ? (
          <View style={{ flex: 1, minWidth: 0 }}>{notice}</View>
        ) : (
          <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, color: theme.text.secondary }}>
            {hint}
          </Text>
        )}
      </View>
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
