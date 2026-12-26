import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { WorkScope } from 'thefactory-tools/types'

import { useDeferredAnswer } from '../../../headless/hooks/useDeferredAnswer'
import { supervisorCauseInvestigationLine } from '../../../headless/utils/supervisorCauseAsk'
import { causeAnsweredLine, causeMissedLine } from '../../../headless/utils/causeAnswer'
import type { CauseAnswered } from '../../../headless/utils/causeAnswerTypes'
import { SUPERVISOR_CAUSE_COPY } from '../../../headless/utils/supervisorCauseAskConstants'
import type {
  SupervisorCauseAnswerView,
  SupervisorCauseAskView,
} from '../../../headless/utils/supervisorCauseAskTypes'
import type {
  SupervisorAnswerView,
  SupervisorAskView,
} from '../../../headless/utils/supervisorPanelTypes'
import { PARK_ANSWERS_COPY } from '../../../headless/utils/processParkAnswersConstants'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronRight } from '../../icons'
import { PickTag } from '../process/PickUpFront'
import StopFindingCard from './StopFindingCard'
import SupervisorAskCard from './SupervisorAskCard'

export type SupervisorCauseCardProps = {
  cause: SupervisorCauseAskView
  onOpenRun?: (runId: string, scope: WorkScope) => void
  /** Answer one run alone, once the card is split. */
  onAnswer?: (ask: SupervisorAskView, answer: SupervisorAnswerView) => void
  /** Give one answer to every run on the cause. */
  onAnswerAll?: (cause: SupervisorCauseAskView, answer: SupervisorAnswerView) => void
  /** The answer its runs were sent, and the ones that did not take it. */
  answered?: CauseAnswered
  defaultRunsOpen?: boolean
  defaultSplit?: boolean
  now?: number
}

const TICK_MS = 15_000

function useNow(fixed: number | undefined): number {
  const [now, setNow] = useState(() => fixed ?? Date.now())
  useEffect(() => {
    if (fixed !== undefined) return undefined
    const id = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(id)
  }, [fixed])
  return fixed ?? now
}

