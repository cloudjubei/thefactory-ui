import { Fragment } from 'react'

import {
  knowledgeTextParts,
  PROCESS_MANAGER_WAITS_COPY,
  type ProcessManagerWaitRowView,
} from '../../../headless'

export type RunManagerWaitsProps = {
  waits: readonly ProcessManagerWaitRowView[]
}

/**
 * The waits the run's manager keeps on it: what each waits for, its newest
 * reading, its commands as code — muted, with "still waiting", while it cannot be read —, how long
 * it has waited, why, and how the run goes on once it ends. A wait has no
 * time limit: it ends once what it waits for holds, or when the stop is
 * answered. Native peer: `native/compound/process/RunManagerWaits`.
 */
export default function RunManagerWaits({ waits }: RunManagerWaitsProps) {
  if (waits.length === 0) return null
  return (
    <section
      aria-label={PROCESS_MANAGER_WAITS_COPY.title}
      className="flex min-w-0 flex-col gap-1.5"
    >
      <div className="flex items-baseline gap-2 text-[11px] uppercase tracking-wide text-(--text-muted)">
        <span className="font-semibold">{PROCESS_MANAGER_WAITS_COPY.title}</span>
        <span className="normal-case tracking-normal">{PROCESS_MANAGER_WAITS_COPY.noLimit}</span>
      </div>
      <ul className="flex flex-col gap-1.5">
        {waits.map((wait) => (
          <li
            key={wait.key}
            className="flex flex-col gap-0.5 rounded-lg border border-(--border-subtle) bg-(--surface-raised) px-3 py-2"
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span
                aria-hidden
                className="size-2 shrink-0 rounded-full"
                style={{
                  background: wait.unread ? 'var(--text-muted)' : 'var(--status-on_hold-soft-fg)',
                }}
              />
              <span className="text-[13px] font-semibold text-(--text-primary)">{wait.label}</span>
              {wait.reading ? (
                <span
                  className={`text-[12.5px] ${
                    wait.unread ? 'italic text-(--text-muted)' : 'text-(--text-secondary)'
                  }`}
                >
                  {knowledgeTextParts(wait.reading).map((part, i) =>
                    part.code ? (
                      <code
                        key={i}
                        className="rounded bg-(--surface-muted) px-1 font-mono text-[0.9em] wrap-anywhere"
                      >
                        {part.text}
                      </code>
                    ) : (
                      <Fragment key={i}>{part.text}</Fragment>
                    ),
                  )}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-x-2 text-[12px] text-(--text-muted)">
              <span>{wait.since}</span>
              <span aria-hidden>·</span>
              <span>{wait.then}</span>
              {wait.chosen ? (
                <>
                  <span aria-hidden>·</span>
                  <span>{wait.chosen}</span>
                </>
              ) : null}
            </div>
            {wait.why ? (
              <div className="text-[12px] text-(--text-secondary)">
                <span className="text-(--text-muted)">{PROCESS_MANAGER_WAITS_COPY.why}: </span>
                {wait.why}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
