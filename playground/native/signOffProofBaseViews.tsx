import { ScrollView } from 'react-native'
import { signOffBaseStandingRow } from 'thefactory-ui/headless'
import SignOffBaseNote from '../../src/native/compound/process/signoff/SignOffBaseNote'
import { PROOF_BASE_STATES, PROOF_FRESH } from '../scenes/signOffProofBaseFixtures'
import type { NativeView } from './views'

const noop = () => {}

/**
 * The base a repo's proof ran on, on a phone's sign-off row: proven on the
 * base it holds (`?state=fresh`), kept on a base that touched none of the
 * work (`held`), older than the base with Bring in dev (`stale`), that pressed
 * (`stale-bringing-in`), and published onto a newer base (`stale-published`).
 */
export const SIGN_OFF_PROOF_BASE_VIEWS: NativeView[] = [
  {
    id: 'sign-off-proof-base',
    title: 'The base a sign-off’s proof ran on',
    render: (address) => {
      const state = address.get('state') ?? 'fresh'
      const resolving = state === 'stale-bringing-in'
      const source = PROOF_BASE_STATES[resolving ? 'stale' : state] ?? PROOF_FRESH
      const view = signOffBaseStandingRow(source, 'dev', resolving)
      return (
        <ScrollView contentContainerStyle={{ padding: 16, width: 390, maxWidth: '100%' }}>
          {view ? <SignOffBaseNote view={view} onBringIn={noop} /> : null}
        </ScrollView>
      )
    },
  },
]
