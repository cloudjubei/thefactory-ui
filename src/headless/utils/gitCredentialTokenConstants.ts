/** Every word of a git credential's Token field and of its row's token line. */
export const GIT_CREDENTIAL_TOKEN_COPY = {
  label: 'Token',
  own: 'Own token',
  connection: 'Connection',
  tokenField: 'Personal access token',
  connectionField: 'Connection',
  pickConnection: 'Pick a connection',
  noConnections: 'No connections yet.',
  rowLine: (connection: string): string => `Token from ${connection}`,
  goneRowLine: 'Token from a connection',
  goneField: 'This connection is gone. Pick another or use your own token.',
  noTokenField: 'This connection has no token. Add one on the connection or use your own.',
  goneRow: (credential: string): string =>
    `Its connection is gone, so pushes with ${credential} fail.`,
  noTokenRow: (connection: string, credential: string): string =>
    `${connection} has no token, so pushes with ${credential} fail.`,
  edit: 'Edit',
} as const
