import { useEffect, useState } from 'react'
import type { CliPlan, CliPlanPaidBy } from 'thefactory-tools/types'

import {
  cliPlanFromPreset,
  cliPlanView,
  cliPlanWithIncluded,
  cliPlanWithPaidBy,
} from '../../../headless/utils/cliPlan'
import { useCliPlanFields, type CliPlanFieldState } from '../../../headless/hooks/useCliPlanFields'
import { CLI_PLAN_PAID_BY_OPTIONS, CLI_PLAN_TEXT } from '../../../headless/utils/cliPlanConstants'
import type { CliPlanViewInput } from '../../../headless/utils/cliPlanTypes'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import { NativeSelect } from '../../primitives/NativeSelect'
import type { ProviderBillingLineView } from '../../../headless/utils/providerBillingTypes'
import { CHIP_PILL_NEUTRAL } from '../chips/pillStyles'
import { ProviderBillingLine } from './ProviderBillingLine'

/** A sign-in's plan and what it costs a month. */
export function CliPlanChip(input: CliPlanViewInput) {
  return <span className={CHIP_PILL_NEUTRAL}>{cliPlanView(input).chip}</span>
}

/** The plan chip and this month's use, beside a sign-in's name. */
export function CliPlanSummary(input: CliPlanViewInput) {
  const view = cliPlanView(input)
  return (
    <>
      <CliPlanChip {...input} />
      {view.used ? <span className="text-xs text-(--text-secondary)">{view.used}</span> : null}
    </>
  )
}

function DayField({
  label,
  width,
  field,
  refusal,
  placeholder,
  inputMode,
}: {
  label: string
  width: string
  field: CliPlanFieldState
  refusal: string
  placeholder?: string
  inputMode?: 'numeric'
}) {
  return (
    <label className={`flex flex-col gap-1 text-xs text-(--text-secondary) ${width}`}>
      {label}
      <Input
        size="sm"
        value={field.text}
        invalid={field.refused}
        placeholder={placeholder}
        inputMode={inputMode}
        aria-label={label}
        onChange={(e) => field.setText(e.target.value)}
        onBlur={field.commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') field.commit()
        }}
      />
      {field.refused ? <span className="text-(--status-stuck-soft-fg)">{refusal}</span> : null}
    </label>
  )
}

export interface CliPlanPanelProps extends CliPlanViewInput {
  /** Saves the plan picked; `undefined` clears it. */
  onChange: (plan: CliPlan | undefined) => void
  /** Reads the provider's usage again, when it is pulled. */
  onPull?: () => void
  pulling?: boolean
  error?: string
  /** The provider account that covers the sign-in, and its admin key's state. */
  billingLine?: ProviderBillingLineView
  /** Opens Usage at its Provider billing block. */
  onOpenProviderBilling?: () => void
  /** Counts the sign-in's runs from before its earliest plan, moving that plan's start back to `day`. */
  onCoverFrom?: (day: string) => void
}

/**
 * A sign-in's plan: the Plan select of its CLI's presets, the included spend
 * and payer a company plan asks for, and whether its usage can be pulled
 * from the provider.
 */
export function CliPlanPanel({
  onChange,
  onPull,
  pulling,
  error,
  billingLine,
  onOpenProviderBilling,
  onCoverFrom,
  ...input
}: CliPlanPanelProps) {
  const view = cliPlanView(input)
  const { cli, plan, uncovered } = input
  const today = input.today ?? new Date().toISOString().slice(0, 10)
  const [included, setIncluded] = useState(view.included)
  const [includedRefused, setIncludedRefused] = useState(false)
  useEffect(() => setIncluded(view.included), [view.included])
  const fields = useCliPlanFields(view, plan, onChange, {
    today,
    ...(input.since ? { since: input.since } : {}),
  })
  const commitIncluded = (current: CliPlan) => {
    const next = cliPlanWithIncluded(current, included)
    setIncludedRefused(next === null)
    if (next && next !== current) onChange(next)
  }
  const label = 'flex flex-col gap-1 text-xs text-(--text-secondary)'
  return (
    <div className="flex flex-col gap-2.5">
      {view.offer && onCoverFrom ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-(--status-running-soft-border) bg-(--status-running-soft-bg) px-3 py-2.5">
          <span className="min-w-0 flex-[1_1_360px] text-[13px] text-(--text-primary)">
            {view.offer.text}
          </span>
          <Button type="button" size="sm" onClick={() => onCoverFrom(view.offer!.coverFrom)}>
            {view.offer.button}
          </Button>
          <span className="text-xs text-(--text-secondary)">{CLI_PLAN_TEXT.orPickBelow}</span>
        </div>
      ) : null}
      <div className="flex flex-wrap items-end gap-3">
        <label className={`${label} min-w-48`}>
          {CLI_PLAN_TEXT.plan}
          <NativeSelect
            size="sm"
            value={view.presetId}
            onChange={(e) => onChange(cliPlanFromPreset(cli, e.target.value, plan, uncovered))}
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
        {plan ? (
          <DayField
            label={CLI_PLAN_TEXT.since}
            width="w-32"
            field={fields.since}
            refusal={CLI_PLAN_TEXT.sinceRefused}
          />
        ) : null}
        {plan && view.renews ? (
          <DayField
            label={CLI_PLAN_TEXT.renewsOn}
            width="w-24"
            field={fields.renewDay}
            refusal={CLI_PLAN_TEXT.renewRefused}
            inputMode="numeric"
          />
        ) : null}
        {plan && view.canEnd && fields.endOpen ? (
          <>
            <DayField
              label={CLI_PLAN_TEXT.endsOn}
              width="w-28"
              field={fields.endsOn}
              refusal={CLI_PLAN_TEXT.endsRefused}
            />
            <DayField
              label={CLI_PLAN_TEXT.resumesOn}
              width="w-28"
              field={fields.resumesOn}
              refusal={CLI_PLAN_TEXT.resumesRefused}
              placeholder={CLI_PLAN_TEXT.notPlanned}
            />
          </>
        ) : null}
        {plan && view.canEnd && !fields.endOpen ? (
          <Button type="button" size="sm" variant="outline" onClick={fields.openEnd}>
            {CLI_PLAN_TEXT.pauseOrEnd}
          </Button>
        ) : null}
      </div>
      {view.covered ? <p className="m-0 text-xs text-(--text-secondary)">{view.covered}</p> : null}
      {view.note ? <p className="m-0 text-xs text-(--text-secondary)">{view.note}</p> : null}
      {error ? <p className="m-0 text-xs text-(--status-stuck-soft-fg)">{error}</p> : null}
      {billingLine ? (
        <div className="border-t border-(--border-subtle) pt-2">
          <ProviderBillingLine line={billingLine} onOpen={onOpenProviderBilling} />
        </div>
      ) : (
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
      )}
    </div>
  )
}
