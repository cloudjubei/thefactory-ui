import { useCallback, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import {
  FilesProvider,
  rankMentionMatches,
  supersedesAsText,
  useFiles,
} from 'thefactory-ui/headless'
import ToolCallCard from '../../src/native/compound/chat/ToolCall/ToolCallCard'
import NotesSettings from '../../src/native/compound/settings/NotesSettings'
import ProjectNotesForm from '../../src/native/compound/settings/ProjectNotesForm'
import { useProjectReferenceRenderer } from '../../src/native/hooks/useReferenceRenderer'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import { ClearTicks, ClickEach } from '../scenes/clickOnce'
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
} from '../scenes/decisionNotesFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}
const resolved = async () => {}
const FORM_NOTE_IDS: ReadonlySet<string> = new Set(DECISION_LISTS.replacesTwo.map((n) => n.id))

function Phone({ children }: { children: ReactNode }) {
  return (
    <FilesProvider>
      <ScrollView contentContainerStyle={{ padding: 16, width: 390, maxWidth: '100%' }}>
        {children}
      </ScrollView>
    </FilesProvider>
  )
}

function List({ list, open }: { list: DecisionListCase; open?: string }) {
  return (
    <OnFixtures routes={decisionNoteRoutes(DECISION_LISTS[list])}>
      <Phone>
        <ClickEach labels={open ? [open] : undefined}>
          <NotesSettings owner={{ kind: 'project', projectId: FAKE_PROJECT_ID }} />
        </ClickEach>
      </Phone>
    </OnFixtures>
  )
}

function DecisionForm() {
  const { references } = useProjectReferenceRenderer({ projectId: FAKE_PROJECT_ID })
  const { paths } = useFiles()
  const onSearchFiles = useCallback((token: string) => rankMentionMatches(paths, token, 5), [paths])
  const probe = `&${LIVE_EVERY_PR_ID}`
  if (references.toTyped(probe) === probe) return null
  return (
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
  )
}

function ProposedCard({ cleared = [] }: { cleared?: readonly string[] }) {
  const grant = PROPOSED_DECISION_GRANT
  return (
    <OnFixtures routes={PROPOSED_DECISION_ROUTES}>
      <Phone>
        <ClearTicks labels={cleared}>
          <View>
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
          </View>
        </ClearTicks>
      </Phone>
    </OnFixtures>
  )
}

/**
 * Decision notes on a phone (`?state=`): the form with Decision and Replaces (`form`), the notes
 * list with a decision replacing two notes (`list-closed`, `list-open`), one replacing a file
 * (`list-file`), a list with no decisions (`list-no-decisions`), and the proposed decision's card
 * on its tool row (`card-all-ticked`, `card-one-cleared`).
 */
export const DECISION_NOTE_VIEWS: NativeView[] = [
  {
    id: 'decision-notes',
    title: 'Decision notes',
    render: (address) => {
      const state = address.get('state') ?? 'list-closed'
      if (state === 'form') {
        return (
          <OnFixtures routes={DECISION_FORM_ROUTES}>
            <Phone>
              <DecisionForm />
            </Phone>
          </OnFixtures>
        )
      }
      if (state === 'list-open') return <List list="replacesTwo" open="Replaces 2" />
      if (state === 'list-file') return <List list="replacesFile" open="Replaces 1" />
      if (state === 'list-no-decisions') return <List list="noDecisions" />
      if (state === 'card-all-ticked') return <ProposedCard />
      if (state === 'card-one-cleared') return <ProposedCard cleared={[CLEARED_TICK]} />
      return <List list="replacesTwo" />
    },
  },
]
