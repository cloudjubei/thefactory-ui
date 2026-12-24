import { describe, expect, it } from 'vitest'
import { CLI_LOGIN_CHECK_TEXT } from './cliLoginCheckConstants'
import type { CliLoginCheck, CliPlanNotReadOutcome } from './cliLoginCheckTypes'
import { cliLoginCheckBusy, cliLoginChecksAfter, cliPlanNotRead } from './cliLoginCheckUtils'

const reading: CliLoginCheck = { signInChecking: true, planReading: true }
const readingAfterSignIn: CliLoginCheck = { signInChecking: false, planReading: true }
const notRead: CliLoginCheck = {
  signInChecking: false,
  planReading: false,
  planNotRead: { text: 'Plan usage not read: The CLI did not start in time.', tone: 'error' },
}
const settled: CliLoginCheck = { signInChecking: false, planReading: false }
const owed: CliLoginCheck = { signInChecking: false, planReading: false, planWordOwed: true }

describe('cliPlanNotRead', () => {
  it('says nothing once the plan usage was read', () => {
    expect(cliPlanNotRead('read', 'ignored')).toBeUndefined()
    expect(cliPlanNotRead('read')).toBeUndefined()
  })

  it.each([
    ['failed', 'The CLI did not start in time.', 'error'],
    ['no-reading', 'The check ran, but the CLI reported no plan usage.', 'muted'],
    ['not-reported', 'Cursor reports no plan usage.', 'muted'],
  ] as const)('says why a %s read gave no reading, in its own words', (outcome, detail, tone) => {
    expect(cliPlanNotRead(outcome, detail)).toEqual({
      text: `Plan usage not read: ${detail}`,
      tone,
    })
  })

  it.each(['failed', 'no-reading', 'not-reported'] as const)(
    'falls back to fixed words when a %s read says nothing',
    (outcome: CliPlanNotReadOutcome) => {
      const fallback = `Plan usage not read: ${CLI_LOGIN_CHECK_TEXT.planNotReadWhy[outcome]}`
      expect(cliPlanNotRead(outcome)?.text).toBe(fallback)
      expect(cliPlanNotRead(outcome, '  \n ')?.text).toBe(fallback)
    },
  )

  it('trims the words the backend sent', () => {
    expect(cliPlanNotRead('failed', '  The check was stopped.\n')?.text).toBe(
      'Plan usage not read: The check was stopped.',
    )
  })
})

describe('cliLoginCheckBusy', () => {
  it.each([
    ['never pressed', false, undefined],
    ['both running', true, reading],
    ['only the plan read running', true, readingAfterSignIn],
    ['only the sign-in check running', true, { signInChecking: true, planReading: false }],
    ['settled with a line', false, notRead],
    ['settled', false, settled],
    ['no longer waited for, its word still owed', false, owed],
  ] as const)('%s: busy is %s', (_, busy, check) => {
    expect(cliLoginCheckBusy(check)).toBe(busy)
  })
})

