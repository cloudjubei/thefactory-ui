import { useState, type ReactNode } from 'react'
import { Animated, Pressable, View } from 'react-native'
import {
  GOAL_LOOP_COPY,
  type GoalAgentMoney,
  type GoalAgentStatus,
  type GoalAgentWork,
  type LaunchModelChipSlot,
  type UseGoalAgentList,
} from '../../../headless'
import { nativeAlpha, nativeRadii, nativeShadows, nativeSpace } from '../../../tokens/native'
import { useHandleReorder, type HandleReorder } from '../../hooks/useHandleReorder'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconDotsVertical, IconGrip, IconPause, IconPlus } from '../../icons'
import { Button } from '../../primitives/Button'
import IconButton from '../../primitives/IconButton'
import { Input } from '../../primitives/Input'
import Spinner from '../../primitives/Spinner'
import ActionMenu from '../ActionMenu'
import DurCostChips from '../chat/signoff/DurCostChips'
import GoalLoopLink from './GoalLoopLink'
import GoalLoopMeter from './GoalLoopMeter'
import GoalLoopText from './GoalLoopText'

export interface GoalAgentsListProps {
  list: UseGoalAgentList
  /** The app's launch chooser, which picks for one agent of the list alone. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  /** Stands in a form of its own frame, not in a sheet. */
  inForm?: boolean
}

type Row = UseGoalAgentList['rows'][number]
type NumberInput = NonNullable<UseGoalAgentList['number']>

const COPY = GOAL_LOOP_COPY.agents
const TOUCH_HEIGHT = 36
/** How much of the trouble's colour an agent's row takes on. */
const TROUBLE_TINT = 0.06

function StandingMark({ standing }: Pick<GoalAgentStatus, 'standing'>) {
  const { theme, status } = useNativeTheme()
  if (standing === 'now') return <Spinner size={10} color={status.running.softFg} />
  if (standing === 'away' || standing === 'used-up') {
    return <IconPause size={11} color={theme.text.primary} filled />
  }
  return (
    <View
      style={{
        width: 7,
        height: 7,
        borderRadius: nativeRadii.round,
        backgroundColor: theme.border.strong,
      }}
    />
  )
}

function Status({ row: { status, more } }: { row: Row }) {
  const { status: tones } = useNativeTheme()
  if (!status && !more) return null
  const { standing } = status ?? {}
  const isCalm = standing === 'ready' || standing === 'unused'
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: nativeSpace[5] }}>
      {status ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
          <StandingMark standing={status.standing} />
          <GoalLoopText
            size={12}
            tone={isCalm ? 'muted' : 'primary'}
            weight={isCalm ? '400' : '600'}
            style={standing === 'now' ? { color: tones.running.softFg } : undefined}
          >
            {status.text}
          </GoalLoopText>
        </View>
      ) : null}
      {status?.why ? (
        <GoalLoopText size={12} tone="secondary">
          {status.why}
        </GoalLoopText>
      ) : null}
      {more ? (
        <GoalLoopText size={12} tone="muted">
          {more}
        </GoalLoopText>
      ) : null}
    </View>
  )
}

/** What the agent did in the loop: its time and its cost open their details, as a run's do. */
function Work({ work: { count, ...chips } }: { work: GoalAgentWork }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: nativeSpace[4],
        rowGap: nativeSpace[2],
      }}
    >
      <DurCostChips {...chips} />
      <GoalLoopText size={12} tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>
        {count}
      </GoalLoopText>
    </View>
  )
}

