import { CliConfigForm } from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import {
  CLI_AGENT_CARDS_NOW,
  CLI_AGENT_CARDS_PHONE_STATES,
  CLI_AGENT_CARDS_STATES,
  CLI_AGENT_CARDS_TODAY,
  type CliAgentCardsState,
} from './cliAgentCardsFixtures'
import { CliAgentCardsLive } from './cliAgentCardsLive'

const noop = () => {}

function Settings({ state }: { state: CliAgentCardsState }) {
  return (
    <CliAgentCardsLive state={state}>
      <div className={state.phoneWidth ? 'w-[390px] max-w-full p-4' : 'w-full max-w-[1000px]'}>
        <CliConfigForm
          planWindowNow={CLI_AGENT_CARDS_NOW}
          today={CLI_AGENT_CARDS_TODAY}
          buildNow={CLI_AGENT_CARDS_NOW}
          onOpenProviderBilling={noop}
        />
      </div>
    </CliAgentCardsLive>
  )
}

export const CLI_AGENT_CARDS_SCENES: Scene[] = [
  {
    id: 'cli-agent-cards',
    title: 'Collapsed CLI agent cards',
    component: 'CliConfigForm',
    group: 'Settings',
    wide: true,
    description:
      'Settings → LLMs → CLI agents: each CLI’s card is collapsed until its chevron, name or the free space of its header is pressed. Decided 2026-12-24: option B of the Collapsed CLI agent cards board, Header + logins. The header stays as it was with a chevron at its end; under it a collapsed card has one short line per login: its name, Default when the CLI has more than one login, whether it is signed in with Re-authenticate beside it when it is not, its plan windows and its plan. Updating, Re-authenticate and Enable work without opening the card, and nothing opens a card by itself. A running build shows its time, a failed or refused one says Update failed with why as its hover text, a finished one says Updated to its version; the opened card says each in full instead. Which cards are open is remembered per CLI on the device. In a narrow list the chevron stays beside the name, the buttons go to a row below, and every button is 44 px high; the phone app’s card is the same. Fixed made-up data and clocks.',
    states: [...CLI_AGENT_CARDS_STATES, ...CLI_AGENT_CARDS_PHONE_STATES].map((state) => ({
      id: state.id,
      title: state.title,
      description: state.description,
      render: () => <Settings key={state.id} state={state} />,
    })),
  },
]
