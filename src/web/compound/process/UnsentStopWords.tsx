import { unsentStopLine, useUnsentStopDraft } from '../../../headless'
import Alert from '../../primitives/Alert'

/**
 * Says that the stop changed under what a person had open, with their words
 * still to read and copy; the next note they open starts with them. Nothing
 * while nothing was left unsent. Native peer: `native/compound/process/UnsentStopWords`.
 */
export default function UnsentStopWords({ className }: { className?: string }) {
  const { unsent, drop } = useUnsentStopDraft()
  if (!unsent) return null
  return (
    <Alert variant="info" onDismiss={drop} className={className}>
      <span>{unsentStopLine(unsent)}</span>
      {unsent.words ? (
        <blockquote className="m-0 mt-1 whitespace-pre-wrap break-words">{unsent.words}</blockquote>
      ) : null}
    </Alert>
  )
}
