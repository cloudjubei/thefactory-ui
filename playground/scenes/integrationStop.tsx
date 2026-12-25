import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import type { ProcessRun } from 'thefactory-tools/types'
// Not on the package's public surface: the pipeline draws its stop itself. The showcase
// reaches into the source for it, as the playground renders the library from source.
import { ParkBlock } from '../../src/web/compound/process/ProcessPipeline'
import { FilesProvider } from 'thefactory-ui/headless'
import type { Scene } from '../showcase/types'
import { ClickBeside } from './clickOnce'
import { OnFixtures } from './onFixtures'
import {
  INTEGRATION_FAILED_OTHERWISE_RUN,
  INTEGRATION_STOPPED_RUN,
  INTEGRATION_WAITING_ON_CHECKOUT_RUN,
} from './integrationStopFixtures'

const noop = () => {}
const handedOn = async () => true

const park = (run: ProcessRun): ReactNode => (
  <MemoryRouter>
    <div className="max-w-[720px] p-4">
      <ParkBlock
        run={run}
        managerLine={undefined}
        onChoose={noop}
        onChangeProof={noop}
        onAnswerRequest={noop}
        onDelegate={handedOn}
        onDrill={noop}
      />
    </div>
  </MemoryRouter>
)

export const INTEGRATION_STOP_SCENES: Scene[] = [
  {
    id: 'integration-stop',
    title: 'Approved work that could not be brought in',
    component: 'ParkBlock (ProcessPipeline) · ParkAnswers',
    group: 'Process',
    description:
      'An approved run whose work could not be brought into its base stops there — it no longer ends as succeeded. The stop says where and why, and a person or the manager answers it: Try again, Try again once it is clean (only when uncommitted work in the base’s checkout is what kept it out, naming the files), or Stop here, which ends the run without its work and can be resumed. Waiting for a clean checkout is held by nobody: the run brings its work in by itself once those files are committed or set aside.',
    states: [
      {
        id: 'uncommitted-in-the-way',
        title: 'Uncommitted work in the way',
        description:
          'f0929e1d: another session’s uncommitted line in src/index.ts kept dev from moving. Try again leads; Try again once it is clean names the file and the checkout; Stop here is below.',
        render: () => park(INTEGRATION_STOPPED_RUN),
      },
      {
        id: 'failed-otherwise',
        title: 'Failed another way',
        description:
          'The push was refused: there is no file to wait for, so only Try again and Stop here are offered.',
        render: () => park(INTEGRATION_FAILED_OTHERWISE_RUN),
      },
      {
        id: 'waiting-on-checkout',
        title: 'Waiting for a clean checkout',
        description:
          'After Try again once it is clean: the run waits on src/index.ts and brings its work in by itself; Try again now and Stop here are still offered.',
        render: () => park(INTEGRATION_WAITING_ON_CHECKOUT_RUN),
      },
      {
        id: 'note',
        title: 'A note with Try again',
        description:
          'Add a note beside Try again: no agent takes part here, so the field says the note is kept with the decision.',
        render: () => (
          <OnFixtures>
            <FilesProvider>
              <ClickBeside answer="retry">{park(INTEGRATION_FAILED_OTHERWISE_RUN)}</ClickBeside>
            </FilesProvider>
          </OnFixtures>
        ),
      },
    ],
  },
]
