import type { CredentialCapture } from '../../src/headless/utils/credentialCaptureTypes'

/** The agent asks for Cursor's billing key, from a chat, to read what the team was billed. */
export const BILLING_KEY_CAPTURE: CredentialCapture = {
  id: 'cap-billing',
  purpose: 'Read what Cursor billed the team this month',
  provider: 'billing-key',
  preset: 'cursor',
  status: 'requested',
  requestedAt: '2026-12-22T09:00:00.000Z',
}

/** The backend's refusal of a key Cursor rejects, word for word (422 `{ error }`). */
export const BILLING_KEY_REFUSAL =
  'Cursor refused this key: it may be revoked or not an admin key. Nothing was saved.'

/** A save answered as the backend answers a key the provider rejects. */
export const refuseBillingKey = (): Promise<void> =>
  Promise.reject(
    Object.assign(new Error('Request failed with status code 422'), {
      isAxiosError: true,
      response: { status: 422, data: { error: BILLING_KEY_REFUSAL } },
    }),
  )

/** One fixed state of the billing-key capture card. */
export type BillingKeyCaptureState = {
  id: string
  title: string
  description: string
  /** Saved as the state opens, with this key in the field, and refused. */
  refused?: boolean
}

export const BILLING_KEY_CAPTURE_STATES: readonly BillingKeyCaptureState[] = [
  {
    id: 'open',
    title: 'Asked for',
    description:
      'requestProviderBillingKey opens the generic capture form: the provider the agent named, the key masked, and where Cursor’s admin key comes from. The key goes to the store, never the chat.',
  },
  {
    id: 'refused',
    title: 'Key refused',
    description:
      'Cursor refused the key: the form stays open with the backend’s words, and nothing was saved.',
    refused: true,
  },
]

/** The key a refused state saves. */
export const BILLING_KEY_TYPED = { key: 'not-an-admin-key' }
