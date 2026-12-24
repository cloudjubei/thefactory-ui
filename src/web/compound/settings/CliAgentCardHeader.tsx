import { CLI_AGENT_CARD_TEXT } from '../../../headless/utils/cliAgentCardConstants'
import type { CliAgentCardNotice } from '../../../headless/utils/cliAgentCardTypes'
import type { CliImageBuildAction, CliImageRow } from '../../../headless/utils/cliImageViewTypes'
import { Button } from '../../primitives/Button'
import { IconCheck, IconChevronDown, IconRobot } from '../../icons'
import { CliImageBuildPill } from './CliImageBuildPill'
import { CliImageVersionChip } from './CliImageVersionChip'

export type CliAgentCardHeaderProps = {
  cliName: string
  open: boolean
  onToggle: () => void
  /** Id of the region the chevron opens. */
  bodyId: string
  version: CliImageRow | undefined
  versionLoading: boolean
  /** What the collapsed card says about its image; the open card says it in full below. */
  notice: CliAgentCardNotice | undefined
  buildAction: CliImageBuildAction | undefined
  onBuild: () => void
  enabled: boolean
  /** The image is being rebuilt, so the card is locked. */
  locked: boolean
  onToggleEnabled: () => void
  /** Epoch ms a running build's time is read against; the clock's when left out. */
  buildNow?: number
}

function Notice({
  notice,
  cliName,
  buildNow,
}: {
  notice: CliAgentCardNotice
  cliName: string
  buildNow?: number
}) {
  switch (notice.kind) {
    case 'building':
      return <CliImageBuildPill cliName={cliName} update={notice.update} now={buildNow} />
    case 'failed':
      return (
        <span
          className="mr-2 rounded bg-red-500/10 px-1.5 py-0.5 text-[11px] text-(--status-stuck-soft-fg)"
          title={notice.hint}
        >
          {notice.label}
        </span>
      )
    case 'updated':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-(--status-done-soft-fg)">
          <IconCheck className="size-3.5" />
          {notice.label}
        </span>
      )
  }
}

/**
 * A CLI agent card's header, collapsed and open: the CLI, its image version,
 * the update, whether it is offered in the chip, and the chevron that opens the
 * card. A click on the name or the free space opens it too; the chevron is the
 * keyboard's way, and stays at the right end with the button before it when the
 * header wraps. In a narrow list the chevron stays beside the name and the
 * buttons go to the row below.
 */
export function CliAgentCardHeader({
  cliName,
  open,
  onToggle,
  bodyId,
  version,
  versionLoading,
  notice,
  buildAction,
  onBuild,
  enabled,
  locked,
  onToggleEnabled,
  buildNow,
}: CliAgentCardHeaderProps) {
  const text = CLI_AGENT_CARD_TEXT
  const building = !open && notice?.kind === 'building'
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-(--border-subtle) pb-2 @max-md:items-start">
      <div
        className="flex min-w-0 cursor-pointer flex-wrap items-center gap-2 @max-md:min-h-11 @max-md:basis-[calc(100%-52px)]"
        onClick={onToggle}
      >
        <IconRobot className="w-4 h-4 text-(--text-secondary)" />
        <span className="text-sm font-semibold text-(--text-primary)">{cliName}</span>
        <CliImageVersionChip version={version} loading={versionLoading} />
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-y-2 @max-md:order-3 @max-md:min-h-11">
        {!open && (
          <span role="status" className="inline-flex items-center">
            {notice && <Notice notice={notice} cliName={cliName} buildNow={buildNow} />}
          </span>
        )}
        {buildAction && !building && (
          <Button
            type="button"
            size="sm"
            variant={buildAction.tone}
            loading={buildAction.busy}
            disabled={buildAction.busy}
            onClick={onBuild}
            title={buildAction.hint}
          >
            {buildAction.label}
          </Button>
        )}
      </div>
      <div
        className="min-w-0 flex-1 cursor-pointer self-stretch @max-md:order-4"
        onClick={onToggle}
        aria-hidden
      />
      <div className="ml-auto flex items-center gap-2 @max-md:contents">
        <Button
          type="button"
          size="sm"
          variant={enabled ? 'success' : 'outline'}
          className="@max-md:order-5 @max-md:ml-auto"
          disabled={locked}
          onClick={onToggleEnabled}
          title={enabled ? text.enabledHint : text.enable}
        >
          {enabled ? text.enabled : text.enable}
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="@max-md:order-1"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={bodyId}
          aria-label={open ? text.collapse(cliName) : text.expand(cliName)}
          title={open ? text.collapseHint : text.expandHint}
        >
          <IconChevronDown className={`size-5 transition-transform${open ? '' : ' -rotate-90'}`} />
        </Button>
      </div>
    </div>
  )
}
