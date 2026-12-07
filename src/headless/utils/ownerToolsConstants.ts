/** What the owner's tools say, wherever they show. */
export const OWNER_TOOLS_COPY = {
  agentTools: 'Agent tools',
  switchLabel: 'Tools',
  stories: 'Stories',
  runs: 'Runs',
  noStories: 'No tools stories yet.',
  noRuns: 'No tools runs yet.',
  noFiles: 'No files yet.',
  pickFile: 'Pick a file to read.',
  loading: 'Loading tools…',
  filterFiles: 'Filter files…',
  fileCount: (count: number): string => `${count} file${count === 1 ? '' : 's'}`,
  readError: 'Could not read the file.',
  localOnly: 'Local only',
  remoteInSettings: 'Remote in Settings',
  pushed: 'Pushed after each merge',
  recent: 'Recent',
  showWork: 'Stories and runs',
  showFile: 'Back to the file',
} as const

/** How many finished tools runs the Tools tab lists under the current ones. */
export const OWNER_TOOLS_RECENT_RUNS = 5

/** What the tools' remote section in Settings says. */
export const TOOLS_REMOTE_COPY = {
  hint: 'Kept in a local git repo. Connect a remote to push it after each merge.',
  connect: 'Connect remote',
  url: 'Remote URL',
  urlHint: 'HTTPS or SSH. Every merge into the tools is pushed here.',
  placeholder: 'git@github.com:org/tools.git',
  submit: 'Connect',
  cancel: 'Cancel',
  pushed: 'Pushed after each merge',
  connecting: 'Connecting…',
  localOnly: 'Local only. Nothing is pushed.',
  failed: 'Could not connect the remote.',
} as const

/** What the tools file picker says. */
export const TOOLS_FILE_PICK_COPY = {
  choose: 'Choose',
  none: 'No file picked',
  close: 'Close',
  sheetTitle: 'Choose a tools file',
  noTools: 'No tools yet.',
  scriptSource: 'Script',
  fromTools: 'Tools file',
  fromInput: 'Launch input',
  inputPick: 'Input',
  noInput: 'Add a note or tools file input first.',
} as const

/** The kinds of launch input that pick a tools file: the file itself, or a ref whose patch can be one. */
export const PROCESS_TOOLS_FILE_INPUT_KINDS: readonly string[] = ['tools-file', 'refs']

/** The kinds of launch input a script step can read its script from. */
export const PROCESS_SCRIPT_INPUT_KINDS: readonly string[] = ['note-reference', 'tools-file']

/** The highlighting a tools file is read with, by extension. */
export const TOOLS_FILE_LANGUAGES: Readonly<Record<string, string>> = {
  ts: 'typescript',
  tsx: 'typescript',
  js: 'typescript',
  mjs: 'typescript',
  cjs: 'typescript',
  jsx: 'typescript',
  sh: 'bash',
  bash: 'bash',
  json: 'json',
  py: 'python',
  patch: 'diff',
  diff: 'diff',
}

/** The tab of a project or group that holds its tools. */
export const OWNER_TOOLS_TAB = 'tools'

/** The path segment a process run's page sits under. */
export const PROCESS_RUNS_SEGMENT = 'process-runs'

/** The id of the tools' remote section in Settings: what "Remote in Settings" scrolls to. */
export const TOOLS_REMOTE_SECTION_ID = 'tools-remote'

/** The path segment a chat's page sits under, in a project or a group. */
export const CHAT_SEGMENT = 'chat'

/** The path segment a story's page sits under, in a project or in an owner's Tools tab. */
export const STORIES_SEGMENT = 'stories'
