import { agentRoleLabel, runModelLabel, type RunModel } from '../../../../headless'
import Tooltip from '../../../primitives/Tooltip'

export type RunModelChipProps = {
  model: RunModel | undefined
  /** The agent role that ran — `developer`, `verifier`. Adds the provenance line. */
  role?: string
  /** Says no more than its line: it stands in a button that does something of its own. */
  isPlain?: boolean
}

/**
 * Which agent and model did the work, in the same shape as the composer's model
 * chip — but READ-ONLY. A landed run's model is a fact about work already done;
 * there is nothing here to pick. It names the model the CLI REPORTED running;
 * what the run asked for (`auto`, say) is in its details. When a `role` is given it leads the model with
 * the role (developer / verifier), so a section can say WHO ran it, not only on
 * what — the "Run by" chip the sign-off shows per section.
 */
export default function RunModelChip({ model, role, isPlain = false }: RunModelChipProps) {
  if (!model) return null
  const line = runModelLabel(model)
  if (!line) return null
  const roleName = role ? agentRoleLabel(role) : undefined
  const chip = (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-(--border-default) bg-(--surface-base) py-0.5 pl-1.5 pr-2">
      <span className="rounded-[3px] bg-purple-500/20 px-1 text-[8.5px] font-bold uppercase tracking-wide text-purple-700 dark:text-purple-200">
        {model.tag}
      </span>
      {roleName ? (
        <span className="flex flex-col leading-tight">
          <span className="text-[9px] uppercase tracking-wide text-(--text-muted)">{roleName}</span>
          <span className="max-w-[128px] truncate text-[11.5px] font-medium text-(--text-primary)">
            {line}
          </span>
        </span>
      ) : (
        <span className="max-w-[128px] truncate text-[11.5px] font-medium text-(--text-primary)">
          {line}
        </span>
      )}
    </span>
  )
  if (isPlain) return chip
  return (
    <Tooltip
      placement="bottom"
      content={
        <div className="max-w-[260px] text-xs">
          <b className="mb-0.5 block font-semibold">
            {roleName ? `${roleName} · ` : ''}Ran on {model.tag}
          </b>
          <span>
            {model.model
              ? `Model ${model.model}${model.effort ? `, ${model.effort} effort` : ''}.`
              : 'The runner did not record a model for this run.'}
          </span>
          {model.requested ? (
            <span className="mt-0.5 block text-(--text-secondary)">
              Asked for {model.requested}.
            </span>
          ) : null}
        </div>
      }
    >
      {chip}
    </Tooltip>
  )
}
