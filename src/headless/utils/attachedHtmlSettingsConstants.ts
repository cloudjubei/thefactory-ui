/** What the settings say around "Run scripts in attached HTML files". */
export const ATTACHED_HTML_SETTINGS_TEXT = {
  readFailed: (message: string) => `Couldn’t read that setting: ${message}`,
  saveFailed: (message: string) => `Couldn’t save that setting: ${message}`,
} as const
