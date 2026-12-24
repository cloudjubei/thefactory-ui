import { CliConfigForm } from 'thefactory-ui/web'
import { CliConfigsProvider } from '../../src/headless/contexts/CliConfigsContext'
import type { Scene } from '../showcase/types'
import { expandSteps } from './cliAgentCardSteps'
import { cliImageUpdateRoutes, type CliImageUpdateSceneState } from './cliImageUpdateFixtures'
import { CliImageUpdateLive } from './cliImageUpdateLive'
import { Acted, OnFixtures } from './onFixtures'

const OPENED = expandSteps(['Claude Code', 'Cursor Agent'])

function Settings({ state }: { state: CliImageUpdateSceneState }) {
  const steps = state === 'start-failed' ? [...OPENED, { press: 'Update to 1.1.0' }] : OPENED
  const form = (
    <CliConfigsProvider>
      <Acted steps={steps}>
        <div className="w-full max-w-[1000px]">
          <CliConfigForm />
        </div>
      </Acted>
    </CliConfigsProvider>
  )
  if (state === 'available') {
    return <CliImageUpdateLive key={state}>{form}</CliImageUpdateLive>
  }
  return (
    <OnFixtures key={state} routes={cliImageUpdateRoutes(state)}>
      {form}
    </OnFixtures>
  )
}

export const CLI_IMAGE_UPDATE_SCENES: Scene[] = [
  {
    id: 'cli-image-update',
    title: 'Update a CLI sandbox image',
    component: 'CliConfigForm, CliImageBuildProgress, CliImageVersionChip',
    group: 'Settings',
    wide: true,
    description:
      'Settings → CLI agents: each CLI shows its image version and, when it is behind, Update. Clicking Update flips the row at once — busy button, progress panel on Starting…, timer running — even while the start request is still on its way. Phases and docker output arrive on the socket. Success names the version installed; a failed build keeps the previous image; a start that fails puts the row back and shows the error. On Update available, click Claude Code to follow a successful build and Cursor Agent to follow a failed one. Codex is not built. Claude Code’s and Cursor Agent’s cards are opened here; what a collapsed card shows of an update is in Collapsed CLI agent cards.',
    states: [
      {
        id: 'available',
        title: 'Update available',
        description:
          'Claude Code and Cursor Agent are 1.0.0 → 1.1.0. Click Claude Code’s Update to succeed, or Cursor Agent’s to fail.',
        render: () => <Settings state="available" />,
      },
      {
        id: 'starting',
        title: 'Starting the update',
        description:
          'Update was pressed: the button is busy, the first step reads Starting…, the timer is running.',
        render: () => <Settings state="starting" />,
      },
      {
        id: 'building',
        title: 'Build in progress',
        description: 'Verify version is the current stage; docker output is in the log.',
        render: () => <Settings state="building" />,
      },
      {
        id: 'succeeded',
        title: 'Update succeeded',
        description: 'Claude Code is on 1.1.0.',
        render: () => <Settings state="succeeded" />,
      },
      {
        id: 'failed',
        title: 'Update failed',
        description: 'The build failed at Verify version; 1.0.0 is still in use.',
        render: () => <Settings state="failed" />,
      },
      {
        id: 'start-failed',
        title: 'Start failed',
        description: 'The start request failed; the row is back on Update to 1.1.0.',
        render: () => <Settings state="start-failed" />,
      },
    ],
  },
]
