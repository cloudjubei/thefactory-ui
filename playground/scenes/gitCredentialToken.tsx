import { useState } from 'react'
import { GitCredentialsProvider, ProviderConnectionsProvider } from 'thefactory-ui/headless'
import { GitCredentialsForm, GitCredentialsSettings } from 'thefactory-ui/web'
import {
  CREDENTIAL_CONNECTION_CASES,
  CREDENTIAL_CONNECTION_LABELS,
  VIA_CONNECTION,
  credentialTokenRoutes,
  type CredentialConnectionCase,
} from './gitCredentialTokenFixtures'
import {
  RenameOnce,
  credentialSaveRoutes,
  type CredentialSaveCase,
} from './gitCredentialSaveFixtures'
import { OnFixtures } from './onFixtures'
import type { Scene } from '../showcase/types'

const noop = () => {}
const saved = async () => VIA_CONNECTION

function SaveBoard({ which }: { which: CredentialSaveCase }) {
  const [routes] = useState(() => credentialSaveRoutes(which))
  return (
    <OnFixtures routes={routes}>
      <GitCredentialsProvider>
        <ProviderConnectionsProvider>
          <RenameOnce />
          <div className="flex w-[760px] max-w-full flex-col gap-6 p-4">
            <GitCredentialsSettings />
          </div>
        </ProviderConnectionsProvider>
      </GitCredentialsProvider>
    </OnFixtures>
  )
}

function Board({ which, editing }: { which: CredentialConnectionCase; editing: boolean }) {
  const [routes] = useState(() => credentialTokenRoutes(which))
  return (
    <OnFixtures routes={routes}>
      <GitCredentialsProvider>
        <ProviderConnectionsProvider>
          <div className="flex w-[760px] max-w-full flex-col gap-6 p-4">
            <GitCredentialsSettings />
            {editing ? (
              <div className="w-[520px] max-w-full rounded-xl border border-(--border-subtle) p-4">
                <GitCredentialsForm
                  mode={{
                    kind: 'edit',
                    credentials: { ...VIA_CONNECTION, hasToken: which === 'works' },
                    onSubmit: saved,
                  }}
                  onCancel={noop}
                />
              </div>
            ) : null}
          </div>
        </ProviderConnectionsProvider>
      </GitCredentialsProvider>
    </OnFixtures>
  )
}

export const GIT_CREDENTIAL_TOKEN_SCENES: Scene[] = [
  {
    id: 'git-credential-token',
    title: 'Settings › Git Credentials › Token',
    component: 'GitCredentialTokenField',
    group: 'Settings',
    description:
      'A git credential takes its token from its own box or from one of the person’s connections. The form’s Token field has two choices, Own token or Connection; Connection swaps the token box for a connection picker, and switching back to Own token brings the box back empty, with Save waiting for it. The row says where its token comes from, and when the connection is gone or holds no token, why pushes with it fail, with Edit. ShopCredentials takes its token from Shop Azure DevOps; GitHub personal holds its own.',
    states: [
      {
        id: 'works',
        title: 'Connection works',
        description: 'The row says Token from Shop Azure DevOps; the form has Connection picked.',
        render: () => <Board which="works" editing />,
      },
      {
        id: 'gone',
        title: 'Connection gone',
        description:
          'The connection was removed: the row says pushes fail, with Edit; the field says to pick another or use your own token, and Save waits.',
        render: () => <Board which="gone" editing />,
      },
      {
        id: 'no-token',
        title: 'Connection has no token',
        description:
          'Shop Azure DevOps holds no token: the row says pushes fail, with Edit; the field says to add one on the connection or use your own, and Save waits.',
        render: () => <Board which="no-token" editing />,
      },
      {
        id: 'saving',
        title: 'Saved at once',
        description:
          'Save closes the form at once and the row shows the edit while the backend saves it: ShopCredentials renamed Shop work.',
        render: () => <SaveBoard which="saving" />,
      },
      {
        id: 'not-saved',
        title: 'Not saved',
        description:
          'The backend refused the save: the row is put back as it was, with a short line saying it was not saved and Try again.',
        render: () => <SaveBoard which="not-saved" />,
      },
      {
        id: 'list',
        title: 'The list',
        description: 'The credentials as listed, no form open.',
        render: () => <Board which="works" editing={false} />,
      },
    ],
    controls: [
      {
        id: 'connection',
        label: 'Connection',
        kind: 'choice',
        options: CREDENTIAL_CONNECTION_CASES.map((id) => ({
          id,
          label: CREDENTIAL_CONNECTION_LABELS[id],
        })),
        default: 'works',
      },
    ],
    play: (values) => {
      const which = (values.connection ?? 'works') as CredentialConnectionCase
      return <Board key={which} which={which} editing />
    },
  },
]
