import type { ReactNode } from 'react'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  CliConfigsProvider,
  GitCredentialsProvider,
  GitProvider,
  ProjectsProvider,
  StoriesProvider,
  type PendingQuestionGrant,
  type PendingToolGrant,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import { ToolCallCard, renderToolPreview, type ToolCallCardProps } from 'thefactory-ui/web'
// Not on the package's public surface: the chat renders them itself. The showcase reaches into
// the source for them, as the playground renders the library from source anyway.
import AgentQuestionCard from '../../src/web/compound/chat/AgentQuestionCard'
import ApprovalPanel from '../../src/web/compound/chat/ApprovalPanel'
import CredentialCaptureCard from '../../src/web/compound/chat/CredentialCaptureCard'
import type { CredentialCapture } from '../../src/headless/utils/credentialCaptureTypes'
import type { Scene } from '../showcase/types'
import {
  ALREADY_HANDLED_CALL,
  ALREADY_HANDLED_RESULT,
  LIVE_ASK_CALL,
  SAME_CALL_RAN_CALL,
} from './alreadyHandledFixtures'

const noop = () => {}
const never = () => new Promise<void>(noop)

const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }

/**
 * What the chat's cards read around them — the project, its stories, its git — with no backend:
 * no address to reach and no token, so nothing is fetched and every list is empty.
 */
function Offline({ children }: { children: ReactNode }) {
  return (
    <AuthProvider storage={{ read: () => null, write: noop }}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
        <AppSettingsProvider storage={MEMORY}>
          <ProjectsProvider>
            <GitCredentialsProvider>
              <GitProvider storage={MEMORY}>
                <StoriesProvider>{children}</StoriesProvider>
              </GitProvider>
            </GitCredentialsProvider>
          </ProjectsProvider>
        </AppSettingsProvider>
      </ApiProvider>
    </AuthProvider>
  )
}

/** A column of a turn's rows, as the chat lays them out. */
function Rows({ rows }: { rows: ToolCallCardProps[] }) {
  return (
    <Offline>
      <div className="flex max-w-2xl flex-col gap-2">
        {rows.map((row) => (
          <ToolCallCard key={String(row.toolCall.toolCallId)} {...row} />
        ))}
      </div>
    </Offline>
  )
}

/** A grant whose decision goes nowhere — the row stays as it is drawn. */
function ask(
  id: string,
  toolName: string,
  args: Record<string, unknown>,
  detail: unknown,
  extra: Partial<PendingToolGrant> = {},
): PendingToolGrant {
  return {
    id,
    chatRunner: 'cli',
    label: toolName,
    toolName,
    args,
    detail: { tool: toolName, args, detail },
    alwaysAllowScopes: [],
    grantCovers: 'exact-call',
    inline: true,
    decide: never,
    ...extra,
  }
}

/** The row of a call waiting on `grant`, decided on the row: its toggle off, its card shut or open. */
function row(grant: PendingToolGrant, open = false): ToolCallCardProps {
  const scopes = grant.alwaysAllowScopes ?? []
  return {
    toolCall: {
      toolCallId: `t-${grant.id}`,
      name: grant.toolName ?? grant.label,
      arguments: grant.args,
      approvalId: grant.id,
    },
    resultType: 'require_confirmation',
    selectable: true,
    selected: false,
    onToggleSelect: noop,
    ...(scopes.length > 0
      ? {
          alwaysAllowScopes: scopes,
          grantCovers: grant.grantCovers ?? 'exact-call',
          onAlwaysAllow: noop,
        }
      : {}),
    ask: grant,
    askOpen: open,
  }
}

const HOST_FILE = ask(
  'host-file',
  'requestHostFileRead',
  { path: '~/Downloads/crash.log', reason: 'The crash log you mentioned is outside the project.' },
  { path: '/Users/me/Downloads/crash.log', size: '18 KB', sizeBytes: 18432, lines: 'lines 1–200' },
)

const NETWORK = ask(
  'network',
  'requestNetworkUnlock',
  { host: 'registry.npmjs.org', reason: 'npm install needs the registry.' },
  undefined,
  { alwaysAllowScopes: ['chat', 'everywhere'], trustableSite: 'registry.npmjs.org' },
)

