import { useState, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import {
  GOAL_LOOP_COPY,
  GOAL_LOOP_REJECT_REASONS,
  goalLoopDiffView,
  type GoalSignOffPanel,
  type UseGoalLoop,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconCheck, IconChevron, IconCommit } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Spinner from '../../primitives/Spinner'
import GoalLoopDiff from './GoalLoopDiff'
import GoalLoopFact, { GoalTests } from './GoalLoopFact'
import GoalLoopLink from './GoalLoopLink'
import GoalLoopPanelFrame from './GoalLoopPanelFrame'
import GoalLoopText from './GoalLoopText'
import GoalLookFirst from './GoalLookFirst'
import GoalRoundMark from './GoalRoundMark'
import GoalRoundProof from './GoalRoundProof'

export type GoalSignOffPanelViewProps = {
  signOff: GoalSignOffPanel
} & Pick<
  UseGoalLoop,
  'closePanel' | 'diffOf' | 'readDiff' | 'canApprove' | 'tooLarge' | 'approve' | 'reject'
>

/** What is open for reading: one kept round, or the one change an approval brings in. */
type Reading = number | 'whole'

const WORDS = GOAL_LOOP_COPY.signOff

function Row({
  mark,
  title,
  line,
  open,
  onPress,
  children,
}: {
  mark: ReactNode
  title: string
  line: string
  open: boolean
  onPress: () => void
  children: ReactNode
}) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: theme.border.subtle }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onPress}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[6],
          paddingHorizontal: nativeSpace[8],
          paddingVertical: nativeSpace[4],
          backgroundColor: open
            ? theme.accent.softBg
            : pressed
              ? theme.surface.hover
              : 'transparent',
        })}
      >
        <View style={{ width: 22, alignItems: 'center' }}>{mark}</View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <GoalLoopText weight="600">{title}</GoalLoopText>
          <GoalLoopText size={12} tone="secondary">
            {line}
          </GoalLoopText>
        </View>
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <IconChevron size={14} color={theme.text.primary} />
        </View>
      </Pressable>
      {open ? (
        <View
          style={{
            gap: nativeSpace[6],
            paddingHorizontal: nativeSpace[6],
            paddingTop: nativeSpace[5],
            paddingBottom: nativeSpace[7],
          }}
        >
          {children}
        </View>
      ) : null}
    </View>
  )
}

/** Approve and Reject, always in reach; Approve is off until everything it is decided on has been read. */
function Decision({
  signOff,
  diffOf,
  readDiff,
  canApprove,
  tooLarge,
  approve,
  reject,
}: Omit<GoalSignOffPanelViewProps, 'closePanel'>) {
  const { theme, status } = useNativeTheme()
  const [rejecting, setRejecting] = useState(false)
  const failed = signOff.diffs.filter((ref) => diffOf(ref).state === 'failed')
  if (rejecting) {
    return (
      <View style={{ gap: nativeSpace[4] }}>
        {signOff.paused ? <GoalLoopText>{signOff.paused.ifRejected}</GoalLoopText> : null}
        <GoalLoopText size={12}>{WORDS.whyReject}</GoalLoopText>
        {GOAL_LOOP_REJECT_REASONS.map((reason) => (
          <Pressable
            key={reason}
            accessibilityRole="button"
            onPress={() => void reject(reason)}
            style={({ pressed }) => ({
              borderRadius: nativeRadii[3],
              borderWidth: 1,
              borderColor: theme.border.default,
              backgroundColor: pressed ? theme.surface.hover : theme.surface.raised,
              paddingHorizontal: nativeSpace[5],
              paddingVertical: nativeSpace[4],
            })}
          >
            <GoalLoopText>{reason}</GoalLoopText>
          </Pressable>
        ))}
        <GoalLoopLink label={WORDS.back} onPress={() => setRejecting(false)} />
      </View>
    )
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <Button size="sm" disabled={!canApprove} onPress={() => void approve()}>
        {WORDS.approve}
      </Button>
      <Button size="sm" variant="secondary" onPress={() => setRejecting(true)}>
        {WORDS.reject}
      </Button>
      {canApprove ? (
        tooLarge ? (
          <GoalLoopText tone="secondary" style={{ flexBasis: '100%' }}>
            {tooLarge}
          </GoalLoopText>
        ) : null
      ) : failed.length > 0 ? (
        <View
          accessibilityRole="alert"
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[4] }}
        >
          <GoalLoopText style={{ color: status.stuck.softFg }}>
            {GOAL_LOOP_COPY.diffFailed}
          </GoalLoopText>
          <GoalLoopLink label={GOAL_LOOP_COPY.diffAgain} onPress={() => failed.forEach(readDiff)} />
        </View>
      ) : (
        <View
          accessibilityLiveRegion="polite"
          style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[4] }}
        >
          <Spinner size={14} />
          <GoalLoopText tone="secondary">{WORDS.reading}</GoalLoopText>
        </View>
      )}
    </View>
  )
}

