import {
  processPublishBringInBase,
  useProcessDelivery,
  type ProcessParkChoice,
  type ProcessResumeChoice,
} from '../../../headless'
import PublishCard from './PublishCard'

export interface RunPublishCardProps {
  runId: string
  /** The run's park, so a new stop reads the card again. */
  parkedAt: number
  embedded?: boolean
  /** What the run's gate offers: "Bring in <base>" shows while bringing the base in is among them. */
  choices: readonly ProcessParkChoice[]
  /** Answer the run's gate, on the same path as every other stop; resolves `false` when refused. */
  onAnswer: (choice: ProcessResumeChoice) => Promise<boolean>
}

/** A run's publish gate, read and answered through the backend: what `PublishCard` shows. */
export default function RunPublishCard({
  runId,
  parkedAt,
  embedded,
  choices,
  onAnswer,
}: RunPublishCardProps) {
  const delivery = useProcessDelivery({ kind: 'run', runId }, parkedAt)
  const bringInBase = processPublishBringInBase(delivery.publish, choices, delivery.bringingInBase)
  return (
    <PublishCard
      view={delivery.publish}
      readError={delivery.readError}
      {...(embedded !== undefined ? { embedded } : {})}
      onEdit={delivery.setEdit}
      onPublishWhenReady={(runId) => void delivery.publishWhenReady(runId)}
      onWithdrawWhenReady={(runId) => void delivery.withdrawPublishWhenReady(runId)}
      onPublish={() => void delivery.publishNow(() => onAnswer('approve'))}
      onStop={() => void onAnswer('abandon')}
      {...(bringInBase
        ? {
            bringInBase,
            onBringInBase: () => void delivery.bringInBase(() => onAnswer('update-base')),
          }
        : {})}
    />
  )
}