const COMMIT = ask(
  'commit',
  'commitGitChanges',
  {
    paths: ['src/showcase/registry.ts', 'src/showcase/scenes/askRows.tsx'],
    message: 'Showcase the asks decided on their rows',
    reason: 'The scenes are written and the registry test passes.',
  },
  {
    operation: 'commit',
    headline: 'Commit 2 files to work/showcase-asks',
    projectId: 'thefactory-ui',
    repoPath: '/Users/me/thefactory-ui',
    branch: 'work/showcase-asks',
    warning: 'This changes your real repository at /Users/me/thefactory-ui',
    identity: { name: 'Overseer', email: 'overseer@example.com' },
    message: 'Showcase the asks decided on their rows',
    edits: [
      {
        arg: 'message',
        label: 'Commit message',
        value: 'Showcase the asks decided on their rows',
        multiline: true,
        required: true,
      },
    ],
    diff: {
      files: [
        { path: 'src/showcase/registry.ts', status: 'modified' },
        { path: 'src/showcase/scenes/askRows.tsx', status: 'added' },
      ],
      patch: [
        'diff --git a/src/showcase/registry.ts b/src/showcase/registry.ts',
        '--- a/src/showcase/registry.ts',
        '+++ b/src/showcase/registry.ts',
        '@@ -1,3 +1,4 @@',
        " import { ACCEPTED_UNCHECKED_SCENES } from '../scenes/acceptedUnchecked'",
        "+import { ASK_ROW_SCENES } from '../scenes/askRows'",
        " import { ACTIVITY_STOP_SCENES } from '../scenes/activityStop'",
        'diff --git a/src/showcase/scenes/askRows.tsx b/src/showcase/scenes/askRows.tsx',
        'new file mode 100644',
        '--- /dev/null',
        '+++ b/src/showcase/scenes/askRows.tsx',
        '@@ -0,0 +1,2 @@',
        "+import type { Scene } from '../showcase/types'",
        '+export const ASK_ROW_SCENES: Scene[] = []',
      ].join('\n'),
      patchTruncated: false,
    },
    facts: ['On top of 4f2a9c1 — Mobile parity gaps.'],
  },
)

const PROJECT_SCRIPT_ARGS = { script: 'monitor:sources', args: ['--adopt-proposal=r4'] }

const PROJECT_SCRIPT = ask('project-script', 'runProjectScript', PROJECT_SCRIPT_ARGS, undefined)

/** The same call once it ran: its row reads as a shell command's does, whichever agent ran it. */
const PROJECT_SCRIPT_RAN: ToolCallCardProps = {
  toolCall: {
    toolCallId: 't-project-script-ran',
    name: 'runProjectScript',
    arguments: PROJECT_SCRIPT_ARGS,
  },
  resultType: 'success',
  durationMs: 12_400,
  result: {
    script: 'monitor:sources',
    status: 'passed',
    summary:
      'npm run monitor:sources -- --adopt-proposal=r4 exited 0 after 12s. 2 files changed in your workspace.',
    command: 'npm run monitor:sources -- --adopt-proposal=r4',
    exitCode: 0,
    durationMs: 12_400,
    stdout: 'Adopting proposal r4…\nWrote games/starcraft-tmg/sources/revisions.json\nDone.\n',
    stderr: '',
    changedFiles: [
      'games/starcraft-tmg/sources/revisions.json',
      'games/starcraft-tmg/sources/report.md',
    ],
  },
  renderResult: (args) => renderToolPreview(args),
}

const STOP_RUN = ask(
  'stop-run',
  'stopProcessRun',
  { runId: 'run-7b3e', reason: 'You said to stop the rules audit; it is on the wrong branch.' },
  { runTitle: 'WarGames — rules audit, round 2' },
)

const REMOVE_PROJECT = ask(
  'remove-project',
  'removeProject',
  { projectId: 'wargames-old', reason: 'You asked to drop the old copy.' },
  "Remove the project 'WarGames (old copy)' from the overseer — its chats, runs and stories go with it",
)

const DELETE_SCREEN = ask(
  'delete-screen',
  'deleteDesignScreen',
  { screenId: 'scr-eval', reason: 'It repeats the Evaluation screen of the Viewer app.' },
  "Delete the screen 'Evaluation (old)' (3 states, 12 images) from Viewer in project 'thefactory-ui'",
)

