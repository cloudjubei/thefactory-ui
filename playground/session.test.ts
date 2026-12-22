import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { currentUserFromCredentials } from 'thefactory-ui/headless'
import { FAKE_GIT_CREDENTIALS } from '../src/fakeBackend/fixtures/account'
import Showcase from './showcase/Showcase'
import { routeOf } from './showcase/registry'
import { playgroundSession, playgroundSignedInLabel, playgroundTokenStorage } from './session'

describe('playground session', () => {
  it('opens signed in only when the build was given both a backend address and a token', () => {
    expect(playgroundSession({})).toBeNull()
    expect(playgroundSession({ url: 'http://127.0.0.1:9' })).toBeNull()
    expect(playgroundSession({ token: 'fake-token' })).toBeNull()
    expect(playgroundSession({ url: '  ', token: 'fake-token' })).toBeNull()
    expect(playgroundSession({ url: 'http://127.0.0.1:9/', token: ' fake-token ' })).toEqual({
      baseUrl: 'http://127.0.0.1:9',
      token: 'fake-token',
    })
  })

  it('keeps the token it was given', () => {
    const storage = playgroundTokenStorage('fake-token')
    storage.write('other')
    storage.write(null)
    expect(storage.read()).toBe('fake-token')
  })

  it('settles the start screen on the fixture account', () => {
    const user = currentUserFromCredentials(FAKE_GIT_CREDENTIALS)
    expect(user?.name).toBe('fake-user')
    expect(playgroundSignedInLabel(user?.name ?? '')).toBe('Signed in as fake-user')
  })

  it('puts that line on the start screen and leaves a scene without it', () => {
    const line = createElement('p', null, 'Signed in as fake-user')
    const index = renderToStaticMarkup(
      createElement(Showcase, { route: routeOf(''), session: line }),
    )
    expect(index).toContain('thefactory-ui showcase')
    expect(index).toContain('Signed in as fake-user')

    const bare = renderToStaticMarkup(createElement(Showcase, { route: routeOf('') }))
    expect(bare).not.toContain('Signed in as fake-user')

    const scene = renderToStaticMarkup(
      createElement(Showcase, { route: routeOf('?scene=nope'), session: line }),
    )
    expect(scene).not.toContain('Signed in as fake-user')
  })
})
