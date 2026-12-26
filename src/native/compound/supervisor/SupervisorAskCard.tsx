import { Pressable, Text, View } from 'react-native'
import type { WorkScope } from 'thefactory-tools/types'

import { useDeferredAnswer } from '../../../headless/hooks/useDeferredAnswer'
import { SUPERVISOR_CAUSE_COPY } from '../../../headless/utils/supervisorCauseAskConstants'
import { supervisorAnswerOpensRun } from '../../../headless/utils/supervisorCauseAsk'
import { SUPERVISOR_DRAWER_COPY } from '../../../headless/utils/supervisorDrawerConstants'
import { SUPERVISOR_PANEL_COPY } from '../../../headless/utils/supervisorPanelConstants'
import type {
  SupervisorAnswerView,
  SupervisorAskView,
} from '../../../headless/utils/supervisorPanelTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { FULL_AUTO_COPY } from '../../../headless/utils/fullAutoCardConstants'
import { PARK_ANSWERS_COPY } from '../../../headless/utils/processParkAnswersConstants'
import { IconChevronRight, IconWarningTriangle } from '../../icons'
import { PickLine, PickTag } from '../process/PickUpFront'
import StopFindingCard from './StopFindingCard'

export type SupervisorAskCardProps = {
  ask: SupervisorAskView
  onOpenRun?: (runId: string, scope: WorkScope) => void
  onAnswer?: (ask: SupervisorAskView, answer: SupervisorAnswerView) => void
  /** An answer shows at once and goes once its Undo closed, as the card of its cause does; else it goes at once. */
  undo?: boolean
}

/** Native peer of the web `SupervisorAskCard`: what its agent found under the question, the full text a press away, the recommended answer tagged “Manager’s pick” or “Suggested” (a pick in the manager's own words one line above them), and the trigger full auto handed it over on. */
export default function SupervisorAskCard({
  ask,
  onOpenRun,
  onAnswer,
  undo = false,
}: SupervisorAskCardProps) {
  const answered = useDeferredAnswer<SupervisorAnswerView>((picked) => onAnswer?.(ask, picked))
  const give = (picked: SupervisorAnswerView) =>
    undo && !supervisorAnswerOpensRun(picked) ? answered.give(picked) : onAnswer?.(ask, picked)
  const { theme, status } = useNativeTheme()
  return (
    <View
      style={{
        gap: 8,
        borderWidth: 1,
        borderRadius: 12,
        borderColor: status.on_hold.softBorder,
        backgroundColor: theme.surface.raised,
        paddingHorizontal: 14,
        paddingVertical: 12,
      }}
    >
      <View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
            {ask.title}
          </Text>
          {ask.trigger ? (
            <View
              accessibilityLabel={`${FULL_AUTO_COPY.triggerTitle}: ${ask.trigger}`}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                borderWidth: 1,
                borderRadius: 999,
                paddingHorizontal: 8,
                backgroundColor: status.on_hold.softBg,
                borderColor: status.on_hold.softBorder,
              }}
            >
              <IconWarningTriangle size={12} color={status.on_hold.softFg} />
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '600',
                  lineHeight: 18,
                  color: status.on_hold.softFg,
                }}
              >
                {ask.trigger}
              </Text>
            </View>
          ) : null}
        </View>
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          {ask.scopeLabel} · {ask.where}
        </Text>
      </View>
      <Text style={{ fontSize: 13, color: theme.text.primary }}>{ask.question}</Text>
      {ask.finding ? <StopFindingCard finding={ask.finding} withAnswers={false} /> : null}
      {ask.managerPick ? (
        <PickLine label={PARK_ANSWERS_COPY.pickLine} text={ask.managerPick} />
      ) : null}
      {answered.given ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            borderWidth: 1,
            borderRadius: 8,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.base,
            paddingHorizontal: 10,
            paddingVertical: 6,
          }}
        >
          <Text style={{ fontSize: 13, color: theme.text.primary }}>
            {SUPERVISOR_CAUSE_COPY.answeredOne(answered.given.label)}
          </Text>
          {answered.undoable ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={answered.undo}>
              <Text style={{ fontSize: 12.5, color: theme.accent.primary }}>
                {SUPERVISOR_CAUSE_COPY.undo}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={{ gap: 6 }}>
          {ask.answers.map((answer) => {
            const body = (
              <View
                style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}
              >
                <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
                  {answer.label}
                </Text>
                {answer.recommended && answer.pickBy === 'manager' ? (
                  <PickTag>{PARK_ANSWERS_COPY.pick}</PickTag>
                ) : answer.recommended ? (
                  <PickTag suggested>{PARK_ANSWERS_COPY.suggested}</PickTag>
                ) : null}
                {answer.note ? (
                  <Text style={{ fontSize: 13, color: theme.text.secondary }}>— {answer.note}</Text>
                ) : null}
              </View>
            )
            const key = `${answer.choice}:${answer.label}`
            return onAnswer ? (
              <Pressable
                key={key}
                accessibilityLabel={answer.label}
                accessibilityRole="button"
                onPress={() => give(answer)}
                style={{
                  borderWidth: 1,
                  borderColor: theme.border.subtle,
                  borderRadius: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                }}
              >
                {body}
              </Pressable>
            ) : (
              <View key={key}>{body}</View>
            )
          })}
        </View>
      )}
      {ask.toolAsks > 0 ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          {SUPERVISOR_PANEL_COPY.toolAsks(ask.toolAsks)}
        </Text>
      ) : null}
      {onOpenRun ? (
        <Pressable
          accessibilityLabel={SUPERVISOR_DRAWER_COPY.openRun}
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => onOpenRun(ask.runId, ask.scope)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 13, color: theme.accent.primary }}>
            {SUPERVISOR_DRAWER_COPY.openRun}
          </Text>
          <IconChevronRight size={14} color={theme.accent.primary} />
        </Pressable>
      ) : null}
    </View>
  )
}
