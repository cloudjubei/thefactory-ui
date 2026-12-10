import { describe, expect, it } from 'vitest'

import { processActionError } from './processActionError'

describe('processActionError', () => {
  it('shows why an answer to a nested stop was refused, over the page run’s own', () => {
    expect(
      processActionError({
        nested: { run: { id: 'leg' }, actionError: '`note` is too long' },
        own: 'Could not stop the run',
        chat: 'Chat failed',
      }),
    ).toBe('`note` is too long')
  })

  it('ignores a nested refusal once no nested stop is shown', () => {
    expect(
      processActionError({
        nested: { run: undefined, actionError: 'stale' },
        own: null,
        chat: null,
      }),
    ).toBeNull()
  })

  it('falls back to the page run’s refusal, then its chat’s', () => {
    const nested = { run: { id: 'leg' }, actionError: null }
    expect(processActionError({ nested, own: 'Refused', chat: 'Chat failed' })).toBe('Refused')
    expect(processActionError({ nested, own: null, chat: 'Chat failed' })).toBe('Chat failed')
    expect(processActionError({ nested, own: null, chat: undefined })).toBeNull()
  })
})
