import { CliConfigForm } from 'thefactory-ui/web'
import { CliConfigsProvider } from '../../src/headless/contexts/CliConfigsContext'
import type { Scene } from '../showcase/types'
import {
  CLI_PLAN_STATES,
  CLI_PLAN_TODAY,
  cliPlanRoutes,
  cliPlanSteps,
  type CliPlanState,
} from './cliPlanFixtures'
import { Acted, OnFixtures } from './onFixtures'

const noop = () => {}

/** Settings › CLIs itself, on the state's sign-ins. */
function Settings({ state }: { state: CliPlanState }) {
  return (
    <OnFixtures routes={cliPlanRoutes(state)}>
      <CliConfigsProvider>
        <Acted steps={cliPlanSteps(state)}>
          <div className="w-full max-w-[1000px]">
            <CliConfigForm today={CLI_PLAN_TODAY} onOpenProviderBilling={noop} />
          </div>
        </Acted>
      </CliConfigsProvider>
    </OnFixtures>
  )
}

export const CLI_PLAN_SCENES: Scene[] = [
  {
    id: 'cli-plans',
    title: 'CLI sign-in plans',
    component: 'CliConfigForm',
    group: 'Settings',
    description:
      'Settings › CLIs: each sign-in names its plan, picked from the CLI’s presets, since when it holds, the day it renews, and whether it is ending or paused, so Usage counts its calls as included and charges each renewal whole. Earlier runs with no plan are offered to be counted from the sign-in’s first use. A company plan asks for its included spend and who pays; the last line says whether the provider’s usage is read with an admin key, is not offered, or has nothing to pull.',
    states: CLI_PLAN_STATES.map((state) => ({
      id: state.id,
      title: state.title,
      description: state.description,
      render: () => <Settings key={state.id} state={state} />,
    })),
  },
]
