import { describe, expect, it } from 'vitest'

import { runSignOffAttachmentsView } from './runSignOffAttachments'
import type { RunSignOffAttachmentsState } from './runSignOffAttachmentsTypes'

const shot = (evidenceId: string) => ({
  evidenceId,
  projectId: 'site',
  name: `Screen ${evidenceId}`,
  kind: 'screenshot' as const,
  downloadPath: `/projects/site/evidence/${evidenceId}/file?download=true`,
})

const state = (over: Partial<RunSignOffAttachmentsState> = {}): RunSignOffAttachmentsState => ({
  data: { attachments: [shot('e1'), shot('e2')], canRemove: true },
  readError: null,
  actionError: null,
  removing: [],
  fetches: {},
  ...over,
})

describe('runSignOffAttachmentsView', () => {
  it('lists each attachment by name, kind and repo, offering Remove while the run goes on', () => {
    const view = runSignOffAttachmentsView(state(), (id) => (id === 'site' ? 'Site' : id))
    expect(view.canRemove).toBe(true)
    expect(view.rows.map((row) => [row.key, row.name, row.projectName])).toEqual([
      ['e1', 'Screen e1', 'Site'],
      ['e2', 'Screen e2', 'Site'],
    ])
  })

  it('takes one being removed off at once', () => {
    expect(
      runSignOffAttachmentsView(state({ removing: ['e1'] }), (id) => id).rows.map((r) => r.key),
    ).toEqual(['e2'])
  })

  it('shows a download working, and offers no Remove once the run ended', () => {
    const view = runSignOffAttachmentsView(
      state({
        data: { attachments: [shot('e1')], canRemove: false },
        fetches: { e1: { busy: true } },
      }),
      (id) => id,
    )
    expect(view.canRemove).toBe(false)
    expect(view.rows[0]?.busy).toBe(true)
  })

  it('shows nothing before the first read', () => {
    expect(runSignOffAttachmentsView(state({ data: undefined }), (id) => id)).toEqual({
      rows: [],
      canRemove: false,
    })
  })
})
