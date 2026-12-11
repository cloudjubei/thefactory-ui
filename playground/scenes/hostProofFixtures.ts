import { processNeedsYouItemId } from 'thefactory-tools/utils'
import type { ProcessNeedsYouResolution } from 'thefactory-tools/types'
import {
  emptyHostProofDraft,
  type HostProofDraft,
  type HostProofFeature,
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
