import { describe, expect, it } from 'vitest'

import { signoffDetailsView } from './signoffDetails'
import { SIGNOFF_DETAILS_COPY } from './signoffDetailsConstants'
import type { SignoffDetailsInput } from './signoffDetailsTypes'

const none: SignoffDetailsInput = {
  outsideScope: [],
  sections: [],
  dropped: [],
  filesAndProof: false,
  ticket: undefined,
}

const merge = (mergeSha: string, count: number) => ({
  mergeSha,
  files: Array.from({ length: count }, (_, i) => ({ path: `src/f${i}.ts`, kept: 'kept dev' })),
})

describe('signoffDetailsView', () => {
  it('is nothing when there is nothing to fold away', () => {
    expect(signoffDetailsView(none)).toBeUndefined()
  })

  it('holds scope, what was accepted and files and proof, in that order, each with its folded line', () => {
    const view = signoffDetailsView({
      outsideScope: Array.from({ length: 86 }, (_, i) => `f${i}.ts`),
      sections: [{ name: '#168.1', standing: 'accepted', mode: 'live' }],
      dropped: [merge('109308f0123456789', 14)],
      filesAndProof: true,
      ticket: undefined,
    })
    expect(view).toEqual({
      title: 'Details',
      summary: '86 files outside scope · accepted by you · files and proof',
      rows: [
        { key: 'scope', title: 'Outside the feature’s scope', summary: '86 files' },
        {
          key: 'accepted',
          title: 'Accepted by you',
          summary: '#168.1 without Verify · 14 files dropped at 109308f',
        },
        { key: 'files', title: 'Files and proof', summary: 'Add a file · Add proof' },
      ],
    })
  })

  it('adds the ticket note last when the sign-off says one, its line as the summary', () => {
    const view = signoffDetailsView({ ...none, ticket: 'Posts a comment on ZNR-1.' })
    expect(view?.rows).toEqual([
      { key: 'ticket', title: 'On tickets', summary: 'Posts a comment on ZNR-1.' },
    ])
    expect(view?.summary).toBe('tickets')
  })

  it('names a section verified dry, and one passed live not at all', () => {
    const view = signoffDetailsView({
      ...none,
      sections: [
        { name: '#14.2', standing: 'passed', mode: 'dry' },
        { name: 'Fix · pass 1', standing: 'accepted', mode: 'dry' },
        { name: '#14.3', standing: 'passed', mode: 'live' },
        { name: '#14.4', standing: 'failed', mode: 'dry' },
      ],
    })
    expect(view?.rows).toEqual([
      {
        key: 'accepted',
        title: 'Accepted by you',
        summary: '#14.2 verified dry · Fix · pass 1 without Verify · Fix · pass 1 verified dry',
      },
    ])
  })

  it('says one file and each merge apart', () => {
    const view = signoffDetailsView({
      ...none,
      outsideScope: ['a.ts'],
      dropped: [merge('aaaaaaaa1', 1), merge('bbbbbbbb2', 3)],
    })
    expect(view?.rows.map((r) => r.summary)).toEqual([
      '1 file',
      '1 file dropped at aaaaaaa · 3 files dropped at bbbbbbb',
    ])
    expect(view?.summary).toBe('1 file outside scope · accepted by you')
  })

  it('keeps its words in constants', () => {
    expect(SIGNOFF_DETAILS_COPY.showFiles).toBe('Show files')
  })
})
