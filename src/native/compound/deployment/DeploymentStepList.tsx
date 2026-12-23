import type { ReactNode } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import {
  DEPLOYMENT_EARLIER,
  DEPLOYMENT_LATER,
  type DeploymentOutputFileView,
  type DeploymentRevealState,
  type DeploymentStepRowView,
} from '../../../headless'
import { nativeAlpha, nativeFontFamilies, nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronDown, IconChevronRight } from '../../icons'
import DurationChip from '../chips/DurationChip'
import ToneBadge from '../chips/ToneBadge'
import DeploymentOutputFiles from './DeploymentOutputFiles'
import DeploymentStepIcon from './DeploymentStepIcon'

export type DeploymentStepListProps = {
  rows: DeploymentStepRowView[]
  earlier?: number
  later?: number
  onUnfold?: () => void
  renderControl?: (row: DeploymentStepRowView) => ReactNode
  renderBody?: (row: DeploymentStepRowView) => ReactNode
  onToggle?: (row: DeploymentStepRowView) => void
  isOpen?: (row: DeploymentStepRowView) => boolean
  onReveal?: (row: DeploymentStepRowView, file: DeploymentOutputFileView) => void
  revealOf?: (
    row: DeploymentStepRowView,
    file: DeploymentOutputFileView,
  ) => DeploymentRevealState | undefined
}

function StepState({ row }: { row: DeploymentStepRowView }) {
  const { theme } = useNativeTheme()
  if (row.state === 'needs') return <ToneBadge tone="on_hold" label={row.stateLabel} />
  if (row.state === 'failed') return <ToneBadge tone="stuck" label={row.stateLabel} />
  if (row.duration && row.state === 'done') return <DurationChip label={row.duration} />
  if (row.state === 'running' || row.state === 'checks') {
    return (
      <DurationChip label={row.duration ? `${row.stateLabel} · ${row.duration}` : row.stateLabel} />
    )
  }
  return <Text style={{ fontSize: 11, color: theme.text.muted }}>{row.stateLabel}</Text>
}

function StepLines({ row }: { row: DeploymentStepRowView }) {
  const { theme } = useNativeTheme()
  if (row.lines.length === 0) return null
  return (
    <View style={{ gap: 2 }}>
      {row.lines.map((line, index) => {
        const style = {
          fontSize: 11.5,
          color: line.quiet ? theme.text.muted : theme.text.secondary,
        }
        const url = line.url
        return url ? (
          <Pressable
            key={`${line.kind}-${index}`}
            accessibilityRole="link"
            onPress={() => void Linking.openURL(url)}
          >
            <Text numberOfLines={1} style={style}>
              {line.text} ↗
            </Text>
          </Pressable>
        ) : (
          <Text key={`${line.kind}-${index}`} numberOfLines={1} style={style}>
            {line.text}
          </Text>
        )
      })}
    </View>
  )
}

/** Native peer of web's `DeploymentStepList`: the numbered steps, each opening on a press. */
export default function DeploymentStepList({
  rows,
  earlier = 0,
  later = 0,
  onUnfold,
  renderControl,
  renderBody,
  onToggle,
  isOpen,
  onReveal,
  revealOf,
}: DeploymentStepListProps) {
  const { theme, status } = useNativeTheme()
  const tint: Partial<Record<DeploymentStepRowView['state'], string>> = {
    running: nativeAlpha(status.running.bg, 0.05),
    checks: nativeAlpha(status.running.bg, 0.05),
    needs: nativeAlpha(status.on_hold.bg, 0.06),
    failed: nativeAlpha(status.stuck.bg, 0.06),
  }
  const fold = (label: string) => (
    <Pressable
      accessibilityRole="button"
      onPress={onUnfold}
      style={{ paddingVertical: 8, paddingLeft: 40, paddingRight: 14 }}
    >
      <Text style={{ fontSize: 12, color: theme.text.muted }}>{label}</Text>
    </Pressable>
  )
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[3],
        backgroundColor: theme.surface.raised,
        overflow: 'hidden',
      }}
    >
      {earlier > 0 ? fold(DEPLOYMENT_EARLIER(earlier)) : null}
      {rows.map((row, index) => {
        const body = renderBody?.(row)
        const control = renderControl?.(row)
        const muted = row.state === 'skipped' || row.state === 'carried'
        const divider = index > 0 || earlier > 0
        const opened = isOpen?.(row) ?? false
        return (
          <View key={row.id}>
            {row.stage && earlier === 0 ? (
              <View
                style={{
                  backgroundColor: theme.surface.base,
                  paddingHorizontal: 14,
                  paddingVertical: 6,
                  borderTopWidth: divider ? 1 : 0,
                  borderTopColor: theme.border.subtle,
                }}
              >
                <Text
                  style={{
                    fontSize: 10.5,
                    fontWeight: '700',
                    letterSpacing: 0.7,
                    color: theme.text.muted,
                  }}
                >
                  {row.stage.label.toUpperCase()}
                </Text>
              </View>
            ) : null}
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 9,
                borderTopWidth: divider || row.stage ? 1 : 0,
                borderTopColor: theme.border.subtle,
                backgroundColor: tint[row.state],
              }}
            >
              <Pressable
                accessibilityRole={onToggle ? 'button' : undefined}
                accessibilityState={onToggle ? { expanded: opened } : undefined}
                disabled={!onToggle}
                onPress={onToggle ? () => onToggle(row) : undefined}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
              >
                <Text
                  style={{ width: 18, textAlign: 'right', fontSize: 11, color: theme.text.muted }}
                >
                  {row.number}
                </Text>
                <DeploymentStepIcon state={row.state} />
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <View
                    style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '500',
                        color: muted ? theme.text.muted : theme.text.primary,
                      }}
                    >
                      {row.title}
                    </Text>
                    {row.tags.map((tag) => (
                      <View
                        key={tag}
                        style={{
                          borderWidth: 1,
                          borderColor: theme.border.default,
                          backgroundColor: theme.surface.base,
                          borderRadius: nativeRadii.round,
                          paddingHorizontal: 6,
                          paddingVertical: 1,
                        }}
                      >
                        <Text style={{ fontSize: 10.5, color: theme.text.secondary }}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                  {row.detail ? (
                    <Text
                      numberOfLines={1}
                      style={{
                        fontFamily: nativeFontFamilies.mono,
                        fontSize: 11,
                        color: theme.text.muted,
                      }}
                    >
                      {row.detail}
                    </Text>
                  ) : null}
                  <StepLines row={row} />
                  {onReveal ? (
                    <DeploymentOutputFiles
                      files={row.outputs}
                      onReveal={(file) => onReveal(row, file)}
                      revealOf={(file) => revealOf?.(row, file)}
                    />
                  ) : null}
                </View>
                {control ?? <StepState row={row} />}
                {onToggle ? (
                  opened ? (
                    <IconChevronDown size={14} color={theme.text.muted} />
                  ) : (
                    <IconChevronRight size={14} color={theme.text.muted} />
                  )
                ) : null}
              </Pressable>
              {body ? <View style={{ marginTop: 8 }}>{body}</View> : null}
            </View>
          </View>
        )
      })}
      {later > 0 ? fold(DEPLOYMENT_LATER(later)) : null}
    </View>
  )
}
