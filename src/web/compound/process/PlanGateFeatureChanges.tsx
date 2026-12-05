import { useState } from 'react'

import {
  PLAN_GATE_CHANGES_COPY,
  PLAN_GATE_ITEM_SIGNS,
  PLAN_GATE_ITEM_TONES,
  planGateClamp,
  type PlanGateFeatureView,
  type PlanGateFieldView,
  type PlanGateItem,
} from '../../../headless'
import { IconChevronDown, IconChevronRight } from '../../icons'
import ToneBadge from '../chips/ToneBadge'
import PlanGateMarkChip from './PlanGateMarkChip'

export type PlanGateFeatureChangesProps = {
  feature: PlanGateFeatureView
  /** The field shown open at first, as a tap would open it. */
  initialOpen?: string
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

function FieldDetail({ field, isNew }: { field: PlanGateFieldView; isNew: boolean }) {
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

/**
 * A feature a plan adds or changes, at the plan gate: one line per drafted
 * field — its label, what changed in a few words and the start of what it
 * says now — that opens in place to what it was and is now. A new feature
 * shows only what it is. Native peer: `native/compound/process/PlanGateFeatureChanges`.
 */
export default function PlanGateFeatureChanges({
  feature,
  initialOpen,
}: PlanGateFeatureChangesProps) {
  const [open, setOpen] = useState<string | undefined>(initialOpen)
  const isNew = feature.mark === 'new'
  return (
    <div className="flex min-w-0 flex-col gap-1" data-plan-gate-feature={feature.featureId}>
      <div className="flex min-w-0 items-start gap-2 text-[12.5px]">
        <PlanGateMarkChip mark={feature.mark} />
        <span className="min-w-0 flex-1 text-(--text-primary)">{feature.title}</span>
      </div>
      <div
        className="ml-1 flex min-w-0 flex-col border-l pl-3"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {feature.fields.map((f) => {
          const isOpen = open === f.field
          return (
            <div key={f.field} className="flex min-w-0 flex-col gap-1 py-1">
              <button
                type="button"
                aria-expanded={isOpen}
                className="flex min-w-0 items-center gap-2 text-left"
                onClick={() => setOpen(isOpen ? undefined : f.field)}
              >
                {isOpen ? (
                  <IconChevronDown className="size-3 shrink-0 text-(--text-muted)" />
                ) : (
                  <IconChevronRight className="size-3 shrink-0 text-(--text-muted)" />
                )}
                <span className="shrink-0 text-[12px] font-medium text-(--text-primary)">
                  {f.label}
                </span>
                {f.note ? (
                  <span className="shrink-0 text-[11px] text-(--text-muted)">{f.note}</span>
                ) : null}
                {!isOpen && f.preview ? (
                  <span className="min-w-0 flex-1 truncate text-[12px] text-(--text-secondary)">
                    {f.preview}
                  </span>
                ) : null}
              </button>
              {isOpen ? (
                <div className="pl-5">
                  <FieldDetail field={f} isNew={isNew} />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
