import { CLI_AGENT_CARD_TEXT, CLI_AGENT_NAMES } from './cliAgentCardConstants'
import type {
  CliAgentCardNotice,
  CliAgentCardNoticeContext,
  CliLoginLineContext,
  CliLoginLineLogin,
  CliLoginLineView,
} from './cliAgentCardTypes'
import { cliImageBuildFailure, cliImageBuildSuccess } from './cliImageView'
import type { CliImageRow } from './cliImageViewTypes'

/** A CLI's name in Settings, or its id for one not named here. Pure. */
export function cliAgentName(cli: string): string {
  return (CLI_AGENT_NAMES as Readonly<Record<string, string>>)[cli] ?? cli
}

/** Whether a CLI's card is open, as remembered; every card starts collapsed. Pure. */
export function cliAgentCardOpen(
  saved: Readonly<Record<string, boolean>> | undefined,
  cli: string,
): boolean {
  return saved?.[cli] === true
}

/** What is remembered once a CLI's card is opened or collapsed: only open cards are kept. Pure. */
export function withCliAgentCardOpen(
  saved: Readonly<Record<string, boolean>> | undefined,
  cli: string,
  open: boolean,
): Record<string, boolean> {
  const { [cli]: _was, ...rest } = saved ?? {}
  return open ? { ...rest, [cli]: true } : rest
}

/**
 * What a collapsed card says about its image: a build running, over a start
 * that was refused, over a build that failed, over one seen here that
 * finished. A build with no record yet is left to its busy button. Pure.
 */
export function cliAgentCardNotice(
  version: CliImageRow | undefined,
  { startError, watched }: CliAgentCardNoticeContext,
): CliAgentCardNotice | undefined {
  const update = version?.update
  const updating = version?.state === 'updating'
  if (updating && update?.status === 'building') return { kind: 'building', update }
  const failed = (hint: string): CliAgentCardNotice => ({
    kind: 'failed',
    label: CLI_AGENT_CARD_TEXT.updateFailed,
    hint,
  })
  if (startError) return failed(startError)
  if (updating || !update) return undefined
  if (update.status === 'failed') return failed(cliImageBuildFailure(update))
  return update.status === 'succeeded' && watched.has(update.updateId)
    ? { kind: 'updated', label: cliImageBuildSuccess(update) }
    : undefined
}

/** One stored login's line on a collapsed card. Pure. */
export function cliLoginLineView(
  login: CliLoginLineLogin,
  { loginCount, activeCredentialId, reauth, reauthPressed }: CliLoginLineContext,
): CliLoginLineView {
  const status = login.authStatus
  const needsReauth = status?.authenticated === false
  const pending = reauth.pending?.credentialId === login.id
  const error = reauthPressed === login.id ? reauth.error : undefined
  return {
    name: login.name,
    isDefault: loginCount > 1 && activeCredentialId === login.id,
    ...(status ? { signIn: needsReauth ? 'needs-reauth' : 'authenticated' } : {}),
    ...(needsReauth ? { signInHint: status.message ?? CLI_AGENT_CARD_TEXT.needsReauthHint } : {}),
    canReauthenticate: needsReauth,
    starting: pending && reauth.starting,
    signingIn: pending && !reauth.starting,
    ...(error ? { error } : {}),
  }
}
