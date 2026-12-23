import { describe, expect, it } from 'vitest'
import { CLI_SIGN_IN_CLAUDE_BUILT, cliSignInRoutes } from './cliSignInFixtures'

describe('default add-login image fixture', () => {
  it('names every CLI the add form offers', () => {
    const listed = CLI_SIGN_IN_CLAUDE_BUILT.images.map((row) => row.cli).sort()
    expect(listed).toEqual(['antigravity', 'claude-code', 'codex', 'cursor-agent'])
    const routes = cliSignInRoutes('open')
    const images = routes['/api/v1/cli-images']?.({}, new URLSearchParams()) as {
      images: Array<{ cli: string }>
    }
    expect(images.images.map((row) => row.cli).sort()).toEqual(listed)
  })
})
