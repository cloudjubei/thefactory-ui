import type { GetProviderConnectionResponse } from '../api/generated'

/** A provider a person signs in to as themselves, held as one connection. */
export type ProviderSignInSpec = {
  /** The connection's name, and what its row is called. */
  name: string
  /** The button that signs in. */
  action: string
}

/** What a sign-in reads of a stored connection. */
export type ProviderSignInConnection = Pick<
  GetProviderConnectionResponse,
  'id' | 'provider' | 'username' | 'signInEndsAt' | 'config' | 'updatedAt'
>

/** Who an AWS sign-in is: the user or role's name, and its account. */
export type AwsIdentity = { name: string; account: string }

/** Where a provider's sign-in stands, with the line its row shows. */
export type ProviderSignInView =
  | { kind: 'signed-out'; line: string }
  | { kind: 'signed-in'; connectionId: string; line: string }
  | { kind: 'ended'; connectionId: string; line: string }
