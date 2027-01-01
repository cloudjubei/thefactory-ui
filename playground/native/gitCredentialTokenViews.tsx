import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  GitCredentialsProvider,
  ProviderConnectionsProvider,
  useGitCredentials,
} from 'thefactory-ui/headless'
import { formatGitCredentialHost } from '../../src/headless/utils/gitCredentials'
import GitCredentialsForm from '../../src/native/compound/settings/GitCredentialsForm'
import GitCredentialSaveError from '../../src/native/compound/settings/GitCredentialSaveError'
import GitCredentialTokenLines from '../../src/native/compound/settings/GitCredentialTokenLines'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  OWN_TOKEN,
  VIA_CONNECTION,
  credentialTokenRoutes,
  type CredentialConnectionCase,
} from '../scenes/gitCredentialTokenFixtures'
import {
  RenameOnce,
  credentialSaveRoutes,
  type CredentialSaveCase,
} from '../scenes/gitCredentialSaveFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}
const saved = async () => VIA_CONNECTION

function Row({ credential }: { credential: typeof VIA_CONNECTION }) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ paddingHorizontal: 14, paddingVertical: 12, gap: 2 }}>
      <Text style={{ fontSize: 15, fontWeight: '500', color: theme.text.primary }}>
        {credential.name}
      </Text>
      <Text style={{ fontSize: 13, color: theme.text.secondary }}>
        {formatGitCredentialHost(credential.host)}
      </Text>
      <GitCredentialTokenLines credential={credential} />
    </View>
  )
}

function Board({ which }: { which: CredentialConnectionCase }) {
  const { theme } = useNativeTheme()
  const [routes] = useState(() => credentialTokenRoutes(which))
  const viaConnection = { ...VIA_CONNECTION, hasToken: which === 'works' }
  return (
    <OnFixtures routes={routes}>
      <GitCredentialsProvider>
        <ProviderConnectionsProvider>
          <ScrollView style={{ width: 390, maxWidth: '100%' }}>
            <View style={{ padding: 12, gap: 16 }}>
              <View
                style={{
                  borderWidth: 1,
                  borderColor: theme.border.subtle,
                  borderRadius: 10,
                  backgroundColor: theme.surface.raised,
                }}
              >
                <Row credential={viaConnection} />
                <View style={{ borderTopWidth: 1, borderTopColor: theme.border.subtle }}>
                  <Row credential={OWN_TOKEN} />
                </View>
              </View>
              <GitCredentialsForm
                mode={{ kind: 'edit', credentials: viaConnection, onSubmit: saved }}
                onCancel={noop}
              />
            </View>
          </ScrollView>
        </ProviderConnectionsProvider>
      </GitCredentialsProvider>
    </OnFixtures>
  )
}

function Listed() {
  const { theme } = useNativeTheme()
  const { credentials } = useGitCredentials()
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: 10,
        backgroundColor: theme.surface.raised,
      }}
    >
      {credentials.map((credential, index) => (
        <View
          key={credential.id}
          style={index > 0 ? { borderTopWidth: 1, borderTopColor: theme.border.subtle } : {}}
        >
          <Row credential={credential} />
        </View>
      ))}
    </View>
  )
}

function SaveBoard({ which }: { which: CredentialSaveCase }) {
  const [routes] = useState(() => credentialSaveRoutes(which))
  return (
    <OnFixtures routes={routes}>
      <GitCredentialsProvider>
        <ProviderConnectionsProvider>
          <RenameOnce />
          <ScrollView style={{ width: 390, maxWidth: '100%' }}>
            <View style={{ padding: 12 }}>
              <Listed />
              <GitCredentialSaveError />
            </View>
          </ScrollView>
        </ProviderConnectionsProvider>
      </GitCredentialsProvider>
    </OnFixtures>
  )
}

/**
 * A git credential's token from a connection, on a phone: the credential's
 * row lines and its form. `?state=works` takes it from Shop Azure DevOps;
 * `gone` and `no-token` say why pushes fail, on the row and under the field;
 * `saving` shows a save at once, `not-saved` puts it back with a short line and Try again.
 */
export const GIT_CREDENTIAL_TOKEN_VIEWS: NativeView[] = [
  {
    id: 'git-credential-token',
    title: 'Settings › Git Credentials › Token',
    render: (address) => {
      const state = address.get('state')
      if (state === 'saving' || state === 'not-saved')
        return <SaveBoard key={state} which={state} />
      const which: CredentialConnectionCase =
        state === 'gone' || state === 'no-token' ? state : 'works'
      return <Board key={which} which={which} />
    },
  },
]
