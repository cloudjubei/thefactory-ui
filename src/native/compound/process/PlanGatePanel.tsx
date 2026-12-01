import { useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  STORY_PLAN_GATE_COPY,
  STORY_PLAN_LAYOUT_LABELS,
  STORY_PLAN_MARK_LABELS,
  STORY_PLAN_MARK_TONES,
  STORY_PLAN_PHASE_LINES,
  storyPlanPhaseReads,
  type StoryPlanGateView,
  type StoryPlanLayout,
  type StoryPlanRunPhase,
} from '../../../headless'
import type { StoryPlanFeatureMark } from 'thefactory-tools/types'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type PlanGatePanelProps = {
  view: StoryPlanGateView | undefined
  phase?: StoryPlanRunPhase
  answering?: Record<string, string>
  onAnswer?: (questionId: string, answer: string) => void
  initialLayout?: StoryPlanLayout
  error?: string | null
}

function MarkChip({ mark }: { mark: StoryPlanFeatureMark }) {
  const { status } = useNativeTheme()
  const tone = status[STORY_PLAN_MARK_TONES[mark]]
  return (
    <Text
      style={{
        fontSize: 10.5,
        fontWeight: '600',
        textTransform: 'uppercase',
        color: tone.softFg,
        backgroundColor: tone.softBg,
        borderColor: tone.softBorder,
        borderWidth: 1,
        borderRadius: nativeRadii.round,
        paddingHorizontal: 8,
        paddingVertical: 1,
        overflow: 'hidden',
      }}
    >
      {STORY_PLAN_MARK_LABELS[mark]}
    </Text>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: 6 }}>
      <Text
        style={{
          fontSize: 11,
          fontWeight: '600',
          textTransform: 'uppercase',
          color: theme.text.secondary,
        }}
      >
        {title}
      </Text>
      {children}
    </View>
  )
}

