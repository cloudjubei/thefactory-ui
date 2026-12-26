import RunDetails from '../../src/web/compound/process/RunDetails'
import type { Scene } from '../showcase/types'
import { RUN_ANSWERS, RUN_ANSWERS_STATES, RUN_ANSWERS_WORK_ADDED } from './runAnswersFixtures'

export const RUN_ANSWERS_SCENES: Scene[] = [
  {
    id: 'run-answers',
    title: 'Every answer of a run, in one place',
    component: 'RunDetails · RunAnswersList',
    group: 'Process',
    description:
      'More about this run has a line with every answer given in the run, whichever step it was given at: a person’s, the manager’s or a chat agent’s, each with its words. The sign-off keeps its own record of what was decided there.',
    states: RUN_ANSWERS_STATES.map(({ id, title, description }) => ({
      id,
      title,
      description,
      render: () => (
        <div className="max-w-[820px]">
          <RunDetails
            workAdded={RUN_ANSWERS_WORK_ADDED}
            answers={RUN_ANSWERS}
            answersOpen={id === 'opened'}
          />
        </div>
      ),
    })),
  },
]
