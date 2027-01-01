import { describe, expect, it } from 'vitest'
import {
  SCRIPT_LOG_LABEL,
  SCRIPT_LOG_RESUMED_KIND,
  SCRIPT_PASSED,
  SCRIPT_RECORDING_LABEL,
  SCRIPT_RESUMED_RESULT,
} from 'thefactory-tools/constants'
import {
  parseScriptLog,
  scriptLogDigest,
  scriptResumedLog,
  scriptResumedSummary,
  scriptSegmentLabel,
} from 'thefactory-tools/utils'

import {
  FAKE_SCRIPT_LOGS,
  FAKE_SCRIPT_RESUMED_AT,
  FAKE_SCRIPT_RESUMED_SAID,
  FAKE_SCRIPT_RESUMED_WRITTEN,
  fakeScriptEvidence,
  fakeScriptRun,
} from './scriptStepRun'

const sections = (text: string): string[] => [
  ...new Set(parseScriptLog(text).lines.map((line) => line.section)),
]

describe('the script step fixtures', () => {
  it('file step logs every line of which the host reads', () => {
    for (const text of Object.values(FAKE_SCRIPT_LOGS)) {
      expect(parseScriptLog(text).problems).toEqual([])
      expect(scriptLogDigest(parseScriptLog(text))).not.toBe('')
    }
  })

  it('log two sections, a stop in the second, and a run past take-overs', () => {
    expect(sections(FAKE_SCRIPT_LOGS['two-sections'])).toEqual(['Sign in', 'Settings'])
    expect(sections(FAKE_SCRIPT_LOGS.stopped)).toEqual(['Sign in', 'Settings'])
    const takeOvers = parseScriptLog(FAKE_SCRIPT_LOGS['take-overs']).lines.filter(
      (line) => line.kind === 'take-over',
    )
    expect(takeOvers).toHaveLength(2)
  })

  it('park the stopped run on its script step, with the screenshot of where', () => {
    expect(fakeScriptRun('stopped').park?.stepId).toBe('run-script')
    expect(fakeScriptRun('two-sections').park).toBeUndefined()
    const kinds = (state: 'stopped' | 'two-sections') =>
      fakeScriptEvidence(state).groups[0]!.evidence.map((ref) => ref.kind)
    expect(kinds('stopped')).toContain('screenshot')
    expect(kinds('two-sections')).not.toContain('screenshot')
  })
})

describe('the resumed script step fixture', () => {
  it('carries its first attempt on after a restart, its result ending with where it resumed', () => {
    const [first, second] = fakeScriptRun('resumed').ledger
    expect(second).toMatchObject({ retryMode: 'continue', resumes: first!.id, outcome: 'passed' })
    expect(second!.summary?.endsWith(SCRIPT_RESUMED_RESULT('step 2 of 3'))).toBe(true)
    expect(first!.outcome).toBe('errored')
    expect(second!.summary).toBe(
      scriptResumedSummary(SCRIPT_PASSED(1, 2, 0), FAKE_SCRIPT_RESUMED_AT),
    )
  })

  it('files the log the host makes of what the script wrote', () => {
    expect(FAKE_SCRIPT_LOGS.resumed).toBe(
      scriptResumedLog(FAKE_SCRIPT_RESUMED_WRITTEN, FAKE_SCRIPT_RESUMED_SAID.at).text,
    )
  })

  it('files its second segment with the resumed line at the top of the section it resumed in', () => {
    const lines = parseScriptLog(FAKE_SCRIPT_LOGS.resumed).lines
    expect(lines[0]).toMatchObject({
      section: 'Settings',
      kind: SCRIPT_LOG_RESUMED_KIND,
      title: 'Resumed at step 2 of 3',
    })
    expect(lines.filter((line) => line.kind === SCRIPT_LOG_RESUMED_KIND)).toHaveLength(1)
    const labels = fakeScriptEvidence('resumed').groups[0]!.evidence.map((ref) => ref.label)
    expect(labels).toEqual([
      SCRIPT_RECORDING_LABEL,
      SCRIPT_LOG_LABEL,
      scriptSegmentLabel(SCRIPT_RECORDING_LABEL, 2),
      scriptSegmentLabel(SCRIPT_LOG_LABEL, 2),
    ])
  })
})
