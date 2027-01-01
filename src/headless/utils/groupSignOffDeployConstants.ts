/** Every word of a group sign-off's deploy: the tick by Approve and the Deployment after it. */
export const GROUP_SIGN_OFF_DEPLOY_TEXT = {
  tick: 'Deploy the latest build',
  repoFrom: (repo: string, branch: string | undefined): string =>
    branch ? `${repo} from ${branch}` : repo,
  onceMerged: (repos: string): string => `${repos}, once merged`,
  then: 'Then deploys the latest build once merged.',
  heading: 'Deployment',
  deploying: 'Deploying',
  waiting: 'Once merged',
  deployed: 'Deployed',
  failed: 'Failed',
  open: 'Open Deployments',
} as const
