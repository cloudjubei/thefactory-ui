import { useState } from 'react'

import {
  PLAN_GATE_CHANGES_COPY,
  PLAN_GATE_ITEM_SIGNS,
  PLAN_GATE_ITEM_TONES,
  planGateClamp,
  type PlanGateFieldView,
  type PlanGateItem,
} from '../../../headless'
import ToneBadge from '../chips/ToneBadge'

export type PlanGateFieldDetailProps = {
  field: PlanGateFieldView
  /** The field is a new feature's: no was, and nothing marked added. */
  isNew: boolean
}

function SideLabel({ text }: { text: string }) {
  return (
    <span className="text-[10.5px] font-semibold uppercase tracking-wide text-(--text-muted)">
      {text}
    </span>
  )
}

function Clamped({ text, struck, open }: { text: string; struck?: boolean; open: boolean }) {
  return (
    <span
      className={`whitespace-pre-wrap break-words text-[12px] ${
        struck ? 'text-(--text-muted) line-through' : 'text-(--text-primary)'
      }`}
    >
      {open ? text : planGateClamp(text).text}
    </span>
  )
}

function MoreToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="self-start text-[11.5px] underline text-(--text-secondary)"
      onClick={onToggle}
    >
      {open ? PLAN_GATE_CHANGES_COPY.less : PLAN_GATE_CHANGES_COPY.more}
    </button>
  )
}

function ListItem({ item }: { item: PlanGateItem }) {
  const tone = PLAN_GATE_ITEM_TONES[item.sign]
  return (
    <span
      className={`flex min-w-0 gap-1.5 text-[12px] ${item.sign === 'removed' ? 'line-through' : ''}`}
      style={{
        color: item.sign === 'kept' ? 'var(--text-secondary)' : `var(--status-${tone}-soft-fg)`,
      }}
    >
      <span className="w-2.5 shrink-0 text-center">{PLAN_GATE_ITEM_SIGNS[item.sign]}</span>
      <span className="min-w-0 break-all font-mono text-[11.5px]">{item.text}</span>
    </span>
  )
}

/**
 * One drafted field by its own shape: a text as what it was, struck through,
 * and what it is now, clamped until Show more; a list with each item added,
 * removed or kept; a proof plan as its kinds and notes. Native peer:
 * `native/compound/process/PlanGateFieldDetail`.
 */
export default function PlanGateFieldDetail({ field, isNew }: PlanGateFieldDetailProps) {
  const [more, setMore] = useState(false)
  const toggle = () => setMore((m) => !m)
  if (field.kind === 'text') {
    return (
      <div className="flex min-w-0 flex-col gap-1.5">
        {field.before !== undefined ? (
          <div className="flex min-w-0 flex-col gap-0.5">
            <SideLabel text={PLAN_GATE_CHANGES_COPY.was} />
            <Clamped text={field.before} struck open={more} />
          </div>
        ) : null}
        <div className="flex min-w-0 flex-col gap-0.5">
          {!isNew ? <SideLabel text={PLAN_GATE_CHANGES_COPY.now} /> : null}
          <Clamped text={field.after} open={more} />
        </div>
        {field.long ? <MoreToggle open={more} onToggle={toggle} /> : null}
      </div>
    )
  }
  if (field.kind === 'list') {
    return (
      <div className="flex min-w-0 flex-col gap-0.5">
        {field.items.map((item) => (
          <ListItem key={`${item.sign}:${item.text}`} item={item} />
        ))}
      </div>
    )
  }
  const notesLong = [field.notesBefore, field.notesAfter].some(
    (n) => n !== undefined && planGateClamp(n).clamped,
  )
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-wrap gap-1">
        {field.kinds.map((k) => (
          <ToneBadge key={`${k.sign}:${k.text}`} tone={PLAN_GATE_ITEM_TONES[k.sign]}>
            {[PLAN_GATE_ITEM_SIGNS[k.sign], k.text].filter(Boolean).join(' ')}
          </ToneBadge>
        ))}
      </div>
      {field.notesBefore !== undefined ? (
        <Clamped text={field.notesBefore} struck open={more} />
      ) : null}
      {field.notesAfter !== undefined ? <Clamped text={field.notesAfter} open={more} /> : null}
      {notesLong ? <MoreToggle open={more} onToggle={toggle} /> : null}
    </div>
  )
}
