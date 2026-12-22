import { useState } from 'react'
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
import SegmentedControl from '../../primitives/SegmentedControl'
import Spinner from '../../primitives/Spinner'
import { CHIP_PILL_NEUTRAL } from '../chips/pillStyles'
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
}

const PLAN_DOT = {
  'set-by-you': 'bg-(--status-done-soft-fg)',
  'from-provider': 'bg-(--accent-primary)',
} as const

function UsageTable({ table }: { table: UsageTableView }) {
  const head = 'px-2 py-1.5 text-left font-medium whitespace-nowrap'
  const cell = 'px-2 py-1.5 border-t border-(--border-subtle) whitespace-nowrap'
  return (
    <div className="scroll-x-hint rounded-[10px] border border-(--border-subtle) bg-(--surface-raised)">
      <table className="w-full border-collapse text-[13px] tabular-nums">
        <thead className="text-(--text-secondary)">
          <tr>
            <th className={head}>{table.firstColumn}</th>
            <th className={head}>{USAGE_TEXT.columns.billed}</th>
            <th className={head}>{USAGE_TEXT.columns.included}</th>
            <th className={head}>{USAGE_TEXT.columns.calls}</th>
            <th className={`${head} w-[110px]`}>{USAGE_TEXT.columns.share}</th>
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.key}>
              <td
                className={`${cell} whitespace-normal ${row.outside ? 'text-(--text-secondary)' : 'text-(--text-primary)'}`}
              >
                {row.name}
              </td>
              <td
                className={`${cell} ${row.outside ? 'text-(--text-secondary)' : 'text-(--text-primary)'}`}
              >
                {row.billed}
              </td>
              <td className={`${cell} text-(--text-secondary)`}>{row.included}</td>
              <td className={`${cell} text-(--text-secondary)`}>{row.calls}</td>
              <td className={cell}>
                <div className="h-1.5 rounded-sm bg-(--border-subtle)">
                  <div
                    className="h-1.5 rounded-sm bg-(--accent-primary)"
                    style={{ width: `${row.share}%` }}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Settings › Usage, laid out from the headless page view: the scope and range
 * switches, five figure tiles, the plan chips, why some calls have no price,
 * and one table split the way the person picks.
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
}: UsageSettingsViewProps) {
  const [unpricedOpen, setUnpricedOpen] = useState(defaultUnpricedOpen)
  return (
    <section className="flex flex-col gap-3.5">
      <header className="flex flex-col gap-1">
        <h2 className="m-0 text-xl font-semibold">{USAGE_TEXT.title}</h2>
        <p className="m-0 max-w-[760px] text-[13px] text-(--text-secondary)">{USAGE_TEXT.intro}</p>
      </header>

      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
        <SegmentedControl
          size="sm"
          ariaLabel={USAGE_TEXT.scopeLabel}
          options={scopeOptions}
          value={scope}
          onChange={(value) => onScopeChange(value as UsageScopeChoice)}
        />
        <SegmentedControl
          size="sm"
          ariaLabel={USAGE_TEXT.rangeLabel}
          options={[...USAGE_RANGE_OPTIONS]}
          value={range}
          onChange={(value) => onRangeChange(value as UsageRange)}
        />
        {computing ? (
          <span className="inline-flex items-center gap-2 text-[13px] text-(--text-secondary)">
            <Spinner size={14} />
            {USAGE_TEXT.workingOut(usageRangeLabel(range))}
          </span>
        ) : null}
      </div>

      {error ? <p className="m-0 text-sm text-(--status-stuck-soft-fg)">{error}</p> : null}

      {page ? (
        <div
          className={`flex flex-col gap-3.5 transition-opacity ${computing ? 'opacity-45' : ''}`}
          aria-busy={computing}
        >
          <div className="grid grid-cols-5 gap-2.5 max-[900px]:grid-cols-3 max-[560px]:grid-cols-2">
            {page.tiles.map((tile) => (
              <div
                key={tile.key}
                className="flex flex-col gap-[3px] rounded-[10px] border border-(--border-subtle) bg-(--surface-raised) px-3 py-2.5"
              >
                <span className="text-xs text-(--text-secondary)">{tile.label}</span>
                <span className="text-xl font-semibold tabular-nums text-(--text-primary)">
                  {tile.value}
                </span>
                <span className="text-[11px] text-(--text-secondary)">{tile.sub}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-(--text-secondary)">
            <span>{USAGE_TEXT.plans}</span>
            {page.plans.length === 0 ? (
              <span className={CHIP_PILL_NEUTRAL}>{USAGE_TEXT.noPlans}</span>
            ) : (
              page.plans.map((plan) => (
                <span key={plan.key} className={CHIP_PILL_NEUTRAL}>
                  <span className={`size-1.5 rounded-full ${PLAN_DOT[plan.tone]}`} aria-hidden />
                  {plan.text}
                </span>
              ))
            )}
            {onOpenClis ? (
              <button
                type="button"
                className="border-0 bg-transparent p-0 text-xs text-(--accent-primary) hover:underline"
                onClick={onOpenClis}
              >
                {USAGE_TEXT.changePlans}
              </button>
            ) : null}
            <span className="ml-auto">
              {USAGE_TEXT.notPriced}{' '}
              {page.unpriced.calls > 0 ? (
                <button
                  type="button"
                  className="border-0 bg-transparent p-0 text-xs text-(--status-stuck-soft-fg) underline"
                  aria-expanded={unpricedOpen}
                  onClick={() => setUnpricedOpen((open) => !open)}
                >
                  {page.unpriced.count}
                </button>
              ) : (
                page.unpriced.count
              )}
            </span>
          </div>

          {unpricedOpen && page.unpriced.calls > 0 ? (
            <div className="flex flex-col gap-1 rounded-[10px] border border-(--status-working-soft-border) bg-(--status-working-soft-bg) px-3 py-2.5 text-xs text-(--status-working-soft-fg)">
              <strong>{USAGE_TEXT.unpricedTitle}</strong>
              {page.unpriced.reasons.map((line) => (
                <span key={line.reason}>
                  • {line.text}
                  {line.reason === 'no-plan-set' && onOpenClis ? (
                    <>
                      {' · '}
                      <button
                        type="button"
                        className="border-0 bg-transparent p-0 text-xs text-(--accent-primary) hover:underline"
                        onClick={onOpenClis}
                      >
                        {USAGE_TEXT.setPlans}
                      </button>
                    </>
                  ) : null}
                </span>
              ))}
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-(--text-secondary)">
              <span>{USAGE_TEXT.breakDownBy}</span>
              <SegmentedControl
                size="sm"
                ariaLabel={USAGE_TEXT.breakDownBy}
                options={byOptions}
                value={page.table.by}
                onChange={(value) => onByChange(value as UsageBreakdownBy)}
              />
            </div>
            {page.empty ? (
              <p className="m-0 text-sm text-(--text-muted)">{USAGE_TEXT.empty}</p>
            ) : (
              <UsageTable table={page.table} />
            )}
          </div>
          {providerBilling ? <ProviderBillingBlock billing={providerBilling} /> : null}
        </div>
      ) : !error && !computing ? (
        <p className="m-0 text-sm text-(--text-muted)">{USAGE_TEXT.reading}</p>
      ) : null}
    </section>
  )
}
