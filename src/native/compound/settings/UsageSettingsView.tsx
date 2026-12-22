import { useCallback, useRef, useState } from 'react'
import { Pressable, Text, View, type ViewStyle } from 'react-native'
import type { UsageRange } from 'thefactory-tools/types'

import { USAGE_RANGE_OPTIONS, USAGE_TEXT } from '../../../headless/utils/usagePageConstants'
import { usageRangeLabel } from '../../../headless/utils/usagePage'
import type { UseProviderBilling } from '../../../headless/hooks/useProviderBilling'
import type {
  UsageBreakdownBy,
  UsagePageView,
  UsageScopeChoice,
  UsageSwitchOption,
  UsageTableView,
} from '../../../headless/utils/usagePageTypes'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import SegmentedControl from '../../primitives/SegmentedControl'
import Spinner from '../../primitives/Spinner'
import { chipPillStyle, chipPillTextStyle } from '../chips/pillStyles'
import { ProviderBillingBlock } from './ProviderBillingBlock'

export interface UsageSettingsViewProps {
  /** The page worded from the last view read; `undefined` before the first lands. */
  page: UsagePageView | undefined
  scopeOptions: UsageSwitchOption<UsageScopeChoice>[]
  scope: UsageScopeChoice
  onScopeChange: (scope: UsageScopeChoice) => void
  range: UsageRange
  onRangeChange: (range: UsageRange) => void
  byOptions: UsageSwitchOption<UsageBreakdownBy>[]
  onByChange: (by: UsageBreakdownBy) => void
  /** A read is running: the last figures stay, dimmed, with the spinner. */
  computing: boolean
  error?: string
  /** Opens Settings › CLIs; the link is left out without it. */
  onOpenClis?: () => void
  /** The reasons start open. */
  defaultUnpricedOpen?: boolean
  /** The Provider billing block under the table; left out without it. */
  providerBilling?: Pick<
    UseProviderBilling,
    'rows' | 'pulling' | 'errors' | 'save' | 'pull' | 'remove'
  >
  /** Told once where the Provider billing block starts, from the top of this view, so a screen can scroll to it. */
  onProviderBillingLayout?: (y: number) => void
}

/** Half a small switch's height: a pill on one line, a rounded box once its options wrap. */
const WRAPPING_SWITCH: ViewStyle = { flexWrap: 'wrap', maxWidth: '100%', borderRadius: 17 }

function UsageRows({ table }: { table: UsageTableView }) {
  const { theme } = useNativeTheme()
  const small = {
    fontSize: 12,
    color: theme.text.secondary,
    fontVariant: ['tabular-nums' as const],
  }
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[3],
        backgroundColor: theme.surface.raised,
      }}
    >
      <Text
        style={{ ...small, paddingHorizontal: nativeSpace[4], paddingVertical: nativeSpace[3] }}
      >
        {table.firstColumn} · {USAGE_TEXT.columns.billed} · {USAGE_TEXT.columns.included} ·{' '}
        {USAGE_TEXT.columns.calls} · {table.shareColumn}
      </Text>
      {table.rows.map((row) => (
        <View
          key={row.key}
          style={{
            borderTopWidth: 1,
            borderTopColor: theme.border.subtle,
            paddingHorizontal: nativeSpace[4],
            paddingVertical: nativeSpace[3],
            gap: nativeSpace[2],
          }}
        >
          <Text
            style={{ fontSize: 13, color: row.outside ? theme.text.secondary : theme.text.primary }}
          >
            {row.name}
          </Text>
          <Text style={small}>
            <Text style={{ color: row.outside ? theme.text.secondary : theme.text.primary }}>
              {row.billed}
            </Text>{' '}
            · {row.included} · {row.calls}
          </Text>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: theme.border.subtle }}>
            <View
              style={{
                height: 6,
                borderRadius: 3,
                width: `${row.share}%`,
                backgroundColor: theme.accent.primary,
              }}
            />
          </View>
        </View>
      ))}
    </View>
  )
}

/**
 * Native peer of the web `UsageSettingsView`, laid out for touch from the
 * same headless page view: the switches wrap their options, the tiles wrap two
 * to a row, and the table reads one row per block.
 */
