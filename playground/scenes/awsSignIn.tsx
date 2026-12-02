import { ProviderConnectionsSettings } from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import { OnAwsSignIn, type AwsSignInStanding } from './awsSignInFixtures'

function Connections({ standing }: { standing: AwsSignInStanding }) {
  return (
    <OnAwsSignIn standing={standing}>
      <div className="w-[860px] max-w-full p-4">
        <ProviderConnectionsSettings />
      </div>
    </OnAwsSignIn>
  )
}

export const AWS_SIGN_IN_SCENES: Scene[] = [
  {
    id: 'aws-sign-in',
    title: 'AWS sign-in',
    component: 'ProviderConnectionsSettings · ProviderSignInRow',
    group: 'Settings',
    description:
      'AWS is one more connection in the list, signed in to as the person through the same in-app sign-in as GitHub, Jira and Slack: its page opens in the device’s own browser, with a code from AWS as the way on a phone or another computer. The row says who is signed in and when the session ends; once it ended, Sign in to AWS signs the same connection in again. Sign out asks first. The same on web, desktop and phone.',
    states: [
      {
        id: 'not-connected',
        title: 'Not signed in',
        description: 'No AWS connection yet: Sign in to AWS.',
        render: () => <Connections standing="not-connected" />,
      },
      {
        id: 'signed-in',
        title: 'Signed in',
        description: 'Who is signed in, read from the session’s ARN, and when the session ends.',
        render: () => <Connections standing="signed-in" />,
      },
      {
        id: 'session-ended',
        title: 'Session ended',
        description:
          'The 12-hour session is over: Sign in to AWS renews this connection in place; Sign out removes it.',
        render: () => <Connections standing="session-ended" />,
      },
    ],
  },
]
