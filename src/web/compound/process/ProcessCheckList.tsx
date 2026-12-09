import {
  PROCESS_CHECK_ADVISORY_LABEL,
  processCheckRows,
  processChecksFormattedLine,
  processCheckWaitingView,
  useDurationTimer,
  type ProcessLedgerEntry,
  type ProcessStep,
} from '../../../headless'

export type ProcessCheckListProps = {
  step: Pick<ProcessStep, 'kind'>
  latest: Pick<ProcessLedgerEntry, 'checks' | 'status' | 'queued' | 'formatted'> | undefined
  /** A fixed clock for the waiting time; omitted ⇒ it ticks every second while the step waits. */
  now?: number
}

/**
 * Under a checks step's node: each command its newest attempt ran — build,
 * type check, lint, format, unit tests — with how it came out, whether it was
 * only advisory, where it ran (sandbox or host, with the reason on hover), the
 * code outside the checkout it built against, whether its failure already fails at
 * the change's base, which unit tests ran — those related to the change, or the
 * whole suite and why — and how long it took; then what it formatted and
 * committed with the work after its format check failed. While the step waits its turn — for a
 * slot on the machine or behind another check run of the project — that wait, its place in line,
 * how long it has lasted, who holds the project's turn, and the host's reason beneath.
 * Nothing for any other step.
 */
export default function ProcessCheckList({ step, latest, now }: ProcessCheckListProps) {
  const waitingNow = latest?.status === 'running' && latest.queued !== undefined
  const ticking = useDurationTimer(waitingNow && now === undefined)
  const waiting = processCheckWaitingView({ step, ...(latest ? { latest } : {}) }, now ?? ticking)
  const rows = processCheckRows({ step, ...(latest ? { latest } : {}) })
  const formatted = processChecksFormattedLine({ step, ...(latest ? { latest } : {}) })
  if (waiting) {
    return (
      <div className="flex min-w-0 flex-col gap-0.5 px-1.5 pt-1 text-[12px]">
        <p className="m-0 flex min-w-0 items-baseline gap-2">
          <span className="min-w-0 break-words" style={{ color: 'var(--status-queued-soft-fg)' }}>
            {waiting.headline}
          </span>
          {waiting.place ? (
            <span className="shrink-0 whitespace-nowrap text-(--text-secondary)">
              {waiting.place}
            </span>
          ) : null}
          <span className="ml-auto shrink-0 whitespace-nowrap tabular-nums text-[11px] text-(--text-muted)">
            {waiting.waited}
          </span>
        </p>
        {waiting.holder ? (
          <p className="m-0 min-w-0 break-words text-[11px] text-(--text-secondary)">
            {waiting.holder}
          </p>
        ) : null}
        {waiting.detail ? (
          <p className="m-0 min-w-0 break-words text-[11px] text-(--text-muted)">
            {waiting.detail}
          </p>
        ) : null}
      </div>
    )
  }
  if (rows.length === 0) return null
  return (
    <ul className="m-0 flex list-none flex-col gap-0.5 px-1.5 pt-1">
      {rows.map((row) => (
        <li
          key={row.id}
          className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 pl-5 text-[12px]"
          title={row.summary}
        >
          <span
            aria-hidden
            className="-ml-5 w-3 shrink-0 text-center font-semibold"
            style={{ color: `var(--status-${row.tone}-soft-fg)` }}
          >
            {row.mark}
          </span>
          <span className="shrink-0 font-medium text-(--text-primary)">{row.label}</span>
          <span className="shrink-0" style={{ color: `var(--status-${row.tone}-soft-fg)` }}>
            {row.word}
          </span>
          {row.testCountLabel ? (
            <span className="shrink-0 text-(--text-secondary)">— {row.testCountLabel}</span>
          ) : null}
          {row.scope ? (
            <span
              className="shrink-0 rounded-full border border-(--border-strong) px-1.5 text-[10px] text-(--text-secondary)"
              title={row.scope.detail}
            >
              {row.scope.label}
            </span>
          ) : null}
          {row.advisory ? (
            <span className="shrink-0 rounded-full border border-dashed border-(--border-strong) px-1.5 text-[10px] text-(--text-secondary)">
              {PROCESS_CHECK_ADVISORY_LABEL}
            </span>
          ) : null}
          {row.ranInLabel ? (
            <span
              className="shrink-0 rounded-full border border-(--border-strong) px-1.5 text-[10px] text-(--text-secondary)"
              title={row.ranInDetail}
            >
              {row.ranInLabel}
            </span>
          ) : null}
          {row.baselineLabel ? (
            <span
              className="shrink-0 rounded-full border border-dashed border-(--border-strong) px-1.5 text-[10px] text-(--text-secondary)"
              title={row.baselineDetail}
            >
              {row.baselineLabel}
            </span>
          ) : null}
          {row.flaky ? (
            <span
              className="shrink-0 rounded-full border border-(--status-on_hold-soft-border) bg-(--status-on_hold-soft-bg) px-1.5 text-[10px] text-(--status-on_hold-soft-fg)"
              title={row.flaky.detail}
            >
              {row.flaky.label}
            </span>
          ) : null}
          {row.status !== 'passed' && row.summary ? (
            <span className="min-w-0 break-words text-(--text-secondary)">{row.summary}</span>
          ) : null}
          {row.durationLabel ? (
            <span className="ml-auto shrink-0 whitespace-nowrap tabular-nums text-[11px] text-(--text-muted)">
              {row.durationLabel}
            </span>
          ) : null}
          {row.dependencyDetail ? (
            <span className="basis-full text-[11px] text-(--text-muted)">
              {row.dependencyDetail}
            </span>
          ) : null}
        </li>
      ))}
      {formatted ? <li className="pl-5 text-[12px] text-(--text-secondary)">{formatted}</li> : null}
    </ul>
  )
}
