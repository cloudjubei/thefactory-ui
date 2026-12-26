import { RUN_DETAILS_COPY } from 'thefactory-ui/headless'

import RunDiagnosticsView from '../../src/web/compound/process/RunDiagnosticsView'
import type { Scene } from '../showcase/types'
import { Click } from './clickOnce'
import { OnFixtures } from './onFixtures'
import { RUN_DIAGNOSTICS_ROUTES, RUN_DIAGNOSTICS_RUN_ID } from './runDiagnosticsFixtures'

function Recorder({ opened }: { opened: boolean }) {
  return (
    <OnFixtures routes={RUN_DIAGNOSTICS_ROUTES}>
      <Click label={opened ? RUN_DETAILS_COPY.debug : undefined}>
        <div className="max-w-[760px]">
          <RunDiagnosticsView runId={RUN_DIAGNOSTICS_RUN_ID} enabled />
        </div>
      </Click>
    </OnFixtures>
  )
}

export const RUN_DIAGNOSTICS_SCENES: Scene[] = [
  {
    id: 'run-diagnostics',
    title: 'A run’s flight recorder',
    component: 'RunDiagnosticsView',
    group: 'Process',
    description:
      'What a run did behind its steps, shown with Debug mode on: folded to one line, opened an event a row, each with a dot in the colour of its level.',
    states: [
      {
        id: 'folded',
        title: 'Folded',
        description: 'One line until it is opened; nothing is read before that.',
        render: () => <Recorder opened={false} />,
      },
      {
        id: 'opened',
        title: 'Opened',
        description: 'Events at every level: plain, a warning and an error.',
        render: () => <Recorder opened />,
      },
    ],
  },
]
