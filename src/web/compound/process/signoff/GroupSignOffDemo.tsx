import { useState, type ReactNode } from 'react'

import {
  GROUP_SIGN_OFF_DEMO_TEXT,
  formatDurationMs,
  useDurationTimer,
  useGroupSignOffDemo,
  type GroupSignOffDemoRepo,
  type GroupSignOffDemoRow,
  type UseGroupSignOffDemo,
} from '../../../../headless'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import { Textarea } from '../../../primitives/Textarea'
import ToneBadge from '../../chips/ToneBadge'
import { CopyButton } from '../../CopyButton'

const TEXT = GROUP_SIGN_OFF_DEMO_TEXT

export type GroupSignOffDemoCardProps = Omit<UseGroupSignOffDemo, 'screen'> & {
  screen: NonNullable<UseGroupSignOffDemo['screen']>
  /** The clock "Building" counts from — fixed for a showcase state. */
  now?: number
}

function Shell({ header, children }: { header: string; children: ReactNode }) {
  return (
    <section
      aria-label={TEXT.title}
      className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-(--border-subtle) bg-(--surface-raised) px-4 py-3.5 sm:px-5"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-(--text-muted)">
          {TEXT.title}
        </span>
        {header ? (
          <span className="text-[12px] font-medium text-(--text-secondary)">{header}</span>
        ) : null}
      </div>
      {children}
    </section>
  )
}

function Rows({ rows }: { rows: readonly GroupSignOffDemoRow[] }) {
  return (
    <div className="flex flex-col gap-2">
      {rows.map((row) => (
        <div key={row.legId} className="flex min-w-0 flex-col gap-0.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold text-(--text-primary)">{row.name}</span>
            <ToneBadge tone={row.badge.tone}>{row.badge.label}</ToneBadge>
          </div>
          {row.line ? (
            <span className="wrap-anywhere font-mono text-[11.5px] text-(--text-muted)">
              {row.line}
            </span>
          ) : null}
          {row.error ? <Alert variant="error">{row.error}</Alert> : null}
        </div>
      ))}
    </div>
  )
}

/** Two steps: the button, then Yes or Cancel. */
function Confirmed({
  label,
  question,
  loading,
  disabled,
  onConfirm,
}: {
  label: string
  question: string
  loading: boolean
  disabled: boolean
  onConfirm: () => void
}) {
  const [asking, setAsking] = useState(false)
  if (!asking) {
    return (
      <Button
        size="sm"
        variant="ghost"
        loading={loading}
        disabled={disabled}
        onClick={() => setAsking(true)}
      >
        {label}
      </Button>
    )
  }
  return (
    <span className="flex flex-wrap items-center gap-2 text-[12px] text-(--text-secondary)">
      {question}
      <Button
        size="sm"
        variant="danger"
        onClick={() => {
          setAsking(false)
          onConfirm()
        }}
      >
        {TEXT.confirm}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>
        {TEXT.cancel}
      </Button>
    </span>
  )
}

/**
 * The demo for the recording, above "Still to record": ask for a branch per
 * repo on top of the pull requests, watch it build, then record from it.
 */
