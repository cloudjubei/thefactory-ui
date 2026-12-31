import type { ReactNode } from 'react'
import { View, type ViewStyle } from 'react-native'
import {
  GOAL_LOOP_COPY,
  type GoalAgentsFoot,
  type LaunchModelChipSlot,
  type UseGoalLoop,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconCheck } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import GoalAgentsList from './GoalAgentsList'
import GoalLoopPanelFrame from './GoalLoopPanelFrame'
import GoalLoopText from './GoalLoopText'

export interface GoalAgentsPanelViewProps {
  agents: NonNullable<UseGoalLoop['agents']>
  /** The app's launch chooser, which picks for one agent of the list alone. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
}

const COPY = GOAL_LOOP_COPY.agents

function Foot({
  foot: { state, lead, text, canSave },
  onSave,
  onUndo,
}: {
  foot: GoalAgentsFoot
  onSave: () => void
  onUndo: () => void
}) {
  const { theme, status } = useNativeTheme()
  const colour = {
    saved: status.done.softFg,
    unsaved: theme.text.primary,
    refused: status.stuck.softFg,
  }[state]
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: nativeSpace[4] }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: nativeSpace[2] }}>
        {state === 'saved' ? (
          <View style={{ paddingTop: 2 }}>
            <IconCheck size={13} strokeWidth={3} color={colour} />
          </View>
        ) : null}
        <GoalLoopText size={12.5} tone="secondary" style={{ flex: 1 }}>
          <GoalLoopText size={12.5} weight="600" style={{ color: colour }}>
            {lead}
          </GoalLoopText>
          {` ${text}`}
        </GoalLoopText>
      </View>
      {canSave === undefined ? null : (
        <View style={{ flexDirection: 'row', gap: nativeSpace[4] }}>
          <Button size="sm" disabled={!canSave} onPress={onSave}>
            {COPY.foot.save}
          </Button>
          <Button variant="secondary" size="sm" onPress={onUndo}>
            {COPY.foot.undo}
          </Button>
        </View>
      )}
    </View>
  )
}

/** Native peer of web's `GoalAgentsPanelView`: the loop's agents as a sheet, all that can be changed of them, saved once. */
export default function GoalAgentsPanelView({ agents, renderModelChip }: GoalAgentsPanelViewProps) {
  const { theme, status } = useNativeTheme()
  const { list, foot, notice } = agents
  const footStyle: Record<GoalAgentsFoot['state'], ViewStyle> = {
    saved: {},
    unsaved: {
      borderTopColor: theme.accent.softBorder,
      backgroundColor: theme.accent.softBg,
    },
    refused: {
      borderTopColor: status.stuck.softBorder,
      backgroundColor: status.stuck.softBg,
    },
  }
  return (
    <GoalLoopPanelFrame
      title={COPY.title}
      onClose={agents.close}
      contentKey="agents"
      isFlush
      {...(foot
        ? {
            footer: <Foot foot={foot} onSave={() => void agents.save()} onUndo={agents.undo} />,
            footerStyle: footStyle[foot.state],
          }
        : {})}
    >
      {notice ? <Alert style={{ margin: nativeSpace[6] }}>{notice}</Alert> : null}
      {list.rule ? (
        <GoalLoopText
          tone="secondary"
          style={{ paddingHorizontal: nativeSpace[8], paddingVertical: nativeSpace[6] }}
        >
          {list.rule}
        </GoalLoopText>
      ) : null}
      <GoalAgentsList list={list} {...(renderModelChip ? { renderModelChip } : {})} />
    </GoalLoopPanelFrame>
  )
}
