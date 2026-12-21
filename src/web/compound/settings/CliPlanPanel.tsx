import { useEffect, useState } from 'react'
import type { CliPlan, CliPlanPaidBy } from 'thefactory-tools/types'

import {
  cliPlanFromPreset,
  cliPlanView,
  cliPlanWithIncluded,
  cliPlanWithPaidBy,
} from '../../../headless/utils/cliPlan'
import { CLI_PLAN_PAID_BY_OPTIONS, CLI_PLAN_TEXT } from '../../../headless/utils/cliPlanConstants'
import type { CliPlanViewInput } from '../../../headless/utils/cliPlanTypes'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import { NativeSelect } from '../../primitives/NativeSelect'
import { CHIP_PILL_NEUTRAL } from '../chips/pillStyles'

/** The plan chip and this month's use, beside a sign-in's name. */
export function CliPlanSummary(input: CliPlanViewInput) {
  const view = cliPlanView(input)
  return (
    <>
      <span className={CHIP_PILL_NEUTRAL}>{view.chip}</span>
      {view.used ? <span className="text-xs text-(--text-secondary)">{view.used}</span> : null}
    </>
  )
}

export interface CliPlanPanelProps extends CliPlanViewInput {
  /** Saves the plan picked; `undefined` clears it. */
  onChange: (plan: CliPlan | undefined) => void
  /** Reads the provider's usage again, when it is pulled. */
  onPull?: () => void
  pulling?: boolean
  error?: string
}

/**
 * A sign-in's plan: the Plan select of its CLI's presets, the included spend
 * and payer a company plan asks for, and whether its usage can be pulled
 * from the provider.
 */
export function CliPlanPanel({ onChange, onPull, pulling, error, ...input }: CliPlanPanelProps) {
  const view = cliPlanView(input)
  const { cli, plan } = input
  const [included, setIncluded] = useState(view.included)
  const [includedRefused, setIncludedRefused] = useState(false)
  useEffect(() => setIncluded(view.included), [view.included])
  const commitIncluded = (current: CliPlan) => {
    const next = cliPlanWithIncluded(current, included)
    setIncludedRefused(next === null)
    if (next && next !== current) onChange(next)
  }
  const label = 'flex flex-col gap-1 text-xs text-(--text-secondary)'
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-end gap-3">
        <label className={`${label} min-w-48`}>
          {CLI_PLAN_TEXT.plan}
          <NativeSelect
            size="sm"
            value={view.presetId}
            onChange={(e) => onChange(cliPlanFromPreset(cli, e.target.value, plan))}
          >
            {view.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </label>
        {plan && view.askIncluded ? (
          <label className={`${label} w-44`}>
            {CLI_PLAN_TEXT.includedSpend}
            <Input
              size="sm"
              inputMode="decimal"
              value={included}
              invalid={includedRefused}
              onChange={(e) => setIncluded(e.target.value)}
              onBlur={() => commitIncluded(plan)}
            />
            {includedRefused ? (
              <span className="text-(--status-stuck-soft-fg)">{CLI_PLAN_TEXT.notAnAmount}</span>
            ) : null}
          </label>
        ) : null}
        {plan && view.askPaidBy ? (
          <label className={`${label} w-32`}>
            {CLI_PLAN_TEXT.paidBy}
            <NativeSelect
              size="sm"
              value={view.paidBy}
              onChange={(e) => onChange(cliPlanWithPaidBy(plan, e.target.value as CliPlanPaidBy))}
            >
              {CLI_PLAN_PAID_BY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
          </label>
        ) : null}
      </div>
      {error ? <p className="m-0 text-xs text-(--status-stuck-soft-fg)">{error}</p> : null}
      <div className="flex flex-wrap items-center gap-2 border-t border-(--border-subtle) pt-2 text-xs text-(--text-secondary)">
        <span className="font-semibold">{CLI_PLAN_TEXT.usageFrom(view.provider.name)}</span>
        <span>{view.provider.text}</span>
        {view.provider.canPull && onPull ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="ml-auto"
            loading={pulling}
            onClick={onPull}
          >
            {CLI_PLAN_TEXT.pullNow}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
