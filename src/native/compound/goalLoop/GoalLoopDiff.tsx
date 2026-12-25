import { useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import {
  GOAL_LOOP_COPY,
  goalLoopDiffView,
  type GitChangeFile,
  type GoalLoopDiffState,
} from '../../../headless'
import { nativeFontFamilies, nativePalette, nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevron } from '../../icons'
import Spinner from '../../primitives/Spinner'
import { useGitFilePath } from '../git/GitFilePath'
import GitFileStatusIcon from '../git/GitFileStatusIcon'
import UnifiedDiff from '../git/UnifiedDiff'
import GoalLoopLink from './GoalLoopLink'
import GoalLoopText from './GoalLoopText'

export interface GoalLoopDiffProps {
  state: GoalLoopDiffState
  /** Starts with the change on the screen. */
  open?: boolean
  onReadAgain: () => void
}

const LINE = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: nativeSpace[4],
  paddingHorizontal: nativeSpace[6],
  paddingVertical: nativeSpace[4],
} as const

function FileHead({ file }: { file: GitChangeFile }) {
  const { theme } = useNativeTheme()
  const { label, onLongPress, path, details } = useGitFilePath(file)
  return (
    <Pressable
      disabled={!onLongPress}
      {...(onLongPress ? { onLongPress } : {})}
      {...(label ? { accessibilityLabel: label } : {})}
      style={{
        ...LINE,
        paddingVertical: nativeSpace[3],
        borderBottomWidth: 1,
        borderBottomColor: theme.border.subtle,
        backgroundColor: theme.surface.muted,
      }}
    >
      <GitFileStatusIcon status={file.status} />
      <View style={{ flex: 1, minWidth: 0 }}>{path}</View>
      {details}
    </Pressable>
  )
}

function ReadDiff({
  diff,
  open: startsOpen,
}: {
  diff: Extract<GoalLoopDiffState, { state: 'read' }>['diff']
  open: boolean
}) {
  const { theme, status } = useNativeTheme()
  const [open, setOpen] = useState(startsOpen)
  const view = useMemo(() => goalLoopDiffView(diff), [diff])
  const several = view.changes.length > 1
  const parted = { borderTopWidth: 1, borderTopColor: theme.border.subtle }
  const removed = theme.colorScheme === 'dark' ? nativePalette.red[300] : status.stuck.softFg
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={({ pressed }) => ({
          ...LINE,
          backgroundColor: pressed ? theme.surface.hover : 'transparent',
        })}
      >
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <IconChevron size={12} color={theme.text.primary} />
        </View>
        <GoalLoopText>{view.files}</GoalLoopText>
        <GoalLoopText style={{ color: status.done.softFg }}>{view.added}</GoalLoopText>
        <GoalLoopText style={{ color: removed }}>{view.removed}</GoalLoopText>
      </Pressable>
      {open && view.changes.length > 0 ? (
        <>
          <View
            style={{
              ...parted,
              gap: nativeSpace[1],
              paddingHorizontal: nativeSpace[6],
              paddingVertical: nativeSpace[4],
            }}
          >
            {view.changes.map((file) => (
              <GoalLoopText
                key={file.path}
                size={12}
                tone="secondary"
                style={{ fontFamily: nativeFontFamilies.mono }}
              >
                {file.path}
              </GoalLoopText>
            ))}
          </View>
          {view.changes.map((file) => (
            <View key={file.path} style={parted}>
              {several ? <FileHead file={file} /> : null}
              {file.patch ? (
                <UnifiedDiff inline legible patch={file.patch} path={file.path} />
              ) : (
                <GoalLoopText
                  tone="muted"
                  style={{ paddingHorizontal: nativeSpace[6], paddingVertical: nativeSpace[4] }}
                >
                  {file.note}
                </GoalLoopText>
              )}
            </View>
          ))}
        </>
      ) : null}
    </>
  )
}

/** Native peer of web's `GoalLoopDiff`: one change, its size, and once opened its files and lines. While it is read, or could not be, it says so. */
export default function GoalLoopDiff({ state, open = false, onReadAgain }: GoalLoopDiffProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      style={{
        overflow: 'hidden',
        borderRadius: nativeRadii[3],
        borderWidth: 1,
        borderColor: theme.border.subtle,
      }}
    >
      {state.state === 'read' ? (
        <ReadDiff diff={state.diff} open={open} />
      ) : state.state === 'reading' ? (
        <View style={LINE}>
          <Spinner size={14} />
          <GoalLoopText tone="secondary">{GOAL_LOOP_COPY.signOff.reading}</GoalLoopText>
        </View>
      ) : (
        <View accessibilityRole="alert" style={{ ...LINE, flexWrap: 'wrap' }}>
          <GoalLoopText style={{ flexShrink: 1, color: status.stuck.softFg }}>
            {state.error}
          </GoalLoopText>
          <GoalLoopLink label={GOAL_LOOP_COPY.diffAgain} onPress={onReadAgain} />
        </View>
      )}
    </View>
  )
}
