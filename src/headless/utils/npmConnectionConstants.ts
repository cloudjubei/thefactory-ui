/** What the npm connection form and row say. */
export const NPM_CONNECTION_COPY = {
  kindLabel: 'npm',
  name: 'npm',
  token: 'Access token',
  tokenHint: 'An npm automation or granular token that can publish.',
  tokenEditHint: 'Leave empty to keep the token held.',
  tokenPlaceholder: 'npm_…',
  registry: 'Registry (optional)',
  registryHint: 'Empty uses registry.npmjs.org.',
  registryPlaceholder: 'https://registry.npmjs.org',
  check: 'Check',
  checking: 'checking…',
  checkFailed: 'Could not check the connection.',
  saveFailed: 'Could not save the connection.',
  save: 'Save',
  signedInAs: (username: string) => `Signed in as ${username}`,
  checkedAt: (when: string) => `checked ${when}`,
  signIn: 'Sign in with npm',
  signInHint: 'Opens npm in your browser. npm keeps a sign-in for a short while only.',
  waiting: 'Waiting for npm in your browser…',
  waitingHint: 'Sign in on npm’s page, then come back here.',
  signedIn: 'Signed in to npm. The connection is added.',
  done: 'Done',
  orToken: 'Or paste an access token',
  tokenLink: 'Get a token on npm',
  tokenHowTo:
    'Make a granular access token with Read and write on the packages to publish. Tick “Bypass two-factor authentication” so runs publish without a code.',
  signInFailed: 'Could not sign in to npm.',
  deleteTitle: 'Delete npm connection',
  deleteText: (name: string) =>
    `This removes "${name}". Deployments that publish to npm can no longer publish with it.`,
} as const

/** npm's own page on making and viewing access tokens. */
export const NPM_ACCESS_TOKENS_DOCS_URL =
  'https://docs.npmjs.com/creating-and-viewing-access-tokens'
