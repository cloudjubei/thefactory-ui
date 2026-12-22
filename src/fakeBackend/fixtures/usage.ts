import type {
  BillingKeyProvider,
  GetUsageViewResponse,
  UsageBucket,
  UsageRange,
  UsageScope,
} from '../../headless/api/generated/types.gen'
import { FAKE_CLI_AUTH_CACHES } from './account'
import { FAKE_LLM_CONFIGS } from './models'
import { FAKE_AT } from './stamps'

const FAKE_DAY = FAKE_AT.slice(0, 10)
const BUCKETS: Record<UsageRange, UsageBucket> = {
  '1d': 'hour',
  '7d': 'day',
  '30d': 'week',
  '3m': 'week',
  '1y': 'month',
  all: 'month',
}

function scopeOf(param: string | null): UsageScope {
  const [kind, id] = (param ?? 'all').split(/:(.*)/s)
  if (kind === 'project' && id) return { kind: 'project', projectId: id }
  if (kind === 'group' && id) return { kind: 'group', groupId: id, projectIds: [] }
  return { kind: 'all' }
}

type ProviderRow = GetUsageViewResponse['providerBilling'][number]

const M = 1_000_000
const COVERED_CLIS: Partial<Record<BillingKeyProvider, string>> = { cursor: 'cursor-agent' }

/**
 * The provider accounts the fake's credentials make: Cursor covers each
 * cursor-agent sign-in, Anthropic and OpenAI each LLM config of theirs; an
 * account with nothing to cover has no row. Its figures counted by Overseer,
 * and those a pull reads.
 */
export const FAKE_PROVIDER_BILLING_ACCOUNTS: ReadonlyArray<{
  provider: BillingKeyProvider
  counted: Omit<ProviderRow, 'id' | 'state'>
  pulled: Partial<ProviderRow>
}> = (['cursor', 'anthropic', 'openai'] as const)
  .map((provider) => ({
    provider,
    counted: {
      provider,
      covers: {
        signIns: FAKE_CLI_AUTH_CACHES.filter((c) => c.cli === COVERED_CLIS[provider]).map(
          (c) => c.id,
        ),
        apiKeys: FAKE_LLM_CONFIGS.filter((c) => c.provider === provider).map((c) => c.id),
      },
      countedThisMonthMicroUSD: 12 * M,
    },
    pulled: { billedThisMonthMicroUSD: 14 * M },
  }))
  .filter(({ counted }) => counted.covers.signIns.length + counted.covers.apiKeys.length > 0)

/** A usage view with no calls, for the scope and range asked, and the provider accounts as they stand. */
export function fakeUsageView(
  scope: string | null,
  range: string | null,
  providerBilling: ProviderRow[] = [],
): GetUsageViewResponse {
  const asked = range && range in BUCKETS ? (range as UsageRange) : '30d'
  return {
    scope: scopeOf(scope),
    range: asked,
    fromDay: FAKE_DAY,
    toDay: FAKE_DAY,
    bucket: BUCKETS[asked],
    totals: {
      spentMicroUSD: 0,
      billedPerTokenMicroUSD: 0,
      planFeesMicroUSD: 0,
      planFeesApportioned: false,
      includedListValueMicroUSD: 0,
      overageListValueMicroUSD: 0,
      calls: 0,
      unpriced: {
        calls: 0,
        byReason: {
          'no-plan-set': 0,
          'no-price': 0,
          'tokens-incomplete': 0,
          'sign-in-unreadable': 0,
        },
      },
    },
    plans: [],
    byKind: [],
    byProject: [],
    byModel: [],
    overTime: [],
    providerBilling,
  }
}
