import { MemoryRouter } from 'react-router-dom'

import SignoffRecord from '../../src/web/compound/process/pipeline/SignoffRecord'
import type { Scene } from '../showcase/types'
import { OnFixtures } from './onFixtures'
import { SIGN_OFF_DECISIONS_RUN, SIGN_OFF_DECISIONS_STATE } from './signOffDecisionsFixtures'

const noop = () => {}

export const SIGN_OFF_DECISIONS_SCENES: Scene[] = [
  {
    id: 'sign-off-decisions',
    title: 'A sign-off’s record: every answer with its words',
    component: 'SignoffRecord',
    group: 'Process',
    description:
      'What was decided at a sign-off, the latest first and the earlier ones under it. An answer that did not decide it — a base that could not be brought in, an approval put off until new commits were reviewed, a held request sent or taken back — is listed among the earlier ones with its words, named for what came of it.',
    states: [
      {
        id: 'answers-kept',
        title: 'Answers that did not decide it',
        description:
          'Approved in the end; before that an approval put off, a base not brought in and a request for changes, each with its words and who gave it.',
        render: () => (
          <OnFixtures>
            <MemoryRouter>
              <div className="w-[720px] max-w-full bg-(--surface-base) p-4">
                <SignoffRecord
                  run={SIGN_OFF_DECISIONS_RUN}
                  state={SIGN_OFF_DECISIONS_STATE}
                  onOpen={noop}
                />
              </div>
            </MemoryRouter>
          </OnFixtures>
        ),
      },
    ],
  },
]
