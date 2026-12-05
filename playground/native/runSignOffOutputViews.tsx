import { View } from 'react-native'
import SignOffOutputPanel from '../../src/native/compound/process/signoff/SignOffOutputPanel'
import {
  RUN_SIGN_OFF_OUTPUT_ACTIONS,
  RUN_SIGN_OFF_OUTPUT_STATES,
  runSignOffOutputPanel,
  type RunSignOffOutputState,
} from '../scenes/runSignOffOutputsFixtures'
import type { NativeView } from './views'

const stateOf = (value: string | null): RunSignOffOutputState =>
  value && value in RUN_SIGN_OFF_OUTPUT_STATES ? (value as RunSignOffOutputState) : 'plain'

/** A single run's outputs at its own sign-off, with the Tests switch: the web scene's states, drawn natively. */
export const RUN_SIGN_OFF_OUTPUT_VIEWS: NativeView[] = [
  {
    id: 'run-sign-off-outputs',
    title: 'A single run’s outputs: the Tests switch',
    render: (address) => (
      <View style={{ width: 390, maxWidth: '100%', padding: 16 }}>
        <SignOffOutputPanel
          view={runSignOffOutputPanel(stateOf(address.get('state')))}
          actions={RUN_SIGN_OFF_OUTPUT_ACTIONS}
        />
      </View>
    ),
  },
]
