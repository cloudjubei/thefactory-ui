import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  FilesProvider,
  PARK_ANSWERS_COPY,
  ProjectsProvider,
  type RunCauseAnswerScope,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import { ParkBlock } from '../../src/web/compound/process/ProcessPipeline'
import RunCauseGroupLine from '../../src/web/compound/process/RunCauseGroupLine'
import RunNeedsYouCard from '../../src/web/compound/process/RunNeedsYouCard'
import SupervisorCauseCard from '../../src/web/compound/supervisor/SupervisorCauseCard'
import type { Scene } from '../showcase/types'
import {
  CAUSE_ASK_PRESSED,
  CAUSE_LEAD_MANAGER,
  CAUSE_LEAD_RUN,
  CAUSE_NOW,
  CAUSE_RUN_GROUP,
  causeAskOf,
  causeLeadFinding,
} from './causeAskFixtures'
import { Click } from './clickOnce'

const noop = () => {}
const handedOn = async () => true
const NO_TOKEN = { read: () => null, write: noop }
const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }

function Drawer({
  found,
  runsOpen,
  split,
  press,
}: {
  found: boolean
  runsOpen?: boolean
  split?: boolean
  press?: string
}) {
  return (
    <Click label={press}>
      <div className="flex w-[420px] max-w-full flex-col gap-2.5 rounded-lg bg-(--surface-base) p-3">
        <SupervisorCauseCard
          cause={causeAskOf(found)}
          now={CAUSE_NOW}
          defaultRunsOpen={!!runsOpen}
          defaultSplit={!!split}
          onOpenRun={noop}
          onAnswer={noop}
        />
      </div>
    </Click>
  )
}

function OneRun() {
  const [answerScope, setAnswerScope] = useState<RunCauseAnswerScope>('all')
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
        <AppSettingsProvider storage={MEMORY}>
          <ProjectsProvider>
            <FilesProvider>
              <MemoryRouter>
                <div className="flex max-w-[860px] flex-col pb-4">
                  <RunNeedsYouCard
                    tone="on_hold"
                    finding={causeLeadFinding()}
                    where={<ToneBadge tone="on_hold">Checks</ToneBadge>}
                    onAskManager={noop}
                  >
                    <RunCauseGroupLine
                      view={CAUSE_RUN_GROUP}
                      answerScope={answerScope}
                      onAnswerScope={setAnswerScope}
                    />
                    <ParkBlock
                      run={CAUSE_LEAD_RUN}
                      managerLine={undefined}
                      manager={CAUSE_LEAD_MANAGER}
                      embedded
                      onChoose={noop}
                      onChangeProof={noop}
                      onAnswerRequest={noop}
                      onDelegate={handedOn}
                      onOpenChat={noop}
                      onDrill={noop}
                    />
                  </RunNeedsYouCard>
                </div>
              </MemoryRouter>
            </FilesProvider>
          </ProjectsProvider>
        </AppSettingsProvider>
      </ApiProvider>
    </AuthProvider>
  )
}

export const CAUSE_ASK_SCENES: Scene[] = [
  {
    id: 'grouped-ask',
    title: 'Grouped ask of 3 stops on one cause',
    component: 'SupervisorCauseCard · RunCauseGroupLine · supervisorCauseAsks · useDeferredAnswer',
    group: 'Process',
    description:
      'When several runs stop for the same reason the supervisor’s Asks tab shows one card for the cause, not one per run: “3 runs stopped on one cause”, the scope and the cause; a neutral Known fault pill, filed once in the project’s (or group’s) memory; a live line for the manager’s look into it — while looking, how long and what it spent of its limit, once found how long it took and what it spent — and the question, the manager’s finding with its evidence chips, its pick and the other answers, each worded for all the runs. An answer applies at once with Undo. The runs fold to “Runs waiting 3”, each with its step and Open run. Also: answer each run alone (the card splits into one ask per run), or Stop all 3 after a confirm. On one of the runs’ own page the Needs-you card carries the Known fault pill, “Waiting with 2 other runs on the same cause” and who the answer goes to: all 3 runs, picked, or only this run.',
    states: [
      {
        id: 'looking',
        title: 'The manager is looking into it',
        description:
          'Waiting for the manager is the pick while it looks: 4 minutes in, $0.18 of its $1.00. The other answers go to all 3 runs.',
        render: () => <Drawer found={false} />,
      },
      {
        id: 'found',
        title: 'The manager found the cause',
        description:
          'Its finding leads with the evidence chips — the log line in all three runs, the cleanup that removed the image, the known fault — and its pick “Rebuild the image, then try again — all 3”.',
        render: () => <Drawer found />,
      },
      {
        id: 'runs-open',
        title: 'Runs waiting, unfolded',
        description: 'Each run with the step it stopped at and Open run.',
        render: () => <Drawer found runsOpen />,
      },
      {
        id: 'split',
        title: 'Answered each run alone',
        description:
          '“Answer each run alone” splits the card into the three runs’ own asks, each answered for its run only.',
        render: () => <Drawer found split />,
      },
      {
        id: 'answered',
        title: 'Answered for all 3',
        description:
          'The pick pressed: it shows at once as answered for all 3 runs, with Undo while it is on its way.',
        render: () => <Drawer found press={`${CAUSE_ASK_PRESSED}${PARK_ANSWERS_COPY.pick}`} />,
      },
      {
        id: 'one-run',
        title: 'On one run’s page',
        description:
          'The lead run’s Needs-you card: the Known fault pill, “Waiting with 2 other runs on the same cause”, and Answer goes to: All 3 runs (picked) or Only this run; the same answers below.',
        render: () => <OneRun />,
      },
    ],
  },
]
