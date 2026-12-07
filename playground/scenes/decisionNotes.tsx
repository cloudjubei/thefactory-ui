import { useCallback, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  FilesProvider,
  rankMentionMatches,
  supersedesAsText,
  useFiles,
} from 'thefactory-ui/headless'
import { ToolCallCard } from 'thefactory-ui/web'
import NotesSettings from '../../src/web/compound/settings/NotesSettings'
import ProjectNotesForm from '../../src/web/compound/settings/ProjectNotesForm'
import { useProjectReferenceRenderer } from '../../src/web/hooks/useReferenceRenderer'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import type { Scene } from '../showcase/types'
import { ClearTicks, ClickEach } from './clickOnce'
import {
  CLEARED_TICK,
  DECISION_FORM_NOTE,
  DECISION_FORM_ROUTES,
  DECISION_LISTS,
  LIVE_EVERY_PR_ID,
  PROPOSED_DECISION_GRANT,
  PROPOSED_DECISION_ROUTES,
  decisionNoteRoutes,
  type DecisionListCase,
} from './decisionNotesFixtures'
import { OnFixtures } from './onFixtures'

const noop = () => {}
const resolved = async () => {}
const FORM_NOTE_IDS: ReadonlySet<string> = new Set(DECISION_LISTS.replacesTwo.map((n) => n.id))

function Frame({ children, width = 760 }: { children: ReactNode; width?: number }) {
  return (
    <FilesProvider>
      <MemoryRouter>
        <div className="bg-(--surface-base) p-4 text-(--text-primary)" style={{ maxWidth: width }}>
          {children}
        </div>
      </MemoryRouter>
    </FilesProvider>
  )
}

/** The project's notes list on one fixture list, a fold opened by its words where named. */
function List({ list, open }: { list: DecisionListCase; open?: string }) {
  return (
    <OnFixtures routes={decisionNoteRoutes(DECISION_LISTS[list])}>
      <Frame>
        <ClickEach labels={open ? [open] : undefined}>
          <NotesSettings owner={{ kind: 'project', projectId: FAKE_PROJECT_ID }} />
        </ClickEach>
      </Frame>
    </OnFixtures>
  )
}

/** The edit form of a decision, drawn once the project's notes resolve its `&` names. */
function DecisionForm() {
  const { references } = useProjectReferenceRenderer({ projectId: FAKE_PROJECT_ID })
  const { paths } = useFiles()
  const onSearchFiles = useCallback((token: string) => rankMentionMatches(paths, token, 8), [paths])
  const probe = `&${LIVE_EVERY_PR_ID}`
  if (references.toTyped(probe) === probe) return null
  return (
    <div className="max-w-lg rounded-lg border border-(--border-subtle) bg-(--surface-overlay) p-4">
      <ProjectNotesForm
        mode={{ kind: 'edit', note: DECISION_FORM_NOTE, onSubmit: resolved }}
        onClose={noop}
        mentions={{
          onSearchFiles,
          onSearchReferences: references.searchWork,
          onSearchHandles: references.searchHandles,
        }}
        canonicalize={references.canonicalize}
        toTyped={references.toTyped}
        replacesText={(supersedes) =>
          supersedesAsText(supersedes, { kind: 'project' }, FORM_NOTE_IDS)
        }
      />
    </div>
  )
}

/** The agent's `proposeDecisionNote` row with its card open, the named ticks cleared. */
function ProposedCard({ cleared = [] }: { cleared?: readonly string[] }) {
  const grant = PROPOSED_DECISION_GRANT
  return (
    <OnFixtures routes={PROPOSED_DECISION_ROUTES}>
      <Frame width={720}>
        <ClearTicks labels={cleared}>
          <ToolCallCard
            toolCall={{
              toolCallId: 't-decision',
              name: 'proposeDecisionNote',
              arguments: grant.args,
              approvalId: grant.id,
            }}
            resultType="require_confirmation"
            selectable
            selected={false}
            onToggleSelect={noop}
            ask={grant}
            askOpen
          />
        </ClearTicks>
      </Frame>
    </OnFixtures>
  )
}

export const DECISION_NOTE_SCENES: Scene[] = [
  {
    id: 'decision-notes',
    title: 'Decision notes',
    component: 'NotesSettings · ProjectNotesForm · ToolAskApprovalPanel (proposeDecisionNote)',
    group: 'Settings',
    description:
      'A note used for a Decision says what it replaces through its own reference field: & a note, @ a file. In the notes list each decision comes first and folds "Replaces N" under it; a replaced note is listed nowhere else. A proposed decision is approved on its tool row, where each replaced note or file has a tick the person can clear before saving.',
    states: [
      {
        id: 'form',
        title: 'Form: Decision with Replaces',
        description: 'Editing a decision that replaces two notes and a file.',
        render: () => (
          <OnFixtures routes={DECISION_FORM_ROUTES}>
            <Frame width={560}>
              <DecisionForm />
            </Frame>
          </OnFixtures>
        ),
      },
      {
        id: 'list-closed',
        title: 'List: decision replacing 2, closed',
        description:
          'The decision first; its two replaced notes are folded under it, nowhere else.',
        render: () => <List list="replacesTwo" />,
      },
      {
        id: 'list-open',
        title: 'List: decision replacing 2, open',
        description: 'The fold opened: each replaced note struck through, with what it said.',
        render: () => <List list="replacesTwo" open="Replaces 2" />,
      },
      {
        id: 'list-file',
        title: 'List: decision replacing a file',
        description: 'A decision that replaces a file path, its fold opened.',
        render: () => <List list="replacesFile" open="Replaces 1" />,
      },
      {
        id: 'list-no-decisions',
        title: 'List: no decisions',
        description: 'No decision: the list reads as before.',
        render: () => <List list="noDecisions" />,
      },
      {
        id: 'card-all-ticked',
        title: 'Card: all ticked',
        description: 'The proposed decision on its row, replacing two notes and a file.',
        render: () => <ProposedCard />,
      },
      {
        id: 'card-one-cleared',
        title: 'Card: one cleared',
        description:
          'The release checklist cleared: saving leaves it out of what the decision replaces.',
        render: () => <ProposedCard cleared={[CLEARED_TICK]} />,
      },
    ],
  },
]
