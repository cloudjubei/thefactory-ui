import { describe, expect, it } from 'vitest'
import type { SignOffEvidenceListing, SignOffEvidenceRow } from 'thefactory-tools/types'
import { SIGN_OFF_EVIDENCE_SECTION_COPY } from './signOffEvidenceSectionConstants'
import { signOffEvidenceHolds, signOffEvidenceSectionView } from './signOffEvidenceSection'

const recording: SignOffEvidenceRow = {
  title: 'Widget collapsed and opened',
  kind: 'recording',
  state: 'filed',
  evidenceId: 'ev-1',
  evidenceKind: 'recording',
  mediaType: 'video/mp4',
  bytes: 4_404_019,
  capturedOn: 'Pixel 4 emulator',
  fileName: '1-widget-collapsed-and-opened.mp4',
}
const shot: SignOffEvidenceRow = {
  title: 'All actions done',
  kind: 'screenshot',
  state: 'filed',
  evidenceId: 'ev-2',
  evidenceKind: 'screenshot',
  mediaType: 'image/png',
  bytes: 2048,
  fileName: '2-all-actions-done.png',
}
const missing = (title: string): SignOffEvidenceRow => ({
  title,
  kind: 'screenshot',
  state: 'missing',
})

const listing = (
  rows: SignOffEvidenceRow[],
  over: Partial<SignOffEvidenceListing> = {},
): SignOffEvidenceListing => ({
  required: true,
  missingBlocksApprove: false,
  folder: '~/E/x',
  rows,
  filed: rows.filter((r) => r.state === 'filed').length,
  total: rows.length,
  ...over,
})

describe('signOffEvidenceSectionView', () => {
  it('shows no section while the setting is off', () => {
    expect(signOffEvidenceSectionView(listing([], { required: false }))).toBeUndefined()
    expect(signOffEvidenceSectionView(undefined)).toBeUndefined()
  })

  it('lists every filed item with its kind, size and device, and Open', () => {
    const view = signOffEvidenceSectionView(listing([recording, shot]))!
    expect(view).toEqual({
      heading: 'Evidence',
      count: '2 of 2 filed',
      revealLabel: 'Show in Finder',
      rows: [
        {
          key: '0',
          title: recording.title,
          thumb: '▶',
          detail: 'Recording · 4.2 MB · Pixel 4 emulator',
          state: { label: 'Filed', tone: 'done' },
          action: { kind: 'open', label: 'Open', evidenceId: 'ev-1' },
        },
        {
          key: '1',
          title: shot.title,
          thumb: 'PNG',
          detail: 'Screenshot · 2 KB',
          state: { label: 'Filed', tone: 'done' },
          action: { kind: 'open', label: 'Open', evidenceId: 'ev-2' },
        },
      ],
      holds: {},
    })
  })

  it('marks one missing item, offers to capture it again, and says Approve still works', () => {
    const view = signOffEvidenceSectionView(
      listing([recording, missing('Error 423 hides the widget')]),
    )!
    expect(view.count).toBe('1 of 2 filed')
    expect(view.rows[1]).toEqual({
      key: '1',
      title: 'Error 423 hides the widget',
      thumb: '—',
      detail: 'Promised in the plan, not filed',
      state: { label: 'Missing', tone: 'review' },
      action: {
        kind: 'capture',
        label: 'Capture again',
        note: SIGN_OFF_EVIDENCE_SECTION_COPY.captureNote(
          'Error 423 hides the widget',
          'screenshot',
        ),
      },
    })
    expect(view.warning).toBe(
      'One item is missing: “Error 423 hides the widget”. Approve still works; the missing item is listed in the hand-over.',
    )
    expect(view.holds).toEqual({})
  })

  it('names several missing items in the plural', () => {
    expect(signOffEvidenceSectionView(listing([missing('A'), missing('B')]))!.warning).toBe(
      '2 items are missing: “A”, “B”. Approve still works; the missing items are listed in the hand-over.',
    )
  })

  it('holds Approve, with why, while a missing item blocks it', () => {
    const view = signOffEvidenceSectionView(
      listing([shot, missing('Error 423')], { missingBlocksApprove: true }),
    )!
    const reason = 'One item is missing: “Error 423”. Approve waits until it is filed.'
    expect(view.warning).toBe(reason)
    expect(view.holds).toEqual({ approve: reason })
    expect(
      signOffEvidenceSectionView(listing([shot], { missingBlocksApprove: true }))!.holds,
    ).toEqual({})
  })
})

describe('signOffEvidenceHolds', () => {
  it('holds Approve while any leg holds it, with the first reason', () => {
    const blocking = listing([missing('Error 423')], { missingBlocksApprove: true })
    expect(signOffEvidenceHolds([listing([shot]), undefined, blocking])).toEqual({
      approve: 'One item is missing: “Error 423”. Approve waits until it is filed.',
    })
    expect(signOffEvidenceHolds([listing([missing('A')]), undefined])).toEqual({})
  })
})
