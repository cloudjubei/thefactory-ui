import type {
  UsageBucket,
  UsageRange,
  UsageScope,
  UsageScopeView,
} from '../../headless/api/generated/types.gen'
import { FAKE_AT } from './stamps'

const FAKE_DAY = FAKE_AT.slice(0, 10)
const BUCKETS: Record<UsageRange, UsageBucket> = {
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

/** A usage view with no calls, for the scope and range asked. */
export function fakeUsageView(scope: string | null, range: string | null): UsageScopeView {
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
  }
}
