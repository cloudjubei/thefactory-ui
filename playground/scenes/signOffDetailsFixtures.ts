import type { ProcessDroppedChangeAcceptance } from 'thefactory-tools/types'
import {
  processDroppedChangeGroups,
  signoffCarriedPlaced,
  signoffDecisionItems,
  signoffDetailsView,
  signoffFeatureRow,
  type ProcessNamedLandingAction,
  type SignoffCarriedView,
  type SignoffDecisionItem,
} from 'thefactory-ui/headless'

/** Fixed sample data for the sign-off card's Details, from run b2dd6473 (story #168). */

const MERGE = '109308f4c2e1a0b9d8c7e6f5a4b3c2d1e0f9a8b7'
const STORY_RUN = 'b2dd6473-8c1e-4c5e-9b1a-6f2a7d0e1c55'
const FEATURE_RUN = 'c41d7e02-5a9b-4f3c-8e1d-2b6a7c9f0e13'

const KEPT_DEV = [
  'src/agentRunner/agentRunnerChatDispatch.ts',
  'src/agentRunner/agentRunnerCliDispatch.ts',
  'src/recordings/recordingsTypes.ts',
  'src/recordings/recordingsUtils.ts',
  'src/references/referencesTypes.ts',
  'src/references/referencesUtils.test.ts',
]
const KEPT_WORK = [
  'src/video/videoTimelineConstants.ts',
  'src/video/videoTimelineHelpers.test.ts',
  'src/video/videoTimelineHelpers.ts',
  'src/video/videoTimelineTypes.ts',
  'src/video/videoTimelineUtils.test.ts',
  'src/video/videoTimelineUtils.ts',
  'src/videoUse/videoUseUtils.test.ts',
  'src/videoUse/videoUseUtils.ts',
]

const REASON =
  'Dropping the other side of 109308f was right. The six caller files kept dev: the work only retargeted VideoMark imports onto thefactory-video, and dev retired those fields for app notes. The eight video files kept the work’s deletion: this feature requires src/video and src/videoUse to be gone, and dev’s edits on those copies are already in thefactory-video. Putting the files back would undo the move.'

const ACCEPTED: ProcessDroppedChangeAcceptance = {
  mergeSha: MERGE,
  files: [
    ...KEPT_DEV.map((path) => ({ path, kept: 'base' as const })),
    ...KEPT_WORK.map((path) => ({ path, kept: 'work' as const })),
  ],
  note: REASON,
  at: 3,
  stepId: 'checks',
  decidedBy: 'person',
  decidedVia: 'web',
}

/** The one merge accepted dropping changes: 14 files, the reason once. */
export const SIGN_OFF_DETAILS_DROPPED = processDroppedChangeGroups({
  projectId: 'thefactory-tools',
  workBranch: { name: 'factory/video-package-b2dd6473', baseRef: 'dev', baseSha: 'b'.repeat(40) },
  droppedChangesAccepted: [ACCEPTED],
})

/** The 86 changed files a code review was told lie outside the feature's scope. */
export const SIGN_OFF_DETAILS_OUTSIDE_SCOPE: string[] = [
  'eslint.config.js',
  'src/agent/agentUtils.ts',
  'src/agentRunner/agentRunnerSystemPrompt.test.ts',
  'src/agentRunner/agentRunnerSystemPrompt.ts',
  'src/appNotes/appNotePictureHelpers.ts',
  ...Array.from(
    { length: 81 },
    (_, i) => `src/video/moved/file${String(i + 1).padStart(2, '0')}.ts`,
  ),
]

/** #168.1 was carried past Verify by the person. */
export const SIGN_OFF_DETAILS_ATTENTION: SignoffDecisionItem[] = signoffDecisionItems({
  request: undefined,
  fix: undefined,
  attention: [
    {
      key: 'f1-0',
      sectionId: 'f1',
      dependency: undefined,
      label: '#168.1',
      text: 'was accepted by you without its Verify step passing.',
      action: 'See what Verify said',
    },
  ],
})

/** Details as the card folds them: scope, what was accepted, files and proof. */
export const SIGN_OFF_DETAILS_VIEW = signoffDetailsView({
  outsideScope: SIGN_OFF_DETAILS_OUTSIDE_SCOPE,
  sections: [{ name: '#168.1', standing: 'accepted', mode: 'live' }],
  dropped: SIGN_OFF_DETAILS_DROPPED,
  filesAndProof: true,
  ticket: undefined,
})!

const CARRIED: SignoffCarriedView = {
  tryThese: {
    title: 'Try these',
    note: 'Not shown before the sign-off, so not proven. Try them on the build.',
    groups: [
      {
        key: `${FEATURE_RUN}:verify-1`,
        runId: FEATURE_RUN,
        featureId: 'f1',
        points: ['Real-backend execution of the video package switch'],
      },
    ],
  },
}

const SECTIONS = [{ key: 'f1', featureId: 'f1', runIds: [FEATURE_RUN] }]

/** Nothing to try: no build offered and no screens needed — the point moves onto its feature. */
export const SIGN_OFF_NOTHING_TO_TRY = signoffCarriedPlaced(CARRIED, {
  tryable: false,
  sections: SECTIONS,
})

/** A build offered: the card stays as it is. */
export const SIGN_OFF_BUILD_TO_TRY = signoffCarriedPlaced(CARRIED, {
  tryable: true,
  sections: SECTIONS,
})

/** The feature row the point sits on, under its proof plan. */
export const SIGN_OFF_DETAILS_FEATURE_ROW = signoffFeatureRow({
  key: 'f1',
  dependency: undefined,
  label: '#168.1',
  title: 'thefactory-tools uses thefactory-video',
  proofPlan: [
    { kind: 'unit-tests', label: 'Unit tests', word: 'Met', detail: '12 new', tone: 'done' },
    { kind: 'checks', label: 'Checks', word: 'Met', detail: 'all green', tone: 'done' },
    { kind: 'code-review', label: 'Code review', word: 'Met', detail: 'approved', tone: 'done' },
    {
      kind: 'live-backend',
      label: 'Live backend',
      word: 'Not shown',
      detail: 'Not run against the live backend',
      tone: 'neutral',
    },
  ],
  acceptance: undefined,
  judgement: undefined,
  criteriaMet: { met: 0, total: 1 },
  status: { tone: 'review', label: 'Accepted unchecked' },
  facts: { costLabel: '$6.54', durationLabel: '6h 57m' },
})

/** "Merged another way?" offered at the sign-off: nothing is sent from a showcase. */
export const SIGN_OFF_DETAILS_NAMED: ProcessNamedLandingAction = {
  busy: false,
  error: null,
  onSettle: async () => false,
}

export { STORY_RUN as SIGN_OFF_DETAILS_RUN_ID }
