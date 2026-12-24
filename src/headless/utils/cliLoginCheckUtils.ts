import type { CliPlanUsageOutcome } from '../api/generated'
import { CLI_LOGIN_CHECK_TEXT } from './cliLoginCheckConstants'
import type { CliLoginCheck, CliLoginCheckChange, CliPlanNotRead } from './cliLoginCheckTypes'

/**
 * The line saying why a plan read gave no reading, in the backend's words when it sent any; none
 * once the plan usage was read. A failed read reads as an error, a CLI that gave nothing as muted.
 */
export function cliPlanNotRead(
  outcome: CliPlanUsageOutcome,
  detail?: string,
): CliPlanNotRead | undefined {
  if (outcome === 'read') return undefined
  const why = detail?.trim() || CLI_LOGIN_CHECK_TEXT.planNotReadWhy[outcome]
  return {
    text: CLI_LOGIN_CHECK_TEXT.planNotRead(why),
    tone: outcome === 'failed' ? 'error' : 'muted',
  }
}

/** Whether a login's Check now is still running: its sign-in check or its plan read. */
export function cliLoginCheckBusy(check: CliLoginCheck | undefined): boolean {
  return !!check && (check.signInChecking || check.planReading)
}

function withCheck(
  checks: Readonly<Record<string, CliLoginCheck>>,
  credentialId: string,
  check: CliLoginCheck,
): Readonly<Record<string, CliLoginCheck>> {
  return { ...checks, [credentialId]: check }
}

function planSettled(check: CliLoginCheck, notRead: CliPlanNotRead | undefined): CliLoginCheck {
  return {
    signInChecking: check.signInChecking,
    planReading: false,
    ...(notRead ? { planNotRead: notRead } : {}),
  }
}

function planWaitEnded(check: CliLoginCheck): CliLoginCheck {
  return { signInChecking: check.signInChecking, planReading: false, planWordOwed: true }
}

function takesPlanWord(check: CliLoginCheck | undefined): check is CliLoginCheck {
  return !!check && (check.planReading || check.planWordOwed === true)
}

/**
 * Every login's Check now after `change`. A wait for a plan read that ends without its word, on a
 * reconnect or once the read is overdue, leaves that word owed, so it still leaves its line when
 * it comes. A press on a busy login, and any word of a plan read that nothing here waits for and
 * that is not owed, leave `checks` as they are, the same object.
 */
export function cliLoginChecksAfter(
  checks: Readonly<Record<string, CliLoginCheck>>,
  change: CliLoginCheckChange,
): Readonly<Record<string, CliLoginCheck>> {
  if (change.kind === 'reconnected') {
    const waiting = Object.entries(checks).filter(([, check]) => check.planReading)
    if (waiting.length === 0) return checks
    return {
      ...checks,
      ...Object.fromEntries(waiting.map(([id, check]) => [id, planWaitEnded(check)])),
    }
  }
  const credentialId = change.kind === 'plan-read' ? change.event.credentialId : change.credentialId
  const check = checks[credentialId]
  switch (change.kind) {
    case 'pressed':
      if (cliLoginCheckBusy(check)) return checks
      return withCheck(checks, credentialId, { signInChecking: true, planReading: true })
    case 'sign-in-checked':
      if (!check?.signInChecking) return checks
      return withCheck(checks, credentialId, { ...check, signInChecking: false })
    case 'plan-read':
      if (!takesPlanWord(check)) return checks
      return withCheck(
        checks,
        credentialId,
        planSettled(check, cliPlanNotRead(change.event.outcome, change.event.detail)),
      )
    case 'plan-read-refused':
      if (!takesPlanWord(check)) return checks
      return withCheck(
        checks,
        credentialId,
        planSettled(check, {
          text: CLI_LOGIN_CHECK_TEXT.planNotRead(change.message),
          tone: 'error',
        }),
      )
    case 'plan-read-overdue':
      if (!check?.planReading) return checks
      return withCheck(checks, credentialId, planWaitEnded(check))
  }
}