function Money({
  money: { lead, text, hasLimit, share, isSpent },
  label,
  isOpen,
  isNarrow,
  onOpen,
}: {
  money: GoalAgentMoney
  label: string
  isOpen: boolean
  /** Takes no more room than its words do. */
  isNarrow: boolean
  onOpen: () => void
}) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${[lead, text].filter(Boolean).join(' ')}`}
      accessibilityState={{ expanded: isOpen }}
      onPress={onOpen}
      style={({ pressed }) => ({
        alignItems: hasLimit ? 'flex-end' : 'center',
        justifyContent: 'center',
        gap: 3,
        minWidth: isNarrow ? 0 : 78,
        minHeight: TOUCH_HEIGHT,
        borderRadius: 7,
        borderWidth: 1,
        borderStyle: hasLimit ? 'solid' : 'dashed',
        borderColor: theme.border.default,
        backgroundColor: pressed ? theme.surface.hover : 'transparent',
        paddingHorizontal: 7,
        paddingVertical: 3,
      })}
    >
      <GoalLoopText size={12} tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>
        {lead ? (
          <GoalLoopText size={12} weight="600">
            {`${lead} `}
          </GoalLoopText>
        ) : null}
        {text}
      </GoalLoopText>
      {share === undefined ? null : (
        <GoalLoopMeter
          label={label}
          share={share}
          tone={isSpent ? 'working' : 'accent'}
          style={{ alignSelf: 'stretch', height: 4 }}
        />
      )}
    </Pressable>
  )
}

/** One number of an agent, typed in its own row. */
function NumberRow({ number }: { number: NumberInput }) {
  const { status } = useNativeTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: nativeSpace[6],
        rowGap: nativeSpace[3],
        paddingTop: nativeSpace[2],
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
        <GoalLoopText size={12.5}>{number.before}</GoalLoopText>
        <Input
          autoFocus
          selectTextOnFocus
          size="sm"
          style={{ width: 64 }}
          keyboardType={number.kind === 'limit' ? 'decimal-pad' : 'number-pad'}
          accessibilityLabel={number.label}
          value={number.text}
          placeholder={number.placeholder}
          invalid={number.isBad}
          onChangeText={number.type}
          onSubmitEditing={number.set}
        />
        {number.after ? <GoalLoopText size={12.5}>{number.after}</GoalLoopText> : null}
      </View>
      <Button size="sm" disabled={!number.canSet} onPress={number.set}>
        {COPY.number.set}
      </Button>
      {number.canClear ? (
        <View>
          <GoalLoopLink label={COPY.number.noLimit} onPress={number.clear} />
        </View>
      ) : null}
      <View>
        <GoalLoopLink label={COPY.number.cancel} onPress={number.cancel} />
      </View>
      {number.hint ? (
        <GoalLoopText
          size={12}
          tone="muted"
          style={[{ flexBasis: '100%' }, number.isBad ? { color: status.stuck.softFg } : null]}
        >
          {number.hint}
        </GoalLoopText>
      ) : null}
    </View>
  )
}

function Trouble({
  trouble: { text, use },
  onUse,
}: {
  trouble: NonNullable<Row['trouble']>
  onUse: () => void
}) {
  const { status } = useNativeTheme()
  return (
    <View
      accessibilityRole="alert"
      style={{ alignItems: 'flex-start', gap: 7, paddingTop: nativeSpace[1] }}
    >
      <GoalLoopText size={12.5} style={{ color: status.stuck.softFg }}>
        {text}
      </GoalLoopText>
      {use ? (
        <Button variant="secondary" size="sm" onPress={onUse}>
          {use.label}
        </Button>
      ) : null}
    </View>
  )
}

/** The dots an agent is dragged by; a screen reader moves it with its own swipe up and down. */
function Grip({
  label,
  onStep,
  handleProps,
}: {
  label: string
  onStep: (by: -1 | 1) => void
  handleProps: ReturnType<HandleReorder['handleProps']>
}) {
  const { theme } = useNativeTheme()
  return (
    <View
      {...handleProps}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) =>
        onStep(nativeEvent.actionName === 'increment' ? -1 : 1)
      }
      style={{
        width: 26,
        minHeight: 44,
        alignSelf: 'stretch',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <IconGrip size={16} color={theme.text.muted} />
    </View>
  )
}

function Agent({
  row,
  at,
  list,
  drag,
  renderModelChip,
  inForm,
}: {
  row: Row
  at: number
  list: UseGoalAgentList
  drag: HandleReorder
  inForm: boolean
} & Pick<GoalAgentsListProps, 'renderModelChip'>) {
  const { theme, status } = useNativeTheme()
  const [isMenuOpen, setMenuOpen] = useState(false)
  const { id, name, moveLabel, money, menu, trouble, work } = row
  const number = list.number?.id === id ? list.number : undefined
  const isBare = !money && menu.length === 0
  const isHeld = drag.draggingId === id
  const { onLayout, style } = drag.rowProps(id)
  return (
    <Animated.View
      role="listitem"
      onLayout={onLayout}
      style={[
        { flexDirection: 'row', alignItems: 'flex-start', gap: nativeSpace[3] },
        isBare && inForm
          ? null
          : {
              borderTopWidth: inForm && at === 0 ? 0 : 1,
              borderTopColor: theme.border.subtle,
              paddingLeft: moveLabel ? nativeSpace[inForm ? 1 : 3] : nativeSpace[8],
              paddingRight: nativeSpace[inForm ? 1 : 4],
              paddingVertical: 9,
            },
        trouble ? { backgroundColor: nativeAlpha(status.stuck.bg, TROUBLE_TINT) } : null,
        isHeld
          ? {
              borderRadius: nativeRadii[3],
              backgroundColor: inForm ? theme.surface.raised : theme.surface.overlay,
              ...nativeShadows[2],
            }
          : null,
        style,
      ]}
    >
      {moveLabel ? (
        <>
          <Grip
            label={moveLabel}
            onStep={(by) => list.step(id, by)}
            handleProps={drag.handleProps(id)}
          />
          <GoalLoopText
            tone="secondary"
            weight="600"
            style={{ width: 14, alignSelf: 'center', fontVariant: ['tabular-nums'] }}
          >
            {row.n}
          </GoalLoopText>
        </>
      ) : null}
      <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: nativeSpace[inForm ? 2 : 3],
          }}
        >
          <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}>
            {renderModelChip ? (
              renderModelChip(row.chip)
            ) : (
              <GoalLoopText weight="500">{name}</GoalLoopText>
            )}
          </View>
          {money ? (
            <Money
              money={money}
              label={row.moneyLabel}
              isOpen={number?.kind === 'limit'}
              isNarrow={inForm}
              onOpen={() => (number ? number.cancel() : list.choose(id, 'limit'))}
            />
          ) : null}
          {menu.length > 0 ? (
            <IconButton
              size={inForm ? 'sm' : 'lg'}
              accessibilityLabel={row.menuLabel}
              onPress={() => setMenuOpen(true)}
            >
              <IconDotsVertical size={16} color={theme.text.secondary} />
            </IconButton>
          ) : null}
        </View>
        <Status row={row} />
        {work ? <Work work={work} /> : null}
        {number ? <NumberRow key={number.kind} number={number} /> : null}
        {trouble ? <Trouble trouble={trouble} onUse={() => list.takeLimit(id)} /> : null}
      </View>
      <ActionMenu
        isOpen={isMenuOpen}
        onClose={() => setMenuOpen(false)}
        title={name}
        actions={menu.map((item) => ({
          key: item.key,
          label: item.label,
          ...(item.hint ? { hint: item.hint } : {}),
          ...(item.isOff ? { disabled: true } : {}),
          ...(item.isDanger ? { destructive: true } : {}),
          onPress: () => {
            setMenuOpen(false)
            list.choose(id, item.key)
          },
        }))}
      />
    </Animated.View>
  )
}

/**
 * Native peer of web's `GoalAgentsList`: the agents of a loop in their order,
 * dragged by their dots or moved from their menu, which comes as a sheet, each
 * with the app's own chooser, how it stands, what it did in the loop, and what is
 * used of its limit.
 */
export default function GoalAgentsList({
  list,
  renderModelChip,
  inForm = false,
}: GoalAgentsListProps) {
  const { theme } = useNativeTheme()
  const { rows } = list
  const drag = useHandleReorder({ ids: rows.map(({ id }) => id), onMove: list.move })
  const isOne = rows.length === 1
  return (
    <View>
      <View
        role="list"
        accessibilityLabel={COPY.title}
        style={
          inForm && !isOne
            ? {
                borderRadius: nativeRadii[3],
                borderWidth: 1,
                borderColor: theme.border.subtle,
              }
            : null
        }
      >
        {rows.map((row, at) => (
          <Agent
            key={row.id}
            row={row}
            at={at}
            list={list}
            drag={drag}
            inForm={inForm}
            {...(renderModelChip ? { renderModelChip } : {})}
          />
        ))}
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: nativeSpace[6],
          rowGap: nativeSpace[2],
          ...(inForm
            ? { paddingTop: nativeSpace[4] }
            : {
                borderTopWidth: isOne ? 0 : 1,
                borderTopColor: theme.border.subtle,
                paddingHorizontal: nativeSpace[8],
                paddingTop: 9,
                paddingBottom: 11,
              }),
        }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={list.add}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: nativeSpace[3],
            minHeight: TOUCH_HEIGHT,
            borderRadius: nativeRadii.round,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: theme.border.strong,
            backgroundColor: pressed ? theme.surface.hover : 'transparent',
            paddingHorizontal: nativeSpace[5],
          })}
        >
          <IconPlus size={14} />
          <GoalLoopText size={12.5} tone="secondary" weight="500">
            {COPY.add}
          </GoalLoopText>
        </Pressable>
        {list.hint ? (
          <GoalLoopText size={12} tone="muted">
            {list.hint}
          </GoalLoopText>
        ) : null}
      </View>
    </View>
  )
}
