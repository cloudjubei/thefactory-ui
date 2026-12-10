import { Pressable, Text, View } from 'react-native'
import type { WorkScope } from 'thefactory-tools/types'

import { SUPERVISOR_DRAWER_COPY } from '../../../headless/utils/supervisorDrawerConstants'
import { SUPERVISOR_PANEL_COPY } from '../../../headless/utils/supervisorPanelConstants'
import type {
  SupervisorAnswerView,
  SupervisorAskView,
} from '../../../headless/utils/supervisorPanelTypes'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronRight } from '../../icons'
import SupervisorFindingLine from './SupervisorFindingLine'

export type SupervisorAskCardProps = {
  ask: SupervisorAskView
  onOpenRun?: (runId: string, scope: WorkScope) => void
  onAnswer?: (ask: SupervisorAskView, answer: SupervisorAnswerView) => void
}

/** Native peer of the web `SupervisorAskCard`: what its agent found under the question, the full text a press away. */
export default function SupervisorAskCard({ ask, onOpenRun, onAnswer }: SupervisorAskCardProps) {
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
        <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
          {ask.title}
        </Text>
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          {ask.scopeLabel} · {ask.where}
        </Text>
      </View>
      <Text style={{ fontSize: 13, color: theme.text.primary }}>{ask.question}</Text>
      {ask.finding ? <SupervisorFindingLine finding={ask.finding} /> : null}
      <View style={{ gap: 6 }}>
        {ask.answers.map((answer) => {
          const body = (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
                {answer.label}
              </Text>
              {answer.recommended ? (
                <View
                  style={{
                    borderWidth: 1,
                    borderRadius: 999,
                    paddingHorizontal: 6,
                    backgroundColor: status.done.softBg,
                    borderColor: status.done.softBorder,
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '600', color: status.done.softFg }}>
                    {SUPERVISOR_PANEL_COPY.recommended}
                  </Text>
                </View>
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
              onPress={() => onAnswer(ask, answer)}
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
