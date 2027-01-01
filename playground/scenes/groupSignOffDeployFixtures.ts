import type {
  GroupSignOffData,
  GroupSignOffDecision,
  GroupSignOffRepo,
  GroupSignOffState,
  SignOffOutputActions,
} from 'thefactory-ui/headless'

/** Which repos of the board have a saved deployment, as its Recipes choice says. */
export type DeployRecipes = 'two' | 'none'

export const DEPLOY_RECIPES: readonly DeployRecipes[] = ['two', 'none']

export const DEPLOY_RECIPE_LABELS: Record<DeployRecipes, string> = {
  two: 'Two repos',
  none: 'None',
}

const noop = () => {}
const refused = async () => false

export const DEPLOY_OUTPUT_ACTIONS: SignOffOutputActions = {
  startEdit: noop,
  changeDraft: noop,
  cancelEdit: noop,
  saveDraft: refused,
  keepEdit: refused,
  rewrite: refused,
}

const repo = (projectId: string, title: string, baseRef: string): GroupSignOffRepo => ({
  legId: projectId,
  projectId,
  title,
  status: 'at-sign-off',
  runId: `run-${projectId}`,
  branch: `factory/eng-214-${projectId}`,
  baseRef,
  evidence: [],
  pullRequest: {
    state: 'to-open',
    title: `ENG-214 ${title}`,
    files: ['a.ts', 'b.ts'],
    generated: [],
  },
  leftForYou: { needsYou: 0, followUps: 0, changes: 0 },
})

const REPOS = [
  repo('acme-be', 'Return the renewal date', 'main'),
  repo('acme-ios', 'Renewal date on iPhone', 'develop'),
  repo('acme-android', 'Renewal date on Android', 'dev'),
]

/** The repos with a saved deployment: the backend and the iPhone app. */
const RECIPE_LEGS = REPOS.slice(0, 2).map((r) => ({
  legId: r.legId,
  projectId: r.projectId,
  title: r.title,
  baseBranch: r.baseRef,
}))

const base = (recipes: DeployRecipes): GroupSignOffData => ({
  groupRunId: 'group-run',
  title: 'Renewal date everywhere',
  status: 'parked',
  canDecide: true,
  canRetry: false,
  canEditOutputs: true,
  tickets: [
    {
      provider: 'jira',
      externalId: 'ENG-214',
      url: 'https://acme.atlassian.net/browse/ENG-214',
      title: 'Renewal date everywhere',
    },
  ],
  repos: REPOS,
  outputs: [],
  goingLive: { steps: [], words: '' },
  recordingRequired: false,
  recording: { script: [], extras: [], videos: [] },
  attachments: [],
  leftForYou: { needsYou: 0, followUps: 0, changes: 0, clean: true },
  canRevive: false,
  ...(recipes === 'two' ? { deploys: { legs: RECIPE_LEGS, canDeployNow: false } } : {}),
})

/** The sign-off before approval. */
export const beforeApproval = (recipes: DeployRecipes): GroupSignOffData => base(recipes)

/** How each started deploy stands on the board after approval. */
export type DeployProgress = 'waiting' | 'deploying' | 'deployed' | 'failed' | 'mixed'

const DEPLOY_FAILED_REASON = 'The build step failed: npm ci exited with code 1.'

/** What one repo's deploy says of how it stands, in a board's case: `mixed` has the first deployed and the second failed. */
function progressOf(progress: DeployProgress, at: number, projectId: string) {
  const status = progress === 'mixed' ? (at === 0 ? 'deployed' : 'failed') : progress
  return {
    status,
    ...(status !== 'waiting' ? { deploymentId: `deploy-${projectId}` } : {}),
    ...(status === 'failed' ? { reason: DEPLOY_FAILED_REASON } : {}),
  } as const
}

/**
 * The sign-off after an approval, every pull request merged: the deploys it
 * asked for, standing as `progress` says, or none when it asked for none.
 */
export function afterApproval(
  recipes: DeployRecipes,
  decision: Pick<GroupSignOffDecision, 'deployLegIds'>,
  progress: DeployProgress = 'deploying',
): GroupSignOffData {
  const asked = new Set(decision.deployLegIds ?? [])
  return {
    ...base('none'),
    status: 'succeeded',
    canDecide: false,
    canEditOutputs: false,
    repos: REPOS.map((r, at) => ({
      ...r,
      status: 'integrated',
      pullRequest: {
        state: 'merged',
        title: r.pullRequest.title,
        url: `https://github.com/acme/${r.projectId}/pull/${480 + at}`,
      },
    })),
    ...(recipes === 'two'
      ? {
          deploys: {
            canDeployNow: true,
            legs: RECIPE_LEGS.map((leg, at) =>
              asked.has(leg.legId)
                ? {
                    ...leg,
                    progress: progressOf(progress, at, leg.projectId),
                    deploy: {
                      legId: leg.legId,
                      projectId: leg.projectId,
                      askedAt: 1,
                      by: 'person' as const,
                      triedAt: 2,
                      deploymentRunId: `deploy-${leg.projectId}`,
                    },
                  }
                : leg,
            ),
          },
        }
      : {}),
  }
}

export const deployBoardState = (): GroupSignOffState => ({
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
})

export const deployNameOf = (projectId: string): string => projectId
