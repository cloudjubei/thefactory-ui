import { describe, expect, it } from 'vitest'

import { groupSignOffRecording, recordingSaveRewritesDrafts } from './groupRecording'
import type { GroupSignOffData } from './groupSignOffTypes'

const data = (over: Partial<GroupSignOffData> = {}): GroupSignOffData => ({
  groupRunId: 'g1',
  title: 'ENG-1 Renewal date',
  status: 'parked',
  canDecide: true,
  canRetry: false,
  canEditOutputs: true,
  tickets: [],
  repos: [],
  outputs: [],
  goingLive: { steps: [], words: '' },
  recordingRequired: true,
  recording: { script: [], extras: [], videos: [] },
  attachments: [],
  leftForYou: { needsYou: 0, followUps: 0, changes: 0, clean: true },
  canRevive: false,
  ...over,
})

const nameOf = (id: string) => id

describe('groupSignOffRecording', () => {
  it('asks for a Loom link while deciding when the group records its work', () => {
    const view = groupSignOffRecording(data(), 'deciding', nameOf)
    expect(view?.needsLoomForSlack).toBe(true)
    expect(view?.editable).toBe(true)
  })

  it('shows no recording area when the group does not record its work', () => {
    expect(groupSignOffRecording(data({ recordingRequired: false }), 'deciding', nameOf)).toBe(
      undefined,
    )
  })

  it('shows none even when a recording was saved before the group turned it off', () => {
    const recording = {
      script: [],
      extras: [],
      videos: [{ id: 'v', name: 'clip.mp4', evidenceId: 'e' }],
      primary: 'https://www.loom.com/share/1',
    }
    expect(
      groupSignOffRecording(data({ recordingRequired: false, recording }), 'submitted', nameOf),
    ).toBe(undefined)
  })
})

describe('recordingSaveRewritesDrafts', () => {
  it('rewrites unsaved drafts only while open and recorded', () => {
    expect(recordingSaveRewritesDrafts(data())).toBe(true)
    expect(recordingSaveRewritesDrafts(data({ recordingRequired: false }))).toBe(false)
    expect(recordingSaveRewritesDrafts(data({ canDecide: false }))).toBe(false)
  })
})
