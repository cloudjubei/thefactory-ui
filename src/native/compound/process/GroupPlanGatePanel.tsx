import { Pressable, Text, View } from 'react-native'

import {
  GROUP_PLAN_COPY,
  GROUP_PLAN_PHASE_LINES,
  type GroupPlanAction,
  type GroupPlanActionView,
  type GroupPlanLegRow,
  type GroupPlanOrderView,
  type GroupPlanPublishingField,
  type GroupPlanPhase,
  type GroupPlanRemovedRow,
  type PlanGateOpenField,
  type StoryPlanDecision,
  type StoryPlanLayout,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconClose } from '../../icons'
import GroupPlanActions from './GroupPlanActions'
import GroupPlanOrder from './GroupPlanOrder'
import GroupPlanRemovedLegs from './GroupPlanRemovedLegs'
import PlanGateDecisions from './PlanGateDecisions'
import PlanGatePanel from './PlanGatePanel'

export type GroupPlanGatePanelProps = {
  phase: GroupPlanPhase
  rows: GroupPlanLegRow[]
  /** The order the projects run in, and the projects the plan creates; none for a single story. */
  order?: GroupPlanOrderView
  /** The new projects shown open at first, as a tap would open them. */
  initialNewOpen?: readonly string[]
  /** Changes one publishing choice of a new project the gate may still change. */
  onChoose?: (projectId: string, field: GroupPlanPublishingField, value: string) => void
  /** The publishing chip shown open at first, on its new project, as a tap would open it. */
  initialPublishingOpen?: { projectId: string; field: GroupPlanPublishingField }
  decisions: StoryPlanDecision[]
  onDecide: (choice: StoryPlanDecision['choice'], note?: string) => void
  onAnswer?: (legId: string, questionId: string, answer: string) => void
  /** Sends an action: on a story, named, or Run approved legs on the group; no action buttons when unset. */
  onAction?: (action: GroupPlanAction, legId?: string) => void
  /** Run approved legs, while the group is on hold with a story to start. */
  runApproved?: GroupPlanActionView
  /** The stories that left the group, with why. */
  removed?: GroupPlanRemovedRow[]
  /** The action whose question shows open at first — on its story, or on the group — as a press would open it. */
  initialConfirm?: { action: GroupPlanAction; legId?: string }
  onOpenRun?: (row: GroupPlanLegRow) => void
  onOpenGroupRun?: () => void
  /** Closes the plan for good, once its group run ended without it; no close when unset. */
  onDismiss?: () => void
  initialLayout?: StoryPlanLayout
  /** The drafted field shown open at first, as a tap would open it. */
  initialOpen?: PlanGateOpenField
  error?: string | null
}

/** Native peer of the web `GroupPlanGatePanel`. */
export default function GroupPlanGatePanel({
  phase,
  rows,
  order,
  initialNewOpen,
  onChoose,
  initialPublishingOpen,
  decisions,
  onDecide,
  onAnswer,
  onAction,
  runApproved,
  removed,
  initialConfirm,
  onOpenRun,
  onOpenGroupRun,
  onDismiss,
  initialLayout,
  initialOpen,
  error,
}: GroupPlanGatePanelProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View style={{ gap: 12 }} testID={`group-plan-gate-${phase}`}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: theme.text.primary }}>
          {GROUP_PLAN_COPY.title}
        </Text>
        {onOpenGroupRun ? (
          <Pressable accessibilityRole="button" onPress={onOpenGroupRun}>
            <Text
              style={{
                fontSize: 11.5,
                color: theme.text.secondary,
                textDecorationLine: 'underline',
              }}
            >
              {GROUP_PLAN_COPY.openGroupRun}
            </Text>
          </Pressable>
        ) : null}
        {onDismiss ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={GROUP_PLAN_COPY.dismiss}
            onPress={onDismiss}
            hitSlop={8}
          >
            <IconClose size={14} color={theme.text.muted} />
          </Pressable>
        ) : null}
      </View>
      <Text style={{ fontSize: 12.5, color: theme.text.primary }}>
        {GROUP_PLAN_PHASE_LINES[phase]}
      </Text>
      {order ? (
        <GroupPlanOrder
          order={order}
          {...(initialNewOpen ? { initialOpen: initialNewOpen } : {})}
          {...(onChoose ? { onChoose } : {})}
          {...(initialPublishingOpen ? { initialPublishingOpen } : {})}
        />
      ) : null}
      {rows.map((row) => (
        <View
          key={row.legId}
          style={{
            gap: 8,
            padding: 10,
            borderRadius: nativeRadii[2],
            borderWidth: 1,
            borderColor: theme.border.subtle,
          }}
        >
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <Text
              style={{
                fontSize: 11,
                fontWeight: '500',
                color: theme.text.secondary,
                backgroundColor: theme.surface.raised,
                borderRadius: nativeRadii.round,
                paddingHorizontal: 8,
                paddingVertical: 1,
                overflow: 'hidden',
              }}
            >
              {row.projectName}
            </Text>
            <Text style={{ flex: 1, fontSize: 12.5, fontWeight: '500', color: theme.text.primary }}>
              {row.title}
            </Text>
            {row.standingLabel ? (
              <Text
                testID={`group-plan-standing-${row.standing}`}
                style={{
                  fontSize: 11,
                  fontWeight: '500',
                  borderRadius: nativeRadii.round,
                  borderWidth: 1,
                  paddingHorizontal: 8,
                  paddingVertical: 1,
                  overflow: 'hidden',
                  ...(row.standing === 'approved'
                    ? {
                        color: status.done.softFg,
                        backgroundColor: status.done.softBg,
                        borderColor: status.done.softBorder,
                      }
                    : {
                        color: status.stuck.softFg,
                        backgroundColor: status.stuck.softBg,
                        borderColor: status.stuck.softBorder,
                      }),
                }}
              >
                {row.standingLabel}
              </Text>
            ) : null}
            {onOpenRun ? (
              <Pressable accessibilityRole="button" onPress={() => onOpenRun(row)}>
                <Text
                  style={{
                    fontSize: 11.5,
                    color: theme.text.secondary,
                    textDecorationLine: 'underline',
                  }}
                >
                  {GROUP_PLAN_COPY.openRun}
                </Text>
              </Pressable>
            ) : null}
          </View>
          {row.stopped ? (
            <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{row.stopped}</Text>
          ) : null}
          {row.view ? (
            <PlanGatePanel
              view={row.view}
              {...(onAnswer
                ? { onAnswer: (q: string, a: string) => onAnswer(row.legId, q, a) }
                : {})}
              {...(initialLayout ? { initialLayout } : {})}
              {...(row.changes ? { changes: row.changes } : {})}
              {...(initialOpen ? { initialOpen } : {})}
            />
          ) : null}
          {onAction && row.actions.length > 0 ? (
            <GroupPlanActions
              actions={row.actions}
              onAction={(action) => onAction(action, row.legId)}
              {...(initialConfirm?.legId === row.legId
                ? { initialConfirm: initialConfirm.action }
                : {})}
            />
          ) : null}
        </View>
      ))}
      {removed ? <GroupPlanRemovedLegs rows={removed} /> : null}
      {onAction && runApproved ? (
        <GroupPlanActions
          actions={[runApproved]}
          onAction={(action) => onAction(action)}
          {...(initialConfirm && !initialConfirm.legId
            ? { initialConfirm: initialConfirm.action }
            : {})}
        />
      ) : null}
      <PlanGateDecisions decisions={decisions} onDecide={onDecide} />
      {error ? <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{error}</Text> : null}
    </View>
  )
}
