import { ScrollView, Text, View } from 'react-native'
import { TRY_IT_TEXT } from 'thefactory-ui/headless'
import TryItTab from '../../src/native/compound/chat/signoff/TryItTab'
import CheckChip from '../../src/native/compound/chips/CheckChip'
import { DesignHostProvider } from '../../src/native/compound/design/DesignHostContext'
import type { DesignHost } from '../../src/native/compound/design/designNativeTypes'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { OnFixtures } from '../scenes/onFixtures'
import {
  TRY_IT_PROJECT,
  TRY_IT_ROUTES,
  tryItFixtureView,
  type TryItCase,
} from '../scenes/tryItFixtures'
import type { NativeView } from './views'

/** The app's page view, as a browser draws it: a frame that may run scripts and nothing more. */
const PAGE_HOST: DesignHost = {
  renderPage: (uri) => (
    <iframe
      title="Page to try"
      src={uri}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      style={{ width: '100%', height: '100%', border: 0, background: 'white' }}
    />
  ),
}

const CASES: Record<string, TryItCase> = {
  loaded: 'loaded',
  several: 'several',
  failed: 'failed',
  unchecked: 'unchecked',
}

/** The sign-off's evidence card on a phone: its chips, and the Try it tab open under them. */
function Signoff({ which }: { which: TryItCase }) {
  const { theme } = useNativeTheme()
  const view = tryItFixtureView(which)
  const chip = (id: 'tests' | 'build' | 'walkthrough' | 'report', label: string) => (
    <CheckChip key={id} row={{ id, label, state: 'passed' }} />
  )
  return (
    <ScrollView style={{ backgroundColor: theme.surface.base }}>
      <View style={{ padding: 12, width: 390, maxWidth: '100%', gap: 10 }}>
        <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
          <Text style={{ fontWeight: '700', color: theme.text.primary }}>Sign-off</Text> · Hot-seat
          play · story run
        </Text>
        <View
          style={{
            overflow: 'hidden',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.raised,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 8,
              padding: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.border.subtle,
            }}
          >
            {chip('tests', 'Tests')}
            {chip('build', 'Checks')}
            {chip('walkthrough', 'Walkthrough')}
            <CheckChip
              row={{ id: 'try-it', label: TRY_IT_TEXT.label, state: view.state }}
              selected
            />
            {chip('report', 'Report')}
          </View>
          <View style={{ padding: 12 }}>
            <TryItTab projectId={TRY_IT_PROJECT} view={view} />
          </View>
        </View>
      </View>
    </ScrollView>
  )
}

function TryItAtAddress({ address }: { address: URLSearchParams }) {
  const which: TryItCase =
    address.get('grant') === 'refused' ? 'refused' : (CASES[address.get('state') ?? ''] ?? 'loaded')
  const signoff = <Signoff which={which} />
  return (
    <OnFixtures routes={TRY_IT_ROUTES}>
      {address.get('host') === 'none' ? (
        signoff
      ) : (
        <DesignHostProvider value={PAGE_HOST}>{signoff}</DesignHostProvider>
      )}
    </OnFixtures>
  )
}

export const TRY_IT_VIEWS: readonly NativeView[] = [
  {
    id: 'try-it-tab',
    title:
      'Try it tab (?state=loaded|several|failed|unchecked, ?host=none, ?grant=refused, ?theme=dark)',
    render: (address) => <TryItAtAddress address={address} />,
  },
]
