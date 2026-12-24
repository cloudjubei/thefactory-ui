import { View } from 'react-native'
import CliConfigForm from '../../src/native/compound/settings/CliConfigForm'
import { CLI_PLAN_READ_STATES, CLI_PLAN_READ_TODAY } from '../scenes/cliPlanReadFixtures'
import { CliPlanReadLive } from '../scenes/cliPlanReadLive'
import { PERSISTED_PLAN_NOW } from '../scenes/planWindowSettingsFixtures'
import type { NativeView } from './views'

/**
 * Check now on a phone, as on the web: `?state=reading` while the plan read runs, `failed` and
 * `not-reported` once it settled without a reading.
 */
export const CLI_PLAN_READ_VIEWS: NativeView[] = [
  {
    id: 'cli-plan-read',
    title: 'CLI settings Check now',
    render: (address) => {
      const asked = address.get('state')
      const state = CLI_PLAN_READ_STATES.find((item) => item === asked) ?? CLI_PLAN_READ_STATES[0]!
      return (
        <CliPlanReadLive key={state} state={state}>
          <View style={{ width: 390, maxWidth: '100%' }}>
            <CliConfigForm planWindowNow={PERSISTED_PLAN_NOW} today={CLI_PLAN_READ_TODAY} />
          </View>
        </CliPlanReadLive>
      )
    },
  },
]
