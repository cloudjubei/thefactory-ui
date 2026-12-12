import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import {
  FilesProvider,
  RunNeedsYouProvider,
  type GroupProofSettleState,
  type HostProofDraft,
  type HostProofPicking,
  type NeedsYouProofState,
  type RunNeedsYouActions,
  type UseSignOffFiles,
} from 'thefactory-ui/headless'

import NeedsYouSection from '../../src/native/compound/process/signoff/NeedsYouSection'
import SignOffFileAdd from '../../src/native/compound/process/signoff/SignOffFileAdd'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { EVIDENCE_ROUTES } from '../scenes/evidenceLinksFixtures'
import {
  HOST_PROOF_ACTIONS,
  HOST_PROOF_COVERED,
  HOST_PROOF_FEATURES,
  HOST_PROOF_FILED,
  HOST_PROOF_FILES_DRAFT,
  HOST_PROOF_GROUP_EMPTY_DRAFT,
  HOST_PROOF_GROUP_FEATURE_DRAFT,
  HOST_PROOF_GROUP_FILED,
  HOST_PROOF_GROUP_ITEM_DRAFT,
  HOST_PROOF_GROUP_PICKING,
  HOST_PROOF_GROUP_PICKING_LOADING,
  HOST_PROOF_GROUP_PLACES,
  HOST_PROOF_GROUP_REFUSED,
  HOST_PROOF_GROUP_SETTLE_REFUSED,
  HOST_PROOF_GROUP_SETTLING,
  HOST_PROOF_ITEMS,
  HOST_PROOF_ITEM_ID,
  HOST_PROOF_RUN_PLACES,
  HOST_PROOF_SIGN_OFF_DRAFT,
  HOST_PROOF_SIGN_OFF_FILES,
  HOST_PROOF_TAKEN,
  HOST_PROOF_TEST_RUN_DRAFT,
} from '../scenes/hostProofFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const pickFiles = async () => []

function Phone({ children }: { children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <OnFixtures routes={EVIDENCE_ROUTES}>
      <FilesProvider>
        <ScrollView style={{ flex: 1, backgroundColor: theme.surface.base }}>
          <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>{children}</View>
        </ScrollView>
      </FilesProvider>
    </OnFixtures>
  )
}

const group = (
  picking: HostProofPicking,
  files: UseSignOffFiles = HOST_PROOF_SIGN_OFF_FILES,
  draft?: HostProofDraft,
  settleState?: GroupProofSettleState,
) => (
  <Phone>
    <SignOffFileAdd
      places={HOST_PROOF_GROUP_PLACES}
      files={files}
      pickFiles={pickFiles}
      proof={{ picking }}
      {...(draft ? { proofOpenFor: 'pick', proofDraft: draft } : {})}
      {...(settleState ? { settleState } : {})}
    />
  </Phone>
)

const ACTIONS: RunNeedsYouActions = {
  ...HOST_PROOF_ACTIONS,
  proof: { ...HOST_PROOF_TAKEN, pickFiles },
}

const section = (
  actions: RunNeedsYouActions,
  proofState?: Partial<NeedsYouProofState>,
  proofDraft?: HostProofDraft,
) => (
  <Phone>
    <RunNeedsYouProvider value={actions}>
      <NeedsYouSection
        section={{
          title: 'Needs you',
          summary: '',
          body: HOST_PROOF_ITEMS,
          open: true,
          attention: true,
        }}
        {...(proofState ? { proofState } : {})}
        {...(proofDraft ? { proofDraft } : {})}
      />
    </RunNeedsYouProvider>
  </Phone>
)

/**
 * Proof from the person's own machine on a phone, as web's `host-proof` scene:
 * `?view=host-proof-<state>` for each of its states.
 */
