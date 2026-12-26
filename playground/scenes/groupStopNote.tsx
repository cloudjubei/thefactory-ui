import { MemoryRouter } from 'react-router-dom'
import { FilesProvider, processGroupBadge } from 'thefactory-ui/headless'

import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import ProcessGroupParkReview from '../../src/web/compound/process/ProcessGroupParkReview'
import ProcessGroupPipeline from '../../src/web/compound/process/ProcessGroupPipeline'
import type { Scene } from '../showcase/types'
import { groupPipelineRoutes } from '../testing/groupPipelineFixtures'
import { GROUP_STOP_NOTE_STATES, type GroupStopNoteState } from './groupStopNoteFixtures'
import { Acted, OnFixtures } from './onFixtures'

const noop = () => {}

function Page({ group, steps = [], answeredAt }: GroupStopNoteState) {
  return (
    <OnFixtures routes={groupPipelineRoutes(group, noop, answeredAt)}>
      <FilesProvider>
        <MemoryRouter>
          <Acted steps={steps}>
            <div className="flex h-[620px] max-w-[860px] flex-col bg-(--surface-base)">
              <ProcessGroupPipeline groupRunId={group.id} onOpenLegRun={noop} />
            </div>
          </Acted>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

function Stop({ group, steps = [] }: GroupStopNoteState) {
  const badge = processGroupBadge(group)
  return (
    <OnFixtures>
      <FilesProvider>
        <MemoryRouter>
          <Acted steps={steps}>
            <div className="flex max-w-[820px] flex-col gap-3 p-4">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-semibold text-(--text-primary)">
                  {group.title}
                </span>
                <ToneBadge tone={badge.tone}>{badge.label}</ToneBadge>
              </div>
              <ProcessGroupParkReview group={group} onResume={async () => true} />
            </div>
          </Acted>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

export const GROUP_STOP_NOTE_SCENES: Scene[] = [
  {
    id: 'group-stop-note',
    title: 'A note beside each answer to a group stop',
    component: 'ProcessGroupParkReview · ParkAnswers · ProcessGroupPipeline',
    group: 'Process',
    description:
      'A group run’s own stop is answered as a run’s is: a button each, with Add a note beside it. The field says who reads the note — the agent of the leg’s new run, the legs still to start that need it, or no one, when it is only kept with the decision.',
    states: GROUP_STOP_NOTE_STATES.map((state) => ({
      id: state.id,
      title: state.title,
      description: state.description,
      render: () =>
        state.answeredAt ? <Page key={state.id} {...state} /> : <Stop key={state.id} {...state} />,
    })),
  },
]