export default function UsageSettingsView({
  page,
  scopeOptions,
  scope,
  onScopeChange,
  range,
  onRangeChange,
  byOptions,
  onByChange,
  computing,
  error,
  onOpenClis,
  defaultUnpricedOpen = false,
  providerBilling,
  onProviderBillingLayout,
}: UsageSettingsViewProps) {
  const { theme, status } = useNativeTheme()
  const pageY = useRef<number | undefined>(undefined)
  const billingY = useRef<number | undefined>(undefined)
  const billingReported = useRef(false)
  const reportBilling = useCallback(() => {
    if (billingReported.current || pageY.current === undefined || billingY.current === undefined)
      return
    billingReported.current = true
    onProviderBillingLayout?.(pageY.current + billingY.current)
  }, [onProviderBillingLayout])
  const [unpricedOpen, setUnpricedOpen] = useState(defaultUnpricedOpen)
  const secondary = { fontSize: 12, color: theme.text.secondary }
  const dot = {
    'set-by-you': status.done.softFg,
    'from-provider': theme.accent.primary,
  } as const
  return (
    <View style={{ gap: nativeSpace[5] }}>
      <Text style={{ fontSize: 13, color: theme.text.secondary, lineHeight: 18 }}>
        {USAGE_TEXT.intro}
      </Text>
      <SegmentedControl
        size="sm"
        style={WRAPPING_SWITCH}
        ariaLabel={USAGE_TEXT.scopeLabel}
        options={scopeOptions}
        value={scope}
        onChange={(value) => onScopeChange(value as UsageScopeChoice)}
      />
      <SegmentedControl
        size="sm"
        style={WRAPPING_SWITCH}
        ariaLabel={USAGE_TEXT.rangeLabel}
        options={[...USAGE_RANGE_OPTIONS]}
        value={range}
        onChange={(value) => onRangeChange(value as UsageRange)}
      />
      {computing ? (
        <Spinner size={14} label={USAGE_TEXT.workingOut(usageRangeLabel(range))} />
      ) : null}
      {error ? <Text style={{ fontSize: 13, color: status.stuck.softFg }}>{error}</Text> : null}

      {page ? (
        <View
          style={{ gap: nativeSpace[5], opacity: computing ? 0.45 : 1 }}
          onLayout={(e) => {
            pageY.current = e.nativeEvent.layout.y
            reportBilling()
          }}
        >
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[3] }}>
            {page.tiles.map((tile) => (
              <View
                key={tile.key}
                style={{
                  flexGrow: 1,
                  flexBasis: '45%',
                  borderWidth: 1,
                  borderColor: theme.border.subtle,
                  borderRadius: nativeRadii[3],
                  backgroundColor: theme.surface.raised,
                  paddingHorizontal: nativeSpace[5],
                  paddingVertical: nativeSpace[4],
                  gap: 3,
                }}
              >
                <Text style={secondary}>{tile.label}</Text>
                <Text
                  style={{
                    fontSize: 20,
                    fontWeight: '600',
                    color: theme.text.primary,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {tile.value}
                </Text>
                <Text style={{ fontSize: 11, color: theme.text.secondary }}>{tile.sub}</Text>
              </View>
            ))}
          </View>

          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: nativeSpace[3],
            }}
          >
            <Text style={secondary}>{USAGE_TEXT.plans}</Text>
            {page.plans.length === 0 ? (
              <View style={chipPillStyle(theme)}>
                <Text style={chipPillTextStyle(theme)}>{USAGE_TEXT.noPlans}</Text>
              </View>
            ) : (
              page.plans.map((plan) => (
                <View key={plan.key} style={[chipPillStyle(theme), { maxWidth: '100%' }]}>
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: dot[plan.tone],
                    }}
                  />
                  <Text style={[chipPillTextStyle(theme), { flexShrink: 1 }]}>{plan.text}</Text>
                </View>
              ))
            )}
            {onOpenClis ? (
              <Pressable accessibilityRole="link" onPress={onOpenClis}>
                <Text style={{ fontSize: 12, color: theme.accent.primary }}>
                  {USAGE_TEXT.changePlans}
                </Text>
              </Pressable>
            ) : null}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
            <Text style={secondary}>{USAGE_TEXT.notPriced}</Text>
            {page.unpriced.calls > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: unpricedOpen }}
                onPress={() => setUnpricedOpen((open) => !open)}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: status.stuck.softFg,
                    textDecorationLine: 'underline',
                  }}
                >
                  {page.unpriced.count}
                </Text>
              </Pressable>
            ) : (
              <Text style={secondary}>{page.unpriced.count}</Text>
            )}
          </View>

          {unpricedOpen && page.unpriced.calls > 0 ? (
            <View
              style={{
                borderWidth: 1,
                borderColor: status.working.softBorder,
                backgroundColor: status.working.softBg,
                borderRadius: nativeRadii[3],
                padding: nativeSpace[4],
                gap: nativeSpace[2],
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: status.working.softFg }}>
                {USAGE_TEXT.unpricedTitle}
              </Text>
              {page.unpriced.reasons.map((line) => (
                <Text key={line.reason} style={{ fontSize: 12, color: status.working.softFg }}>
                  • {line.text}
                  {line.reason === 'no-plan-set' && onOpenClis ? (
                    <>
                      {' · '}
                      <Text
                        accessibilityRole="link"
                        onPress={onOpenClis}
                        style={{ color: theme.accent.primary }}
                      >
                        {USAGE_TEXT.setPlans}
                      </Text>
                    </>
                  ) : null}
                </Text>
              ))}
            </View>
          ) : null}

          <View style={{ gap: nativeSpace[3] }}>
            <Text style={{ fontSize: 13, color: theme.text.secondary }}>
              {USAGE_TEXT.breakDownBy}
            </Text>
            <SegmentedControl
              size="sm"
              style={WRAPPING_SWITCH}
              ariaLabel={USAGE_TEXT.breakDownBy}
              options={byOptions}
              value={page.table.by}
              onChange={(value) => onByChange(value as UsageBreakdownBy)}
            />
            {page.empty ? (
              <Text style={{ fontSize: 13, color: theme.text.muted }}>{USAGE_TEXT.empty}</Text>
            ) : (
              <UsageRows table={page.table} />
            )}
          </View>
          {providerBilling ? (
            <View
              onLayout={(e) => {
                billingY.current = e.nativeEvent.layout.y
                reportBilling()
              }}
            >
              <ProviderBillingBlock billing={providerBilling} />
            </View>
          ) : null}
        </View>
      ) : !error && !computing ? (
        <Text style={{ fontSize: 13, color: theme.text.muted }}>{USAGE_TEXT.reading}</Text>
      ) : null}
    </View>
  )
}
