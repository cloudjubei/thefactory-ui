/** What `POST /process-runs` takes of a launch card's decision. */
export const PROCESS_RUN_START_BODY_KEYS: readonly string[] = [
  'inputValues',
  'title',
  'note',
  'baseBranch',
  'runner',
  'cliTool',
  'cliModel',
  'cliCredentialId',
  'llmConfigId',
  'effort',
  'turnLimit',
  'spendCapUsd',
  'stepSpendCapUsd',
  'wallClockMs',
  'maxIterations',
  'questionCap',
  'checkTimeoutMs',
  'fakeDataInProduct',
  'groupStoryId',
  'supervisor',
]

/** What of a decision is about a project's checkout, which a group's run has none of. */
export const PROCESS_RUN_START_CHECKOUT_KEYS: readonly string[] = [
  'baseBranch',
  'fakeDataInProduct',
]

/** What of a decision only a group's run takes: the group story its legs run. */
export const PROCESS_RUN_START_GROUP_KEYS: readonly string[] = ['groupStoryId']
