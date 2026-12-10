import { View } from 'react-native'
import { planningRunBuildOf } from 'thefactory-ui/headless'
import PlanApprovedLine from '../../src/native/compound/process/PlanApprovedLine'
import {
  PLANNING_RUN,
  PLANNING_RUN_BUILDING,
  PLANNING_RUN_BUILT,
} from '../scenes/planningRunBuildFixtures'
import type { NativeView } from './views'

const noop = () => {}

/** The planning run's link to its build on mobile, at `?view=planning-run-build&state=building|built`. */
export const PLANNING_RUN_BUILD_VIEWS: readonly NativeView[] = [
  {
    id: 'planning-run-build',
    title: 'A planning run links to the run building its plan',
    render: (address) => {
      const runs = address.get('state') === 'built' ? PLANNING_RUN_BUILT : PLANNING_RUN_BUILDING
      const view = planningRunBuildOf(runs, PLANNING_RUN)
      return (
        <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
          {view ? <PlanApprovedLine view={view} onOpenRun={noop} /> : null}
        </View>
      )
    },
  },
]