/** Native peer of the web `SupervisorCauseCard`: several runs stopped on one cause, asked once. */
export default function SupervisorCauseCard({
  cause: live,
  onOpenRun,
  onAnswer,
  onAnswerAll,
  answered,
  defaultRunsOpen = false,
  defaultSplit = false,
  now: fixedNow,
}: SupervisorCauseCardProps) {
  const { theme, status } = useNativeTheme()
  const now = useNow(fixedNow)
  const [runsOpen, setRunsOpen] = useState(defaultRunsOpen)
  const [split, setSplit] = useState(defaultSplit)
  const [stopping, setStopping] = useState<SupervisorCauseAskView | undefined>()
  const answer = useDeferredAnswer<{
    cause: SupervisorCauseAskView
    picked: SupervisorCauseAnswerView
  }>(({ cause: asked, picked }) => {
    if (!picked.waits) onAnswerAll?.(asked, picked.one)
  })
  const picked = answer.given?.picked
  const cause = !answered && answer.given && !picked?.waits ? answer.given.cause : live
  const stopAll = cause.answers.find((a) => a.one.choice === 'abandon')
  const shown = cause.answers.filter((a) => a.one.choice !== 'abandon')
  const link = { fontSize: 12.5, color: theme.accent.primary }
  const pill = (bg: string, fg: string, border: string) => ({
    borderWidth: 1,
    borderRadius: 999,
    borderColor: border,
    backgroundColor: bg,
    paddingHorizontal: 8,
    paddingVertical: 1,
    fontSize: 11,
    fontWeight: '600' as const,
    color: fg,
    overflow: 'hidden' as const,
  })

  const said =
    answered ?? (picked ? { label: picked.one.label, taken: cause.count, missed: [] } : undefined)

  if (split || (cause.runs.length === 1 && !said)) {
    return (
      <View style={{ gap: 8 }}>
        {cause.runs.map((run) => (
          <SupervisorAskCard
            key={run.ask.key}
            ask={run.ask}
            undo
            {...(onAnswer ? { onAnswer } : {})}
            {...(onOpenRun ? { onOpenRun } : {})}
          />
        ))}
      </View>
    )
  }

  return (
    <View
      testID={`cause-${cause.key}`}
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
          {cause.title}
        </Text>
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{cause.sub}</Text>
      </View>
      {cause.fault ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Text style={pill(status.empty.softBg, status.empty.softFg, status.empty.softBorder)}>
            {SUPERVISOR_CAUSE_COPY.knownFault}
          </Text>
          <Text style={{ fontSize: 12, color: theme.text.muted }}>{cause.fault.line}</Text>
        </View>
      ) : null}
      {cause.investigation ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor:
                cause.investigation.state === 'looking'
                  ? status.running.softBorder
                  : status.done.softBorder,
            }}
          />
          <Text style={{ flexShrink: 1, fontSize: 12.5, color: theme.text.secondary }}>
            {supervisorCauseInvestigationLine(cause.investigation, now)}
          </Text>
        </View>
      ) : null}
      {cause.finding?.line !== cause.question ? (
        <Text style={{ fontSize: 13, color: theme.text.primary }}>{cause.question}</Text>
      ) : null}
      {cause.finding ? <StopFindingCard finding={cause.finding} withAnswers={false} /> : null}
      {said ? (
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
          <Text style={{ flexShrink: 1, fontSize: 13, color: theme.text.primary }}>
            {picked?.waits && !answered
              ? SUPERVISOR_CAUSE_COPY.waiting(cause.count)
              : causeAnsweredLine(cause.count, said)}
          </Text>
          {answer.undoable && !answered ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={answer.undo}>
              <Text style={link}>{SUPERVISOR_CAUSE_COPY.undo}</Text>
            </Pressable>
          ) : null}
          {said.missed.map((run) => (
            <View key={run.runId} style={{ width: '100%' }}>
              <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
                {`${causeMissedLine(run)} `}
                {onOpenRun ? (
                  <Text
                    accessibilityRole="button"
                    onPress={() => onOpenRun(run.runId, run.scope)}
                    style={link}
                  >
                    {SUPERVISOR_CAUSE_COPY.openRun}
                  </Text>
                ) : null}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={{ gap: 6 }}>
          {shown.map((a) => (
            <Pressable
              key={`${a.one.choice}:${a.one.label}`}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              onPress={() => answer.give({ cause, picked: a })}
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 8,
                borderWidth: 1,
                borderRadius: 8,
                borderColor: a.one.recommended ? theme.accent.softBorder : theme.border.subtle,
                paddingHorizontal: 10,
                paddingVertical: 6,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
                {a.label}
              </Text>
              {a.one.recommended && a.one.pickBy === 'manager' ? (
                <PickTag>{PARK_ANSWERS_COPY.pick}</PickTag>
              ) : a.one.recommended ? (
                <PickTag suggested>{PARK_ANSWERS_COPY.suggested}</PickTag>
              ) : null}
              {a.one.note ? (
                <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>— {a.one.note}</Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      )}
      <View style={{ gap: 4 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${SUPERVISOR_CAUSE_COPY.runsWaiting} ${cause.count}`}
          accessibilityState={{ expanded: runsOpen }}
          onPress={() => setRunsOpen((v) => !v)}
          hitSlop={6}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}
        >
          <View style={{ transform: [{ rotate: runsOpen ? '90deg' : '0deg' }] }}>
            <IconChevronRight size={12} color={theme.text.muted} />
          </View>
          <Text
            style={{
              fontSize: 10,
              fontWeight: '600',
              letterSpacing: 0.6,
              textTransform: 'uppercase',
              color: theme.text.muted,
            }}
          >
            {SUPERVISOR_CAUSE_COPY.runsWaiting}
          </Text>
          <Text style={pill(theme.surface.raised, theme.text.secondary, theme.border.default)}>
            {cause.count}
          </Text>
        </Pressable>
        {runsOpen ? (
          <View
            style={{
              borderWidth: 1,
              borderRadius: 8,
              borderColor: theme.border.subtle,
              overflow: 'hidden',
            }}
          >
            {cause.runs.map((run, i) => (
              <View
                key={run.runId}
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: theme.border.subtle,
                }}
              >
                <Text
                  numberOfLines={1}
                  style={{ flex: 1, minWidth: 120, fontSize: 13, color: theme.text.primary }}
                >
                  {run.title}
                </Text>
                <Text
                  style={pill(
                    status.on_hold.softBg,
                    status.on_hold.softFg,
                    status.on_hold.softBorder,
                  )}
                >
                  {run.where}
                </Text>
                {onOpenRun ? (
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={6}
                    onPress={() => onOpenRun(run.runId, run.scope)}
                  >
                    <Text style={link}>{SUPERVISOR_CAUSE_COPY.openRun}</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}
      </View>
      {stopping && stopAll ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <Text style={{ fontSize: 12.5, color: theme.text.primary }}>
            {SUPERVISOR_CAUSE_COPY.stopAllConfirm(stopping.count)}
          </Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={6}
            onPress={() => {
              setStopping(undefined)
              answer.give({ cause: stopping, picked: stopAll })
            }}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '600', color: status.stuck.softFg }}>
              {SUPERVISOR_CAUSE_COPY.stopAllYes}
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" hitSlop={6} onPress={() => setStopping(undefined)}>
            <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
              {SUPERVISOR_CAUSE_COPY.cancel}
            </Text>
          </Pressable>
        </View>
      ) : said ? null : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <Text style={{ fontSize: 12.5, color: theme.text.muted }}>
            {SUPERVISOR_CAUSE_COPY.also}
          </Text>
          <Pressable accessibilityRole="button" hitSlop={6} onPress={() => setSplit(true)}>
            <Text style={link}>{SUPERVISOR_CAUSE_COPY.alone}</Text>
          </Pressable>
          {stopAll ? (
            <Pressable accessibilityRole="button" hitSlop={6} onPress={() => setStopping(cause)}>
              <Text style={{ fontSize: 12.5, color: status.stuck.softFg }}>
                {SUPERVISOR_CAUSE_COPY.stopAll(cause.count)}
              </Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  )
}
