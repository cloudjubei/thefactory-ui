import type { GroupSignOffData, GroupSignOffRepo, GroupSignOffState } from '../headless'

const REPO: GroupSignOffRepo = {
  legId: 'menu',
  projectId: 'menu',
  title: 'Print the menu',
  status: 'at-sign-off',
  runId: 'run-menu',
  branch: 'factory/menu',
  baseRef: 'main',
  evidence: [],
  pullRequest: { state: 'to-open', title: 'Print the menu', files: ['a.ts'], generated: [] },
  leftForYou: { needsYou: 0, followUps: 0, changes: 0 },
}

export const DECIDING: GroupSignOffData = {
  groupRunId: 'group-run',
  title: 'Print the menu',
  status: 'parked',
  canDecide: true,
  canRetry: false,
  canEditOutputs: true,
  canRevive: false,
  tickets: [],
  repos: [REPO],
  outputs: [],
  goingLive: { steps: [], words: '' },
  recordingRequired: false,
  recording: { script: [], extras: [], videos: [] },
  attachments: [],
  leftForYou: { needsYou: 0, followUps: 0, changes: 0, clean: true },
}

export const DOCUMENTS: GroupSignOffState = {
  data: undefined,
  readError: null,
  acting: undefined,
  actionError: null,
  documents: {},
  documentErrors: {},
  drafts: {},
  saving: [],
  testDetails: {},
  rewriting: [],
  rewriteErrors: {},
  recordingBusy: undefined,
  recordingError: null,
}
