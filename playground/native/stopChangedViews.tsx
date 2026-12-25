import { ScrollView, View } from 'react-native'
import { FilesProvider } from 'thefactory-ui/headless'

import ProcessPipeline, { ParkBlock } from '../../src/native/compound/process/ProcessPipeline'
import UnsentStopWords from '../../src/native/compound/process/UnsentStopWords'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { ClickBeside } from '../scenes/clickOnce'
import { Acted, OnFixtures } from '../scenes/onFixtures'
import { TOO_LATE_RUN, TOO_LATE_STEPS, tooLateRoutes } from '../scenes/tooLateFixtures'
import {
  STOP_CHANGED_FEATURE,
  STOP_CHANGED_RUN,
  STOP_CHANGED_WORDS,
  stopChangedState,
  StopMoved,
  type StopChangedState,
} from '../scenes/stopChangedFixtures'
import type { NativeView } from './views'

const noop = () => {}
const handedOn = async () => true

function TooLate() {
  return (
    <OnFixtures routes={tooLateRoutes()}>
      <FilesProvider>
        <Acted steps={TOO_LATE_STEPS}>
          <View style={{ width: 390, maxWidth: '100%', height: '100%' }}>
            <ProcessPipeline runId={TOO_LATE_RUN.id} />
          </View>
        </Acted>
      </FilesProvider>
    </OnFixtures>
  )
}

function Changed({ state }: { state: StopChangedState }) {
  const { theme } = useNativeTheme()
  if (state === 'too-late') return <TooLate />
  const card = (
    <ParkBlock
      run={STOP_CHANGED_RUN}
      managerLine={undefined}
      onChoose={noop}
      onChangeProof={noop}
      onAnswerRequest={noop}
      onDelegate={handedOn}
      onDrill={noop}
    />
  )
  return (
    <OnFixtures>
      <FilesProvider>
        <StopMoved
          words={state === 'nothing-sent' ? '' : STOP_CHANGED_WORDS}
          feature={state === 'another-feature' ? STOP_CHANGED_FEATURE : undefined}
        >
          <ScrollView style={{ flex: 1, backgroundColor: theme.surface.base }}>
            <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>
              <UnsentStopWords />
              {state === 'next-note' ? (
                <ClickBeside answer="accept-with-follow-ups">{card}</ClickBeside>
              ) : (
                card
              )}
            </View>
          </ScrollView>
        </StopMoved>
      </FilesProvider>
    </OnFixtures>
  )
}

/** The web scene `stop-changed` on a phone: `?state=words-kept|next-note|nothing-sent|another-feature|too-late`. */
export const STOP_CHANGED_VIEWS: readonly NativeView[] = [
  {
    id: 'stop-changed',
    title: 'The stop changed under what was open',
    render: (address) => <Changed state={stopChangedState(address.get('state'))} />,
  },
]
