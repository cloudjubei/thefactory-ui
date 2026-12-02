import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import ProviderSignInRow from '../../src/native/compound/settings/ProviderSignInRow'
import {
  AWS_SIGN_IN_STANDINGS,
  OnAwsSignIn,
  type AwsSignInStanding,
} from '../scenes/awsSignInFixtures'
import type { NativeView } from './views'

const standingOf = (state: string | null): AwsSignInStanding =>
  AWS_SIGN_IN_STANDINGS.find((standing) => standing === state) ?? 'not-connected'

function List({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        overflow: 'hidden',
        borderRadius: 6,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      {children}
    </View>
  )
}

/**
 * The AWS row of the phone's connections list in the states the web scene
 * shows: `?view=aws-sign-in&state=not-connected|signed-in|session-ended`.
 */
export const AWS_SIGN_IN_VIEWS: NativeView[] = [
  {
    id: 'aws-sign-in',
    title: 'AWS sign-in',
    render: (address) => (
      <OnAwsSignIn standing={standingOf(address.get('state'))}>
        <View style={{ width: 390, maxWidth: '100%', padding: 16 }}>
          <List>
            <ProviderSignInRow provider="aws" />
          </List>
        </View>
      </OnAwsSignIn>
    ),
  },
]
