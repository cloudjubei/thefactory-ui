import { processNeedsYouItemId } from 'thefactory-tools/utils'
import type { ProcessNeedsYouResolution } from 'thefactory-tools/types'
import {
  emptyHostProofDraft,
  groupHostProofTarget,
  groupProofPicks,
  HOST_PROOF_TEXT,
  type GroupProofSettleState,
  type GroupProofTargets,
  type HostProofDraft,
  type HostProofFeature,
  type HostProofPicking,
  type RunNeedsYouActions,
  type RunNeedsYouProofActions,
  type SignOffFilePlace,
  type UseSignOffFiles,
} from 'thefactory-ui/headless'

import { EVIDENCE_IDS, EVIDENCE_PROJECT } from './evidenceLinksFixtures'

const noop = () => {}

/** The report's "Needs you" items host proof is filed against. */
export const HOST_PROOF_ITEMS = [
  'Reload with one item saved and one left open — none of the filed captures show it.',
  'The e2e test “an item left open stays open after reload” has no passing run in the evidence store.',
  'Blur after save is untested: nothing asserts that only one save request goes out.',
]

/** The first item's id, whose form and filing the states show. */
export const HOST_PROOF_ITEM_ID = processNeedsYouItemId(HOST_PROOF_ITEMS[0]!)

const at = (text: string, over: Partial<ProcessNeedsYouResolution>) => {
  const itemId = processNeedsYouItemId(text)
  return { [itemId]: { itemId, text, kind: 'resolved' as const, at: 1, ...over } }
}

/** Two items covered by proof filed from the person's machine, one settled in words. */
export const HOST_PROOF_COVERED: Record<string, ProcessNeedsYouResolution> = {
  ...at(HOST_PROOF_ITEMS[0]!, {
    decidedBy: 'person',
    summary: 'Saved item after reload, open one still open',
    evidenceIds: [EVIDENCE_IDS.shot, EVIDENCE_IDS.tip],
  }),
  ...at(HOST_PROOF_ITEMS[1]!, {
    decidedBy: 'person',
    summary: 'Test run passed: `npx playwright test e2e/flows/open-items.spec.ts`',
    evidenceIds: [EVIDENCE_IDS.notes],
  }),
  ...at(HOST_PROOF_ITEMS[2]!, { decidedBy: 'person', summary: 'Fine as it is' }),
}

/** The features of the run being signed off, as the proof picker offers them. */
export const HOST_PROOF_FEATURES: HostProofFeature[] = [
  { id: 'f-open-items', title: 'Items left open stay open after reload' },
  { id: 'f-single-save', title: 'One save request per answer' },
]

const shot = (name: string) => ({ name, size: 1, blob: new Blob(['x']) })

/** Two screenshots chosen, labelled. */
export const HOST_PROOF_FILES_DRAFT: HostProofDraft = {
  ...emptyHostProofDraft(),
  files: [shot('01-before-reload.png'), shot('02-after-reload.png')],
  label: 'Saved item after reload, open one still open',
}

/** A passing e2e run typed in, its output pasted. */
export const HOST_PROOF_TEST_RUN_DRAFT: HostProofDraft = {
  ...emptyHostProofDraft('test-run'),
  testCommand: 'npx playwright test e2e/flows/open-items.spec.ts',
  testCommit: 'e9b1b62',
  testLog:
    'Running 2 tests using 1 worker\n  ✓ an item left open stays open after reload (41s)\n  2 passed (1.3m)',
  label: 'Passing e2e run on the host',
}

/** The same run typed in at a sign-off, against the feature it proves. */
export const HOST_PROOF_SIGN_OFF_DRAFT: HostProofDraft = {
  ...HOST_PROOF_TEST_RUN_DRAFT,
  featureId: 'f-open-items',
}

/** Proof taken and filed nowhere. */
export const HOST_PROOF_TAKEN: RunNeedsYouProofActions = {
  add: async () => undefined,
  onSettle: async () => true,
  features: HOST_PROOF_FEATURES,
}

/** The cards' actions, proof taken and filed nowhere. */
export const HOST_PROOF_ACTIONS: RunNeedsYouActions = {
  resolutions: undefined,
  projectId: EVIDENCE_PROJECT,
  evidenceStore: EVIDENCE_PROJECT,
  onDiscuss: noop,
  onResolve: noop,
  onTriage: noop,
  proof: HOST_PROOF_TAKEN,
}

/** Adding files at a sign-off, nothing on its way. */
export const HOST_PROOF_SIGN_OFF_FILES: UseSignOffFiles = {
  adding: null,
  error: null,
  added: [],
  add: async () => undefined,
}

/** One run's own sign-off. */
export const HOST_PROOF_RUN_PLACES: SignOffFilePlace[] = [
  { key: 'run-1', label: 'Add a file', target: { kind: 'run', runId: 'run-1' } },
]

/** A group's sign-off over two repos with a run each. */
export const HOST_PROOF_GROUP_PLACES: SignOffFilePlace[] = [
  {
    key: 'leg-web',
    label: 'Add a file to Web',
    repo: 'Web',
    target: { kind: 'group', groupRunId: 'g1', legId: 'leg-web' },
  },
  {
    key: 'leg-api',
    label: 'Add a file to API',
    repo: 'API',
    target: { kind: 'group', groupRunId: 'g1', legId: 'leg-api' },
  },
]

