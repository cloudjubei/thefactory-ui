import { describe, expect, it } from 'vitest'
import { errorBodyField, errorStatus, isTimedOut } from './errorMessage'

describe('errorStatus', () => {
  it('reads the HTTP status of a failed backend call', () => {
    expect(errorStatus({ isAxiosError: true, response: { status: 404 } })).toBe(404)
  })

  it('is undefined for a call that got no response, or anything else thrown', () => {
    expect(errorStatus({ isAxiosError: true })).toBeUndefined()
    expect(errorStatus(new Error('boom'))).toBeUndefined()
    expect(errorStatus(undefined)).toBeUndefined()
  })
})

describe('isTimedOut', () => {
  it.each([
    ['a call that ran out of time', { isAxiosError: true, code: 'ECONNABORTED' }],
    ['one the client names as timed out', { isAxiosError: true, code: 'ETIMEDOUT' }],
    ['a 408 answer', { isAxiosError: true, response: { status: 408 } }],
  ])('is %s', (_name, err) => {
    expect(isTimedOut(err)).toBe(true)
  })

  it.each([
    ['a refusal', { isAxiosError: true, response: { status: 502, data: { error: 'No.' } } }],
    ['a call that never reached the backend', { isAxiosError: true, code: 'ERR_NETWORK' }],
    ['an error not from a call', new Error('ECONNABORTED')],
    ['nothing', undefined],
  ])('is not %s', (_name, err) => {
    expect(isTimedOut(err)).toBe(false)
  })
})

describe('errorBodyField', () => {
  it('reads a field the refusal carries beside its error', () => {
    const err = {
      isAxiosError: true,
      response: { status: 409, data: { error: 'x', signIn: { a: 1 } } },
    }
    expect(errorBodyField(err, 'signIn')).toEqual({ a: 1 })
    expect(errorBodyField(err, 'other')).toBeUndefined()
    expect(errorBodyField(new Error('boom'), 'signIn')).toBeUndefined()
    expect(errorBodyField({ isAxiosError: true }, 'signIn')).toBeUndefined()
  })
})
