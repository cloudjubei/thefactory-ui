import type { CliTool } from '../api/generated'
import type { CliPlanField } from './cliPlanTypes'

/** Each CLI's name in Settings, on its card and in the form that adds a login. */
export const CLI_AGENT_NAMES: Readonly<Record<CliTool, string>> = {
  'claude-code': 'Claude Code',
  'cursor-agent': 'Cursor Agent',
  codex: 'Codex',
  antigravity: 'Antigravity',
}

/** What a CLI agent card says, collapsed and open, on the web and on a phone. */
export const CLI_AGENT_CARD_TEXT = {
  expand: (name: string) => `Expand ${name}`,
  collapse: (name: string) => `Collapse ${name}`,
  expandHint: 'Expand',
  collapseHint: 'Collapse',
  details: (name: string) => `${name} details`,
  updateFailed: 'Update failed',
  updatingTo: (name: string, version: string) => `Updating ${name} to ${version}`,
  startFailed: 'The image build could not be started.',
  enabled: 'Enabled',
  enabledHint: 'Enabled in chip',
  enable: 'Enable in chip',
  default: 'Default',
  authenticated: 'Authenticated',
  needsReauth: 'Needs re-auth',
  needsReauthHint: 'This credential needs re-authentication.',
  reauthenticate: 'Re-authenticate',
  reauthenticateHint: 'Re-authenticate this credential in place (keeps the same id)',
  noPlanWindow: 'No plan window yet',
} as const

/** The plan's day fields in the order a closing panel saves them: a pause needs its end first. */
export const CLI_PLAN_KEPT_FIELDS: readonly CliPlanField[] = [
  'since',
  'renewDay',
  'endsOn',
  'resumesOn',
]
