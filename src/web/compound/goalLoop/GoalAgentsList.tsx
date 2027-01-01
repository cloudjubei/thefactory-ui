import { useEffect, useRef, type ReactNode } from 'react'
import {
  GOAL_LOOP_COPY,
  type GoalAgentMoney,
  type GoalAgentStatus,
  type GoalAgentWork,
  type LaunchModelChipSlot,
  type UseGoalAgentList,
} from '../../../headless'
import { useDragReorder, type DragReorder } from '../../hooks/useDragReorder'
import { IconGrip, IconPause, IconPlus } from '../../icons'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import Spinner from '../../primitives/Spinner'
import DurCostChips from '../chat/signoff/DurCostChips'
import OverflowMenu from '../OverflowMenu'
import GoalLoopMeter from './GoalLoopMeter'

export type GoalAgentsListProps = {
  list: UseGoalAgentList
  /** The app's launch chooser, which picks for one agent of the list alone. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  /** Stands in a form of its own frame, not in a panel. */
  inForm?: boolean
}

type Row = UseGoalAgentList['rows'][number]
type NumberInput = NonNullable<UseGoalAgentList['number']>

const COPY = GOAL_LOOP_COPY.agents
const PAUSE = <IconPause className="size-[11px] shrink-0 fill-current stroke-none" />
const LINK_CLASS = 'font-medium text-(--accent-primary) hover:underline'

const STATUS_CLASS: Record<GoalAgentStatus['standing'], string> = {
  now: 'font-semibold text-(--status-running-soft-fg)',
  away: 'font-semibold text-(--text-primary)',
  'used-up': 'font-semibold text-(--text-primary)',
  ready: 'text-(--text-muted)',
  unused: 'text-(--text-muted)',
}

function Status({ row }: { row: Row }) {
  const { status, more } = row
  if (!status && !more) return null
  return (
    <span className="flex min-w-0 flex-wrap gap-x-2.5 text-[12px] text-(--text-secondary)">
      {status ? (
        <span className={`inline-flex items-center gap-1.5 ${STATUS_CLASS[status.standing]}`}>
          {status.standing === 'now' ? (
            <Spinner size={10} />
          ) : status.standing === 'away' || status.standing === 'used-up' ? (
            PAUSE
          ) : (
            <span aria-hidden className="size-[7px] rounded-full bg-(--border-strong)" />
          )}
          {status.text}
        </span>
      ) : null}
      {status?.why ? <span>{status.why}</span> : null}
      {more ? <span className="text-(--text-muted)">{more}</span> : null}
    </span>
  )
}

/** What the agent did in the loop: its time and its cost open their details, as a run's do. */
function Work({ work: { count, ...chips } }: { work: GoalAgentWork }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-(--text-secondary) tabular-nums">
      <span className="no-drag inline-flex empty:hidden">
        <DurCostChips {...chips} />
      </span>
      {count}
    </span>
  )
}

function Money({
  money,
  label,
  isOpen,
  onOpen,
}: {
  money: GoalAgentMoney
  label: string
  isOpen: boolean
  onOpen: () => void
}) {
  const { lead, text, hasLimit, share } = money
  return (
    <button
      type="button"
      title={COPY.money.hint}
      aria-label={`${label}: ${[lead, text].filter(Boolean).join(' ')}`}
      aria-expanded={isOpen}
      onClick={onOpen}
      className={`no-drag flex min-w-[78px] flex-col gap-[3px] rounded-[7px] border px-[7px] py-[3px] text-[12px] leading-[1.35] whitespace-nowrap text-(--text-secondary) tabular-nums hover:border-(--border-strong) hover:bg-(--surface-hover) ${hasLimit ? 'items-end border-(--border-default)' : 'items-center border-dashed border-(--border-default)'}`}
    >
      <span>
        {lead ? <b className="font-semibold text-(--text-primary)">{lead} </b> : null}
        {text}
      </span>
      {share === undefined ? null : (
        <GoalLoopMeter
          label={label}
          share={share}
          tone={money.isSpent ? 'working' : 'accent'}
          className="h-1! w-full"
        />
      )}
    </button>
  )
}

/** One number of an agent, typed in its own row. It stands in the start's form too, so it is none itself. */
function NumberRow({ number }: { number: NumberInput }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    ref.current?.select()
  }, [number.id, number.kind])
  return (
    <div
      className="no-drag flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-[12.5px]"
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== 'Escape') return
        e.preventDefault()
        e.stopPropagation()
        if (e.key === 'Escape') number.cancel()
        else if (e.target === ref.current) number.set()
      }}
    >
      <label className="inline-flex items-center gap-1.5">
        {number.before}
        <Input
          ref={ref}
          size="sm"
          className="w-[76px]"
          inputMode={number.kind === 'limit' ? 'decimal' : 'numeric'}
          aria-label={number.label}
          value={number.text}
          placeholder={number.placeholder}
          invalid={number.isBad}
          onChange={(e) => number.type(e.target.value)}
        />
        {number.after}
      </label>
      <Button size="sm" type="button" disabled={!number.canSet} onClick={number.set}>
        {COPY.number.set}
      </Button>
      {number.canClear ? (
        <button type="button" className={LINK_CLASS} onClick={number.clear}>
          {COPY.number.noLimit}
        </button>
      ) : null}
      <button type="button" className={LINK_CLASS} onClick={number.cancel}>
        {COPY.number.cancel}
      </button>
      {number.hint ? (
        <span
          className={`basis-full text-[12px] ${number.isBad ? 'text-(--status-stuck-soft-fg)' : 'text-(--text-muted)'}`}
        >
          {number.hint}
        </span>
      ) : null}
    </div>
  )
}

