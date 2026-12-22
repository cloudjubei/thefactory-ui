import { Text, View } from 'react-native'
import type { SignOffEvidenceRowView, SignOffEvidenceSectionView } from '../../../../headless'
import { nativeRadii, nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import ToneBadge from '../../chips/ToneBadge'

export interface SignOffEvidenceSectionProps {
  view: SignOffEvidenceSectionView
  /** Copy the files into the folder and show it in Finder. */
  onReveal?: () => void
  revealing?: boolean
  /** Why showing the folder failed. */
  error?: string | null
  /** Open a filed item in place. */
  onOpen?: (evidenceId: string) => void
  /** Ask the run to capture a missing item again, with what to tell it. */
  onCapture?: (note: string) => void
}

function Row({
  row,
  last,
  onOpen,
  onCapture,
}: {
  row: SignOffEvidenceRowView
  last: boolean
  onOpen: SignOffEvidenceSectionProps['onOpen']
  onCapture: SignOffEvidenceSectionProps['onCapture']
}) {
  const { theme } = useNativeTheme()
  const { action } = row
  const act =
    action.kind === 'open'
      ? onOpen && (() => onOpen(action.evidenceId))
      : onCapture && (() => onCapture(action.note))
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: nativeSpace[3],
        paddingHorizontal: nativeSpace[3],
        paddingVertical: nativeSpace[2],
        borderBottomWidth: last ? 0 : 1,
        borderColor: theme.border.subtle,
      }}
    >
      <View
        style={{
          width: 56,
          height: 36,
          borderRadius: nativeRadii[2],
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: action.kind === 'open' ? theme.surface.muted : theme.surface.base,
          borderWidth: action.kind === 'open' ? 0 : 1,
          borderStyle: 'dashed',
          borderColor: theme.border.default,
        }}
      >
        <Text style={{ fontSize: 10, color: theme.text.secondary }}>{row.thumb}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          numberOfLines={1}
          style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}
        >
          {row.title}
        </Text>
        <Text numberOfLines={1} style={{ fontSize: 12, color: theme.text.secondary }}>
          {row.detail}
        </Text>
      </View>
      <ToneBadge tone={row.state.tone} label={row.state.label} />
      <Button variant="secondary" size="sm" disabled={!act} {...(act ? { onPress: act } : {})}>
        {action.label}
      </Button>
    </View>
  )
}

/** Native peer of web's `SignOffEvidenceSection`. */
export default function SignOffEvidenceSection({
  view,
  onReveal,
  revealing = false,
  error,
  onOpen,
  onCapture,
}: SignOffEvidenceSectionProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      accessibilityLabel={view.heading}
      style={{
        gap: nativeSpace[2],
        borderTopWidth: 1,
        borderColor: theme.border.subtle,
        paddingTop: nativeSpace[3],
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
          {view.heading}
        </Text>
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.count}</Text>
        <View style={{ flex: 1 }} />
        <Button
          variant="secondary"
          size="sm"
          disabled={!onReveal || revealing}
          {...(onReveal ? { onPress: onReveal } : {})}
        >
          {view.revealLabel}
        </Button>
      </View>
      {view.rows.length > 0 ? (
        <View
          style={{
            borderWidth: 1,
            borderColor: theme.border.subtle,
            borderRadius: nativeRadii[3],
            overflow: 'hidden',
          }}
        >
          {view.rows.map((row, index) => (
            <Row
              key={row.key}
              row={row}
              last={index === view.rows.length - 1}
              onOpen={onOpen}
              onCapture={onCapture}
            />
          ))}
        </View>
      ) : null}
      {view.warning ? (
        <View
          accessibilityRole="text"
          style={{
            borderWidth: 1,
            borderColor: status.review.softBorder,
            backgroundColor: status.review.softBg,
            borderRadius: nativeRadii[3],
            paddingHorizontal: nativeSpace[3],
            paddingVertical: nativeSpace[2],
          }}
        >
          <Text style={{ fontSize: 12.5, color: status.review.softFg }}>{view.warning}</Text>
        </View>
      ) : null}
      {error ? <Alert variant="error">{error}</Alert> : null}
    </View>
  )
}
