import { useEffect, useRef } from 'react'
import type { CliPlan } from 'thefactory-tools/types'

import { cliPlanWithField, cliPlanWithIncluded } from '../utils/cliPlan'
import type { CliPlanKeptOnLeave } from '../utils/cliAgentCardTypes'
import { CLI_PLAN_KEPT_FIELDS } from '../utils/cliAgentCardConstants'

/**
 * Runs the latest `commit` once when the view goes. For a phone's typed
 * fields: a press elsewhere there need not take the field's focus first, so a
 * view closed by it would lose what was typed.
 */
export function useCommitOnLeave(commit: () => void): void {
  const latest = useRef(commit)
  latest.current = commit
  useEffect(() => () => latest.current(), [])
}

/**
 * Saves what is still typed in a plan panel once when it goes: every field
 * changed, in one plan. A field whose text is refused is left as it was. For a
 * phone, as {@link useCommitOnLeave}.
 */
export function useCliPlanKeptOnLeave({
  plan,
  view,
  texts,
  context,
  save,
}: CliPlanKeptOnLeave): void {
  useCommitOnLeave(() => {
    if (!plan) return
    let kept: CliPlan = plan
    if (texts.included !== view.included) {
      kept = cliPlanWithIncluded(kept, texts.included) ?? kept
    }
    for (const field of CLI_PLAN_KEPT_FIELDS) {
      if (texts[field] === view[field]) continue
      kept = cliPlanWithField(kept, field, texts[field], context) ?? kept
    }
    if (kept !== plan) save(kept)
  })
}
