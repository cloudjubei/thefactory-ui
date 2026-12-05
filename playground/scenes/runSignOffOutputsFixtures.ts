import {
  SIGN_OFF_OUTPUT_TEXT,
  signOffOutputChips,
  signOffSectionKey,
  type SignOffOutputActions,
  type SignOffOutputPanelView,
  type SignOffOutputsData,
  type SignOffOutputsHeld,
} from 'thefactory-ui/headless'

/** A single run's own sign-off outputs, for the Tests switch on web and native. */
const POST = `:rocket: *ENG-214 Renewal date on the plan page* is ready for review

Ticket: https://acme.atlassian.net/browse/ENG-214
Backend: https://github.com/acme/acme-be/pull/412

*Tests*: The plan page shows the renewal date, and a plan with none shows no line.`

const POST_DETAILED = `:rocket: *ENG-214 Renewal date on the plan page* is ready for review

Ticket: https://acme.atlassian.net/browse/ENG-214
Backend: https://github.com/acme/acme-be/pull/412

*Tests*: Unit tests 48/48 passed, including 2 new for a plan with and without a renewal date.`

const KEY = signOffSectionKey('Slack Message', 'acme-be')

const view = (testDetail?: 'plain' | 'detailed'): SignOffOutputsData => ({
  canEditOutputs: true,
  outputs: [
    {
      label: 'Slack Message',
      perRepo: false,
      sections: [
        { projectId: 'acme-be', evidenceId: 'slack', ...(testDetail ? { testDetail } : {}) },
      ],
    },
  ],
})

const held = (over: Partial<SignOffOutputsHeld> = {}, text = POST): SignOffOutputsHeld => ({
  documents: {
    slack: {
      evidenceId: 'slack',
      projectId: 'acme-be',
      label: 'Slack Message',
      text,
      editable: true,
    },
  },
  documentErrors: {},
  drafts: {},
  saving: [],
  testDetails: {},
  rewriting: [],
  rewriteErrors: {},
  ...over,
})

/** The states of a single run's Tests switch, each as the panel draws it. */
export const RUN_SIGN_OFF_OUTPUT_STATES = {
  plain: () => [view(), held()] as const,
  rewriting: () =>
    [view(), held({ testDetails: { [KEY]: 'detailed' }, rewriting: [KEY] })] as const,
  kept: () => [view('detailed'), held({}, POST_DETAILED)] as const,
  'timed-out': () =>
    [view(), held({ rewriteErrors: { [KEY]: SIGN_OFF_OUTPUT_TEXT.rewriteTimedOut } })] as const,
} satisfies Record<string, () => readonly [SignOffOutputsData, SignOffOutputsHeld]>

export type RunSignOffOutputState = keyof typeof RUN_SIGN_OFF_OUTPUT_STATES

/** The panel of a single run's Slack Message in one of those states. */
export function runSignOffOutputPanel(state: RunSignOffOutputState): SignOffOutputPanelView {
  const [data, kept] = RUN_SIGN_OFF_OUTPUT_STATES[state]()
  return signOffOutputChips(data, kept, (id) => id)[0]!.panel
}

export const RUN_SIGN_OFF_OUTPUT_ACTIONS: SignOffOutputActions = {
  startEdit: () => {},
  changeDraft: () => {},
  cancelEdit: () => {},
  saveDraft: async () => false,
  keepEdit: async () => false,
  rewrite: async () => false,
}
