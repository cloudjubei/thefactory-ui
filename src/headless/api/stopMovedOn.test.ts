import { describe, expect, it } from 'vitest'

import { stopMovedOn } from './stopMovedOn'

const refusal = (status: number, data: object) => ({
  isAxiosError: true,
  response: { status, data },
})

describe('stopMovedOn', () => {
  it('is an answer for a stop that is gone, with the run as it is now where there is one', () => {
    const run = { id: 'r1' }
    expect(stopMovedOn(refusal(409, { error: 'e', code: 'stop-moved-on', run }))).toEqual({ run })
    expect(stopMovedOn(refusal(409, { error: 'e', code: 'stop-moved-on' }))).toEqual({})
  })

  it('is no other refusal', () => {
    expect(stopMovedOn(refusal(409, { error: 'The commit is behind.' }))).toBeUndefined()
    expect(stopMovedOn(refusal(400, { code: 'stop-moved-on' }))).toBeUndefined()
    expect(stopMovedOn(new Error('offline'))).toBeUndefined()
  })
})
