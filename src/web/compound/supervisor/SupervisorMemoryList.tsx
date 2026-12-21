import type { ScopeMemoryKind, WorkScope } from 'thefactory-tools/types'
import { SCOPE_MEMORY_KINDS } from 'thefactory-tools/constants'

import {
  SCOPE_MEMORY_COPY,
  SCOPE_MEMORY_KIND_CHIPS,
  SCOPE_MEMORY_KIND_TONES,
} from '../../../headless/utils/scopeMemoryConstants'
import type {
  ScopeMemoryDraftView,
  ScopeMemoryRowView,
  ScopeMemorySectionView,
  UseScopeMemory,
} from '../../../headless/utils/scopeMemoryTypes'
import { IconChevron, IconClose, IconEdit } from '../../icons'
import { Button } from '../../primitives/Button'

export type SupervisorMemoryListProps = {
  /** The scope's memory hook. */
  memory: UseScopeMemory
  /** Open the run a row's stop came from. */
  onOpenRun?: (runId: string, scope: WorkScope) => void
}

const ICON_BUTTON =
  'inline-flex size-7 shrink-0 items-center justify-center rounded-md text-(--text-muted) hover:bg-(--surface-hover)'

const LINK = 'border-0 bg-transparent p-0 text-(--accent-primary) hover:underline'

const TONE_VARS: Readonly<Record<'accent' | 'empty' | 'review', string>> = {
  accent: '--accent-soft',
  empty: '--status-empty-soft',
  review: '--status-review-soft',
}

function toneOf(kind: ScopeMemoryKind) {
  const base = TONE_VARS[SCOPE_MEMORY_KIND_TONES[kind]]
  return {
    background: `var(${base}-bg)`,
    color: `var(${base}-fg)`,
    borderColor: `var(${base}-border)`,
  }
}

function Editor({ draft, memory }: { draft: ScopeMemoryDraftView; memory: UseScopeMemory }) {
  return (
    <div className="flex flex-col gap-2 border-b border-(--border-subtle) bg-(--surface-raised) px-3 py-2.5">
      <div role="group" aria-label={SCOPE_MEMORY_COPY.kind} className="flex gap-1.5">
        {SCOPE_MEMORY_KINDS.map((kind) => {
          const on = draft.kind === kind
          return (
            <button
              key={kind}
              type="button"
              aria-pressed={on}
              onClick={() => memory.setDraftKind(kind)}
              className="rounded-full border px-2 text-[11px] leading-5 font-semibold"
              style={
                on
                  ? toneOf(kind)
                  : {
                      background: 'transparent',
                      color: 'var(--text-muted)',
                      borderColor: 'var(--border-default)',
                    }
              }
            >
              {SCOPE_MEMORY_KIND_CHIPS[kind]}
            </button>
          )
        })}
      </div>
      <textarea
        aria-label={SCOPE_MEMORY_COPY.entry}
        rows={2}
        autoFocus
        value={draft.text}
        placeholder={SCOPE_MEMORY_COPY.placeholder}
        onChange={(e) => memory.setDraftText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            memory.save()
          }
          if (e.key === 'Escape') memory.cancel()
        }}
        className="w-full resize-none rounded-md border border-(--border-default) bg-(--surface-base) px-2 py-1.5 text-[13px] leading-[1.45] text-(--text-primary) placeholder:text-(--text-muted) focus:border-(--accent-primary) focus:outline-none"
      />
      <div className="flex items-center gap-1.5">
        <Button size="sm" variant="primary" onClick={memory.save}>
          {draft.saveLabel}
        </Button>
        <Button size="sm" variant="ghost" onClick={memory.cancel}>
          {SCOPE_MEMORY_COPY.cancel}
        </Button>
        <span className="ml-auto text-[11px] text-(--text-muted)">{draft.counter}</span>
      </div>
    </div>
  )
}