const QUESTION: PendingQuestionGrant = {
  id: 'question',
  chatRunner: 'cli',
  label: 'askUser',
  toolName: 'askUser',
  args: {},
  question: {
    question: 'Which branch should the showcase work go on?',
    context: 'work/showcase-asks holds yesterday’s draft; main is clean.',
    options: [
      { label: 'work/showcase-asks', recommended: true },
      { label: 'A new branch from main' },
    ],
  },
  decide: never,
  answer: never,
} as unknown as PendingQuestionGrant

const CREDENTIAL: CredentialCapture = {
  id: 'cap-git',
  purpose: 'Push the showcase branch to GitHub',
  provider: 'git',
  status: 'requested',
  requestedAt: '2026-10-29T09:00:00.000Z',
}

const LAUNCH: PendingToolGrant = {
  id: 'launch',
  chatRunner: 'cli',
  label: 'startFeatureWork',
  toolName: 'startFeatureWork',
  args: { storyId: 's21', reason: 'The story is ready; you asked to start it.' },
  alwaysAllowScopes: [],
  grantCovers: 'exact-call',
  decide: never,
}

const LAUNCH_WITH_FILES_ARGS = {
  mode: 'process',
  files: [
    '.cache/starcraft-tmg/monitor/latest-source-status.json',
    '.cache/starcraft-tmg/monitor/latest-proposal.json',
    '.cache/starcraft-tmg/downloads/StarCraft-Zerg-Zagara_EN.pdf',
  ],
}

const LAUNCH_WITH_FILES: PendingToolGrant = {
  ...LAUNCH,
  id: 'launch-files',
  args: LAUNCH_WITH_FILES_ARGS,
  detail: { tool: 'startFeatureWork', args: LAUNCH_WITH_FILES_ARGS },
}

/** The rows of asks that closed themselves: a muted tick, "Already handled" and why — nothing to decide. */
const ALREADY_HANDLED: ToolCallCardProps = {
  toolCall: ALREADY_HANDLED_CALL,
  resultType: 'not_allowed',
  result: ALREADY_HANDLED_RESULT,
}

const SAME_CALL_RAN: ToolCallCardProps = {
  toolCall: SAME_CALL_RAN_CALL,
  resultType: 'not_allowed',
  result: { outcome: 'expired', reason: SAME_CALL_RAN_CALL.alreadyHandled },
}

const LIVE_BESIDE_HANDLED: ToolCallCardProps = {
  toolCall: LIVE_ASK_CALL,
  resultType: 'require_confirmation',
  selectable: true,
  selected: false,
  onToggleSelect: noop,
}

/** Sized like the dock it replaces the composer in. */
export function Dock({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-2xl rounded-xl border border-(--border-subtle) bg-(--surface-base) p-3">
      {children}
    </div>
  )
}

