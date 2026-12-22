import { CliConfigsProvider } from 'thefactory-ui/headless'
import CredentialCaptureCard from '../../src/web/compound/chat/CredentialCaptureCard'
import type { Scene } from '../showcase/types'
import { Dock } from './askRows'
import {
  BILLING_KEY_CAPTURE,
  BILLING_KEY_CAPTURE_STATES,
  BILLING_KEY_TYPED,
  refuseBillingKey,
  type BillingKeyCaptureState,
} from './billingKeyCaptureFixtures'
import { Acted, OnFixtures } from './onFixtures'

const never = () => new Promise<void>(() => {})

function Card({ state }: { state: BillingKeyCaptureState }) {
  const card = (
    <Dock>
      <CredentialCaptureCard
        capture={BILLING_KEY_CAPTURE}
        onSubmit={state.refused ? refuseBillingKey : never}
        onCancel={never}
        {...(state.refused ? { initialValues: BILLING_KEY_TYPED } : {})}
      />
    </Dock>
  )
  return (
    <OnFixtures>
      <CliConfigsProvider>
        {state.refused ? <Acted steps={[{ press: 'Save' }]}>{card}</Acted> : card}
      </CliConfigsProvider>
    </OnFixtures>
  )
}

export const BILLING_KEY_CAPTURE_SCENES: Scene[] = [
  {
    id: 'billing-key-capture',
    title: 'Billing key asked for in chat',
    component: 'CredentialCaptureCard',
    group: 'Chat',
    description:
      'An agent adds a provider billing (admin) key the way Usage’s Provider billing does, through the capture form: the person pastes it, the agent only hears the outcome.',
    states: BILLING_KEY_CAPTURE_STATES.map((state) => ({
      id: state.id,
      title: state.title,
      description: state.description,
      render: () => <Card state={state} />,
    })),
  },
]