export function GroupSignOffDemoCard({
  screen,
  acting,
  error,
  setNote,
  toggleRepo,
  startChange,
  cancelChange,
  build,
  rebuild,
  stop,
  remove,
  now,
}: GroupSignOffDemoCardProps) {
  const ticking = useDurationTimer(screen.phase === 'building' && now === undefined)
  const busy = acting !== undefined
  const errorLine = error ? <Alert variant="error">{error}</Alert> : null
  const removeButton = (
    <Confirmed
      label={TEXT.remove}
      question={TEXT.removeConfirm}
      loading={acting === 'delete'}
      disabled={busy}
      onConfirm={() => void remove()}
    />
  )

  if (screen.phase === 'ask') {
    return (
      <Shell header="">
        <span className="text-[12.5px] text-(--text-secondary)">{TEXT.askLine}</span>
        <Textarea
          rows={3}
          value={screen.note}
          placeholder={TEXT.notePlaceholder}
          aria-label={TEXT.notePlaceholder}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="flex flex-wrap gap-3">
          {screen.repos.map((repo) => (
            <label
              key={repo.legId}
              className="flex items-center gap-1.5 text-[12.5px] text-(--text-primary)"
            >
              <input
                type="checkbox"
                checked={repo.ticked}
                onChange={() => toggleRepo(repo.legId)}
              />
              {repo.name}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="primary"
            loading={acting === 'build'}
            disabled={!screen.canSend || busy}
            onClick={() => void build()}
          >
            {TEXT.build}
          </Button>
          {screen.canCancel ? (
            <Button size="sm" variant="ghost" onClick={cancelChange}>
              {TEXT.cancel}
            </Button>
          ) : null}
          <span className="text-[12px] text-(--text-muted)">{TEXT.deletedWhen}</span>
        </div>
        {errorLine}
      </Shell>
    )
  }

  if (screen.phase === 'building') {
    const elapsed = formatDurationMs((now ?? ticking) - (screen.startedAt ?? now ?? ticking))
    return (
      <Shell header={TEXT.building(elapsed)}>
        <Rows rows={screen.rows} />
        <div className="flex flex-wrap items-center gap-2">
          <Confirmed
            label={TEXT.stop}
            question={TEXT.stopConfirm}
            loading={acting === 'stop'}
            disabled={busy}
            onConfirm={() => void stop()}
          />
          <span className="text-[12px] text-(--text-muted)">{TEXT.stopLine}</span>
        </div>
        {errorLine}
      </Shell>
    )
  }

  if (screen.phase === 'ready') {
    return (
      <Shell header={TEXT.ready}>
        <Rows rows={screen.rows} />
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[12.5px] text-(--text-primary)">
          <li>
            <span className="flex flex-wrap items-center gap-2">
              {TEXT.stepCheckout(screen.rows.length > 1)}
              <code className="rounded bg-(--surface-muted) px-1.5 py-0.5 font-mono text-[12px]">
                {screen.checkout}
              </code>
              <CopyButton text={screen.checkout ?? ''} label={TEXT.copy} />
            </span>
          </li>
          <li>{TEXT.stepRestart}</li>
          {screen.howTo.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
        {screen.checksLine ? (
          <span className="text-[12px] text-(--text-secondary)">{screen.checksLine}</span>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" disabled={busy} onClick={startChange}>
            {TEXT.change}
          </Button>
          {removeButton}
        </div>
        {errorLine}
      </Shell>
    )
  }

  const stale = screen.phase === 'stale'
  return (
    <Shell header={stale ? TEXT.outOfDate : TEXT.failed}>
      <Rows rows={screen.rows} />
      {stale ? (
        <span className="text-[12.5px] text-(--text-secondary)">{TEXT.outOfDateLine}</span>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="primary"
          loading={acting === 'rebuild'}
          disabled={busy}
          onClick={() => void rebuild()}
        >
          {stale ? TEXT.rebuild : TEXT.tryAgain}
        </Button>
        {stale ? null : (
          <Button size="sm" variant="ghost" disabled={busy} onClick={startChange}>
            {TEXT.change}
          </Button>
        )}
        {removeButton}
      </div>
      {errorLine}
    </Shell>
  )
}

/** The demo card, live for one group run; nothing while there is nothing to show. */
export default function GroupSignOffDemo({
  groupRunId,
  repos,
}: {
  groupRunId: string
  /** The sign-off's repos with a run, memoized. */
  repos: readonly GroupSignOffDemoRepo[]
}) {
  const demo = useGroupSignOffDemo(groupRunId, repos)
  if (!demo.screen) return null
  return <GroupSignOffDemoCard {...demo} screen={demo.screen} />
}
