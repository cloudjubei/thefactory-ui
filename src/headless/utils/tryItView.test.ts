import { describe, expect, it } from 'vitest'

import type { ReviewEvidenceRef, ReviewEvidenceTryItCheck } from '../api/generated'
import type { EvidenceTile } from './reviewEvidenceViewTypes'
import { isTryItFiling, tryItView } from './tryItView'
import { TRY_IT_TEXT } from './tryItViewConstants'

const loaded: ReviewEvidenceTryItCheck = {
  loaded: true,
  errors: [],
  checkedAt: '2026-11-29T10:00:00Z',
}
const failed: ReviewEvidenceTryItCheck = { loaded: false, errors: [], checkedAt: 'x' }

const tile = (id: string, over: Partial<ReviewEvidenceRef> = {}): EvidenceTile => {
  const ref: ReviewEvidenceRef = {
    id,
    runId: 'r1',
    projectId: 'p1',
    kind: 'try-it',
    path: `${id}/index.html`,
    mediaType: 'text/html',
    bytes: 10,
    createdAt: 1,
    label: `Page ${id}`,
    ...over,
  }
  return { ref, caption: ref.label ?? id }
}

describe('isTryItFiling', () => {
  it('is true only for a page to try', () => {
    expect(isTryItFiling({ kind: 'try-it' })).toBe(true)
    expect(isTryItFiling({ kind: 'file' })).toBe(false)
    expect(isTryItFiling({ kind: 'report' })).toBe(false)
  })
})

describe('tryItView', () => {
  it('is absent when no page to try was filed', () => {
    expect(tryItView([])).toBeUndefined()
    expect(tryItView([tile('a', { kind: 'report', mediaType: 'text/markdown' })])).toBeUndefined()
  })

  it('lists pages newest first, each with its check line, and drops replaced ones', () => {
    const view = tryItView([
      tile('old', { createdAt: 1, tryItCheck: loaded }),
      tile('new', {
        createdAt: 3,
        tryItCheck: { loaded: false, errors: ['ReferenceError: x', 'second'], checkedAt: 'x' },
      }),
      tile('mid', { createdAt: 2 }),
      tile('gone', {
        createdAt: 4,
        supersededBy: { processRunId: 'r2', entryId: 'e', stepId: 's' },
      }),
    ])
    expect(view?.pages.map((p) => [p.id, p.state, p.checkLine, p.tone])).toEqual([
      ['new', 'failed', TRY_IT_TEXT.failed('ReferenceError: x'), 'danger'],
      ['mid', 'unchecked', TRY_IT_TEXT.unchecked, 'absent'],
      ['old', 'loaded', TRY_IT_TEXT.loaded, 'positive'],
    ])
  })

  it('lists a page seen under several sections once', () => {
    expect(tryItView([tile('a'), tile('a'), tile('b')])?.pages.map((p) => p.id)).toEqual(['a', 'b'])
  })

  it('drops blank errors, so a page whose only errors are blank loaded clean', () => {
    const view = tryItView([
      tile('a', { createdAt: 2, tryItCheck: { ...loaded, errors: ['  '] } }),
      tile('b', {
        createdAt: 1,
        tryItCheck: { loaded: false, errors: ['', ' real '], checkedAt: 'x' },
      }),
    ])
    expect(view?.pages.map((p) => p.checkLine)).toEqual([
      TRY_IT_TEXT.loaded,
      TRY_IT_TEXT.failed('real'),
    ])
  })

  it('reads a page that loaded with errors, or failed without naming one, as not loaded', () => {
    const view = tryItView([
      tile('a', { createdAt: 2, tryItCheck: { ...loaded, errors: ['Uncaught TypeError'] } }),
      tile('b', { createdAt: 1, tryItCheck: { loaded: false, errors: [], checkedAt: 'x' } }),
    ])
    expect(view?.pages.map((p) => p.checkLine)).toEqual([
      TRY_IT_TEXT.failed('Uncaught TypeError'),
      TRY_IT_TEXT.failedNoError,
    ])
  })

  it.each<[string, (ReviewEvidenceTryItCheck | undefined)[], string]>([
    ['passed when every page loaded', [loaded, loaded], 'passed'],
    ['unchecked when any page was not checked', [loaded, undefined], 'unchecked'],
    [
      'failed when any page did not load, over an unchecked one',
      [undefined, failed, loaded],
      'failed',
    ],
  ])('chip is %s', (_case, checks, state) => {
    const view = tryItView(
      checks.map((check, i) => tile(String(i), check ? { tryItCheck: check } : {})),
    )
    expect(view?.state).toBe(state)
  })

  it('labels a page by its label, else its subject, else a plain word', () => {
    const view = tryItView([
      tile('a', { createdAt: 3, label: 'Picker', subject: 'The colour picker' }),
      tile('b', { createdAt: 2, label: '  ', subject: 'Only a subject' }),
      tile('c', { createdAt: 1, label: undefined }),
    ])
    expect(view?.pages.map((p) => [p.label, p.subject])).toEqual([
      ['Picker', 'The colour picker'],
      ['Only a subject', undefined],
      [TRY_IT_TEXT.untitled, undefined],
    ])
  })
})
