import { FAKE_STAMP } from '../../src/fakeBackend/fixtures/stamps'
import type {
  RedactedGitCredentialEntry,
  RedactedProviderConnectionEntry,
} from '../../src/headless/api/generated/types.gen'
import type { FixtureRoutes } from './onFixtures'

/** How the connection a credential takes its token from stands, as the board's Connection choice says. */
export type CredentialConnectionCase = 'works' | 'gone' | 'no-token'

export const CREDENTIAL_CONNECTION_CASES: readonly CredentialConnectionCase[] = [
  'works',
  'gone',
  'no-token',
]

export const CREDENTIAL_CONNECTION_LABELS: Record<CredentialConnectionCase, string> = {
  works: 'Works',
  gone: 'Gone',
  'no-token': 'No token',
}

const AZURE_ID = 'conn-shop-azure'

const connection = (
  id: string,
  name: string,
  provider: string,
  hasToken: boolean,
): RedactedProviderConnectionEntry => ({
  id,
  name,
  provider,
  ...FAKE_STAMP,
  hasToken,
  hasRefreshToken: false,
})

/** The person's connections in each case: Shop Azure DevOps with its token, without one, or gone. */
export function credentialConnections(
  which: CredentialConnectionCase,
): RedactedProviderConnectionEntry[] {
  const github = connection('conn-shop-github', 'Shop GitHub', 'github', true)
  if (which === 'gone') return [github]
  return [connection(AZURE_ID, 'Shop Azure DevOps', 'azure-devops', which === 'works'), github]
}

/** A credential that takes its token from Shop Azure DevOps. */
export const VIA_CONNECTION: RedactedGitCredentialEntry = {
  id: 'git-shop',
  name: 'ShopCredentials',
  username: 'sam.lee',
  email: 'sam.lee@example.com',
  host: 'dev.azure.com',
  tokenConnectionId: AZURE_ID,
  ...FAKE_STAMP,
  hasToken: true,
  hasRefreshToken: false,
}

/** A credential that holds its own token. */
export const OWN_TOKEN: RedactedGitCredentialEntry = {
  id: 'git-personal',
  name: 'GitHub personal',
  username: 'sam-lee',
  email: 'sam.lee@example.com',
  host: 'github.com',
  ...FAKE_STAMP,
  hasToken: true,
  hasRefreshToken: false,
}

/** The reads a git credentials board makes in one case: the two credentials and the connections. */
export function credentialTokenRoutes(which: CredentialConnectionCase): FixtureRoutes {
  const viaConnection = { ...VIA_CONNECTION, hasToken: which === 'works' }
  return {
    '/api/v1/git-credentials': () => [viaConnection, OWN_TOKEN],
    '/api/v1/provider-connections': () => credentialConnections(which),
    '/api/v1/provider-connections/new-items': () => [],
  }
}
