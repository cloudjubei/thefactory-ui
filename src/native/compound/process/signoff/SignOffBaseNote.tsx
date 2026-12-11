import { Text, View } from 'react-native'

import { SIGN_OFF_BASE_STANDING_COPY, type SignOffBaseStandingRow } from '../../../../headless'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { Button } from '../../../primitives/Button'
import ToneBadge from '../../chips/ToneBadge'

export interface SignOffBaseNoteProps {
  view: SignOffBaseStandingRow
  /** Bring the base in; no button without it. */
  onBringIn?: () => void
  /** Bring in the commits pushed to its pull request since publish; no button without it. */
  onBringInPushed?: () => void
}

/**
 * Native peer of web's `SignOffBaseNote`: where a repo's branch stands against
 * its base — the badge, the conflicting files, the approve warning and "Bring
 * in <base>" — then the commits pushed to its pull request since publish with
 * "Bring them in".
 */
export default function SignOffBaseNote({
  view,
  onBringIn,
  onBringInPushed,
}: SignOffBaseNoteProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        <ToneBadge tone={view.badge.tone} label={view.badge.label} />
        <Text style={{ flexShrink: 1, fontSize: 12.5, color: theme.text.secondary }}>
          {view.text}
        </Text>
      </View>
      {view.proof ? (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.proof.text}</Text>
      ) : null}
      {view.proof?.stale ? (
        <Text style={{ fontSize: 12.5, color: status.review.softFg }}>{view.proof.stale}</Text>
      ) : null}
      {view.files.length > 0 ? (
        <Text style={{ fontSize: 12, fontFamily: 'monospace', color: theme.text.muted }}>
          {`${SIGN_OFF_BASE_STANDING_COPY.files}: ${view.files.join(', ')}`}
        </Text>
      ) : null}
      {view.approveWarning ? (
        <Text style={{ fontSize: 12.5, color: status.review.softFg }}>{view.approveWarning}</Text>
      ) : null}
      {view.bringIn && onBringIn ? (
        <View style={{ gap: 4 }}>
          <Button
            size="sm"
            variant="primary"
            loading={view.bringIn.busy}
            disabled={view.bringIn.busy}
            onPress={onBringIn}
          >
            {view.bringIn.label}
          </Button>
          <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.bringIn.detail}</Text>
        </View>
      ) : null}
      {view.pushed ? (
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <ToneBadge tone="review" label={view.pushed.text} />
          </View>
          {onBringInPushed ? (
            <Button
              size="sm"
              variant="primary"
              loading={view.pushed.bringIn.busy}
              disabled={view.pushed.bringIn.busy}
              onPress={onBringInPushed}
            >
              {view.pushed.bringIn.label}
            </Button>
          ) : null}
          <Text style={{ fontSize: 12, color: theme.text.muted }}>
            {view.pushed.bringIn.detail}
          </Text>
        </View>
      ) : null}
    </View>
  )
}