/** Native peer of the web `PlanGatePanel`. */
export default function PlanGatePanel({
  view,
  phase,
  answering = {},
  onAnswer,
  initialLayout = 'changes',
  error,
}: PlanGatePanelProps) {
  const { theme, status } = useNativeTheme()
  const [layout, setLayout] = useState<StoryPlanLayout>(initialLayout)
  return (
    <View style={{ gap: 12 }} testID={`plan-gate-${phase ?? 'ready'}`}>
      {phase ? (
        <Text style={{ fontSize: 12.5, color: theme.text.primary }}>
          {STORY_PLAN_PHASE_LINES[phase]}
        </Text>
      ) : null}
      {!view ? (
        storyPlanPhaseReads(phase) ? (
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
            {STORY_PLAN_GATE_COPY.loading}
          </Text>
        ) : null
      ) : (
        <>
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
              {STORY_PLAN_GATE_COPY.title}
              <Text style={{ fontWeight: '400', color: theme.text.secondary }}>
                {`  ${view.summary}`}
              </Text>
            </Text>
            <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="tablist">
              {(Object.keys(STORY_PLAN_LAYOUT_LABELS) as StoryPlanLayout[]).map((id) => (
                <Pressable
                  key={id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: layout === id }}
                  onPress={() => setLayout(id)}
                  style={{
                    borderRadius: nativeRadii[2],
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    backgroundColor: layout === id ? theme.surface.raised : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: layout === id ? '600' : '400',
                      color: layout === id ? theme.text.primary : theme.text.secondary,
                    }}
                  >
                    {STORY_PLAN_LAYOUT_LABELS[id]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          {view.changeRequests.length > 0 ? (
            <Section title={STORY_PLAN_GATE_COPY.changeRequests}>
              {view.changeRequests.map((note, i) => (
                <Text
                  key={i}
                  style={{ fontSize: 12, fontStyle: 'italic', color: theme.text.secondary }}
                >
                  “{note}”
                </Text>
              ))}
            </Section>
          ) : null}
          {view.spec.length > 0 ? (
            <Section title={STORY_PLAN_GATE_COPY.spec}>
              {view.spec.map((row) => (
                <View key={row.field} style={{ gap: 2 }}>
                  <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.primary }}>
                    {row.label}
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: theme.text.muted,
                      textDecorationLine: 'line-through',
                    }}
                  >
                    {row.before}
                  </Text>
                  <Text style={{ fontSize: 12, color: theme.text.primary }}>{row.after}</Text>
                </View>
              ))}
            </Section>
          ) : null}
          <Section title={STORY_PLAN_GATE_COPY.features}>
            {layout === 'changes'
              ? view.features.map((row) => (
                  <View
                    key={row.id}
                    style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}
                  >
                    <MarkChip mark={row.mark} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        style={{
                          fontSize: 12.5,
                          color: row.mark === 'dropped' ? theme.text.muted : theme.text.primary,
                          textDecorationLine: row.mark === 'dropped' ? 'line-through' : 'none',
                        }}
                      >
                        {row.title}
                      </Text>
                      {row.changed ? (
                        <Text style={{ fontSize: 11.5, color: theme.text.secondary }}>
                          {row.changed}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))
              : (['before', 'after'] as const).map((side) => (
                  <View key={side} style={{ gap: 4 }}>
                    <Text
                      style={{ fontSize: 11.5, fontWeight: '500', color: theme.text.secondary }}
                    >
                      {side === 'before' ? STORY_PLAN_GATE_COPY.before : STORY_PLAN_GATE_COPY.after}
                    </Text>
                    {view.sideBySide[side].map((row) => (
                      <View
                        key={row.id}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
                      >
                        {side === 'after' || row.mark === 'dropped' ? (
                          <MarkChip mark={row.mark} />
                        ) : null}
                        <Text
                          numberOfLines={1}
                          style={{ flex: 1, fontSize: 12.5, color: theme.text.primary }}
                        >
                          {row.title}
                        </Text>
                      </View>
                    ))}
                  </View>
                ))}
          </Section>
          {view.questions.length > 0 ? (
            <Section title={STORY_PLAN_GATE_COPY.questions}>
              {view.questions.map((q) => (
                <View key={q.id} style={{ gap: 6 }}>
                  <Text style={{ fontSize: 12.5, color: theme.text.primary }}>
                    {q.question}
                    {q.about ? (
                      <Text style={{ color: theme.text.secondary }}>{` · ${q.about}`}</Text>
                    ) : null}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {q.answers.map((a) => (
                      <Pressable
                        key={a.text}
                        accessibilityRole="button"
                        accessibilityState={{ selected: a.picked }}
                        disabled={!onAnswer || answering[q.id] === a.text}
                        onPress={() => onAnswer?.(q.id, a.text)}
                        style={{
                          borderRadius: nativeRadii.round,
                          borderWidth: 1,
                          borderColor: a.picked ? theme.accent.softBorder : theme.border.subtle,
                          backgroundColor: a.picked ? theme.accent.softBg : 'transparent',
                          paddingHorizontal: 10,
                          paddingVertical: 2,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: a.picked ? '500' : '400',
                            color: a.picked ? theme.accent.softFg : theme.text.secondary,
                          }}
                        >
                          {a.text}
                          {a.recommended ? (
                            <Text style={{ fontSize: 10.5, color: theme.text.muted }}>
                              {` ${STORY_PLAN_GATE_COPY.recommended}`}
                            </Text>
                          ) : null}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))}
            </Section>
          ) : null}
          {view.notReady.length > 0 ? (
            <Section title={STORY_PLAN_GATE_COPY.notReady}>
              {view.notReady.map((line, i) => (
                <Text key={i} style={{ fontSize: 12, color: theme.text.secondary }}>
                  {line}
                </Text>
              ))}
            </Section>
          ) : null}
          {view.openQuestionsLine ? (
            <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text.secondary }}>
              {view.openQuestionsLine}
            </Text>
          ) : null}
        </>
      )}
      {error ? <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{error}</Text> : null}
    </View>
  )
}
