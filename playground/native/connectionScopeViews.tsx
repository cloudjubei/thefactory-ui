import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import {
  USED_BY_DEFAULT_LAYOUT,
  USED_BY_LAYOUTS,
  type ProviderConnectionScope,
  type UsedByLayout,
} from 'thefactory-ui/headless'
import ConnectionUsedByEditor from '../../src/native/compound/settings/ConnectionUsedByEditor'
import ProviderConnectionsSettings from '../../src/native/compound/settings/ProviderConnectionsSettings'
import GroupTicketSettings from '../../src/native/compound/projects/GroupTicketSettings'
import ProjectTicketSettings from '../../src/native/compound/projects/ProjectTicketSettings'
import {
  OnConnectionScope,
  OSC_BOUND_TO_AZURE,
  PERSONAL_GITHUB,
  SCOPE_NAMES,
  SCOPED_CONNECTIONS,
} from '../scenes/connectionScopeFixtures'
import type { NativeView } from './views'

const noop = () => {}

const USED_BY_SCOPES: Record<string, ProviderConnectionScope | undefined> = {
  everywhere: undefined,
  chosen: { groupIds: ['osc'], projectIds: ['covision-android'] },
  nowhere: {},
}

function Phone({ children }: { children: ReactNode }) {
  return (
    <ScrollView>
      <View style={{ width: 390, maxWidth: '100%', padding: 16, gap: 32 }}>{children}</View>
    </ScrollView>
  )
}

const layoutOf = (value: string | null): UsedByLayout =>
  USED_BY_LAYOUTS.find((layout) => layout === value) ?? USED_BY_DEFAULT_LAYOUT

/**
 * The phone's peers of the web connection-scope scenes:
 * `?view=connection-scope-settings&state=as-held|with-everywhere`,
 * `?view=connection-used-by-editor&state=everywhere|chosen|nowhere&layout=pills|list`,
 * `?view=connection-scope-owner-settings&state=covision-group|covision-android-project|bound-not-used-here`.
 */
export const CONNECTION_SCOPE_VIEWS: NativeView[] = [
  {
    id: 'connection-scope-settings',
    title: 'Connections by who uses them',
    render: (address) => (
      <OnConnectionScope
        connections={
          address.get('state') === 'with-everywhere'
            ? [PERSONAL_GITHUB, ...SCOPED_CONNECTIONS]
            : SCOPED_CONNECTIONS
        }
      >
        <Phone>
          <ProviderConnectionsSettings />
        </Phone>
      </OnConnectionScope>
    ),
  },
  {
    id: 'connection-used-by-editor',
    title: 'Used by',
    render: (address) => (
      <Phone>
        <ConnectionUsedByEditor
          scope={USED_BY_SCOPES[address.get('state') ?? 'everywhere']}
          names={SCOPE_NAMES}
          layout={layoutOf(address.get('layout'))}
          onSave={noop}
          onCancel={noop}
        />
      </Phone>
    ),
  },
  {
    id: 'connection-scope-owner-settings',
    title: 'Connections in a group’s or project’s settings',
    render: (address) => {
      const state = address.get('state') ?? 'covision-group'
      return (
        <OnConnectionScope
          {...(state === 'bound-not-used-here' ? { groups: OSC_BOUND_TO_AZURE } : {})}
        >
          <Phone>
            {state === 'covision-android-project' ? (
              <ProjectTicketSettings projectId="covision-android" />
            ) : (
              <GroupTicketSettings groupId={state === 'bound-not-used-here' ? 'osc' : 'covision'} />
            )}
          </Phone>
        </OnConnectionScope>
      )
    },
  },
]