/** A test run filed at a sign-off, as the line under the buttons says it. */
export const HOST_PROOF_FILED: UseSignOffFiles = {
  ...HOST_PROOF_SIGN_OFF_FILES,
  added: [
    {
      evidenceId: 'ev-run',
      projectId: EVIDENCE_PROJECT,
      name: 'Passing e2e run on the host',
      kind: 'log',
      mediaType: 'text/plain',
      downloadPath: '/x',
      featureId: 'f-open-items',
      ranOn: 'host',
      testRun: {
        command: 'npx playwright test e2e/flows/open-items.spec.ts',
        commit: 'e9b1b62',
        result: 'passed',
      },
    },
  ],
}

/** What a group's two repos can be proven against: each one's features, and the report items still open. */
export const HOST_PROOF_GROUP_TARGETS: GroupProofTargets = {
  legs: [
    {
      legId: 'leg-web',
      projectId: 'web',
      features: HOST_PROOF_FEATURES,
      needsYou: [{ id: HOST_PROOF_ITEM_ID, text: HOST_PROOF_ITEMS[0]! }],
    },
    {
      legId: 'leg-api',
      projectId: 'api',
      features: [
        { id: 'f-route', title: 'Group proof upload names a leg’s feature or item' },
        { id: 'f-targets', title: 'List what a group’s proof can prove' },
      ],
      needsYou: [
        {
          id: processNeedsYouItemId(HOST_PROOF_ITEMS[2]!),
          text: HOST_PROOF_ITEMS[2]!,
        },
      ],
    },
  ],
}

const GROUP_REPOS = [
  { legId: 'leg-web', name: 'Web' },
  { legId: 'leg-api', name: 'API' },
]

/** A group's proof picker, loaded: features by repo, then the open items. */
export const HOST_PROOF_GROUP_PICKING: HostProofPicking = {
  groups: groupProofPicks(HOST_PROOF_GROUP_TARGETS, GROUP_REPOS),
  loading: false,
  targetOf: (pick) => groupHostProofTarget('g1', pick),
  settle: async () => true,
}

/** The same picker while what it offers is on its way. */
export const HOST_PROOF_GROUP_PICKING_LOADING: HostProofPicking = {
  ...HOST_PROOF_GROUP_PICKING,
  groups: [],
  loading: true,
}

/** A test run typed in at a group's sign-off, against one of API's features. */
export const HOST_PROOF_GROUP_FEATURE_DRAFT: HostProofDraft = {
  ...HOST_PROOF_TEST_RUN_DRAFT,
  testCommand: 'npx vitest run src/routes/runProof.integration.test.ts',
  testLog: '  ✓ files proof of a feature on the leg whose run carries it\n  44 passed (20s)',
  label: 'Route files on the right leg',
  pick: 'f:leg-api:f-route',
}

/** Two screenshots chosen at a group's sign-off, against Web's open "Needs you" item. */
export const HOST_PROOF_GROUP_ITEM_DRAFT: HostProofDraft = {
  ...HOST_PROOF_FILES_DRAFT,
  pick: `ny:leg-web:${HOST_PROOF_ITEM_ID}`,
}

/** The group's form open with nothing picked yet. */
export const HOST_PROOF_GROUP_EMPTY_DRAFT: HostProofDraft = {
  ...HOST_PROOF_FILES_DRAFT,
  label: '',
}

/** The test run filed at a group's sign-off, on API's run. */
export const HOST_PROOF_GROUP_FILED: UseSignOffFiles = {
  ...HOST_PROOF_SIGN_OFF_FILES,
  added: [
    {
      evidenceId: 'ev-group-run',
      projectId: 'api',
      name: 'Route files on the right leg',
      kind: 'log',
      mediaType: 'text/plain',
      downloadPath: '/x',
      featureId: 'f-route',
      ranOn: 'host',
      testRun: {
        command: 'npx vitest run src/routes/runProof.integration.test.ts',
        commit: 'e9b1b62',
        result: 'passed',
      },
    },
  ],
}

/** The group's route refused the proof: no leg carries what it named. */
export const HOST_PROOF_GROUP_REFUSED: UseSignOffFiles = {
  ...HOST_PROOF_SIGN_OFF_FILES,
  error:
    'No leg of this group carries f-route: file proof against one of its features or "Needs you" items.',
}

const GROUP_ITEM_KEY = `ny:leg-web:${HOST_PROOF_ITEM_ID}`
const GROUP_ITEM_LABEL = HOST_PROOF_TEXT.itemIn('Web', HOST_PROOF_ITEMS[0]!)

/** Web's item filed and being settled: gone from the picker at once. */
export const HOST_PROOF_GROUP_SETTLING: GroupProofSettleState = {
  hidden: [GROUP_ITEM_KEY],
  line: HOST_PROOF_TEXT.settling(GROUP_ITEM_LABEL),
}

/** Web's item not settled: back in the picker, with why. */
export const HOST_PROOF_GROUP_SETTLE_REFUSED: GroupProofSettleState = {
  hidden: [],
  error: HOST_PROOF_TEXT.notSettled,
}
