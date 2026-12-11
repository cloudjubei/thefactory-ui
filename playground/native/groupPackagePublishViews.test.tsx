// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => vi.importActual('react-native-web'))
vi.mock('react-native-markdown-display', () => vi.importActual('./stubs/markdown.tsx'))
vi.mock('react-native-gesture-handler', () => vi.importActual('./stubs/gestureHandler.tsx'))
vi.mock('react-native-reanimated', () => vi.importActual('./stubs/reanimated.tsx'))
vi.mock('react-native-webview', () => vi.importActual('./stubs/webview.tsx'))
vi.mock('nativewind', () => ({ useColorScheme: () => ({ colorScheme: 'light' }) }))
vi.mock('react-native-svg', () => ({
  default: 'svg',
  Circle: 'circle',
  Line: 'line',
  Path: 'path',
  Polygon: 'polygon',
  Polyline: 'polyline',
  Rect: 'rect',
}))

import { GROUP_PACKAGE_PUBLISH_VIEWS } from './groupPackagePublishViews'

afterEach(cleanup)

const show = async (state: string, expected: string) => {
  render(<>{GROUP_PACKAGE_PUBLISH_VIEWS[0]!.render(new URLSearchParams({ state }))}</>)
  await waitFor(() => expect(document.body.textContent ?? '').toContain(expected), {
    timeout: 10000,
  })
  return document.body.textContent ?? ''
}

describe('the publish between group legs, on a phone', () => {
  it('shows it publishing, with the legs waiting on its version', async () => {
    const text = await show('publishing', 'thefactory-ui@0.4.3')
    expect(text).toContain('Merged · publishing')
    expect(text.split('Waits for thefactory-ui@0.4.3 to be published.')).toHaveLength(3)
  }, 15000)

  it('asks for the confirm in place', async () => {
    const text = await show('confirming', 'Confirm to publish')
    expect(text).toMatch(/nothing reaches npm before you do/)
  }, 15000)

  it('says what was published', async () => {
    const text = await show('published', 'thefactory-ui@0.4.3 is on the registry.')
    expect(text).not.toContain('Waits for thefactory-ui@0.4.3')
  }, 15000)

  it('parks naming why, with its answers', async () => {
    const text = await show('parked', 'Publish again')
    expect(text).toContain('Carry on without publishing')
    expect(text).toContain('Merged · not published')
  }, 15000)
})
