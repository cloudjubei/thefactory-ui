import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import type { CliPlan, CliPlanPaidBy } from 'thefactory-tools/types'

import {
  cliPlanFromPreset,
  cliPlanView,
  cliPlanWithIncluded,
  cliPlanWithPaidBy,
} from '../../../headless/utils/cliPlan'
import { CLI_PLAN_PAID_BY_OPTIONS, CLI_PLAN_TEXT } from '../../../headless/utils/cliPlanConstants'
import type { CliPlanViewInput } from '../../../headless/utils/cliPlanTypes'
import { nativeSpace } from '../../../tokens/native'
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
import { chipPillStyle, chipPillTextStyle } from '../chips/pillStyles'

/** The plan chip and this month's use, beside a sign-in's name. */
export function CliPlanSummary(input: CliPlanViewInput) {
  const { theme } = useNativeTheme()
  const view = cliPlanView(input)
  return (
    <>
      <View style={chipPillStyle(theme)}>
        <Text style={chipPillTextStyle(theme)}>{view.chip}</Text>
      </View>
      {view.used ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.used}</Text>
      ) : null}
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

/** Native peer of the web `CliPlanPanel`, on the same headless plan view. */
export function CliPlanPanel({ onChange, onPull, pulling, error, ...input }: CliPlanPanelProps) {
  const { theme, status } = useNativeTheme()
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
  return (
    <View style={{ gap: nativeSpace[4] }}>
      <Field label={CLI_PLAN_TEXT.plan}>
        <Select
          value={view.presetId}
          onValueChange={(value) => onChange(cliPlanFromPreset(cli, value, plan))}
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
      {error ? <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{error}</Text> : null}
      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: theme.border.subtle,
          paddingTop: nativeSpace[3],
          gap: nativeSpace[2],
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.secondary }}>
          {CLI_PLAN_TEXT.usageFrom(view.provider.name)}
        </Text>
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.provider.text}</Text>
        {view.provider.canPull && onPull ? (
          <View style={{ alignSelf: 'flex-start' }}>
            <Button size="sm" variant="outline" loading={pulling} onPress={onPull}>
              {CLI_PLAN_TEXT.pullNow}
            </Button>
          </View>
        ) : null}
      </View>
    </View>
  )
}