/**
 * Native peer of web's `GoalSignOffPanelView` on a small screen: what was
 * measured, what to look at first, the kept rounds and the one change an approval
 * brings in, each opening under itself, and what else is known.
 */
export default function GoalSignOffPanelView({
  signOff,
  closePanel,
  diffOf,
  readDiff,
  ...decision
}: GoalSignOffPanelViewProps) {
  const { theme, status } = useNativeTheme()
  const { rounds, whole } = signOff
  const [reading, setReading] = useState<Reading>()
  const press = (next: Reading) => setReading(reading === next ? undefined : next)
  const wholeState = diffOf(whole.diff)
  const wholeSize = wholeState.state === 'read' ? goalLoopDiffView(wholeState.diff) : undefined
  return (
    <GoalLoopPanelFrame
      title={signOff.title}
      onClose={closePanel}
      contentKey={signOff.commit}
      footer={<Decision signOff={signOff} diffOf={diffOf} readDiff={readDiff} {...decision} />}
    >
      <GoalLoopText tone="muted">{signOff.name}</GoalLoopText>
      {signOff.notice ? <Alert>{signOff.notice}</Alert> : null}
      <GoalLoopText accessibilityRole="header" size={17} weight="600">
        {signOff.headline}
      </GoalLoopText>
      <View style={{ gap: nativeSpace[3] }}>
        {signOff.checks.map((check) => (
          <View
            key={check}
            style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[4] }}
          >
            <IconCheck size={13} strokeWidth={3} color={status.done.softFg} />
            <GoalLoopText style={{ flex: 1 }}>{check}</GoalLoopText>
          </View>
        ))}
      </View>
      {signOff.paused ? (
        <GoalLoopFact title={signOff.paused.title}>
          <GoalLoopText>{signOff.paused.text}</GoalLoopText>
        </GoalLoopFact>
      ) : null}
      {signOff.first ? <GoalLookFirst {...signOff.first} /> : null}
      <View style={{ borderTopWidth: 1, borderTopColor: theme.border.subtle }}>
        {rounds.map((round) => (
          <Row
            key={round.n}
            mark={<GoalRoundMark result="kept" />}
            title={round.tried}
            line={round.rowLine}
            open={reading === round.n}
            onPress={() => press(round.n)}
          >
            <GoalRoundProof round={round} diffOf={diffOf} readDiff={readDiff} />
          </Row>
        ))}
        <Row
          mark={<IconCommit size={18} />}
          title={whole.title}
          line={
            wholeSize
              ? `${wholeSize.files} · ${wholeSize.added} ${wholeSize.removed}`
              : wholeState.state === 'failed'
                ? wholeState.error
                : WORDS.reading
          }
          open={reading === 'whole'}
          onPress={() => press('whole')}
        >
          <GoalLoopDiff state={wholeState} open onReadAgain={() => readDiff(whole.diff)} />
        </Row>
      </View>
      {signOff.compared ? (
        <GoalLoopFact title={signOff.compared.title}>
          <GoalLoopText>{signOff.compared.text}</GoalLoopText>
        </GoalLoopFact>
      ) : null}
      {signOff.unstable ? <GoalTests {...signOff.unstable} tone="plain" /> : null}
      {signOff.notKept ? (
        <GoalLoopFact title={signOff.notKept.title}>
          {signOff.notKept.lines.map((line) => (
            <GoalLoopText key={line}>{line}</GoalLoopText>
          ))}
        </GoalLoopFact>
      ) : null}
      {signOff.ignored ? <GoalTests {...signOff.ignored} tone="plain" /> : null}
      <View style={{ gap: nativeSpace[3] }}>
        {signOff.limits.map((limit) => (
          <GoalLoopText key={limit} size={12} tone="muted">
            {limit}
          </GoalLoopText>
        ))}
      </View>
    </GoalLoopPanelFrame>
  )
}
