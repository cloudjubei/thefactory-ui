import { withDiscardNotes } from 'thefactory-ui/headless'

import type { ChatDiscardNote, ChatOpenChanges } from '../../src/headless/api/generated'
import { chatChangesBarView } from '../../src/headless/utils/chatChangesDock'
import { ChatChangesBar } from '../../src/web/compound/chat/ChatChangesBar'
import { ChangesTab } from '../../src/web/compound/chat/signoff'
import type { Scene } from '../showcase/types'
import {
  DISCARD_NOTES_FILES as FILES,
  DISCARD_NOTES_NOW as NOW,
  EDIT_OUT,
  LINE_LEFT,
  REMOVED,
} from './discardNotesFixtures'

const noop = () => {}
const openWith = (discardNotes: ChatDiscardNote[]): ChatOpenChanges => ({
  runId: 'turn-2',
  projectId: 'shop',
  review: { branch: 'agent/84b6fd5bb3cd', baseSha: 'c1854b26', headSha: 'abe79891', landedAt: NOW },
  openSince: NOW,
  files: FILES.map((f) => ({ path: f.path, status: 'modified' })),
  changed: [],
  heldRunIds: [],
  discardNotes,
})

function Review({
  notes,
  error,
  narrow = false,
}: {
  notes: ChatDiscardNote[]
  error?: string
  narrow?: boolean
}) {
  const { files, loose } = withDiscardNotes(FILES, notes)
  const bar = chatChangesBarView(
    { openChanges: openWith(notes), verdict: { key: 'proven', failed: 0 } },
    NOW,
  )!
  return (
    <div
      className="flex flex-col gap-3 rounded-md border border-(--border-default) bg-(--surface-raised) p-3"
      style={{ width: narrow ? 390 : 760, maxWidth: '100%' }}
    >
      <ChangesTab
        projectId="shop"
        review={undefined}
        files={files}
        loading={false}
        error={undefined}
        onRetry={undefined}
        onOpenGit={undefined}
        discardNotes={{ loose, error, onAct: noop }}
      />
      <ChatChangesBar view={bar} narrow={narrow} onReview={noop} onDiscard={noop} />
    </div>
  )
}

export const DISCARD_NOTES_SCENES: Scene[] = [
  {
    id: 'discard-notes',
    title: 'What a discard left behind',
    component: 'ChangesTab (DiffLineNoteRow, LooseDiscardNotes), ChatChangesBar',
    group: 'Chat',
    description:
      'After a chat’s change is discarded, a later turn may still have one of its lines, or have lost an edit with it. The app cannot tell a moved line from one written again, so it says so at the line and the person decides.',
    states: [
      {
        id: 'line-still-here',
        title: 'A discarded line still here',
        render: () => <Review notes={[LINE_LEFT]} />,
      },
      {
        id: 'edit-taken-out',
        title: 'An edit that went out',
        render: () => <Review notes={[EDIT_OUT]} />,
      },
      {
        id: 'removed',
        title: 'Decided',
        description: 'The line is gone; Undo brings it back until the changes are signed off.',
        render: () => <Review notes={[REMOVED]} />,
      },
      {
        id: 'not-in-the-diff',
        title: 'Its line is not shown',
        description:
          'The file has no change left, or the line is far from any: listed under the files.',
        render: () => (
          <Review
            notes={[
              { ...LINE_LEFT, at: 210 },
              { ...EDIT_OUT, path: 'src/orders/tax.ts' },
            ]}
          />
        ),
      },
      {
        id: 'refused',
        title: 'It could not be changed',
        render: () => <Review notes={[LINE_LEFT]} error="These lines are no longer there." />,
      },
      {
        id: 'narrow',
        title: 'In a narrow chat',
        render: () => <Review narrow notes={[LINE_LEFT, EDIT_OUT]} />,
      },
    ],
  },
]
