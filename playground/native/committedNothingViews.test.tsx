// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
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

  it.each([
    ['group-all-merged', '2 projects · 2 merged', 'Done · every project merged'],
    [
      'group-all-nothing-changed',
      '2 projects · 2 done · nothing changed',
      'Done — nothing changed in any project',
    ],
    ['group-mixed', '3 projects · 2 merged · 1 nothing changed', 'Every project done'],
    ['group-left-out', '1 project · 1 merged', 'Done · every project merged'],
  ])(
    'counts and heads a finished group on a phone: %s',
    async (state, count, headline) => {
      show('group-leg-committed-nothing', state)
      await waitFor(() => expect(screen.getByText(headline)).toBeTruthy(), { timeout: 10000 })
      expect(screen.getAllByText(count)).toHaveLength(2)
    },
    15000,
  )

  it.each([
    [
      'group-rejected',
      '3 projects · 2 merged · 1 nothing changed · 1 rejected',
      'Partly done',
      'Partly done — 2 merged · 1 nothing changed · 1 rejected (shop-docs)',
    ],
    [
      'group-all-skipped',
      'nothing to bring in',
      'Failed',
      'Nothing to bring in: shop-api was skipped and shop-web was left out.',
    ],
  ])(
    'counts a group that ended failed on a phone and says why: %s',
    async (id, count, badge, summary) => {
      show('group-leg-committed-nothing', id)
      await waitFor(() => expect(screen.getByText(summary)).toBeTruthy(), { timeout: 10000 })
      expect(screen.getAllByText(count)).toHaveLength(2)
      expect(screen.getAllByText(badge).length).toBeGreaterThan(0)
    },
    15000,
  )

  it.each(['group-left-out', 'group-all-skipped'])(
    'reads a left-out project as left out on a phone, never merged: %s',
    async (id) => {
      show('group-leg-committed-nothing', id)
      await waitFor(() => expect(screen.getByText('Left out')).toBeTruthy(), { timeout: 10000 })
    },
    15000,
  )

  it('counts the projects done on a phone while the group still goes, with no headline', async () => {
    show('group-leg-committed-nothing', 'group-going')
    await waitFor(() => expect(screen.getAllByText('3 projects · 1 of 3 done')).toHaveLength(2), {
      timeout: 10000,
    })
    expect(document.body.textContent).not.toMatch(/every project|nothing changed in any/i)
  }, 15000)

  it('says on a phone a leg goes after a project that changed nothing is done', async () => {
    show('group-leg-committed-nothing', 'group-waits-on-nothing-changed')
    await waitFor(() => expect(screen.getAllByText('2 projects · 1 of 2 done')).toHaveLength(2), {
      timeout: 10000,
    })
    expect(screen.getByText('Goes after shop-research is done')).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/Merges after/)
  }, 15000)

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
