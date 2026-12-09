// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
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

import { COMMITTED_NOTHING_VIEWS } from './committedNothingViews'

afterEach(cleanup)

const show = (view: string, state: string) => {
  const found = COMMITTED_NOTHING_VIEWS.find((v) => v.id === view)!
  render(<>{found.render(new URLSearchParams({ state }))}</>)
  return document.body.textContent ?? ''
}

describe('committed-nothing native views', () => {
  it.each(['settling', 'settled'])(
    'shows a group leg that committed nothing as done with nothing changed while %s',
    (state) => {
      const text = show('group-leg-committed-nothing', state)
      const [before, after] = text.split('Done · nothing changed')
      expect(after).toBeDefined()
      expect(before).not.toMatch(/Merg/)
      expect(after).toMatch(/Merg/)
    },
  )

  it('shows the offer to finish a branch that committed nothing naming no commit, finishing as done', () => {
    const text = show('already-merged-offer', 'committed-nothing')
    expect(text).toContain('Done — nothing changed in the repo.')
    expect(screen.getByText('Finish as done')).toBeTruthy()
    expect(text).not.toMatch(/already merged|since /i)
  })

  it('shows the offer to finish work its base already holds naming the commit', () => {
    const text = show('already-merged-offer', 'already-merged')
    expect(text).toContain('3e4fceb')
    expect(text).toContain('Finish as already merged')
  })
})
