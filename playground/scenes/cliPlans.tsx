import { useState } from 'react'
import type { CliPlan } from 'thefactory-tools/types'
import { CliConfigForm } from 'thefactory-ui/web'
import { CliConfigsProvider } from '../../src/headless/contexts/CliConfigsContext'
import { CliPlanPanel, CliPlanSummary } from '../../src/web/compound/settings/CliPlanPanel'
import type { Scene } from '../showcase/types'
import {
  CLI_PLAN_STATES,
  cliPlanRoutes,
  type CliPlanSignIn,
  type CliPlanState,
} from './cliPlanFixtures'
import { OnFixtures } from './onFixtures'

const noop = () => {}
/** Settings › CLIs itself, on the state's sign-ins. */
function Settings({ state }: { state: CliPlanState }) {
  return (
    <OnFixtures routes={cliPlanRoutes(state)}>
      <CliConfigsProvider>
        <div className="w-full max-w-[1000px]">
          <CliConfigForm />
        </div>
      </CliConfigsProvider>
    </OnFixtures>
  )
}

/**
 * A sign-in whose usage was pulled from its provider. No provider is pulled
 * from yet, so Settings › CLIs never draws this; the panel shows it alone.
 */
function Pulled({ signIn }: { signIn: CliPlanSignIn }) {
  const [plan, setPlan] = useState<CliPlan | undefined>(signIn.plan)
  const input = {
    cli: signIn.cli,
    plan,
    usedThisMonthMicroUSD: signIn.usedThisMonthMicroUSD,
    pulled: true,
  }
  return (
    <div className="flex w-full max-w-[860px] flex-col gap-2.5 rounded-[10px] border border-(--border-subtle) bg-(--surface-raised) px-3.5 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-(--text-primary)">{signIn.name}</span>
        <CliPlanSummary {...input} />
      </div>
      <CliPlanPanel {...input} onChange={setPlan} onPull={noop} />
    </div>
  )
}

/** The sign-ins Settings › CLIs can draw, through it; a pulled one beside it, on its own. */
function PlanState({ state }: { state: CliPlanState }) {
  const listed = state.signIns.filter((signIn) => !signIn.pulled)
  const pulled = state.signIns.filter((signIn) => signIn.pulled)
  return (
    <div className="flex w-full flex-col gap-3.5">
      {listed.length > 0 ? <Settings state={{ ...state, signIns: listed }} /> : null}
      {pulled.map((signIn) => (
        <Pulled key={signIn.id} signIn={signIn} />
      ))}
    </div>
  )
}

export const CLI_PLAN_SCENES: Scene[] = [
  {
    id: 'cli-plans',
    title: 'CLI sign-in plans',
    component: 'CliConfigForm',
    group: 'Settings',
    description:
      'Settings › CLIs: each sign-in names its plan, picked from the CLI’s presets, so Usage counts its calls as included rather than unknown. A company plan asks for its included spend and who pays; the last line says whether the provider’s usage was pulled, is not offered, or has nothing to pull.',
    states: CLI_PLAN_STATES.map((state) => ({
      id: state.id,
      title: state.title,
      description: state.description,
      render: () => <PlanState state={state} />,
    })),
  },
]
