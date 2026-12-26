import { Text } from 'react-native'

import { causeMissedLine, SUPERVISOR_CAUSE_COPY, type CauseMissedRun } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import Alert, { useAlertTextStyle, type AlertVariant } from '../../primitives/Alert'

export type RunMissedAnswersProps = {
  missed: readonly CauseMissedRun[]
  onClose: (runId: string) => void
  /** Open the run that missed the answer; without it the line only says so. */
  onOpenRun?: (run: CauseMissedRun) => void
}

function MissedLine({
  run,
  variant,
  onOpenRun,
}: {
  run: CauseMissedRun
  variant: AlertVariant
  onOpenRun: RunMissedAnswersProps['onOpenRun']
}) {
  const words = useAlertTextStyle(variant)
  return (
    <Text style={words}>
      {`${causeMissedLine(run)} `}
      {onOpenRun ? (
        <Text
          accessibilityRole="button"
          onPress={() => onOpenRun(run)}
          style={{ fontWeight: '500', textDecorationLine: 'underline' }}
        >
          {SUPERVISOR_CAUSE_COPY.openRun}
        </Text>
      ) : null}
    </Text>
  )
}

/** Native peer of [web's `RunMissedAnswers`](../../../web/compound/process/RunMissedAnswers.tsx). */
export default function RunMissedAnswers({ missed, onClose, onOpenRun }: RunMissedAnswersProps) {
  return missed.map((run) => {
    const variant = run.why === 'moved-on' ? 'info' : 'error'
    return (
      <Alert
        key={run.runId}
        variant={variant}
        onDismiss={() => onClose(run.runId)}
        style={{ marginHorizontal: nativeSpace[3], marginTop: nativeSpace[3] }}
      >
        <MissedLine run={run} variant={variant} onOpenRun={onOpenRun} />
      </Alert>
    )
  })
}
