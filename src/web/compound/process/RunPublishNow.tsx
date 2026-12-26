import {
  PROCESS_PUBLISH_NOW_COPY,
  useProcessPublishNow,
  type ProcessPublishNowState,
} from '../../../headless'
import { Button } from '../../primitives/Button'

export interface RunPublishNowProps {
  runId: string
  /** The stop it is shown at, where that is known: refused once the run left it. */
  parkedAt?: number
  /** Where the reason a press was refused lines up under the button. */
  align?: 'start' | 'end'
}

/**
 * Publish now: a stopped run's work published as it stands, as its pull
 * request, the run left at its stop. The press shows at once; a refusal says
 * why under it. Native peer: `native/compound/process/RunPublishNow`.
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
  const busy = now.phase === 'publishing'
  return (
    <span
      className={`inline-flex max-w-[320px] flex-col gap-1 ${align === 'end' ? 'items-end text-right' : 'items-start'}`}
    >
      <Button
        size="sm"
        variant="outline"
        title={PROCESS_PUBLISH_NOW_COPY.hint}
        loading={busy}
        disabled={busy}
        onClick={onPress}
      >
        {busy
          ? PROCESS_PUBLISH_NOW_COPY.publishing
          : now.phase === 'sent'
            ? PROCESS_PUBLISH_NOW_COPY.sent
            : PROCESS_PUBLISH_NOW_COPY.action}
      </Button>
      {now.phase === 'refused' && now.error ? (
        <span role="alert" className="text-[11.5px] leading-snug text-(--status-stuck-soft-fg)">
          {now.error}
        </span>
      ) : null}
    </span>
  )
}
