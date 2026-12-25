import { MemoryRouter } from 'react-router-dom'
import { FilesProvider } from 'thefactory-ui/headless'

import ProcessPipeline, { ParkBlock } from '../../src/web/compound/process/ProcessPipeline'
import UnsentStopWords from '../../src/web/compound/process/UnsentStopWords'
import type { Scene } from '../showcase/types'
import { ClickBeside } from './clickOnce'
import { Acted, OnFixtures } from './onFixtures'
import { TOO_LATE_RUN, TOO_LATE_STEPS, tooLateRoutes } from './tooLateFixtures'
import {
  STOP_CHANGED_FEATURE,
  STOP_CHANGED_RUN,
  STOP_CHANGED_STATES,
  STOP_CHANGED_WORDS,
  stopChangedState,
  StopMoved,
  type StopChangedState,
} from './stopChangedFixtures'

const noop = () => {}
const handedOn = async () => true

function TooLate() {
  return (
    <OnFixtures routes={tooLateRoutes()}>
      <FilesProvider>
        <MemoryRouter>
          <Acted steps={TOO_LATE_STEPS}>
            <div className="flex h-[640px] max-w-[960px] flex-col bg-(--surface-base)">
              <ProcessPipeline runId={TOO_LATE_RUN.id} />
            </div>
          </Acted>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

function Changed({ state }: { state: StopChangedState }) {
  if (state === 'too-late') return <TooLate />
  const card = (
    <ParkBlock
      run={STOP_CHANGED_RUN}
      managerLine={undefined}
      onChoose={noop}
      onChangeProof={noop}
      onAnswerRequest={noop}
      onDelegate={handedOn}
      onDrill={noop}
    />
  )
  return (
    <OnFixtures>
      <FilesProvider>
        <MemoryRouter>
          <StopMoved
            words={state === 'nothing-sent' ? '' : STOP_CHANGED_WORDS}
            feature={state === 'another-feature' ? STOP_CHANGED_FEATURE : undefined}
          >
            <div className="flex max-w-[720px] flex-col gap-3 bg-(--surface-base) p-4">
              <UnsentStopWords />
              {state === 'next-note' ? (
                <ClickBeside answer="accept-with-follow-ups">{card}</ClickBeside>
              ) : (
                card
              )}
            </div>
          </StopMoved>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

export const STOP_CHANGED_SCENES: Scene[] = [
  {
    id: 'stop-changed',
    title: 'The stop changed under what was open',
    component: 'StopDrafts · UnsentStopWords · ParkBlock · ProcessPipeline',
    group: 'Process',
    description:
      'What is open at a stop — a note, a form, a question, a pick for a new try — belongs to that stop. When the run comes to another one, it closes and nothing is sent; words stay in view in the same quiet notice as elsewhere, and the next note opened starts with them. An answer the host refuses gives its words back the same way. The same holds at a sign-off, a group’s sign-off and a plan gate.',
    states: STOP_CHANGED_STATES.map(({ id, title, description }) => ({
      id,
      title,
      description,
      render: () => <Changed key={id} state={id} />,
    })),
    controls: [
      {
        id: 'open',
        label: 'Was open',
        kind: 'choice',
        options: STOP_CHANGED_STATES.map(({ id, title }) => ({ id, label: title })),
        default: 'words-kept',
      },
    ],
    play: ({ open }) => {
      const state = stopChangedState(String(open))
      return <Changed key={state} state={state} />
    },
  },
]
