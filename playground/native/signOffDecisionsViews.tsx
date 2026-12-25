import { ScrollView, View } from 'react-native'
import { FilesProvider } from 'thefactory-ui/headless'

import SignoffRecord from '../../src/native/compound/process/pipeline/SignoffRecord'
import { ParkBlock } from '../../src/native/compound/process/ProcessPipeline'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { ClickBeside } from '../scenes/clickOnce'
import {
  INTEGRATION_FAILED_OTHERWISE_RUN,
  INTEGRATION_STOPPED_RUN,
  INTEGRATION_WAITING_ON_CHECKOUT_RUN,
} from '../scenes/integrationStopFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import {
  SIGN_OFF_DECISIONS_RUN,
  SIGN_OFF_DECISIONS_STATE,
} from '../scenes/signOffDecisionsFixtures'
import type { ReactNode } from 'react'
import type { NativeView } from './views'

const noop = () => {}
const handedOn = async () => true

function Phone({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <OnFixtures>
      <FilesProvider>
        <ScrollView style={{ flex: 1, backgroundColor: theme.surface.base }}>
          <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>{children}</View>
        </ScrollView>
      </FilesProvider>
    </OnFixtures>
  )
}

function NotBroughtIn({ state }: { state: string }) {
  const run =
    state === 'uncommitted-in-the-way'
      ? INTEGRATION_STOPPED_RUN
      : state === 'waiting-on-checkout'
        ? INTEGRATION_WAITING_ON_CHECKOUT_RUN
        : INTEGRATION_FAILED_OTHERWISE_RUN
  const card = (
    <ParkBlock
      run={run}
      managerLine={undefined}
      onChoose={noop}
      onChangeProof={noop}
      onAnswerRequest={noop}
      onDelegate={handedOn}
      onDrill={noop}
    />
  )
  return <Phone>{state === 'note' ? <ClickBeside answer="retry">{card}</ClickBeside> : card}</Phone>
}

/**
 * On a phone: the web scene `sign-off-decisions`, and `integration-stop`
 * (`?state=failed-otherwise|uncommitted-in-the-way|waiting-on-checkout|note`).
 */
export const SIGN_OFF_DECISIONS_VIEWS: readonly NativeView[] = [
  {
    id: 'sign-off-decisions',
    title: 'A sign-off’s record: every answer with its words',
    render: () => (
      <Phone>
        <SignoffRecord
          run={SIGN_OFF_DECISIONS_RUN}
          state={SIGN_OFF_DECISIONS_STATE}
          onOpen={noop}
        />
      </Phone>
    ),
  },
  {
    id: 'integration-stop',
    title: 'Approved work that could not be brought in',
    render: (address) => <NotBroughtIn state={address.get('state') ?? 'failed-otherwise'} />,
  },
]
