import type { ReactNode } from 'react'
import {
  DEPLOYMENT_EARLIER,
  DEPLOYMENT_LATER,
  type DeploymentOutputFileView,
  type DeploymentRevealState,
  type DeploymentStepRowView,
} from '../../../headless'
import { IconChevronRight } from '../../icons'
import DurationChip from '../chips/DurationChip'
import ToneBadge from '../chips/ToneBadge'
import DeploymentOutputFiles from './DeploymentOutputFiles'
import DeploymentStepIcon from './DeploymentStepIcon'

export type DeploymentStepListProps = {
  rows: DeploymentStepRowView[]
  /** Steps hidden above and below a folded list; a press shows them all. */
  earlier?: number
  later?: number
  onUnfold?: () => void
  /** A row's own control at its right, in place of its state: the start form's switch. */
  renderControl?: (row: DeploymentStepRowView) => ReactNode
  /** What opens under a row. */
  renderBody?: (row: DeploymentStepRowView) => ReactNode
  /** A row press: rows open on click. */
  onToggle?: (row: DeploymentStepRowView) => void
  /** Whether a row is open: its chevron points down. */
  isOpen?: (row: DeploymentStepRowView) => boolean
  /** Without its own frame, inside a card that has one. */
  bare?: boolean
  /** Show a file a step built in Finder; its files are listed only with it. */
  onReveal?: (row: DeploymentStepRowView, file: DeploymentOutputFileView) => void
  revealOf?: (
    row: DeploymentStepRowView,
    file: DeploymentOutputFileView,
  ) => DeploymentRevealState | undefined
}

const ROW_TINT: Partial<Record<DeploymentStepRowView['state'], string>> = {
  running: 'bg-(--status-running-soft-bg)/40',
  checks: 'bg-(--status-running-soft-bg)/40',
  needs: 'bg-(--status-on_hold-soft-bg)/50',
  failed: 'bg-(--status-stuck-soft-bg)/50',
}

function StepState({ row }: { row: DeploymentStepRowView }) {
  if (row.state === 'needs') return <ToneBadge tone="on_hold">{row.stateLabel}</ToneBadge>
  if (row.state === 'failed') return <ToneBadge tone="stuck">{row.stateLabel}</ToneBadge>
  if (row.duration && row.state === 'done') return <DurationChip label={row.duration} />
  if (row.state === 'running' || row.state === 'checks') {
    return (
      <DurationChip label={row.duration ? `${row.stateLabel} · ${row.duration}` : row.stateLabel} />
    )
  }
  return <span className="text-[11px] text-(--text-muted)">{row.stateLabel}</span>
}

function StepLines({ row }: { row: DeploymentStepRowView }) {
  if (row.lines.length === 0) return null
  return (
    <div className="mt-0.5 flex flex-col gap-0.5">
      {row.lines.map((line, index) => {
        const tone = line.quiet ? 'text-(--text-muted)' : 'text-(--text-secondary)'
        return line.url ? (
          <a
            key={`${line.kind}-${index}`}
            href={line.url}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className={`truncate text-[11.5px] hover:text-(--accent-primary) hover:underline ${tone}`}
          >
            {line.text} ↗
          </a>
        ) : (
          <span key={`${line.kind}-${index}`} className={`truncate text-[11.5px] ${tone}`}>
            {line.text}
          </span>
        )
      })}
    </div>
  )
}

function Fold({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="block w-full border-t border-(--border-subtle) py-1.5 pr-3.5 pl-10 text-left text-xs text-(--text-muted) first:border-t-0 hover:text-(--text-secondary)"
    >
      {label}
    </button>
  )
}

/**
 * A deployment's steps as one numbered list, like the run pipeline: a divider
 * where the branch changes, each step's state at its right, and what belongs
 * to a step — its output, its confirmation, its failure — open under it.
 */
export default function DeploymentStepList({
  rows,
  earlier = 0,
  later = 0,
  onUnfold,
  renderControl,
  renderBody,
  onToggle,
  isOpen,
  bare = false,
  onReveal,
  revealOf,
}: DeploymentStepListProps) {
  return (
    <div
      className={
        bare
          ? 'overflow-hidden'
          : 'overflow-hidden rounded-[10px] border border-(--border-subtle) bg-(--surface-raised)'
      }
    >
      {earlier > 0 ? <Fold label={DEPLOYMENT_EARLIER(earlier)} onPress={onUnfold} /> : null}
      {rows.map((row) => {
        const body = renderBody?.(row)
        const control = renderControl?.(row)
        const muted = row.state === 'skipped' || row.state === 'carried'
        const opened = isOpen?.(row) ?? false
        return (
          <div key={row.id}>
            {row.stage && earlier === 0 ? (
              <div className="border-t border-(--border-subtle) bg-(--surface-base) px-3.5 py-1.5 text-[10.5px] font-bold tracking-[.07em] text-(--text-muted) uppercase first:border-t-0">
                {row.stage.label}
              </div>
            ) : null}
            <div
              className={`border-t border-(--border-subtle) px-3.5 py-2 ${ROW_TINT[row.state] ?? ''}`}
            >
              <div
                role={onToggle ? 'button' : undefined}
                tabIndex={onToggle ? 0 : undefined}
                aria-expanded={onToggle ? opened : undefined}
                onClick={onToggle ? () => onToggle(row) : undefined}
                onKeyDown={
                  onToggle
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onToggle(row)
                        }
                      }
                    : undefined
                }
                className={`flex items-center gap-2.5 ${onToggle ? 'cursor-pointer' : ''}`}
              >
                <span className="w-[18px] shrink-0 text-right text-[11px] text-(--text-muted) tabular-nums">
                  {row.number}
                </span>
                <DeploymentStepIcon state={row.state} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-[13px] font-medium ${muted ? 'text-(--text-muted)' : 'text-(--text-primary)'}`}
                    >
                      {row.title}
                    </span>
                    {row.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex h-5 items-center rounded-full border border-(--border-default) bg-(--surface-base) px-1.5 text-[10.5px] whitespace-nowrap text-(--text-secondary)"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  {row.detail ? (
                    <div className="truncate font-mono text-[11px] text-(--text-muted)">
                      {row.detail}
                    </div>
                  ) : null}
                  <StepLines row={row} />
                  {onReveal ? (
                    <DeploymentOutputFiles
                      files={row.outputs}
                      onReveal={(file) => onReveal(row, file)}
                      revealOf={(file) => revealOf?.(row, file)}
                    />
                  ) : null}
                </div>
                {control ?? <StepState row={row} />}
                {onToggle ? (
                  <span data-step-chevron className="inline-flex shrink-0 text-(--text-muted)">
                    <IconChevronRight
                      className={`size-3.5 transition-transform ${opened ? 'rotate-90' : ''}`}
                    />
                  </span>
                ) : null}
              </div>
              {body ? <div className="mt-2 mb-0.5 ml-7">{body}</div> : null}
            </div>
          </div>
        )
      })}
      {later > 0 ? <Fold label={DEPLOYMENT_LATER(later)} onPress={onUnfold} /> : null}
    </div>
  )
}
