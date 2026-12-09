import { Text, View } from 'react-native'

import {
  PROCESS_CHECK_ADVISORY_LABEL,
  processCheckRows,
  processChecksFormattedLine,
  processCheckWaitingView,
  useDurationTimer,
  type ProcessLedgerEntry,
  type ProcessStep,
} from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type ProcessCheckListProps = {
  step: Pick<ProcessStep, 'kind'>
  latest: Pick<ProcessLedgerEntry, 'checks' | 'status' | 'queued' | 'formatted'> | undefined
  /** A fixed clock for the waiting time; omitted ⇒ it ticks every second while the step waits. */
  now?: number
}

/**
 * Native peer of the web `ProcessCheckList`: under a checks step's node, each
 * command its newest attempt ran, how it came out, whether it was only
 * advisory, where it ran (sandbox or host, with the reason read aloud), the code
 * outside the checkout it built against, whether its failure already fails at
 * the change's base, which unit tests ran (related to the change, or the whole
 * suite and why, read aloud), and how long it took; then what it formatted and
 * committed with the work after its format check failed. While the step waits its turn — for a
 * slot on the machine or behind another check run of the project — that wait, its place in line,
 * how long it has lasted, who holds the project's turn, and the host's reason
 * beneath, all read aloud.
 * Nothing for any other step.
 */
export default function ProcessCheckList({ step, latest, now }: ProcessCheckListProps) {
  const { theme, status } = useNativeTheme()
  const waitingNow = latest?.status === 'running' && latest.queued !== undefined
  const ticking = useDurationTimer(waitingNow && now === undefined)
  const waiting = processCheckWaitingView({ step, ...(latest ? { latest } : {}) }, now ?? ticking)
  const rows = processCheckRows({ step, ...(latest ? { latest } : {}) })
  const formatted = processChecksFormattedLine({ step, ...(latest ? { latest } : {}) })
  if (waiting) {
    return (
      <View
        accessibilityLabel={[
          waiting.headline,
          waiting.place,
          waiting.waited,
          waiting.holder,
          waiting.detail,
        ]
          .filter(Boolean)
          .join(', ')}
        style={{ gap: 2, paddingTop: 4, minWidth: 0 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, minWidth: 0 }}>
          <Text style={{ flexShrink: 1, fontSize: 12, color: status.queued.softFg }}>
            {waiting.headline}
          </Text>
          {waiting.place ? (
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>{waiting.place}</Text>
          ) : null}
          <Text
            style={{
              marginLeft: 'auto',
              fontSize: 11,
              color: theme.text.muted,
              fontVariant: ['tabular-nums'],
            }}
          >
            {waiting.waited}
          </Text>
        </View>
        {waiting.holder ? (
          <Text style={{ fontSize: 11, color: theme.text.secondary }}>{waiting.holder}</Text>
        ) : null}
        {waiting.detail ? (
          <Text style={{ fontSize: 11, color: theme.text.muted }}>{waiting.detail}</Text>
        ) : null}
      </View>
    )
  }
  if (rows.length === 0) return null
  return (
    <View style={{ gap: 2, paddingTop: 4 }}>
      {rows.map((row) => {
        const fg = status[row.tone].softFg
        return (
          <View
            key={row.id}
            accessibilityLabel={[
              row.label,
              row.word,
              row.testCountLabel,
              row.scope?.detail,
              row.advisory ? PROCESS_CHECK_ADVISORY_LABEL : undefined,
              row.ranInDetail,
              row.dependencyDetail,
              row.baselineDetail,
              row.durationLabel,
            ]
              .filter(Boolean)
              .join(', ')}
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'baseline',
              columnGap: 6,
              rowGap: 2,
              minWidth: 0,
              paddingLeft: 18,
            }}
          >
            <Text
              style={{
                marginLeft: -18,
                width: 12,
                textAlign: 'center',
                fontSize: 12,
                fontWeight: '600',
                color: fg,
              }}
            >
              {row.mark}
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.primary }}>
              {row.label}
            </Text>
            <Text style={{ fontSize: 12, color: fg }}>{row.word}</Text>
            {row.testCountLabel ? (
              <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                {`— ${row.testCountLabel}`}
              </Text>
            ) : null}
            {row.scope ? (
              <View
                style={{
                  borderColor: theme.border.strong,
                  borderWidth: 1,
                  borderRadius: 999,
                  paddingHorizontal: 5,
                }}
              >
                <Text style={{ fontSize: 10, color: theme.text.secondary }}>{row.scope.label}</Text>
              </View>
            ) : null}
            {row.advisory ? (
              <View
                style={{
                  borderColor: theme.border.strong,
                  borderStyle: 'dashed',
                  borderWidth: 1,
                  borderRadius: 999,
                  paddingHorizontal: 5,
                }}
              >
                <Text style={{ fontSize: 10, color: theme.text.secondary }}>
                  {PROCESS_CHECK_ADVISORY_LABEL}
                </Text>
              </View>
            ) : null}
            {row.ranInLabel ? (
              <View
                style={{
                  borderColor: theme.border.strong,
                  borderWidth: 1,
                  borderRadius: 999,
                  paddingHorizontal: 5,
                }}
              >
                <Text style={{ fontSize: 10, color: theme.text.secondary }}>{row.ranInLabel}</Text>
              </View>
            ) : null}
            {row.baselineLabel ? (
              <View
                style={{
                  borderColor: theme.border.strong,
                  borderStyle: 'dashed',
                  borderWidth: 1,
                  borderRadius: 999,
                  paddingHorizontal: 5,
                }}
              >
                <Text style={{ fontSize: 10, color: theme.text.secondary }}>
                  {row.baselineLabel}
                </Text>
              </View>
            ) : null}
            {row.flaky ? (
              <View
                accessibilityLabel={row.flaky.detail}
                style={{
                  borderColor: status.on_hold.softBorder,
                  backgroundColor: status.on_hold.softBg,
                  borderWidth: 1,
                  borderRadius: 999,
                  paddingHorizontal: 5,
                }}
              >
                <Text style={{ fontSize: 10, color: status.on_hold.softFg }}>
                  {row.flaky.label}
                </Text>
              </View>
            ) : null}
            {row.status !== 'passed' && row.summary ? (
              <Text style={{ flexShrink: 1, fontSize: 12, color: theme.text.secondary }}>
                {row.summary}
              </Text>
            ) : null}
            <View style={{ flex: 1 }} />
            {row.durationLabel ? (
              <Text style={{ fontSize: 11, color: theme.text.muted }}>{row.durationLabel}</Text>
            ) : null}
            {row.dependencyDetail ? (
              <Text style={{ width: '100%', fontSize: 11, color: theme.text.muted }}>
                {row.dependencyDetail}
              </Text>
            ) : null}
          </View>
        )
      })}
      {formatted ? (
        <Text style={{ paddingLeft: 18, fontSize: 12, color: theme.text.secondary }}>
          {formatted}
        </Text>
      ) : null}
    </View>
  )
}
