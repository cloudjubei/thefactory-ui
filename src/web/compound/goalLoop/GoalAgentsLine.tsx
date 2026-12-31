import { Fragment } from 'react'
import {
  GOAL_LOOP_COPY,
  type GoalAgentLineEntry,
  type GoalAgentsLine as GoalAgentsLineView,
} from '../../../headless'
import { IconChevronRight, IconPause } from '../../icons'
import Spinner from '../../primitives/Spinner'
import ToneBadge from '../chips/ToneBadge'

export type GoalAgentsLineProps = {
  line: GoalAgentsLineView
  /** Opens the list over the page. */
  onOpen: () => void
}

function Entry({ entry }: { entry: GoalAgentLineEntry }) {
  const { n, name, standing, note, title } = entry
  const isNow = standing === 'now'
  return (
    <span
      title={title}
      className={`inline-flex min-h-[22px] items-center gap-[5px] ${isNow ? 'rounded-full bg-(--status-running-soft-bg) px-[9px] text-(--status-running-soft-fg)' : ''}`}
    >
      {n === undefined ? null : (
        <span className={isNow ? 'font-semibold' : 'text-(--text-muted)'}>{n}</span>
      )}
      {isNow ? (
        <Spinner size={9} />
      ) : standing === 'away' || standing === 'used-up' ? (
        <IconPause className="size-2.5 shrink-0 fill-current stroke-none" />
      ) : null}
      <b className={isNow ? 'font-semibold' : 'font-medium text-(--text-primary)'}>{name}</b>
      {note ? <span>{note}</span> : null}
    </span>
  )
}

/** The loop's agents in one line of its header: their order, who works, who is away until when. It opens the list. */
export default function GoalAgentsLine({ line, onOpen }: GoalAgentsLineProps) {
  const { agents, lead, others } = line
  const besideLead = '@max-[521px]:hidden'
  return (
    <button
      type="button"
      onClick={onOpen}
      className="-mx-5 -mb-3 mt-0.5 flex w-[calc(100%+40px)] flex-[0_0_calc(100%+40px)] flex-wrap items-center gap-x-[9px] gap-y-[5px] border-t border-(--border-subtle) px-5 py-2 text-left text-[12.5px] text-(--text-secondary) hover:bg-(--surface-hover) @max-[521px]:-mx-3 @max-[521px]:-mb-2.5 @max-[521px]:min-h-10 @max-[521px]:w-[calc(100%+24px)] @max-[521px]:flex-[0_0_calc(100%+24px)] @max-[521px]:px-3"
    >
      <span className="text-[11px] font-medium tracking-wider text-(--text-muted) uppercase">
        {line.label}
      </span>
      {agents.map((entry, at) => (
        <Fragment key={entry.id}>
          {at > 0 ? (
            <IconChevronRight className={`size-[11px] text-(--text-muted) ${besideLead}`} />
          ) : null}
          <span className={at === lead ? 'contents' : `contents ${besideLead}`}>
            <Entry entry={entry} />
          </span>
        </Fragment>
      ))}
      {others ? <span className="hidden @max-[521px]:inline">{others}</span> : null}
      <span className="ml-auto inline-flex items-center gap-2.5">
        {line.unsaved ? <ToneBadge tone="working">{line.unsaved}</ToneBadge> : null}
        <span className="font-medium text-(--accent-primary)">{GOAL_LOOP_COPY.agents.change}</span>
      </span>
    </button>
  )
}
