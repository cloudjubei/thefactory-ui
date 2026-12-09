import type { NpmConnectionCheck } from 'thefactory-tools/types'
import { checkProviderConnection as checkProviderConnectionCall } from './generated/sdk.gen'

/** Check a stored npm connection against its registry. */
export async function checkProviderConnection(id: string): Promise<NpmConnectionCheck> {
  const { data } = await checkProviderConnectionCall({ path: { id }, throwOnError: true })
  return data
}
