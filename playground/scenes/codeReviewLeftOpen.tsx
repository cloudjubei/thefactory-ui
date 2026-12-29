import { MemoryRouter } from 'react-router-dom'

import CodeReviewPanel from '../../src/web/compound/process/signoff/CodeReviewPanel'
import type { Scene } from '../showcase/types'
import {
  LEFT_OPEN_REVIEW,
  LEFT_OPEN_VERDICTS,
  type LeftOpenCase,
} from './codeReviewLeftOpenFixtures'

function Review({ left }: { left: LeftOpenCase }) {
  return (
    <MemoryRouter>
      <div className="max-w-3xl rounded-xl border border-(--border-subtle) bg-(--surface-raised) p-5">
        <CodeReviewPanel review={LEFT_OPEN_REVIEW} verdict={LEFT_OPEN_VERDICTS[left]} />
      </div>
    </MemoryRouter>
  )
}

export const CODE_REVIEW_LEFT_OPEN_SCENES: Scene[] = [
  {
    id: 'code-review-left-open',
    title: 'Code review — what it left open',
    component: 'CodeReviewLeftOpen (CodeReviewPanel)',
    group: 'Process',
    description:
      'The changed files the reviewing agent never read, and the tests it left unexplained, are the review’s first section, open, over the findings. It is not there when the review read everything.',
    states: [
      {
        id: 'files',
        title: 'Three files',
        description: 'Each file with what the review says of it, or that it does not mention it.',
        render: () => <Review left="files" />,
      },
      {
        id: 'one',
        title: 'One file, with a reason',
        description: 'The review’s own sentence stands beside the file.',
        render: () => <Review left="one" />,
      },
      {
        id: 'tests',
        title: 'Files and a test',
        description: 'A test the checks pointed out and the review does not explain.',
        render: () => <Review left="tests" />,
      },
      {
        id: 'nothing',
        title: 'Nothing',
        description: 'Everything was read: the review starts with its findings.',
        render: () => <Review left="nothing" />,
      },
    ],
  },
]
