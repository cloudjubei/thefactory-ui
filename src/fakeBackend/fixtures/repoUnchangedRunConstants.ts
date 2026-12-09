/** The run a sign-off that changes nothing in the repo is shown on, by the state it is in. */
export const FAKE_REPO_UNCHANGED_RUN_IDS = {
  'repo-free': 'run-repo-free',
  'repo-free-approving': 'run-repo-free-approving',
  'repo-free-approved': 'run-repo-free-approved',
  'committed-nothing': 'run-committed-nothing',
  'committed-nothing-approving': 'run-committed-nothing-approving',
  'committed-nothing-approved': 'run-committed-nothing-approved',
  'committed-nothing-old': 'run-committed-nothing-old',
} as const

/** The commit an older run's work branch was cut from, and was once read as already holding its work. */
export const FAKE_REPO_UNCHANGED_BASE_SHA = '1a4a545a9c3e0b7d2f61e8c45b0d7a93e12c6f08'
