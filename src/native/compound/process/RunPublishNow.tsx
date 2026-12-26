import { Text, View } from 'react-native'
import {
  PROCESS_PUBLISH_NOW_COPY,
  useProcessPublishNow,
  type ProcessPublishNowState,
} from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'

export interface RunPublishNowProps {
  runId: string
  /** The stop it is shown at, where that is known: refused once the run left it. */
  parkedAt?: number
  /** Where the reason a press was refused lines up under the button. */
  align?: 'start' | 'end'
}

/**
 * Native peer of web's `RunPublishNow`: a stopped run's work published as it
 * stands, as its pull request, the run left at its stop. The press shows at
 * once; a refusal says why under it.
 */
export default function RunPublishNow({ runId, parkedAt, align = 'start' }: RunPublishNowProps) {
  const now = useProcessPublishNow(runId)
  return <PublishNowAction state={now} onPress={() => void now.publish(parkedAt)} align={align} />
}

export interface PublishNowActionProps {
  state: ProcessPublishNowState
  onPress: () => void
  align?: 'start' | 'end'
}

/** What `RunPublishNow` draws: the button as the press stands, and why it was refused. */
export function PublishNowAction({ state: now, onPress, align = 'start' }: PublishNowActionProps) {
  const { status } = useNativeTheme()
  const busy = now.phase === 'publishing'
  return (
    <View
      style={{ maxWidth: 320, gap: 4, alignItems: align === 'end' ? 'flex-end' : 'flex-start' }}
    >
      <Button
        size="sm"
        variant="outline"
        accessibilityHint={PROCESS_PUBLISH_NOW_COPY.hint}
        loading={busy}
        disabled={busy}
        onPress={onPress}
      >
        {busy
          ? PROCESS_PUBLISH_NOW_COPY.publishing
          : now.phase === 'sent'
            ? PROCESS_PUBLISH_NOW_COPY.sent
            : PROCESS_PUBLISH_NOW_COPY.action}
      </Button>
      {now.phase === 'refused' && now.error ? (
        <Text
          accessibilityRole="alert"
          style={{
            fontSize: 12,
            lineHeight: 17,
            color: status.stuck.softFg,
            textAlign: align === 'end' ? 'right' : 'left',
          }}
        >
          {now.error}
        </Text>
      ) : null}
    </View>
  )
}
