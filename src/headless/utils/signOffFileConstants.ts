export const SIGN_OFF_FILE_TEXT = {
  add: 'Add a file',
  addTo: (repo: string) => `Add a file to ${repo}`,
  adding: (name: string) => `Adding ${name}…`,
  added: (name: string) => `Added ${name}. Name it in the update in backticks to attach it.`,
  failed: 'The file was not added.',
  noUriSender: 'This app cannot add a file from here.',
  busy: 'One file at a time.',
}
