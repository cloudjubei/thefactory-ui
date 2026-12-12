/** What a test run's log is named when it is filed. */
export const HOST_PROOF_LOG_NAME = 'test-run.log'

/** A commit as a test run names it: a 7 to 40 character hex sha. */
export const HOST_PROOF_COMMIT_PATTERN = /^[0-9a-f]{7,40}$/i

export const HOST_PROOF_TEXT = {
  open: 'Add proof',
  openTo: (repo: string) => `Add proof to ${repo}`,
  title: 'Proof from your machine',
  files: 'Files',
  testRun: 'Test run',
  chooseFiles: 'Choose files',
  label: 'What it shows',
  labelHint: 'Optional',
  feature: 'Proves',
  noFeature: 'Nothing in particular',
  choosePick: 'Choose one',
  loadingPicks: 'Loading…',
  needsPick: 'Choose what it proves.',
  needsYouGroup: 'Needs you',
  settling: (label: string) => `Settling “${label}”…`,
  settled: (label: string) => `Settled “${label}”.`,
  itemIn: (repo: string, text: string) => `${repo} · ${text}`,
  command: 'Command',
  commandHint: 'npx playwright test e2e/flows/…',
  commit: 'Commit',
  commitHint: 'sha, optional',
  result: 'Result',
  passed: 'Passed',
  failed: 'Failed',
  log: 'Output',
  logHint: 'Paste the run’s output, optional',
  submit: 'File proof',
  submitAndSettle: 'File and settle',
  cancel: 'Cancel',
  filing: 'Filing proof…',
  needsFile: 'Choose a file.',
  needsCommand: 'Give the command that ran.',
  badCommit: 'The commit is a 7 to 40 character sha.',
  notFiled: (name: string) => `${name} was not filed.`,
  notSettled: 'The proof was filed, but the item was not settled.',
  filed: (count: number) => `Filed ${count === 1 ? '1 file' : `${count} files`}.`,
  testRunSummary: (command: string, result: string) => `Test run ${result}: \`${command}\``,
  filesSummary: (count: number) =>
    `Proven on the host by ${count === 1 ? '1 file' : `${count} files`}`,
  onHost: 'on the host',
  coveredBy: 'Proof',
}

/** The heading key the open "Needs you" items go under in a group's proof picker. */
export const HOST_PROOF_NEEDS_YOU_GROUP_KEY = 'needs-you'

/** The key a picking sign-off's one "Add proof" opens under, as a showcase state names it. */
export const HOST_PROOF_PICK_KEY = 'pick'
