import { useBuildElapsed } from '../../../headless/hooks/useBuildElapsed'
import { CLI_AGENT_CARD_TEXT } from '../../../headless/utils/cliAgentCardConstants'
import { CLI_IMAGE_BUILD_UPDATING } from '../../../headless/utils/cliImageViewConstants'
import type { CliImageBuild } from '../../../headless/utils/cliImageViewTypes'
import Spinner from '../../primitives/Spinner'

export type CliImageBuildPillProps = {
  cliName: string
  update: CliImageBuild
  /** Epoch ms the running time is read against; the clock's when left out. */
  now?: number
}

/** A running image build on a collapsed CLI agent card: that it runs, and for how long. */
export function CliImageBuildPill({ cliName, update, now }: CliImageBuildPillProps) {
  const elapsed = useBuildElapsed(update.startedAt, now)
  return (
    <span
      className="inline-flex min-h-[30px] items-center gap-1.5 whitespace-nowrap rounded-md border border-(--border-default) bg-(--surface-muted) px-2.5 text-xs font-medium text-(--text-primary)"
      title={CLI_AGENT_CARD_TEXT.updatingTo(cliName, update.targetVersion)}
    >
      <span className="inline-flex" aria-hidden>
        <Spinner size={14} />
      </span>
      {CLI_IMAGE_BUILD_UPDATING}
      <span className="font-normal tabular-nums text-(--text-secondary)" aria-hidden>
        {elapsed}
      </span>
    </span>
  )
}
