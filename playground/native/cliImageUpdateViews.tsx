import { ScrollView, View } from 'react-native'
import { CliConfigsProvider } from '../../src/headless/contexts/CliConfigsContext'
import CliConfigForm from '../../src/native/compound/settings/CliConfigForm'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  cliImageUpdateRoutes,
  type CliImageUpdateSceneState,
} from '../scenes/cliImageUpdateFixtures'
import { expandSteps } from '../scenes/cliAgentCardSteps'
import { CliImageUpdateLive } from '../scenes/cliImageUpdateLive'
import { Acted, OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const STATES: readonly CliImageUpdateSceneState[] = [
  'available',
  'starting',
  'building',
  'succeeded',
  'failed',
  'start-failed',
]

const OPENED = expandSteps(['Claude Code', 'Cursor Agent'])

function Phone({ state }: { state: CliImageUpdateSceneState }) {
  const { theme } = useNativeTheme()
  const form = (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.surface.base }}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
        <CliConfigForm />
      </View>
    </ScrollView>
  )
  const body = (
    <CliConfigsProvider>
      <Acted steps={state === 'start-failed' ? [...OPENED, { press: 'Update to 1.1.0' }] : OPENED}>
        {form}
      </Acted>
    </CliConfigsProvider>
  )
  if (state === 'available') {
    return <CliImageUpdateLive key={state}>{body}</CliImageUpdateLive>
  }
  return (
    <OnFixtures key={state} routes={cliImageUpdateRoutes(state)}>
      {body}
    </OnFixtures>
  )
}

function CliImageUpdate({ address }: { address: URLSearchParams }) {
  const asked = address.get('state') ?? 'available'
  const state = STATES.includes(asked as CliImageUpdateSceneState)
    ? (asked as CliImageUpdateSceneState)
    : 'available'
  return <Phone state={state} />
}

export const CLI_IMAGE_UPDATE_VIEWS: NativeView[] = [
  {
    id: 'cli-image-update',
    title: 'Update a CLI sandbox image',
    render: (address) => <CliImageUpdate address={address} />,
  },
]