export const ASK_ROW_SCENES: Scene[] = [
  {
    id: 'tool-call-ask-rows',
    title: 'Asks decided on their rows',
    component: 'ToolCallCard (ask), ToolAskRowCard',
    group: 'Chat',
    description:
      'Every ask a tool call raises is decided on that call’s own row: compact, it reads the card’s headline — the path, the host, the commit, the run — with “Cannot be undone” on a destructive one, a toggle and Always allow where it is offered; a click opens the very card the bottom view showed, which decides it the same way. Several asks in one turn go with one Resume.',
    states: [
      {
        id: 'host-file-read',
        title: 'Read a file on this computer',
        render: () => <Rows rows={[row(HOST_FILE)]} />,
      },
      {
        id: 'host-file-read-open',
        title: 'Read a file on this computer — opened',
        render: () => <Rows rows={[row(HOST_FILE, true)]} />,
      },
      {
        id: 'network-unlock',
        title: 'Reach a host',
        render: () => <Rows rows={[row(NETWORK)]} />,
      },
      {
        id: 'network-unlock-open',
        title: 'Reach a host — opened, with Trust this site',
        render: () => <Rows rows={[row(NETWORK, true)]} />,
      },
      {
        id: 'project-script',
        title: 'Run a project command',
        description:
          'An agent with no shell of its own (an API model) runs the project’s declared scripts with runProjectScript; in a chat it asks first, unless the chat is on auto.',
        render: () => <Rows rows={[row(PROJECT_SCRIPT)]} />,
      },
      {
        id: 'project-script-open',
        title: 'Run a project command — opened',
        render: () => <Rows rows={[row(PROJECT_SCRIPT, true)]} />,
      },
      {
        id: 'project-script-ran',
        title: 'Run a project command — ran',
        description:
          'Once run, its row opens to the command line and what it printed, as a CLI agent’s shell command does.',
        render: () => <Rows rows={[PROJECT_SCRIPT_RAN]} />,
      },
      { id: 'git-commit', title: 'Commit', render: () => <Rows rows={[row(COMMIT)]} /> },
      {
        id: 'git-commit-open',
        title: 'Commit — opened, with its diff',
        render: () => <Rows rows={[row(COMMIT, true)]} />,
      },
      { id: 'run-action', title: 'Stop a run', render: () => <Rows rows={[row(STOP_RUN)]} /> },
      {
        id: 'run-action-open',
        title: 'Stop a run — opened',
        render: () => <Rows rows={[row(STOP_RUN, true)]} />,
      },
      {
        id: 'destructive',
        title: 'Remove a project (cannot be undone)',
        render: () => <Rows rows={[row(REMOVE_PROJECT)]} />,
      },
      {
        id: 'destructive-open',
        title: 'Remove a project — opened',
        render: () => <Rows rows={[row(REMOVE_PROJECT, true)]} />,
      },
      {
        id: 'design-delete',
        title: 'Delete a design screen',
        render: () => <Rows rows={[row(DELETE_SCREEN)]} />,
      },
      {
        id: 'design-delete-open',
        title: 'Delete a design screen — opened',
        render: () => <Rows rows={[row(DELETE_SCREEN, true)]} />,
      },
      {
        id: 'already-handled',
        title: 'Already handled',
        description:
          'An ask whose target was settled elsewhere closes itself — never on time, never because a new message came. Its row reads “Already handled” with the reason, and offers no toggle.',
        render: () => <Rows rows={[ALREADY_HANDLED]} />,
      },
      {
        id: 'already-handled-same-call',
        title: 'Already handled — the same call ran later',
        render: () => <Rows rows={[SAME_CALL_RAN]} />,
      },
      {
        id: 'already-handled-beside-live',
        title: 'Already handled beside a live ask',
        description:
          'Only the live ask keeps its toggle; the turn’s Resume counts it alone (Resume 0/1).',
        render: () => <Rows rows={[ALREADY_HANDLED, LIVE_BESIDE_HANDLED]} />,
      },
      {
        id: 'several',
        title: 'Several asks in one turn',
        description: 'Each on its own row; the turn’s one Resume decides the toggled ones.',
        render: () => (
          <Rows rows={[row(HOST_FILE), row(NETWORK), row(COMMIT), row(DELETE_SCREEN)]} />
        ),
      },
    ],
  },
  {
    id: 'composer-asks',
    title: 'Asks that keep the bottom view',
    component: 'AgentQuestionCard, CredentialCaptureCard, ApprovalPanel (startFeatureWork)',
    group: 'Chat',
    description:
      'Only a few asks take the composer’s place: a question or a form the person answers (askUser, reportBlocked, a credential or sign-in form) and the launches (startFeatureWork, startGroupWork, acceptProjectFeatureRequest), whose card is where the way the work starts is chosen.',
    states: [
      {
        id: 'ask-user',
        title: 'A question',
        render: () => (
          <Offline>
            <Dock>
              <AgentQuestionCard grant={QUESTION} />
            </Dock>
          </Offline>
        ),
      },
      {
        id: 'credential-form',
        title: 'A credential form',
        description:
          'The form reads the CLI sign-ins it may offer from the backend; with none to answer here, it offers none.',
        render: () => (
          <Offline>
            <CliConfigsProvider>
              <Dock>
                <CredentialCaptureCard capture={CREDENTIAL} onSubmit={never} onCancel={never} />
              </Dock>
            </CliConfigsProvider>
          </Offline>
        ),
      },
      {
        id: 'start-feature-work',
        title: 'Start feature work',
        render: () => (
          <Offline>
            <Dock>
              <ApprovalPanel grant={LAUNCH} onDecideLater={noop} />
            </Dock>
          </Offline>
        ),
      },
      {
        id: 'start-feature-work-files',
        title: 'Start feature work with files',
        description:
          'The agent hands files over with the work: each path is listed in full on the card, so the person sees what every agent of the run gets before approving.',
        render: () => (
          <Offline>
            <Dock>
              <ApprovalPanel grant={LAUNCH_WITH_FILES} onDecideLater={noop} />
            </Dock>
          </Offline>
        ),
      },
    ],
  },
]