export const HOST_PROOF_VIEWS: NativeView[] = [
  {
    id: 'host-proof-needs-you-open',
    title: 'Open items offer Add proof',
    render: () => section(ACTIONS),
  },
  {
    id: 'host-proof-needs-you-files',
    title: 'Add proof: two screenshots chosen',
    render: () => section(ACTIONS, { formFor: HOST_PROOF_ITEM_ID }, HOST_PROOF_FILES_DRAFT),
  },
  {
    id: 'host-proof-needs-you-test-run',
    title: 'Add proof: a test run typed in',
    render: () => section(ACTIONS, { formFor: HOST_PROOF_ITEM_ID }, HOST_PROOF_TEST_RUN_DRAFT),
  },
  {
    id: 'host-proof-needs-you-filing',
    title: 'Shown covered at once while the proof is filed',
    render: () =>
      section(ACTIONS, { proving: { [HOST_PROOF_ITEM_ID]: HOST_PROOF_FILES_DRAFT.label } }),
  },
  {
    id: 'host-proof-needs-you-not-filed',
    title: 'The proof did not go through: the item is open again',
    render: () =>
      section(ACTIONS, { errors: { [HOST_PROOF_ITEM_ID]: '02-after-reload.png was not filed.' } }),
  },
  {
    id: 'host-proof-needs-you-covered',
    title: 'Items covered by proof show it',
    render: () => section({ ...ACTIONS, resolutions: HOST_PROOF_COVERED }),
  },
  {
    id: 'host-proof-sign-off-test-run',
    title: 'At a sign-off: a test run against a feature',
    render: () => (
      <Phone>
        <SignOffFileAdd
          places={HOST_PROOF_RUN_PLACES}
          files={HOST_PROOF_SIGN_OFF_FILES}
          pickFiles={pickFiles}
          proof={{ features: HOST_PROOF_FEATURES }}
          proofOpenFor="run-1"
          proofDraft={HOST_PROOF_SIGN_OFF_DRAFT}
        />
      </Phone>
    ),
  },
  {
    id: 'host-proof-sign-off-filed',
    title: 'At a sign-off: the test run filed',
    render: () => (
      <Phone>
        <SignOffFileAdd
          places={HOST_PROOF_RUN_PLACES}
          files={HOST_PROOF_FILED}
          pickFiles={pickFiles}
          proof={{ features: HOST_PROOF_FEATURES }}
        />
      </Phone>
    ),
  },
  {
    id: 'host-proof-group-sign-off',
    title: 'At a group’s sign-off: one Add proof',
    render: () => group(HOST_PROOF_GROUP_PICKING),
  },
  {
    id: 'host-proof-group-pick-loading',
    title: 'Group Add proof: what it can prove still loading',
    render: () => group(HOST_PROOF_GROUP_PICKING_LOADING, undefined, HOST_PROOF_GROUP_EMPTY_DRAFT),
  },
  {
    id: 'host-proof-group-pick-none',
    title: 'Group Add proof: nothing picked yet',
    render: () => group(HOST_PROOF_GROUP_PICKING, undefined, HOST_PROOF_GROUP_EMPTY_DRAFT),
  },
  {
    id: 'host-proof-group-pick-feature',
    title: 'Group Add proof: a test run against a repo’s feature',
    render: () => group(HOST_PROOF_GROUP_PICKING, undefined, HOST_PROOF_GROUP_FEATURE_DRAFT),
  },
  {
    id: 'host-proof-group-pick-item',
    title: 'Group Add proof: a Needs you item picked, File and settle offered',
    render: () => group(HOST_PROOF_GROUP_PICKING, undefined, HOST_PROOF_GROUP_ITEM_DRAFT),
  },
  {
    id: 'host-proof-group-pick-settling',
    title: 'Group Add proof: a Needs you item filed and settling',
    render: () => group(HOST_PROOF_GROUP_PICKING, undefined, undefined, HOST_PROOF_GROUP_SETTLING),
  },
  {
    id: 'host-proof-group-pick-settle-refused',
    title: 'Group Add proof: item not settled, back in the picker',
    render: () =>
      group(
        HOST_PROOF_GROUP_PICKING,
        undefined,
        HOST_PROOF_GROUP_ITEM_DRAFT,
        HOST_PROOF_GROUP_SETTLE_REFUSED,
      ),
  },
  {
    id: 'host-proof-group-pick-filed',
    title: 'Group Add proof: filed on the repo that carries it',
    render: () => group(HOST_PROOF_GROUP_PICKING, HOST_PROOF_GROUP_FILED),
  },
  {
    id: 'host-proof-group-pick-refused',
    title: 'Group Add proof: refused for what no repo carries',
    render: () => group(HOST_PROOF_GROUP_PICKING, HOST_PROOF_GROUP_REFUSED),
  },
]
