import type { ReactNode } from 'react'
import { FilesProvider, runNeedsYouView, type RunNeedsYouActions } from 'thefactory-ui/headless'
import { ReferenceRenderingProvider } from 'thefactory-ui/web'

// Not on the package's public surface: the showcase reaches into the source, as the playground
// renders the library from source.
import NeedsYouCards from '../../src/web/compound/process/signoff/NeedsYouCards'
import SignOffFileAdd from '../../src/web/compound/process/signoff/SignOffFileAdd'
import type { NeedsYouProofState } from '../../src/headless/utils/runNeedsYouViewTypes'
import type { HostProofDraft } from '../../src/headless/utils/hostProofTypes'
import type { Scene } from '../showcase/types'
import { EVIDENCE_PROJECT, EVIDENCE_ROUTES } from './evidenceLinksFixtures'
import {
  HOST_PROOF_ACTIONS,
  HOST_PROOF_COVERED,
  HOST_PROOF_FEATURES,
  HOST_PROOF_FILED,
  HOST_PROOF_FILES_DRAFT,
  HOST_PROOF_GROUP_PLACES,
  HOST_PROOF_ITEMS,
  HOST_PROOF_ITEM_ID,
  HOST_PROOF_RUN_PLACES,
  HOST_PROOF_SIGN_OFF_DRAFT,
  HOST_PROOF_SIGN_OFF_FILES,
  HOST_PROOF_TEST_RUN_DRAFT,
} from './hostProofFixtures'
import { OnFixtures } from './onFixtures'

const noop = () => {}

const frame = (node: ReactNode) => (
  <OnFixtures routes={EVIDENCE_ROUTES}>
    <FilesProvider>
      <ReferenceRenderingProvider projectId={EVIDENCE_PROJECT} onOpen={noop}>
        <div className="flex max-w-[860px] flex-col p-3">{node}</div>
      </ReferenceRenderingProvider>
    </FilesProvider>
  </OnFixtures>
)

const cards = (
  actions: RunNeedsYouActions,
  proofState?: Partial<NeedsYouProofState>,
  proofDraft?: HostProofDraft,
) =>
  frame(
    <NeedsYouCards
      view={runNeedsYouView(HOST_PROOF_ITEMS, actions.resolutions, actions.projectId)}
      actions={actions}
      {...(proofState ? { proofState } : {})}
      {...(proofDraft ? { proofDraft } : {})}
    />,
  )

export const HOST_PROOF_SCENES: Scene[] = [
  {
    id: 'host-proof',
    title: 'Proof from your machine, against what it proves',
    component: 'NeedsYouCards · HostProofForm · SignOffFileAdd',
    group: 'Process',
    description:
      'A person proves a “Needs you” item with what they ran on their own machine: “Add proof” on its card takes screenshots or a test run’s command, commit, result and output, with what it shows in their words, filed as theirs, ran on the host, against that item — and settles the item covered by it at once. A covered item shows its proof as chips. At a sign-off, “Add proof” files the same against one of the run’s features; a group’s sign-off offers it per repo.',
    states: [
      {
        id: 'needs-you-open',
        title: 'Open items offer Add proof',
        render: () => cards(HOST_PROOF_ACTIONS),
      },
      {
        id: 'needs-you-files',
        title: 'Add proof: two screenshots chosen',
        render: () =>
          cards(HOST_PROOF_ACTIONS, { formFor: HOST_PROOF_ITEM_ID }, HOST_PROOF_FILES_DRAFT),
      },
      {
        id: 'needs-you-test-run',
        title: 'Add proof: a test run typed in',
        render: () =>
          cards(HOST_PROOF_ACTIONS, { formFor: HOST_PROOF_ITEM_ID }, HOST_PROOF_TEST_RUN_DRAFT),
      },
      {
        id: 'needs-you-filing',
        title: 'Shown covered at once while the proof is filed',
        render: () =>
          cards(HOST_PROOF_ACTIONS, {
            proving: { [HOST_PROOF_ITEM_ID]: HOST_PROOF_FILES_DRAFT.label },
          }),
      },
      {
        id: 'needs-you-not-filed',
        title: 'The proof did not go through: the item is open again',
        render: () =>
          cards(HOST_PROOF_ACTIONS, {
            errors: { [HOST_PROOF_ITEM_ID]: '02-after-reload.png was not filed.' },
          }),
      },
      {
        id: 'needs-you-covered',
        title: 'Items covered by proof show it',
        render: () => cards({ ...HOST_PROOF_ACTIONS, resolutions: HOST_PROOF_COVERED }),
      },
      {
        id: 'sign-off-test-run',
        title: 'At a sign-off: a test run against a feature',
        render: () =>
          frame(
            <SignOffFileAdd
              places={HOST_PROOF_RUN_PLACES}
              files={HOST_PROOF_SIGN_OFF_FILES}
              proof={{ features: HOST_PROOF_FEATURES }}
              proofOpenFor="run-1"
              proofDraft={HOST_PROOF_SIGN_OFF_DRAFT}
            />,
          ),
      },
      {
        id: 'sign-off-filed',
        title: 'At a sign-off: the test run filed',
        render: () =>
          frame(
            <SignOffFileAdd
              places={HOST_PROOF_RUN_PLACES}
              files={HOST_PROOF_FILED}
              proof={{ features: HOST_PROOF_FEATURES }}
            />,
          ),
      },
      {
        id: 'group-sign-off',
        title: 'At a group’s sign-off: proof per repo',
        render: () =>
          frame(
            <SignOffFileAdd
              places={HOST_PROOF_GROUP_PLACES}
              files={HOST_PROOF_SIGN_OFF_FILES}
              proof={{ features: [] }}
            />,
          ),
      },
    ],
  },
]
