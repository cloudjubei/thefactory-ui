import { describe, expect, it } from 'vitest'
import { errorBodyField, errorStatus, extractErrorMessage, isTimedOut } from './errorMessage'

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

describe('extractErrorMessage', () => {
  const refused = (status: number, data: unknown) => ({
    isAxiosError: true,
    message: `Request failed with status code ${status}`,
    response: { status, data },
  })

  it('says what the backend said', () => {
    expect(extractErrorMessage(refused(409, { error: ' Not now. ' }), 'x')).toBe('Not now.')
  })

  it('says what a schema found wrong, not only the name of the status', () => {
    const data = {
      statusCode: 400,
      code: 'FST_ERR_VALIDATION',
      error: 'Bad Request',
      message: 'body/note: Expected string length less or equal to 2000',
    }
    expect(extractErrorMessage(refused(400, data), 'x')).toBe(data.message)
    const named = { error: 'Bad Request', code: 'FST_ERR_VALIDATION' }
    expect(extractErrorMessage(refused(400, named), 'It did not go through.')).toBe(
      'It did not go through.',
    )
  })

  it('keeps the backend’s own sentence when its answer holds a message beside it', () => {
    const data = { error: 'The push was refused.', message: 'exit code 1' }
    expect(extractErrorMessage(refused(500, data), 'x')).toBe('The push was refused.')
  })
})
