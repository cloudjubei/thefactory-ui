import type {
  AddProviderBillingKeyData,
  AddProviderBillingKeyResponse,
  BillingKeyProvider,
  GetUsageViewResponse,
  ListProviderBillingKeysResponse,
} from '../headless/api/generated/types.gen'
import type { FakeBackendSocket } from './FakeBackendSocket'
import {
  FAKE_PROVIDER_BILLING_ACCEPTED_PREFIX,
  FAKE_PROVIDER_BILLING_REFUSED,
  FAKE_USAGE_UPDATED_EVENT,
} from './fakeBackendConstants'
import { FAKE_PROVIDER_BILLING_ACCOUNTS } from './fixtures/usage'

type KeyView = ListProviderBillingKeysResponse[number]
type UsageRow = GetUsageViewResponse['providerBilling'][number]
type Refuse = (status: 409 | 422, message: string) => never
type Missing = (message: string) => never

const NAMES: Record<BillingKeyProvider, string> = {
  cursor: 'Cursor',
  anthropic: 'Anthropic',
  openai: 'OpenAI',
}

/**
 * The fake's provider admin keys, one per provider account, as the backend
 * keeps them: a key the fake accepts (`fake-admin-…`) is saved and
 * pulled at once, any other refused with 422 and nothing saved, the same key
 * again refused with 409; pull stamps
 * the pull, remove drops the key. Each change broadcasts
 * `usage:summaries-updated`, after which Usage reads its provider rows again.
 * One per route table, so each fake server starts with no keys.
 */
export class FakeProviderBillingKeys {
  private readonly _keys = new Map<BillingKeyProvider, KeyView>()
  private readonly _secrets = new Map<BillingKeyProvider, string>()
  private readonly _socket: FakeBackendSocket
  private readonly _now: () => number

  constructor(socket: FakeBackendSocket, now: () => number = Date.now) {
    this._socket = socket
    this._now = now
  }

  list(): KeyView[] {
    return [...this._keys.values()]
  }

  add(body: AddProviderBillingKeyData['body'], refuse: Refuse): AddProviderBillingKeyResponse {
    if (!body.key.startsWith(FAKE_PROVIDER_BILLING_ACCEPTED_PREFIX)) {
      return refuse(422, FAKE_PROVIDER_BILLING_REFUSED.notAnAdminKey(NAMES[body.provider]))
    }
    if (this._secrets.get(body.provider) === body.key) {
      return refuse(409, FAKE_PROVIDER_BILLING_REFUSED.alreadySaved)
    }
    const at = new Date(this._now()).toISOString()
    const key: KeyView = {
      id: `key-${body.provider}`,
      provider: body.provider,
      state: 'saved',
      pulledAt: at,
      savedAt: at,
    }
    this._keys.set(body.provider, key)
    this._secrets.set(body.provider, body.key)
    this._changed()
    return key
  }

  pull(id: string, missing: Missing): KeyView {
    const key = this._byId(id, missing)
    const pulled = { ...key, pulledAt: new Date(this._now()).toISOString() }
    this._keys.set(key.provider, pulled)
    this._changed()
    return pulled
  }

  remove(id: string, missing: Missing): void {
    const { provider } = this._byId(id, missing)
    this._keys.delete(provider)
    this._secrets.delete(provider)
    this._changed()
  }

  /** Usage's provider rows: each account with something to cover, with its key or none. */
  rows(): UsageRow[] {
    return FAKE_PROVIDER_BILLING_ACCOUNTS.map((account) => {
      const key = this._keys.get(account.provider)
      if (!key) return { ...account.counted, id: `none:${account.provider}`, state: 'none' }
      return {
        ...account.counted,
        ...account.pulled,
        id: key.id,
        state: key.state,
        ...(key.pulledAt ? { pulledAt: key.pulledAt } : {}),
      }
    })
  }

  private _byId(id: string, missing: Missing): KeyView {
    const key = [...this._keys.values()].find((k) => k.id === id)
    return key ?? missing(FAKE_PROVIDER_BILLING_REFUSED.noKey(id))
  }

  private _changed(): void {
    this._socket.emit(FAKE_USAGE_UPDATED_EVENT, {})
  }
}
