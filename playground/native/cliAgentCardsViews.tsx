import { View } from 'react-native'
import CliConfigForm from '../../src/native/compound/settings/CliConfigForm'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  CLI_AGENT_CARDS_NOW,
  CLI_AGENT_CARDS_STATES,
  CLI_AGENT_CARDS_TODAY,
} from '../scenes/cliAgentCardsFixtures'
import { CliAgentCardsLive } from '../scenes/cliAgentCardsLive'
import type { NativeView } from './views'

const noop = () => {}

function Phone() {
  const { theme } = useNativeTheme()
  return (
    <View style={{ flex: 1, backgroundColor: theme.surface.base }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 16 }}>
        <CliConfigForm
          planWindowNow={CLI_AGENT_CARDS_NOW}
          today={CLI_AGENT_CARDS_TODAY}
          buildNow={CLI_AGENT_CARDS_NOW}
          onOpenProviderBilling={noop}
        />
      </View>
    </View>
  )
}

/** The collapsed CLI agent cards on a phone, by the web scene's state ids: `?state=<id>`. */
export const CLI_AGENT_CARDS_VIEWS: NativeView[] = [
  {
    id: 'cli-agent-cards',
    title: 'Collapsed CLI agent cards',
    render: (address) => {
      const asked = address.get('state')
      const state =
        CLI_AGENT_CARDS_STATES.find((item) => item.id === asked) ?? CLI_AGENT_CARDS_STATES[0]!
      return (
        <CliAgentCardsLive key={state.id} state={state}>
          <Phone />
        </CliAgentCardsLive>
      )
    },
  },
]
