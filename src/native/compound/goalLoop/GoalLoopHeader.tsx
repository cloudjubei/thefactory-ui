import { View } from 'react-native'
import {
  GOAL_LOOP_COPY,
  runModelLabel,
  type GoalAgentsLine as GoalAgentsLineView,
  type GoalLoopHeaderView,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChat, IconPlay } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import RunModelChip from '../chat/signoff/RunModelChip'
import ToneBadge from '../chips/ToneBadge'
import GoalAgentsLine from './GoalAgentsLine'
import GoalLoopIconButton from './GoalLoopIconButton'
import GoalLoopText from './GoalLoopText'
import GoalLoopTile from './GoalLoopTile'

export interface GoalLoopHeaderProps {
  header: GoalLoopHeaderView
  /** The loop's agents in one line under it, and what opens their list; the agent's own chip does too. */
  agents?: { line: GoalAgentsLineView; open: () => void }
  /** Opens the project's chat; no button without it. */
  onAsk?: () => void
  /** Stop asks first: this only opens the question. */
  onRequestStop: () => void
  onConfirmStop: () => void
  onCancelStop: () => void
  onStartAgain: () => void
  /** Leads to the start of another loop; this one stays as it is. */
  onNewLoop: () => void
  /** Why an action was taken back: here it is seen wherever the page is scrolled to. */
  error?: string | null
  onDismissError?: () => void
}

/** What the loop does now, on a line of its own, led by a dot in its tone. */
function NowLine({ now: { text, tone } }: { now: NonNullable<GoalLoopHeaderView['now']> }) {
  const { theme, status } = useNativeTheme()
  const dot = tone === 'queued' ? theme.border.strong : status[tone].bg
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dot }} />
      <GoalLoopText
        size={12}
        weight="600"
        style={{ flex: 1, minWidth: 0, color: status[tone].softFg }}
      >
        {text}
      </GoalLoopText>
    </View>
  )
}

/**
 * Native peer of web's `GoalLoopHeader`: the loop's name and state, since when it
 * runs, what it does now in one line, its agent, and Stop — which asks under the
 * header before anything ends — or, once it is over without its target, Start
 * again and New loop. Under it stand its agents. It stands above what scrolls.
 */
export default function GoalLoopHeader({
  header,
  agents,
  onAsk,
  onRequestStop,
  onConfirmStop,
  onCancelStop,
  onStartAgain,
  onNewLoop,
  error = null,
  onDismissError,
}: GoalLoopHeaderProps) {
  const { theme, status } = useNativeTheme()
  const { ask, stop, banner } = GOAL_LOOP_COPY
  return (
    <View
      style={{
        gap: nativeSpace[4],
        borderBottomWidth: 1,
        borderBottomColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
        paddingHorizontal: nativeSpace[6],
        paddingVertical: nativeSpace[5],
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[5] }}>
        <GoalLoopTile />
        <View style={{ flex: 1, minWidth: 0, gap: nativeSpace[1] }}>
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: nativeSpace[4],
              rowGap: nativeSpace[1],
            }}
          >
            <GoalLoopText accessibilityRole="header" size={17} weight="600">
              {header.name}
            </GoalLoopText>
            <ToneBadge tone={header.tone.tone} label={header.tone.label} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[4] }}>
            <GoalLoopText size={12} tone="secondary">
              {header.kind}
            </GoalLoopText>
            <GoalLoopText size={12} tone="muted">
              {header.since}
            </GoalLoopText>
          </View>
          {header.now ? <NowLine now={header.now} /> : null}
        </View>
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: nativeSpace[3],
          marginLeft: 42,
        }}
      >
        <RunModelChip
          model={header.agent}
          {...(agents
            ? {
                action: {
                  label: GOAL_LOOP_COPY.agents.show(runModelLabel(header.agent) ?? ''),
                  onPress: agents.open,
                },
              }
            : {})}
        />
        {onAsk ? (
          <GoalLoopIconButton label={ask} onPress={onAsk}>
            <IconChat size={16} color={theme.text.secondary} />
          </GoalLoopIconButton>
        ) : null}
        {header.canStop ? (
          <GoalLoopIconButton label={stop.button} onPress={onRequestStop}>
            <View
              style={{ width: 12, height: 12, borderRadius: 2, backgroundColor: status.stuck.bg }}
            />
          </GoalLoopIconButton>
        ) : null}
        {header.canStartAgain ? (
          <GoalLoopIconButton label={stop.again} onPress={onStartAgain}>
            <IconPlay size={16} />
          </GoalLoopIconButton>
        ) : null}
        {header.canStartAgain ? (
          <Button variant="secondary" size="sm" onPress={onNewLoop}>
            {banner.newLoop}
          </Button>
        ) : null}
      </View>
      {header.stopAsk ? (
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          style={{
            gap: nativeSpace[4],
            borderRadius: nativeRadii[3],
            borderWidth: 1,
            borderColor: status.stuck.softBorder,
            backgroundColor: status.stuck.softBg,
            paddingHorizontal: nativeSpace[6],
            paddingVertical: nativeSpace[5],
          }}
        >
          <GoalLoopText style={{ color: status.stuck.softFg }}>{header.stopAsk}</GoalLoopText>
          <View style={{ flexDirection: 'row', gap: nativeSpace[4] }}>
            <Button variant="danger" size="sm" onPress={onConfirmStop}>
              {stop.confirm}
            </Button>
            <Button variant="secondary" size="sm" onPress={onCancelStop}>
              {stop.cancel}
            </Button>
          </View>
        </View>
      ) : null}
      {error ? (
        <Alert {...(onDismissError ? { onDismiss: onDismissError } : {})}>{error}</Alert>
      ) : null}
      {agents ? (
        <View style={{ marginHorizontal: -nativeSpace[6], marginBottom: -nativeSpace[5] }}>
          <GoalAgentsLine line={agents.line} onOpen={agents.open} />
        </View>
      ) : null}
    </View>
  )
}
