import { ScrollView, View } from 'react-native'

import { CliConfigsProvider } from '../../src/headless/contexts/CliConfigsContext'
import CredentialCaptureCard from '../../src/native/compound/chat/CredentialCaptureCard'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  BILLING_KEY_CAPTURE,
  BILLING_KEY_CAPTURE_STATES,
  BILLING_KEY_TYPED,
  refuseBillingKey,
  type BillingKeyCaptureState,
} from '../scenes/billingKeyCaptureFixtures'
import { Acted, OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const never = () => new Promise<void>(() => {})

function Card({ state }: { state: BillingKeyCaptureState }) {
  const { theme } = useNativeTheme()
  const card = (
    <CredentialCaptureCard
      capture={BILLING_KEY_CAPTURE}
      onSubmit={state.refused ? refuseBillingKey : never}
      onCancel={never}
      {...(state.refused ? { initialValues: BILLING_KEY_TYPED } : {})}
    />
  )
  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.surface.base }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 16 }}>
        <OnFixtures>
          <CliConfigsProvider>
            {state.refused ? <Acted steps={[{ press: 'Save' }]}>{card}</Acted> : card}
          </CliConfigsProvider>
        </OnFixtures>
      </View>
    </ScrollView>
  )
}

/** The billing-key capture card on mobile, one view per state of the web scene. */
export const BILLING_KEY_CAPTURE_VIEWS: readonly NativeView[] = BILLING_KEY_CAPTURE_STATES.map(
  (state) => ({
    id: `billing-key-capture-${state.id}`,
    title: `Billing key capture: ${state.title}`,
    render: () => <Card state={state} />,
  }),
)
