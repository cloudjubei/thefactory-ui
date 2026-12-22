import { Text, View } from 'react-native'

import { SUPERVISOR_CAUSE_COPY } from '../../../headless/utils/supervisorCauseAskConstants'
import type {
  RunCauseAnswerScope,
  RunCauseGroupView,
} from '../../../headless/utils/supervisorCauseAskTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import SegmentedControl from '../../primitives/SegmentedControl'

export type RunCauseGroupLineProps = {
  view: RunCauseGroupView
  answerScope: RunCauseAnswerScope
  onAnswerScope: (scope: RunCauseAnswerScope) => void
}

/** Native peer of the web `RunCauseGroupLine`: the known fault, how many wait with this run, and who the answer goes to. */
export default function RunCauseGroupLine({
  view,
  answerScope,
  onAnswerScope,
}: RunCauseGroupLineProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        {view.fault ? (
          <Text
            accessibilityLabel={`${SUPERVISOR_CAUSE_COPY.knownFault}. ${view.fault.line}`}
            style={{
              borderWidth: 1,
              borderRadius: 999,
              borderColor: status.empty.softBorder,
              backgroundColor: status.empty.softBg,
              color: status.empty.softFg,
              paddingHorizontal: 8,
              paddingVertical: 1,
              fontSize: 11,
              fontWeight: '600',
              overflow: 'hidden',
            }}
          >
            {SUPERVISOR_CAUSE_COPY.knownFault}
          </Text>
        ) : null}
        <Text style={{ flexShrink: 1, fontSize: 12.5, color: theme.text.secondary }}>
          {view.waitingLine}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontSize: 12, color: theme.text.muted }}>
          {SUPERVISOR_CAUSE_COPY.answerGoesTo}
        </Text>
        <SegmentedControl
          size="sm"
          ariaLabel={SUPERVISOR_CAUSE_COPY.answerGoesTo}
          value={answerScope}
          onChange={(v) => onAnswerScope(v === 'one' ? 'one' : 'all')}
          options={[
            { value: 'all', label: SUPERVISOR_CAUSE_COPY.allRuns(view.count) },
            { value: 'one', label: SUPERVISOR_CAUSE_COPY.onlyThis },
          ]}
        />
      </View>
    </View>
  )
}