describe('cliLoginChecksAfter', () => {
  const checks = { 'claude-work': readingAfterSignIn, 'codex-home': notRead, cursor: settled }

  it('starts the sign-in check and the plan read together on a press, clearing the last line', () => {
    expect(cliLoginChecksAfter(checks, { kind: 'pressed', credentialId: 'codex-home' })).toEqual({
      ...checks,
      'codex-home': { signInChecking: true, planReading: true },
    })
    expect(cliLoginChecksAfter({}, { kind: 'pressed', credentialId: 'new' })).toEqual({
      new: { signInChecking: true, planReading: true },
    })
    expect(
      cliLoginChecksAfter({ cursor: owed }, { kind: 'pressed', credentialId: 'cursor' }),
    ).toEqual({ cursor: { signInChecking: true, planReading: true } })
  })

  it('leaves a busy login as it is when pressed again', () => {
    expect(cliLoginChecksAfter(checks, { kind: 'pressed', credentialId: 'claude-work' })).toBe(
      checks,
    )
  })

  it('ends only the sign-in check when it comes back', () => {
    const both = { ...checks, 'claude-work': reading }
    expect(
      cliLoginChecksAfter(both, { kind: 'sign-in-checked', credentialId: 'claude-work' }),
    ).toEqual({ ...checks, 'claude-work': readingAfterSignIn })
    expect(cliLoginChecksAfter(checks, { kind: 'sign-in-checked', credentialId: 'cursor' })).toBe(
      checks,
    )
    expect(
      cliLoginChecksAfter(
        { cursor: { ...owed, signInChecking: true } },
        { kind: 'sign-in-checked', credentialId: 'cursor' },
      ),
    ).toEqual({ cursor: owed })
  })

  it('ends the plan read when the backend says it settled, with a line unless it read', () => {
    const event = { credentialId: 'claude-work', cli: 'claude-code' }
    expect(
      cliLoginChecksAfter(checks, {
        kind: 'plan-read',
        event: { ...event, outcome: 'failed', detail: 'The check was stopped.' },
      }),
    ).toEqual({
      ...checks,
      'claude-work': {
        signInChecking: false,
        planReading: false,
        planNotRead: { text: 'Plan usage not read: The check was stopped.', tone: 'error' },
      },
    })
    expect(
      cliLoginChecksAfter(
        { ...checks, 'claude-work': reading },
        { kind: 'plan-read', event: { ...event, outcome: 'read', runId: 'run-1' } },
      ),
    ).toEqual({ ...checks, 'claude-work': { signInChecking: true, planReading: false } })
  })

  it('takes no word of a read nobody here is waiting for', () => {
    for (const credentialId of ['codex-home', 'cursor', 'unknown']) {
      expect(
        cliLoginChecksAfter(checks, {
          kind: 'plan-read',
          event: { credentialId, cli: 'codex', outcome: 'not-reported', detail: 'No.' },
        }),
      ).toBe(checks)
    }
  })

  it('takes the word still owed by a read it no longer waits for, once', () => {
    const late = { ...checks, cursor: { ...owed, signInChecking: true } }
    const failed = cliLoginChecksAfter(late, {
      kind: 'plan-read',
      event: { credentialId: 'cursor', cli: 'cursor-agent', outcome: 'failed', detail: 'Stopped.' },
    })
    expect(failed).toEqual({
      ...checks,
      cursor: {
        signInChecking: true,
        planReading: false,
        planNotRead: { text: 'Plan usage not read: Stopped.', tone: 'error' },
      },
    })
    expect(
      cliLoginChecksAfter(failed, {
        kind: 'plan-read',
        event: { credentialId: 'cursor', cli: 'cursor-agent', outcome: 'not-reported' },
      }),
    ).toBe(failed)
    expect(
      cliLoginChecksAfter(late, {
        kind: 'plan-read',
        event: { credentialId: 'cursor', cli: 'cursor-agent', outcome: 'read', runId: 'run-2' },
      }),
    ).toEqual({ ...checks, cursor: { signInChecking: true, planReading: false } })
  })

  it('shows a refused plan read as its line once nothing waits for it, its word still owed', () => {
    expect(
      cliLoginChecksAfter(
        { ...checks, cursor: owed },
        {
          kind: 'plan-read-refused',
          credentialId: 'cursor',
          message: 'Could not reach the backend.',
        },
      ),
    ).toEqual({
      ...checks,
      cursor: {
        signInChecking: false,
        planReading: false,
        planNotRead: { text: 'Plan usage not read: Could not reach the backend.', tone: 'error' },
      },
    })
  })

  it('shows a refused plan read as its line, while it is still waited for', () => {
    expect(
      cliLoginChecksAfter(checks, {
        kind: 'plan-read-refused',
        credentialId: 'claude-work',
        message: "CLI login 'claude-work' not found.",
      }),
    ).toEqual({
      ...checks,
      'claude-work': {
        signInChecking: false,
        planReading: false,
        planNotRead: {
          text: "Plan usage not read: CLI login 'claude-work' not found.",
          tone: 'error',
        },
      },
    })
    expect(
      cliLoginChecksAfter(checks, {
        kind: 'plan-read-refused',
        credentialId: 'cursor',
        message: 'Could not reach the backend.',
      }),
    ).toBe(checks)
  })

  it('stops waiting for an overdue plan read without a line, its word still owed', () => {
    expect(
      cliLoginChecksAfter(checks, { kind: 'plan-read-overdue', credentialId: 'claude-work' }),
    ).toEqual({ ...checks, 'claude-work': owed })
    expect(
      cliLoginChecksAfter(checks, { kind: 'plan-read-overdue', credentialId: 'codex-home' }),
    ).toBe(checks)
  })

  it('stops waiting for every plan read on a reconnect, keeping sign-in checks and lines, each word still owed', () => {
    const waiting = { ...checks, cursor: reading }
    expect(cliLoginChecksAfter(waiting, { kind: 'reconnected' })).toEqual({
      'claude-work': owed,
      'codex-home': notRead,
      cursor: { signInChecking: true, planReading: false, planWordOwed: true },
    })
    const idle = { 'codex-home': notRead, cursor: settled, 'claude-work': owed }
    expect(cliLoginChecksAfter(idle, { kind: 'reconnected' })).toBe(idle)
  })
})
