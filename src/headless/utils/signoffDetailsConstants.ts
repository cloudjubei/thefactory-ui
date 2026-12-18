const files = (n: number): string => `${n} file${n === 1 ? '' : 's'}`

/** The words of the sign-off card's Details. */
export const SIGNOFF_DETAILS_COPY = {
  title: 'Details',
  scopeTitle: 'Outside the feature’s scope',
  acceptedTitle: 'Accepted by you',
  filesTitle: 'Files and proof',
  files,
  withoutVerify: (name: string): string => `${name} without Verify`,
  verifiedDry: (name: string): string => `${name} verified dry`,
  dropped: (count: number, mergeSha: string): string =>
    `${files(count)} dropped at ${mergeSha.slice(0, 7)}`,
  addFiles: 'Add a file · Add proof',
  scopeWord: (count: number): string => `${files(count)} outside scope`,
  acceptedWord: 'accepted by you',
  filesWord: 'files and proof',
  ticketWord: 'tickets',
  showFiles: 'Show files',
  separator: ' · ',
} as const
