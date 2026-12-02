import type { ReactNode } from 'react'
import { ProviderConnectionsProvider } from 'thefactory-ui/headless'
import type { GetProviderConnectionResponse } from 'thefactory-ui/headless/api'
import {
  FAKE_AWS_CONNECTION,
  FAKE_AWS_ENDED_CONNECTION,
} from '../../src/fakeBackend/fixtures/providerSignIns'
import { FAKE_TICKET_CONNECTION } from '../../src/fakeBackend/fixtures/ticketConnections'
import { OnFixtures, type FixtureRoutes } from './onFixtures'

/** Where the person's AWS sign-in stands in a state. */
export type AwsSignInStanding = 'not-connected' | 'signed-in' | 'session-ended'

const AWS_CONNECTIONS: Record<AwsSignInStanding, GetProviderConnectionResponse[]> = {
  'not-connected': [],
  'signed-in': [FAKE_AWS_CONNECTION],
  'session-ended': [FAKE_AWS_ENDED_CONNECTION],
}

export const AWS_SIGN_IN_STANDINGS: readonly AwsSignInStanding[] = [
  'not-connected',
  'signed-in',
  'session-ended',
]

function routesFor(standing: AwsSignInStanding): FixtureRoutes {
  return {
    '/api/v1/provider-connections': () => [FAKE_TICKET_CONNECTION, ...AWS_CONNECTIONS[standing]],
    '/api/v1/provider-connections/new-items': () => [],
    '/api/v1/provider-connections/oauth/setup': () => ({
      github: false,
      jira: false,
      slack: false,
      aws: true,
    }),
  }
}

/** The connections as the backend holds them with AWS `standing`, the AWS sign-in set up. */
export function OnAwsSignIn({
  standing,
  children,
}: {
  standing: AwsSignInStanding
  children: ReactNode
}) {
  return (
    <OnFixtures routes={routesFor(standing)}>
      <ProviderConnectionsProvider>{children}</ProviderConnectionsProvider>
    </OnFixtures>
  )
}