function Row({
  row,
  memory,
  onOpenRun,
}: {
  row: ScopeMemoryRowView
  memory: UseScopeMemory
  onOpenRun: SupervisorMemoryListProps['onOpenRun']
}) {
  const stop = row.stop
  return (
    <li
      data-memory-row={row.key}
      data-fresh={row.fresh || undefined}
      className="flex items-start gap-1 border-b border-(--border-subtle) py-2 pr-1.5 pl-3"
      style={{ background: row.fresh ? 'var(--accent-soft-bg)' : 'transparent' }}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="text-[13px] leading-[1.4] break-words text-(--text-primary)">
          {row.text}
        </span>
        <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-(--text-secondary)">
          <span>{row.meta}</span>
          {stop && onOpenRun ? (
            <button
              type="button"
              className={`${LINK} text-[12px]`}
              onClick={() => onOpenRun(stop.runId, stop.scope)}
            >
              {SCOPE_MEMORY_COPY.openStop}
            </button>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        aria-label={SCOPE_MEMORY_COPY.edit}
        title={SCOPE_MEMORY_COPY.edit}
        onClick={() => memory.startEdit(row.key)}
        className={ICON_BUTTON}
      >
        <IconEdit className="size-3.5" />
      </button>
      <button
        type="button"
        aria-label={SCOPE_MEMORY_COPY.remove}
        title={SCOPE_MEMORY_COPY.remove}
        onClick={() => memory.remove(row.key)}
        className={ICON_BUTTON}
      >
        <IconClose className="size-3.5" />
      </button>
    </li>
  )
}

function Section({
  section,
  draft,
  full,
  memory,
  onOpenRun,
}: {
  section: ScopeMemorySectionView
  draft: ScopeMemoryDraftView | undefined
  full: boolean
  memory: UseScopeMemory
  onOpenRun: SupervisorMemoryListProps['onOpenRun']
}) {
  return (
    <section aria-label={section.title} className="flex flex-col gap-1.5">
      <button
        type="button"
        aria-expanded={section.open}
        onClick={() => memory.toggleSection(section.kind)}
        className="flex items-center gap-1.5 self-start border-0 bg-transparent px-0 py-0.5 text-left"
      >
        <IconChevron
          className="size-3 shrink-0 text-(--text-muted)"
          style={{ transform: section.open ? 'rotate(90deg)' : 'none' }}
        />
        <span className="text-[10px] font-semibold tracking-wider text-(--text-muted) uppercase">
          {section.title}
        </span>
        <span
          data-count={section.kind}
          className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-(--border-default) bg-(--surface-raised) px-1.5 text-[11px] font-semibold text-(--text-secondary)"
        >
          {section.count}
        </span>
      </button>
      {section.open ? (
        <div className="flex flex-col overflow-hidden rounded-xl border border-(--border-subtle) bg-(--surface-raised)">
          {section.rows.length > 0 ? (
            <ul className="m-0 list-none p-0">
              {section.rows.map((row) =>
                row.editing && draft ? (
                  <li key={row.key}>
                    <Editor draft={draft} memory={memory} />
                  </li>
                ) : (
                  <Row key={row.key} row={row} memory={memory} onOpenRun={onOpenRun} />
                ),
              )}
            </ul>
          ) : null}
          {section.adding && draft ? <Editor draft={draft} memory={memory} /> : null}
          <button
            type="button"
            aria-label={SCOPE_MEMORY_COPY.addLabel(section.title)}
            disabled={full}
            onClick={() => memory.startAdd(section.kind)}
            className="flex items-center gap-1.5 border-0 bg-transparent px-3 py-2 text-left text-[12.5px] text-(--accent-primary) enabled:hover:bg-(--surface-hover) disabled:opacity-45"
          >
            {SCOPE_MEMORY_COPY.add}
          </button>
        </div>
      ) : null}
    </section>
  )
}

/**
 * The drawer's Memory tab: what runs in the scope keep in mind, in three
 * sections — decisions, known faults, things to watch — each folding to its
 * count. A row reads who wrote it, how often it was seen and when, with Open
 * stop when it came from one; edit and remove sit beside it and each section
 * adds its own kind. Every change shows at once; a removal offers Undo; near
 * the cap it says so, and full it adds nothing. Native peer:
 * `native/compound/supervisor/SupervisorMemoryList`.
 */
export default function SupervisorMemoryList({ memory, onOpenRun }: SupervisorMemoryListProps) {
  const view = memory.view
  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-[12px] leading-[1.4] text-(--text-secondary)">
        {SCOPE_MEMORY_COPY.intro}
      </span>
      {view?.note ? (
        <div
          role="status"
          className="rounded-lg border border-(--border-subtle) bg-(--surface-raised) px-2.5 py-2 text-[12px] leading-[1.4] text-(--text-secondary)"
        >
          {view.note}
        </div>
      ) : null}
      {view?.capLine ? (
        <div className="text-[12px] leading-[1.4] text-(--status-on_hold-soft-fg)">
          {view.capLine}
        </div>
      ) : null}
      {view?.removed ? (
        <div className="flex gap-2 text-[12px] text-(--text-secondary)">
          <span>{SCOPE_MEMORY_COPY.removed}</span>
          <button type="button" className={LINK} onClick={memory.undo}>
            {SCOPE_MEMORY_COPY.undo}
          </button>
        </div>
      ) : null}
      {memory.error ? (
        <div className="text-[12px] text-(--status-stuck-fg)">{memory.error}</div>
      ) : null}
      {view?.empty ? (
        <div className="text-[13px] leading-[1.45] text-(--text-secondary)">
          {SCOPE_MEMORY_COPY.empty}
        </div>
      ) : null}
      {view?.sections.map((section) => (
        <Section
          key={section.kind}
          section={section}
          draft={view.draft}
          full={view.cap === 'full'}
          memory={memory}
          onOpenRun={onOpenRun}
        />
      ))}
    </div>
  )
}
