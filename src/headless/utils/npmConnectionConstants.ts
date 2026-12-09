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
  deleteTitle: 'Delete npm connection',
  deleteText: (name: string) =>
    `This removes "${name}". Deployments that publish to npm can no longer publish with it.`,
} as const
