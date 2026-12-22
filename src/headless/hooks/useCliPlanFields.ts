import { useEffect, useState } from 'react'
import type { CliPlan } from 'thefactory-tools/types'

import { cliPlanWithField } from '../utils/cliPlan'
import type { CliPlanField, CliPlanFieldContext, CliPlanView } from '../utils/cliPlanTypes'

/** One day field of the plan panel: the text typed, whether it was refused, and its save. */
export type CliPlanFieldState = {
  text: string
  setText: (text: string) => void
  refused: boolean
  /** Saves the text typed when it changed; refuses it, saving nothing, when it is not a day the field takes. */
  commit: () => void
}

export type UseCliPlanFields = Record<CliPlanField, CliPlanFieldState> & {
  /** Ends on and Resumes on show: the plan has an end, or Pause or end… was pressed. */
  endOpen: boolean
  openEnd: () => void
}

/**
 * The plan panel's day fields, on web and native alike: each holds its text
 * until it is left, then saves the plan with it, or is marked refused.
 */
export function useCliPlanFields(
  view: CliPlanView,
  plan: CliPlan | undefined,
  onChange: (plan: CliPlan) => void,
  context: CliPlanFieldContext,
): UseCliPlanFields {
  const shown: Record<CliPlanField, string> = {
    since: view.since,
    renewDay: view.renewDay,
    endsOn: view.endsOn,
    resumesOn: view.resumesOn,
  }
  const [texts, setTexts] = useState(shown)
  const [refused, setRefused] = useState<Partial<Record<CliPlanField, boolean>>>({})
  const [endPressed, setEndPressed] = useState(false)
  const key = JSON.stringify(shown)
  useEffect(() => {
    setTexts(shown)
    setRefused({})
  }, [key])

  const field = (name: CliPlanField): CliPlanFieldState => ({
    text: texts[name],
    setText: (text) => setTexts((prev) => ({ ...prev, [name]: text })),
    refused: !!refused[name],
    commit: () => {
      if (!plan || texts[name] === shown[name]) {
        setRefused((prev) => ({ ...prev, [name]: false }))
        return
      }
      const next = cliPlanWithField(plan, name, texts[name], context)
      setRefused((prev) => ({ ...prev, [name]: next === null }))
      if (next) onChange(next)
    },
  })

  return {
    since: field('since'),
    renewDay: field('renewDay'),
    endsOn: field('endsOn'),
    resumesOn: field('resumesOn'),
    endOpen: view.ending || endPressed,
    openEnd: () => setEndPressed(true),
  }
}
