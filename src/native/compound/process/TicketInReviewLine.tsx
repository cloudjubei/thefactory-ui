import { Text, View } from 'react-native'
import type { TicketUpdateInReviewView } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'

export type TicketInReviewLineProps = {
  view: TicketUpdateInReviewView
  /** Try the refused move again. Without it, no "Try again" is offered. */
  onRetry?: () => unknown
}

/**
 * Under a posted ticket update: where its ticket moved for review, or why it
 * did not with "Try again". Web peer: `web/compound/process/TicketInReviewLine`.
 */
export default function TicketInReviewLine({ view, onRetry }: TicketInReviewLineProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Text
          style={{
            flexShrink: 1,
            fontSize: 13,
            color: view.failed ? status.on_hold.softFg : theme.text.secondary,
          }}
        >
          {view.line}
        </Text>
        {onRetry && (view.canRetry || view.retrying) ? (
          <Button
            size="sm"
            variant="secondary"
            disabled={!view.canRetry}
            loading={view.retrying}
            onPress={() => void onRetry()}
          >
            {view.button}
          </Button>
        ) : null}
      </View>
      {view.error ? <Alert>{view.error}</Alert> : null}
    </View>
  )
}