function Agent({
  row,
  list,
  drag,
  renderModelChip,
  inForm,
}: {
  row: Row
  list: UseGoalAgentList
  drag: DragReorder
} & Pick<GoalAgentsListProps, 'renderModelChip' | 'inForm'>) {
  const { id, name, moveLabel, money, menu, trouble, work } = row
  const number = list.number?.id === id ? list.number : undefined
  const isBare = !money && menu.length === 0
  const side = drag.target?.id === id ? drag.target.side : undefined
  const { draggable, ...dragged } = drag.rowProps(id)
  return (
    <li
      {...dragged}
      draggable={draggable && !number}
      className={[
        'flex items-start gap-2',
        isBare && inForm ? '' : 'border-t border-(--border-subtle) py-[9px]',
        inForm ? (isBare ? '' : 'px-1.5 first:border-t-0') : 'pr-3 pl-2.5',
        moveLabel || isBare ? '' : 'pl-4!',
        trouble ? 'bg-[color-mix(in_srgb,var(--status-stuck-bg)_6%,transparent)]' : '',
        drag.draggingId === id ? 'opacity-50' : '',
        side === 'before' ? 'shadow-[inset_0_2px_0_var(--accent-primary)]' : '',
        side === 'after' ? 'shadow-[inset_0_-2px_0_var(--accent-primary)]' : '',
      ].join(' ')}
    >
      {moveLabel ? (
        <>
          <span
            role="button"
            tabIndex={0}
            aria-label={moveLabel}
            title={COPY.moveHint}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
              e.preventDefault()
              list.step(id, e.key === 'ArrowUp' ? -1 : 1)
            }}
            className="grid min-h-9 w-[18px] shrink-0 cursor-grab place-items-center self-stretch rounded-[5px] text-(--text-muted) hover:bg-(--surface-hover) hover:text-(--text-primary) active:cursor-grabbing"
          >
            <IconGrip className="size-4" />
          </span>
          <span className="w-3.5 shrink-0 self-center font-semibold text-(--text-secondary) tabular-nums">
            {row.n}
          </span>
        </>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex min-w-0 flex-1 *:min-w-0">
            {renderModelChip ? renderModelChip(row.chip) : <b className="font-medium">{name}</b>}
          </span>
          {money ? (
            <Money
              money={money}
              label={row.moneyLabel}
              isOpen={number?.kind === 'limit'}
              onOpen={() => (number ? number.cancel() : list.choose(id, 'limit'))}
            />
          ) : null}
          {menu.length > 0 ? (
            <OverflowMenu
              label={row.menuLabel}
              className="no-drag size-7! shrink-0 border-transparent! bg-transparent! hover:bg-(--surface-hover)!"
              items={menu.map((item) => ({
                key: item.key,
                label: item.label,
                ...(item.hint ? { hint: item.hint } : {}),
                ...(item.isOff ? { disabled: true } : {}),
                ...(item.isDanger ? { destructive: true } : {}),
                onSelect: () => list.choose(id, item.key),
              }))}
            />
          ) : null}
        </div>
        <Status row={row} />
        {work ? <Work work={work} /> : null}
        {number ? <NumberRow number={number} /> : null}
        {trouble ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-x-3 gap-y-[7px] text-[12.5px] leading-[1.4] text-(--status-stuck-soft-fg)"
          >
            <span className="flex-[1_1_200px] [overflow-wrap:anywhere]">{trouble.text}</span>
            {trouble.use ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="no-drag"
                onClick={() => list.takeLimit(id)}
              >
                {trouble.use.label}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </li>
  )
}

/**
 * The agents of a loop in their order, the same at its start and once it is there:
 * dragged by their dots or moved by the arrow keys, each with the app's own
 * chooser, how it stands, what it did in the loop, what is used of its limit, and the
 * rest in its menu.
 */
export default function GoalAgentsList({
  list,
  renderModelChip,
  inForm = false,
}: GoalAgentsListProps) {
  const { rows } = list
  const drag = useDragReorder({
    ids: rows.map(({ id }) => id),
    enabled: rows.length > 1,
    onMove: async (id, toIndex) => list.move(id, toIndex),
  })
  const isOne = rows.length === 1
  return (
    <>
      <ol
        aria-label={COPY.title}
        className={`m-0 list-none p-0 ${inForm && !isOne ? 'overflow-hidden rounded-lg border border-(--border-subtle)' : ''}`}
      >
        {rows.map((row) => (
          <Agent
            key={row.id}
            row={row}
            list={list}
            drag={drag}
            inForm={inForm}
            {...(renderModelChip ? { renderModelChip } : {})}
          />
        ))}
      </ol>
      <div
        className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] ${inForm ? 'pt-2' : `px-4 pt-[9px] pb-[11px] ${isOne ? '' : 'border-t border-(--border-subtle)'}`}`}
      >
        <button
          type="button"
          onClick={list.add}
          className="inline-flex min-h-7 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-(--border-strong) px-2.5 text-[12.5px] font-medium text-(--text-secondary) hover:bg-(--surface-hover)"
        >
          <IconPlus className="size-3.5" />
          {COPY.add}
        </button>
        {list.hint ? <span className="text-(--text-muted)">{list.hint}</span> : null}
      </div>
    </>
  )
}
