import { CliConfigForm } from 'thefactory-ui/web'
import type { Scene, SceneState } from '../showcase/types'
import {
  CLI_PLAN_READ_STATES,
  CLI_PLAN_READ_TODAY,
  type CliPlanReadSceneState,
} from './cliPlanReadFixtures'
import { CliPlanReadLive } from './cliPlanReadLive'
import { PERSISTED_PLAN_NOW } from './planWindowSettingsFixtures'

const STATE_WORDS: Record<CliPlanReadSceneState, Pick<SceneState, 'title' | 'description'>> = {
  reading: {
    title: 'Busy while the plan is read',
    description:
      'Check now pressed on the Claude login: its sign-in check is back and shows Authenticated, and the button stays busy while the plan read runs.',
  },
  failed: {
    title: 'Plan usage not read: the check failed',
    description:
      'The Claude login’s plan read failed: one red line under the login says why, in the backend’s words.',
  },
  'not-reported': {
    title: 'Plan usage not read: the CLI reports none',
    description:
      'Check now on the Codex login: Codex reports plan usage only on chat turns, so no read runs and the line under the login is muted; the windows its chat turns read stay on its chip.',
  },
}

function Settings({ state }: { state: CliPlanReadSceneState }) {
  return (
    <CliPlanReadLive state={state}>
      <div className="w-full max-w-[1000px]">
        <CliConfigForm planWindowNow={PERSISTED_PLAN_NOW} today={CLI_PLAN_READ_TODAY} />
      </div>
    </CliPlanReadLive>
  )
}

export const CLI_PLAN_READ_SCENES: Scene[] = [
  {
    id: 'cli-plan-read',
    title: 'CLI settings Check now',
    component: 'CliConfigForm',
    group: 'Settings',
    description:
      'Check now on a CLI login checks its sign-in and reads its plan usage again, together. Decided 2026-12-23: the button is busy from the press until the backend says the plan read settled, the sign-in result shows as soon as it comes back, and the plan windows are read again once the read settles; any outcome but a reading leaves one line under the login, Plan usage not read and why, red when the read failed and muted when the CLI gave nothing, until the next Check now.',
    states: CLI_PLAN_READ_STATES.map((id) => ({
      id,
      ...STATE_WORDS[id],
      render: () => <Settings key={id} state={id} />,
    })),
  },
]
