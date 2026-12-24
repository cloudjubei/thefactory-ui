import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import type { CliPlan, CliPlanPaidBy } from 'thefactory-tools/types'

import {
  cliPlanFromPreset,
  cliPlanView,
  cliPlanWithIncluded,
  cliPlanWithPaidBy,
} from '../../../headless/utils/cliPlan'
import { useCliPlanKeptOnLeave } from '../../../headless/hooks/useCommitOnLeave'
import { useCliPlanFields, type CliPlanFieldState } from '../../../headless/hooks/useCliPlanFields'
import { CLI_PLAN_PAID_BY_OPTIONS, CLI_PLAN_TEXT } from '../../../headless/utils/cliPlanConstants'
import type { CliPlanViewInput } from '../../../headless/utils/cliPlanTypes'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'
import type { ProviderBillingLineView } from '../../../headless/utils/providerBillingTypes'
import { chipPillStyle, chipPillTextStyle } from '../chips/pillStyles'
import { ProviderBillingLine } from './ProviderBillingLine'

/** A sign-in's plan and what it costs a month. */
export function CliPlanChip(input: CliPlanViewInput) {
  const { theme } = useNativeTheme()
  return (
    <View style={chipPillStyle(theme)}>
      <Text style={chipPillTextStyle(theme)}>{cliPlanView(input).chip}</Text>
    </View>
  )
}

/** The plan chip and this month's use, beside a sign-in's name. */
export function CliPlanSummary(input: CliPlanViewInput) {
  const { theme } = useNativeTheme()
  const view = cliPlanView(input)
  return (
    <>
      <CliPlanChip {...input} />
      {view.used ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.used}</Text>
      ) : null}
    </>
  )
}

function DayField({
  label,
  field,
  refusal,
  placeholder,
  keyboardType,
}: {
  label: string
  field: CliPlanFieldState
  refusal: string
  placeholder?: string
  keyboardType?: 'number-pad'
}) {
  return (
    <Field label={label} error={field.refused ? refusal : undefined}>
      <Input
        size="sm"
        accessibilityLabel={label}
        value={field.text}
        invalid={field.refused}
        placeholder={placeholder}
        keyboardType={keyboardType}
        onChangeText={field.setText}
        onBlur={field.commit}
        onSubmitEditing={field.commit}
      />
    </Field>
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

/** Native peer of the web `CliPlanPanel`, on the same headless plan view. */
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
  const { theme, status } = useNativeTheme()
  const view = cliPlanView(input)
  const { cli, plan, uncovered } = input
  const today = input.today ?? new Date().toISOString().slice(0, 10)
  const [included, setIncluded] = useState(view.included)
  const [includedRefused, setIncludedRefused] = useState(false)
  useEffect(() => setIncluded(view.included), [view.included])
  const context = { today, ...(input.since ? { since: input.since } : {}) }
  const fields = useCliPlanFields(view, plan, onChange, context)
  const commitIncluded = (current: CliPlan) => {
    const next = cliPlanWithIncluded(current, included)
    setIncludedRefused(next === null)
    if (next && next !== current) onChange(next)
  }
  useCliPlanKeptOnLeave({
    plan,
    view,
    texts: {
      included,
      since: fields.since.text,
      renewDay: fields.renewDay.text,
      endsOn: fields.endsOn.text,
      resumesOn: fields.resumesOn.text,
    },
    context,
    save: onChange,
  })
  return (
    <View style={{ gap: nativeSpace[4] }}>
      {view.offer && onCoverFrom ? (
        <View
          style={{
            borderWidth: 1,
            borderColor: status.running.softBorder,
            backgroundColor: status.running.softBg,
            borderRadius: nativeRadii[2],
            padding: nativeSpace[4],
            gap: nativeSpace[3],
          }}
        >
          <Text style={{ fontSize: 13, color: theme.text.primary }}>{view.offer.text}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[3] }}>
            <Button
              size="sm"
              style={{ minHeight: 44 }}
              onPress={() => onCoverFrom(view.offer!.coverFrom)}
            >
              {view.offer.button}
            </Button>
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>
              {CLI_PLAN_TEXT.orPickBelow}
            </Text>
          </View>
        </View>
      ) : null}
      <Field label={CLI_PLAN_TEXT.plan}>
        <Select
          value={view.presetId}
          onValueChange={(value) => onChange(cliPlanFromPreset(cli, value, plan, uncovered))}
        >
          <SelectTrigger>
            <SelectValue placeholder={CLI_PLAN_TEXT.notSet} />
          </SelectTrigger>
          <SelectContent>
            {view.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {plan && view.askIncluded ? (
        <Field
          label={CLI_PLAN_TEXT.includedSpend}
          error={includedRefused ? CLI_PLAN_TEXT.notAnAmount : undefined}
        >
          <Input
            size="sm"
            keyboardType="decimal-pad"
            accessibilityLabel={CLI_PLAN_TEXT.includedSpend}
            value={included}
            invalid={includedRefused}
            onChangeText={setIncluded}
            onBlur={() => commitIncluded(plan)}
          />
        </Field>
      ) : null}
      {plan && view.askPaidBy ? (
        <Field label={CLI_PLAN_TEXT.paidBy}>
          <Select
            value={view.paidBy}
            onValueChange={(value) => onChange(cliPlanWithPaidBy(plan, value as CliPlanPaidBy))}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CLI_PLAN_PAID_BY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      ) : null}
      {plan ? (
        <DayField
          label={CLI_PLAN_TEXT.since}
          field={fields.since}
          refusal={CLI_PLAN_TEXT.sinceRefused}
        />
      ) : null}
      {plan && view.renews ? (
        <DayField
          label={CLI_PLAN_TEXT.renewsOn}
          field={fields.renewDay}
          refusal={CLI_PLAN_TEXT.renewRefused}
          keyboardType="number-pad"
        />
      ) : null}
      {plan && view.canEnd && fields.endOpen ? (
        <>
          <DayField
            label={CLI_PLAN_TEXT.endsOn}
            field={fields.endsOn}
            refusal={CLI_PLAN_TEXT.endsRefused}
          />
          <DayField
            label={CLI_PLAN_TEXT.resumesOn}
            field={fields.resumesOn}
            refusal={CLI_PLAN_TEXT.resumesRefused}
            placeholder={CLI_PLAN_TEXT.notPlanned}
          />
        </>
      ) : null}
      {plan && view.canEnd && !fields.endOpen ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Button size="sm" variant="outline" style={{ minHeight: 44 }} onPress={fields.openEnd}>
            {CLI_PLAN_TEXT.pauseOrEnd}
          </Button>
        </View>
      ) : null}
      {view.covered ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.covered}</Text>
      ) : null}
      {view.note ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.note}</Text>
      ) : null}
      {error ? <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{error}</Text> : null}
      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: theme.border.subtle,
          paddingTop: nativeSpace[3],
          gap: nativeSpace[2],
        }}
      >
        {billingLine ? (
          <ProviderBillingLine line={billingLine} onOpen={onOpenProviderBilling} />
        ) : (
          <>
            <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.secondary }}>
              {CLI_PLAN_TEXT.usageFrom(view.provider.name)}
            </Text>
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.provider.text}</Text>
            {view.provider.canPull && onPull ? (
              <View style={{ alignSelf: 'flex-start' }}>
                <Button
                  size="sm"
                  variant="outline"
                  style={{ minHeight: 44 }}
                  loading={pulling}
                  onPress={onPull}
                >
                  {CLI_PLAN_TEXT.pullNow}
                </Button>
              </View>
            ) : null}
          </>
        )}
      </View>
    </View>
  )
}
