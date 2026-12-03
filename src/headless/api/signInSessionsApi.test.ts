import { beforeEach, describe, expect, it, vi } from 'vitest'

const sdk = vi.hoisted(() => ({
  listSignInSessions: vi.fn(),
  closeSignInSession: vi.fn(),
  sendSignInSessionInput: vi.fn(),
  resizeSignInSession: vi.fn(),
  answerSignInSession: vi.fn(),
  switchSignInSessionAlternative: vi.fn(),
  setSignInSessionReturnLink: vi.fn(),
  handOverSignInReturn: vi.fn(),
}))

vi.mock('./generated', () => sdk)

import { SIGN_IN_SESSION_ROUTES, sendSignInReturn } from './signInSessionsApi'

beforeEach(() => {
  for (const fn of Object.values(sdk)) {
    fn.mockReset()
    fn.mockResolvedValue({ data: undefined })
  }
})

describe('the sign-in session routes', () => {
  it('switch a session to its other way', async () => {
    await SIGN_IN_SESSION_ROUTES.alternative('s 1')
    expect(sdk.switchSignInSessionAlternative).toHaveBeenCalledWith({
      path: { sessionId: 's 1' },
      throwOnError: true,
    })
  })

  it('register the return link', async () => {
    await SIGN_IN_SESSION_ROUTES.returnLink('s/1', 'overseer://sign-in')
    expect(sdk.setSignInSessionReturnLink).toHaveBeenCalledWith({
      path: { sessionId: 's/1' },
      body: { url: 'overseer://sign-in' },
      throwOnError: true,
    })
  })

  it('pass on a failed switch', async () => {
    const conflict = { isAxiosError: true, response: { status: 409 } }
    sdk.switchSignInSessionAlternative.mockRejectedValue(conflict)
    await expect(SIGN_IN_SESSION_ROUTES.alternative('s1')).rejects.toBe(conflict)
  })
})

describe('handing back a sign-in return', () => {
  it('hand back the address a provider sent the browser to, answering how it went', async () => {
    sdk.handOverSignInReturn.mockResolvedValue({ data: { outcome: 'declined' } })
    await expect(sendSignInReturn('http://localhost:5173/cb?code=1')).resolves.toBe('declined')
    expect(sdk.handOverSignInReturn).toHaveBeenCalledWith({
      body: { address: 'http://localhost:5173/cb?code=1' },
      throwOnError: true,
    })
  })

  it('answer unmatched when no open sign-in was waiting for the address', async () => {
    sdk.handOverSignInReturn.mockRejectedValue({ isAxiosError: true, response: { status: 404 } })
    await expect(sendSignInReturn('http://localhost:5173/cb')).resolves.toBe('unmatched')
  })

  it('pass on any other failure', async () => {
    const down = { isAxiosError: true, response: { status: 502 } }
    sdk.handOverSignInReturn.mockRejectedValue(down)
    await expect(sendSignInReturn('http://localhost:5173/cb')).rejects.toBe(down)
  })
})
